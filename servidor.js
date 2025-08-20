// servidor.js


// --- 1. IMPORTANDO AS FERRAMENTAS (O "LOADOUT" INICIAL) ---
// O 'express' é o framework que nos ajuda a criar o servidor web de forma simples.
const express = require('express');
// O 'sqlite3' é o driver que permite ao Node.js se comunicar com o banco de dados SQLite.
const sqlite3 = require('sqlite3').verbose(); // '.verbose()' dá mensagens de erro mais detalhadas.
// O 'path' ajuda a lidar com caminhos de arquivos, garantindo que funcione em qualquer sistema operacional.
const path = require('path');

const { open } = require('sqlite');
// E mude 'const db = new sqlite3.Database(...)' para algo que possamos usar com async/await.
// Por enquanto, vamos manter o código antigo com callbacks para não complicar.

const fs = require('fs'); // Módulo para lidar com arquivos
const { error } = require('console');

// --- 2. CONFIGURAÇÕES INICIAIS ---
// Criamos uma instância do Express, que vamos chamar de 'app'. É o nosso servidor.
const app = express();
// Definimos a porta onde nosso servidor vai rodar. Pode ser qualquer uma, mas 3000 é um padrão.
const PORTA = 3000;
// Definimos o caminho para o nosso arquivo de banco de dados.
const DB_PATH = path.join(__dirname, 'banco_de_dados.db');

// Adicione esta linha perto do topo, depois de 'const app = express();'
// Isso ensina nosso servidor a entender os dados JSON que o formulário vai enviar.
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));


// ======== NOVA ROTA 'POST' PARA CRIAR ITENS ========
app.post('/api/itens', (req, res) => {
    // 'req.body' é onde os dados do nosso formulário chegam (ex: { nome: "...", descricao: "..." })
    const { nome, descricao } = req.body;

    // Validação básica: não deixa salvar se o nome estiver vazio
    if (!nome) {
        return res.status(400).json({ "error": "O campo 'nome' é obrigatório." });
    }

    const sql = `INSERT INTO itens (nome, descricao) VALUES (?, ?)`;
    const params = [nome, descricao || '']; // Se a descrição for vazia, salva uma string vazia

    db.run(sql, params, function(err) {
        if (err) {
            res.status(500).json({ "error": err.message });
            return;
        }
        // Se der tudo certo, a gente responde com o item que acabou de ser criado.
        // 'this.lastID' é um jeito do SQLite de nos dizer o ID do último item inserido.
        res.status(201).json({
            "message": "sucesso",
            "data": { id: this.lastID, nome: nome, descricao: descricao }
        });
    });
});


// --- 3. CONECTANDO E CONFIGURANDO O BANCO DE DADOS ---
// Criamos uma nova conexão com o banco de dados. Se o arquivo não existir, o SQLite o criará.
const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        return console.error("Erro ao conectar ao banco de dados:", err.message);
    }
    console.log("Conectado ao banco de dados SQLite com sucesso!");

    // --- NOSSO SISTEMA DE MIGRAÇÃO INTELIGENTE ---
    db.serialize(() => {
        // 1. Cria a tabela que controla qual patch já foi aplicado
        db.run(`CREATE TABLE IF NOT EXISTS migrations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE
        )`);

        // 2. Lê todos os arquivos da pasta 'migrations'
        const migrationFiles = fs.readdirSync('./migrations').sort();

        migrationFiles.forEach(file => {
            // 3. Para cada arquivo, verifica se ele já foi rodado
            db.get(`SELECT name FROM migrations WHERE name = ?`, [file], (err, row) => {
                if (err) return console.error("Erro ao checar migração:", err.message);

                // 4. Se 'row' não existir, significa que é um patch novo e precisa ser aplicado
                if (!row) {
                    console.log(`Aplicando novo patch de atualização: ${file}`);
                    const sql = fs.readFileSync(`./migrations/${file}`, 'utf8');

                    // 5. Executa todo o conteúdo do arquivo SQL
                    db.exec(sql, (execErr) => {
                        if (execErr) {
                            return console.error(`Erro ao aplicar o patch ${file}:`, execErr.message);
                        }
                        // 6. Se deu certo, marca o patch como aplicado na nossa tabela de controle
                        db.run(`INSERT INTO migrations (name) VALUES (?)`, [file]);
                    });
                }
            });
        });
        console.log("Banco de dados verificado e atualizado.");
    });
});


// --- 4. ROTAS DA API: O NOVO CÉREBRO ESCALÁVEL ---

// ======== NOVAS ROTAS PARA PREENCHER FORMULÁRIOS ========
app.get('/api/lista/:tipo', (req, res) => {
    const { tipo } = req.params;
    let sql = ''; // A gente declara o 'sql' uma única vez aqui

    switch (tipo) {
        case 'motoristas':
            sql = `SELECT id, nome FROM motoristas`;
            break;
        case 'veiculos':
            sql = `SELECT id, placa as nome FROM veiculos`;
            break;
        case 'modelos_pneu':
            sql = `SELECT id, marca || ' ' || modelo as nome FROM modelos_pneu`;
            break;
        case 'veiculos_disponiveis':
        sql = `
            SELECT id, placa as nome 
            FROM veiculos 
            WHERE id NOT IN (SELECT veiculo_id FROM viagens WHERE status = 'Em Trânsito')
            ORDER BY placa
        `;
            break;
        case 'locais_embarque':
        sql = `SELECT id, nome FROM clientes WHERE tipo_local = 'Embarque' OR tipo_local = 'Ambos' ORDER BY nome`;
        break;
            case 'locais_descarga':
        sql = `SELECT id, nome FROM clientes WHERE tipo_local = 'Descarga' OR tipo_local = 'Ambos' ORDER BY nome`;
        break;
        
        default:
            // Se o tipo não for nenhum dos acima, a gente para aqui
            return res.status(400).json({ error: 'Tipo de lista inválido' });
    }

    // O db.all fica aqui fora, depois do switch, para executar o sql que foi escolhido
    db.all(sql, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ "error": err.message });
        }
        res.json(rows);
    });
});

// ROTA 'GET' PARA BUSCAR TODOS OS REGISTROS DE UMA VEZ!
// Essa é a rota "Mestre" que o nosso dashboard vai usar.
app.get('/api/registros', (req, res) => {
    const { busca } = req.query;
    let params = [];
    let whereClause = '';

    if (busca && busca.trim() !== '') {
        const termoBusca = `%${busca}%`;
        params.push(termoBusca, termoBusca);
        whereClause = `WHERE nome LIKE ? OR detalhe LIKE ?`;
    }
    
    // A QUERY MONSTRO FINAL E CORRIGIDA
    const sql = `
  -- 1. A gente define a "formação" completa aqui no topo, com todas as colunas que vamos precisar
  SELECT id, nome, detalhe, tipo, status, 
         veiculo_placa, km_inicial, distancia_km_estimada, valor_frete, peso_carga_kg, custo_pedagios,
         origem_nome, destino_nome 
  FROM (
      -- Esquadrão Motoristas (com os NULLs para alinhar a formação)
      SELECT 
        m.id, m.nome, 
        'CNH: ' || m.cnh || ' | Venc: ' || m.datavencimento_cnh as detalhe, 
        'motorista' as tipo, NULL as status, NULL as veiculo_placa, NULL as km_inicial, 
        NULL as distancia_km_estimada, NULL as valor_frete, NULL as peso_carga_kg, NULL as custo_pedagios,
        NULL as origem_nome, NULL as destino_nome
      FROM motoristas m
      
       UNION ALL
      SELECT 
        v.id, 
        v.placa as nome, 
        v.modelo || ' | KM Atual: ' || v.km_atual as detalhe, 
        'veiculo' as tipo,
        NULL as status, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL -- Adicionando os NULLs para alinhar
      FROM veiculos v
      UNION ALL

      -- Esquadrão Pneus (com os NULLs para alinhar a formação)
      SELECT 
        p.id, mp.marca || ' ' || mp.modelo as nome, 
        'Valor: R$ ' || p.valor_compra || ' | Status: ' || p.status as detalhe, 
        'pneu' as tipo, p.status, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL
      FROM pneus p
      JOIN modelos_pneu mp ON p.modelo_pneu_id = mp.id

      UNION ALL

      -- Esquadrão Viagens (O esquadrão principal, com os dados reais)
      SELECT 
        vi.id, 
        'Viagem: ' || IFNULL(origem.nome, '?') || ' a ' || IFNULL(dest.nome, '?') as nome, 
        'Motorista: ' || IFNULL(mo.nome, 'N/A') as detalhe,
        'viagem' as tipo,
        vi.status,
        ve.placa as veiculo_placa,
        vi.km_inicial,
        vi.distancia_km_estimada,
        vi.valor_frete,
        vi.peso_carga_kg,
        vi.custo_pedagios,
        origem.nome as origem_nome,
        dest.nome as destino_nome
      FROM viagens vi
      LEFT JOIN motoristas mo ON vi.motorista_id = mo.id
      LEFT JOIN veiculos ve ON vi.veiculo_id = ve.id
      LEFT JOIN clientes origem ON vi.origem_id = origem.id
      LEFT JOIN clientes dest ON vi.destino_id = dest.id
  ) AS todos_registros
  ${whereClause}
`;

    db.all(sql, params, (err, rows) => {
        if (err) {
            console.error("Erro na query principal de registros:", err.message);
            return res.status(500).json({ "error": err.message });
        }
        res.json({ "message": "sucesso", "data": rows });
    });
});

// ======== NOVA ROTA 'GET' PARA BUSCAR UM ÚNICO REGISTRO ========
app.get('/api/registro/:tipo/:id', (req, res) => {
    const { tipo, id } = req.params;
    let tabela = '';

    switch (tipo) {
        case 'motorista': tabela = 'motoristas'; break;
        case 'veiculo':   tabela = 'veiculos';   break;
        case 'viagem':    tabela = 'viagens';    break;
        case 'pneu':      tabela = 'pneus';      break;
        case 'cliente':   tabela = 'clientes';   break;
        case 'abastecimento': tabela = 'abastecimentos'; break;
        default:
            return res.status(400).json({ "error": "Tipo de registro desconhecido." });
    }

    const sql = `SELECT * FROM ${tabela} WHERE id = ?`;

    db.get(sql, [id], (err, row) => {
        if (err) {
            return res.status(500).json({ "error": err.message });
        }
        if (!row) {
            return res.status(404).json({ "error": "Registro não encontrado." });
        }
        res.json(row);
    });
});

// ROTA 'POST' PARA CRIAR UM NOVO REGISTRO (INTELIGENTE)
// Uma única rota para governar todos os cadastros!
app.post('/api/registros', (req, res) => {

    //console.log("\n--- NOVA REQUISIÇÃO DE CADASTRO RECEBIDA ---");
    //console.log("TIPO RECEBIDO PELO SERVIDOR:", req.body.tipo);
    //console.log("DADOS RECEBIDOS:", req.body.dados);


    //console.log("BACKEND: Recebido do frontend:", req.body);
    const { tipo, dados } = req.body;

    // O 'switch' agora direciona para a lógica completa de cada tipo.
    switch (tipo) {
        case 'motorista': {
          const sql = `INSERT INTO motoristas (nome, cnh, datavencimento_cnh) VALUES (?, ?, ?)`;
          const params = [dados.nome, dados.cnh, dados.datavencimento_cnh];
    
          if (!dados.nome || !dados.datavencimento_cnh) {
        return res.status(400).json({ "error": "Nome e data de vencimento são obrigatórios." });
        }

        db.run(sql, params, function(err) {
        if (err) return res.status(500).json({ "error": err.message });
        res.status(201).json({ message: "sucesso", id: this.lastID });
        });
        break;
    }

        case 'veiculo': {
            const sql = `INSERT INTO veiculos (placa, modelo, km_atual, layout_pneus) VALUES (?, ?, ?, ?)`;
            const params = [dados.placa, dados.modelo, dados.km_atual || 0, dados.layout_pneus];
            if (!dados.placa) return res.status(400).json({ "error": "O campo 'placa' é obrigatório." });

            db.run(sql, params, function(err) {
                if (err) return res.status(500).json({ "error": err.message });
                res.status(201).json({ message: "sucesso", id: this.lastID });
            });
            break;
        }
        case 'viagem': {
    const sqlBuscaVeiculo = `SELECT * FROM veiculos WHERE id = ?`;
    
    // A CORREÇÃO ESTÁ AQUI, NA LISTA DE PARÂMETROS: a gente garante que o segundo se chama 'veiculo'
    db.get(sqlBuscaVeiculo, [dados.veiculo_id], (err, veiculo) => {
        if (err) {
            return res.status(500).json({ "error": err.message });
        }
        // Agora, a verificação usa a variável 'veiculo' que foi nomeada corretamente
        if (!veiculo) {
            return res.status(404).json({ "error": "Veículo não encontrado." });
        }

        // O resto da sua lógica que usa a variável 'veiculo' vai funcionar agora
        const kmAtualNoBanco = veiculo.km_atual;
        const kmInicialDaViagem = Number(dados.km_inicial);

        if (kmInicialDaViagem < kmAtualNoBanco) {
            return res.status(400).json({ "error": `O KM inicial (${kmInicialDaViagem}) não pode ser menor que o KM atual do veículo (${kmAtualNoBanco}).` });
        }
        
        const diferencaKm = kmInicialDaViagem - kmAtualNoBanco;

        if (diferencaKm > 0) {
            const desc = `Ajuste de ${diferencaKm} km não alocados (de ${kmAtualNoBanco} para ${kmInicialDaViagem})`;
            const sqlDespesa = `INSERT INTO despesas (descricao, valor, data, tipo_despesa, veiculo_id) VALUES (?, 0, DATE('now'), ?, ?)`;
            db.run(sqlDespesa, [desc, 'ajuste_km', dados.veiculo_id]);
        }
        
        const sqlUpdateVeiculo = `UPDATE veiculos SET km_atual = ? WHERE id = ?`;
        db.run(sqlUpdateVeiculo, [kmInicialDaViagem, dados.veiculo_id], (updateErr) => {
            if (updateErr) {
                return res.status(500).json({ "error": "Erro ao sincronizar KM inicial do veículo." });
            }

            const sqlViagem = `INSERT INTO viagens (destino, data, valor_frete, km_inicial, motorista_id, veiculo_id, origem_id, destino_id, status, carga, peso_carga_kg, custo_pedagios, distancia_km_estimada) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Em Trânsito', ?, ?, ?, ?)`;
            const paramsViagem = [dados.destino, dados.data, dados.valor_frete, dados.km_inicial, dados.motorista_id, dados.veiculo_id, dados.origem_id, dados.destino_id, dados.carga, dados.peso_carga_kg || null, dados.custo_pedagios || 0, dados.distancia_km_estimada || null];
            db.run(sqlViagem, paramsViagem, function(err) {
                if (err) return res.status(500).json({ "error": err.message });
                res.status(201).json({ message: "Viagem registrada e KM do veículo sincronizado!", id: this.lastID });
            });
        });
    });
    break;
}
        case 'pneu': {
        const sql = `INSERT INTO pneus (modelo_pneu_id, dot, data_compra, valor_compra) VALUES (?, ?, ?, ?)`;
        const params = [dados.modelo_pneu_id, dados.dot, dados.data_compra, dados.valor_compra];
    
        if (!dados.modelo_pneu_id || !dados.data_compra || !dados.valor_compra) {
        return res.status(400).json({ "error": "Modelo, data e valor da compra são obrigatórios." });
        }

        db.run(sql, params, function(err) {
        if (err) return res.status(500).json({ "error": err.message });
        res.status(201).json({ message: "Pneu cadastrado no estoque com sucesso!", id: this.lastID });
        });
        break;
        }
        case 'modelo_pneu': {
        const sql = `INSERT INTO modelos_pneu (marca, modelo, vida_util_km_fabricante) VALUES (?, ?, ?)`;
        const params = [dados.marca, dados.modelo, dados.vida_util_km_fabricante || null];
    
        if (!dados.marca || !dados.modelo) {
        return res.status(400).json({ "error": "Marca e modelo são obrigatórios." });
        }

        db.run(sql, params, function(err) {
        if (err) return res.status(500).json({ "error": err.message });
        res.status(201).json({ message: "Modelo de pneu cadastrado com sucesso!", id: this.lastID });
        });
        break;
        }
        case 'cliente': {
        const sql = `INSERT INTO clientes (nome, telefone, endereco, latitude, longitude, tipo_local) VALUES (?, ?, ?, ?, ?, ?)`;
        const params = [dados.nome, dados.telefone, dados.endereco, dados.latitude, dados.longitude, dados.tipo_local];
        if (!dados.nome) return res.status(400).json({ "error": "O nome do cliente é obrigatório." });

        db.run(sql, params, function(err) {
        if (err) return res.status(500).json({ "error": err.message });
        res.status(201).json({ message: "Cliente cadastrado com sucesso!", id: this.lastID });
        });
        break;
        }
        case 'abastecimento': {
            const sql = `INSERT INTO abastecimentos (veiculo_id, data, litros, valor_por_litro, km_odometro, viagem_id) VALUES (?, ?, ?, ?, ?, ?)`;
            const params = [dados.veiculo_id, dados.data, dados.litros, dados.valor_por_litro, dados.km_odometro, dados.viagem_id || null];
            if (!dados.veiculo_id || !dados.data || !dados.litros) return res.status(400).json({ "error": "Veículo, data e litros são obrigatórios." });
            db.run(sql, params, function(err) {
                if (err) return res.status(500).json({ "error": err.message });
                res.status(201).json({ message: "Abastecimento registrado com sucesso!", id: this.lastID });
            });
            break;
        }
        
        


        default:
            // Se o 'tipo' não for nenhum dos acima, o erro acontece.
            res.status(400).json({ "error": "Tipo de registro desconhecido." });
            break;
        }
});

// ======== NOVA ROTA 'DELETE' PARA EXCLUIR UM REGISTRO (ESCALONÁVEL) ========
app.delete('/api/registros/:tipo/:id', (req, res) => {
    // Pegamos o tipo e o id direto da URL. Ex: /api/registros/veiculo/5
    const { tipo, id } = req.params;

    let tabela = '';
    
    // O 'switch' decide qual tabela usar, baseado no tipo. Escalabilidade pura!
    switch (tipo) {
        case 'motorista':
            tabela = 'motoristas';
            break;
        case 'veiculo':
            tabela = 'veiculos';
            break;
        case 'pneu':
            tabela = 'pneus';
            break;
        case 'modelo_pneu':
            tabela = 'modelos_pneu';
            break;
        case 'cliente':
            tabela = 'clientes';
            break;
        case 'viagem':
            tabela = 'viagens';
            break;
        case 'abastecimento':
            tabela = 'abastecimentos';
            break;
        default:
            return res.status(400).json({ "error": "Tipo de registro desconhecido." });
    }

    const sql = `DELETE FROM ${tabela} WHERE id = ?`;

    db.run(sql, id, function(err) {
        if (err) {
            return res.status(500).json({ "error": err.message });
        }
        // 'this.changes' nos diz quantas linhas foram afetadas. Se for 0, não achou o item.
        if (this.changes === 0) {
            return res.status(404).json({ "error": "Registro não encontrado." });
        }
        // Se deu tudo certo, manda uma resposta de sucesso.
        res.status(200).json({ "message": "Registro deletado com sucesso", "changes": this.changes });
    });
});



// --- 5. CRIANDO A ROTA DA API (O CANAL DE DADOS) ---
// Vamos criar um "endpoint" ou uma URL que o nosso frontend vai chamar para pegar os dados.
app.get('/api/dados', (req, res) => {
  // COMANDO SQL: Seleciona todas as colunas (*) da tabela 'itens'.
  const sql = "SELECT * FROM itens";

  // O 'db.all' executa a consulta e retorna todas as linhas encontradas.
  db.all(sql, [], (err, rows) => {
    if (err) {
      // Se der erro na consulta, respondemos com um erro 500 (Erro Interno do Servidor).
      res.status(500).json({ "error": err.message });
      return;
    }
    // Se a consulta for um sucesso, respondemos com os dados em formato JSON.
    // O frontend vai receber essa lista de 'rows'.
    res.json({
      "message": "sucesso",
      "data": rows
    });
  });
});

// ======== NOVA ROTA 'PUT' PARA ATUALIZAR UM REGISTRO (ESCALONÁVEL) ========
app.put('/api/registros/:tipo/:id', (req, res) => {
    const { tipo, id } = req.params;
    const { dados } = req.body;

    switch (tipo) {
        case 'motorista': {
          const sql = `UPDATE motoristas SET nome = ?, cnh = ?, datavencimento_cnh = ? WHERE id = ?`;
          const params = [dados.nome, dados.cnh, dados.datavencimento_cnh, id];
    
          if (!dados.nome || !dados.datavencimento_cnh) {
          return res.status(400).json({ "error": "Nome e data de vencimento são obrigatórios." });
          }

          db.run(sql, params, function(err) {
          if (err) return res.status(500).json({ "error": err.message });
          if (this.changes === 0) return res.status(404).json({ "error": "Motorista não encontrado." });
          res.status(200).json({ message: "Motorista atualizado com sucesso" });
          });
          break;
    }

        case 'veiculo': {
            const sql = `UPDATE veiculos SET placa = ?, modelo = ?, km_atual = ?, layout_pneus = ? WHERE id = ?`;
            const params = [dados.placa, dados.modelo, dados.km_atual || 0, dados.layout_pneus, id];
            if (!dados.placa) return res.status(400).json({ "error": "O campo 'placa' é obrigatório." });

            db.run(sql, params, function(err) {
                if (err) return res.status(500).json({ "error": err.message });
                if (this.changes === 0) return res.status(404).json({ "error": "Veículo não encontrado." });
                res.status(200).json({ message: "Veículo atualizado com sucesso" });
            });
            break;
        }

        case 'viagem': {

            const sqlUpdateViagem = `UPDATE viagens SET destino = ?, data = ?, valor_frete = ?, km_inicial = ?, km_final = ?, motorista_id = ?, veiculo_id = ?, origem_id = ?, destino_id = ?, carga = ?, peso_carga_kg = ?, custo_pedagios = ?, distancia_km_estimada = ? WHERE id = ?`;
            const params = [dados.destino, dados.data, dados.valor_frete, dados.km_inicial, dados.km_final, dados.motorista_id, dados.veiculo_id, dados.origem_id, dados.destino_id, dados.carga, dados.peso_carga_kg || null, dados.custo_pedagios || 0, dados.distancia_km_estimada || null, id];
            if (Number(dados.km_final) <= Number(dados.km_inicial)) {
                return res.status(400).json({ "error": "O KM final deve ser maior que o KM inicial." });
            }

            db.run(sqlUpdateViagem, params, function(err) {
                if (err) return res.status(500).json({ "error": err.message });
                if (this.changes === 0) return res.status(404).json({ "error": "Viagem não encontrada para atualizar." });

                const sqlUpdateVeiculo = `UPDATE veiculos SET km_atual = ? WHERE id = ?`;
                db.run(sqlUpdateVeiculo, [dados.km_final, dados.veiculo_id], (updateErr) => {
                    if (updateErr) console.error("Erro secundário ao sincronizar o KM do veículo:", updateErr.message);
                    else console.log(`KM do veículo ID ${dados.veiculo_id} sincronizado para ${dados.km_final}.`);
                });

                res.status(200).json({ message: "Viagem atualizada e KM do veículo sincronizado!" });
            });
            break;
        }
        case 'pneu': {
        const sql = `UPDATE pneus SET modelo_pneu_id = ?, dot = ?, data_compra = ?, valor_compra = ? WHERE id = ?`;
        const params = [dados.modelo_pneu_id, dados.dot, dados.data_compra, dados.valor_compra, id];
    
        if (!dados.modelo_pneu_id || !dados.data_compra || !dados.valor_compra) {
        return res.status(400).json({ "error": "Modelo, data e valor da compra são obrigatórios." });
        }

        db.run(sql, params, function(err) {
        if (err) return res.status(500).json({ "error": err.message });
        if (this.changes === 0) return res.status(404).json({ "error": "Pneu não encontrado." });
        res.status(200).json({ message: "Pneu atualizado com sucesso" });
        });
        break;
        }
        case 'modelo_pneu': {
        const sql = `UPDATE modelos_pneu SET marca = ?, modelo = ?, vida_util_km_fabricante = ? WHERE id = ?`;
        const params = [dados.marca, dados.modelo, dados.vida_util_km_fabricante || null, id];
    
        if (!dados.marca || !dados.modelo) {
        return res.status(400).json({ "error": "Marca e modelo são obrigatórios." });
        }

        db.run(sql, params, function(err) {
        if (err) return res.status(500).json({ "error": err.message });
        if (this.changes === 0) return res.status(404).json({ "error": "Modelo de pneu não encontrado." });
        res.status(200).json({ message: "Modelo de pneu atualizado com sucesso" });
        });
        break;
        }
        case 'cliente': {
        const sql = `UPDATE clientes SET nome = ?, telefone = ?, endereco = ?, latitude = ?, longitude = ?, tipo_local = ? WHERE id = ?`;
        const params = [dados.nome, dados.telefone, dados.endereco, dados.latitude, dados.longitude, dados.tipo_local, id];
        if (!dados.nome) return res.status(400).json({ "error": "O nome do cliente é obrigatório." });

        db.run(sql, params, function(err) {
        if (err) return res.status(500).json({ "error": err.message });
        if (this.changes === 0) return res.status(404).json({ "error": "Cliente não encontrado." });
        res.status(200).json({ message: "Cliente atualizado com sucesso" });
        });
        break;
        }
        case 'abastecimento': {
        const sql = `UPDATE abastecimentos SET veiculo_id = ?, data = ?, litros = ?, valor_por_litro = ?, km_odometro = ? WHERE id = ?`;
        const params = [dados.veiculo_id, dados.data, dados.litros, dados.valor_por_litro, dados.km_odometro, id];
    
        if (!dados.veiculo_id || !dados.data || !dados.litros || !dados.valor_por_litro || !dados.km_odometro) {
        return res.status(400).json({ "error": "Todos os campos de abastecimento são obrigatórios." });
        }

        db.run(sql, params, function(err) {
        if (err) return res.status(500).json({ "error": err.message });
        if (this.changes === 0) return res.status(444).json({ "error": "Abastecimento não encontrado." });
        res.status(200).json({ message: "Abastecimento atualizado com sucesso" });
        });
        break;
        }
        

        default:
            res.status(400).json({ "error": "Tipo de registro desconhecido." });
            break;
    }
});

app.get('/api/modelos_pneu', (req, res) => {
    db.all("SELECT * FROM modelos_pneu ORDER BY marca, modelo", [], (err, rows) => {
        if (err) {
            return res.status(500).json({ "error": err.message });
        }
        res.json(rows);
    });
});

// ======== ROTA PARA LISTAR PNEUS DISPONÍVEIS NO ESTOQUE ========
app.get('/api/pneus/estoque', (req, res) => {
    // Usamos JOIN para já trazer a marca e o modelo do pneu da nossa biblioteca!
    const sql = `
        SELECT 
            p.id,
            p.dot,
            p.valor_compra,
            mp.marca,
            mp.modelo
        FROM pneus p
        JOIN modelos_pneu mp ON p.modelo_pneu_id = mp.id
        WHERE p.status = 'estoque'
    `;
    db.all(sql, [], (err, rows) => {
        if (err) return res.status(500).json({ "error": err.message });
        res.json(rows);
    });
});

app.get('/api/veiculo/:id/detalhes', (req, res) => {
    const { id } = req.params;
    const veiculoSql = `SELECT * FROM veiculos WHERE id = ?`;
    // A query dos pneus agora usa JOIN para buscar a marca e o modelo!
    const pneusSql = `
        SELECT 
            p.*, 
            mp.marca, 
            mp.modelo 
        FROM pneus p
        JOIN modelos_pneu mp ON p.modelo_pneu_id = mp.id
        WHERE p.veiculo_id = ? AND p.status = 'em_uso'
    `;

    db.get(veiculoSql, [id], (err, veiculo) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!veiculo) return res.status(404).json({ error: "Veículo não encontrado." });

        db.all(pneusSql, [id], (pneusErr, pneus) => {
            if (pneusErr) return res.status(500).json({ error: pneusErr.message });

            // Manda o objeto completo com os dados do veículo e a lista de pneus montados
            res.json({ ...veiculo, pneus_montados: pneus });
        });
    });
});

// ======== ROTA DO 'CÉREBRO DE IA' PARA CALCULAR A MÉDIA REAL ========
app.get('/api/modelos_pneu/:id/media_real', (req, res) => {
    const { id } = req.params;

    const sqlMediaReal = `
    SELECT AVG(km_rodados_final) as media_real 
    FROM pneus_descartados 
    WHERE modelo_pneu_id = ? AND motivo_descarte = 'descarte_fim_vida'
    `;
    
    db.get(sqlMediaReal, [id], (err, row) => {
        if (err) return res.status(500).json({ "error": err.message });

        // Se a gente já tem uma média real (pelo menos 1 pneu descartado)...
        if (row && row.media_real) {
            return res.json({ vida_util: row.media_real });
        } else {
            // SE NÃO, a gente usa a do fabricante como um 'plano B'
            const sqlFabricante = `SELECT vida_util_km_fabricante FROM modelos_pneu WHERE id = ?`;
            db.get(sqlFabricante, [id], (fabErr, fabRow) => {
                if (fabErr) return res.status(500).json({ "error": fabErr.message });
                // Se nem a do fabricante tiver, retorna um valor padrão (ex: 40000)
                res.json({ vida_util: fabRow ? fabRow.vida_util_km_fabricante : 40000 });
            });
        }
    });
});

app.get('/api/lista/locais/embarque', (req, res) => {
    const sql = `
        SELECT id, nome 
        FROM clientes 
        WHERE tipo_local = 'Embarque' OR tipo_local = 'Ambos' 
        ORDER BY nome
    `;
    db.all(sql, [], (err, rows) => {
        if (err) return res.status(500).json({ "error": err.message });
        res.json(rows);
    });
});

app.get('/api/lista/locais/descarga', (req, res) => {
    const sql = `
        SELECT id, nome 
        FROM clientes 
        WHERE tipo_local = 'Descarga' OR tipo_local = 'Ambos' 
        ORDER BY nome
    `;
    db.all(sql, [], (err, rows) => {
        if (err) return res.status(500).json({ "error": err.message });
        res.json(rows);
    });
});

// ======== ROTA PARA MONTAR UM PNEU EM UM VEÍCULO ========
app.post('/api/pneu/montar', (req, res) => {
    const { pneuId, veiculoId, posicao, kmAtualVeiculo } = req.body;

    const sql = `
        UPDATE pneus 
        SET 
            status = 'em_uso',
            veiculo_id = ?,
            posicao = ?,
            km_instalacao = ?
        WHERE 
            id = ? AND status = 'estoque'
    `;
    const params = [veiculoId, posicao, kmAtualVeiculo, pneuId];

    db.run(sql, params, function(err) {
        if (err) return res.status(500).json({ "error": err.message });
        if (this.changes === 0) return res.status(400).json({ "error": "Pneu não disponível ou não encontrado." });
        
        res.status(200).json({ message: "Pneu montado com sucesso!" });
    });
});

// ======== ROTA PARA DESMONTAR UM PNEU DE UM VEÍCULO ========
app.post('/api/pneu/desmontar', (req, res) => {
    const { pneuId, motivo, kmAtualVeiculo, valorRecape } = req.body;

    db.get(`SELECT * FROM pneus WHERE id = ?`, [pneuId], (err, pneu) => {
        if (err || !pneu) return res.status(404).json({ "error": "Pneu não encontrado." });


        const kmRodadosNesteUso = kmAtualVeiculo - pneu.km_instalacao;
        const kmRodadosFinal = pneu.km_rodados + kmRodadosNesteUso;

        if (motivo.startsWith('descarte')) {
            // SE FOR DESCARTE, ALIMENTA A NOSSA IA!
            const sqlInsertDescartado = `INSERT INTO pneus_descartados (modelo_pneu_id, km_rodados_final, data_descarte, motivo_descarte) VALUES (?, ?, DATE('now'), ?)`;
            db.run(sqlInsertDescartado, [pneu.modelo_pneu_id, kmRodadosFinal, motivo], (insertErr) => {
                if (insertErr) return res.status(500).json({ "error": insertErr.message });
                
                // Depois de registrar no histórico, apaga o pneu da lista de ativos
                db.run(`DELETE FROM pneus WHERE id = ?`, [pneuId], (deleteErr) => {
                    if (deleteErr) return res.status(500).json({ "error": deleteErr.message });
                    res.status(200).json({ message: "Pneu desmontado e registrado no histórico!" });
                });
            });
        }
        else if (motivo === 'recape') {
            // LÓGICA NOVA E INSANA DE RECAPE
            const sqlUpdateRecape = `
                UPDATE pneus 
                SET 
                    status = 'reformando', 
                    veiculo_id = NULL, 
                    posicao = NULL, 
                    km_instalacao = NULL, 
                    km_rodados = ?, 
                    ciclo_vida = ciclo_vida + 1 
                WHERE id = ?`;
            
            db.run(sqlUpdateRecape, [kmRodadosFinal, pneuId], (updateErr) => {
                if (updateErr) return res.status(500).json({ "error": updateErr.message });
                
                // Registra o custo do recape como uma despesa!
                if (valorRecape > 0) {
                    const sqlDespesa = `INSERT INTO despesas (descricao, valor, data, tipo_despesa, veiculo_id) VALUES (?, ?, DATE('now'), ?, ?)`;
                    const desc = `Recape do pneu ${pneu.marca || ''} ${pneu.modelo || ''} (ID: ${pneuId})`;
                    db.run(sqlDespesa, [desc, valorRecape, 'recape', pneu.veiculo_id]);
                }
                res.status(200).json({ message: "Pneu enviado para recape!" });
            });
        } else { // Se for para voltar pro estoque
            const sqlUpdateEstoque = `UPDATE pneus SET status = 'estoque', veiculo_id = NULL, posicao = NULL, km_instalacao = NULL, km_rodados = ? WHERE id = ?`;
            db.run(sqlUpdateEstoque, [kmRodadosFinal, pneuId], (updateErr) => {
                if (updateErr) return res.status(500).json({ "error": updateErr.message });
                res.status(200).json({ message: "Pneu desmontado e retornado ao estoque!" });
            });
        }
    });
});

app.get('/api/pneus/status/:status', (req, res) => {
    const { status } = req.params;
    let sql = '';
    let params = []; // Começa com parâmetros vazios

    if (status === 'em_uso') {
        sql = `
            SELECT 
                p.*, 
                mp.marca, 
                mp.modelo,
                v.placa as veiculo_placa,
                (v.km_atual - p.km_instalacao) as km_rodados_neste_uso
            FROM pneus p 
            JOIN modelos_pneu mp ON p.modelo_pneu_id = mp.id 
            JOIN veiculos v ON p.veiculo_id = v.id
            WHERE p.status = 'em_uso'
        `;
        // Para esta query, não precisamos de parâmetros, pois 'em_uso' está fixo no texto.
    } else {
        // Para os outros status, a gente usa o '?' e precisa de um parâmetro.
        sql = `
            SELECT p.*, mp.marca, mp.modelo 
            FROM pneus p 
            JOIN modelos_pneu mp ON p.modelo_pneu_id = mp.id 
            WHERE p.status = ?
        `;
        params = [status]; // O parâmetro é o próprio status ('estoque', 'reformando')
    }

    db.all(sql, params, (err, rows) => {
        if (err) return res.status(500).json({ "error": err.message });
        res.json(rows);
    });
});

// ROTA PARA FINALIZAR O RECAPE E VOLTAR O PNEU PARA O ESTOQUE
app.post('/api/pneu/finalizar_recape', (req, res) => {
    const { pneuId } = req.body;
    const sql = `UPDATE pneus SET status = 'estoque' WHERE id = ? AND status = 'reformando'`;
    db.run(sql, [pneuId], function(err) {
        if (err) return res.status(500).json({ "error": err.message });
        if (this.changes === 0) return res.status(404).json({ "error": "Pneu não encontrado ou não estava em reforma." });
        res.status(200).json({ message: "Pneu retornado ao estoque!" });
    });
});

app.get('/api/clientes', (req, res) => {
    db.all("SELECT * FROM clientes ORDER BY nome", [], (err, rows) => {
        if (err) {
            return res.status(500).json({ "error": err.message });
        }
        res.json(rows);
    });
});

app.post('/api/viagem/:id/finalizar', (req, res) => {
    const { id } = req.params;
    const { km_final, data_chegada } = req.body;

    db.get(`SELECT * FROM viagens WHERE id = ?`, [id], (err, viagem) => {
        if (err || !viagem) return res.status(404).json({ error: "Viagem não encontrada." });

        const kmDaViagem = Number(km_final) - viagem.km_inicial;
        if (kmDaViagem < 0) return res.status(400).json({ error: "KM final não pode ser menor que o inicial." });
        
        // Combo de atualizações!
        db.serialize(() => {
            // 1. Finaliza a viagem
            db.run(`UPDATE viagens SET km_final = ?, data_chegada = ?, status = 'Finalizada' WHERE id = ?`, [km_final, data_chegada, id]);
            // 2. Atualiza o odômetro do veículo
            db.run(`UPDATE veiculos SET km_atual = ? WHERE id = ?`, [km_final, viagem.veiculo_id]);
            // 3. Atualiza o KM rodado dos pneus
            db.run(`UPDATE pneus SET km_rodados = km_rodados + ? WHERE veiculo_id = ? AND status = 'em_uso'`, [kmDaViagem, viagem.veiculo_id]);
        });
        res.status(200).json({ message: "Viagem finalizada com sucesso!" });
    });
});

app.get('/api/rota', async (req, res) => {
    // Ex: /api/rota?origemLat=-23.5&origemLon=-46.6&destinoLat=-22.9&destinoLon=-43.2
    const { origemLat, origemLon, destinoLat, destinoLon } = req.query;

        

    if (!origemLat || !origemLon || !destinoLat || !destinoLon) {
        return res.status(400).json({ error: 'Coordenadas de origem e destino são obrigatórias.' });
    }

    // A URL do "cérebro" de rotas do OSRM
    const url = `http://router.project-osrm.org/route/v1/driving/${origemLon},${origemLat};${destinoLon},${destinoLat}?overview=full&geometries=geojson`;

    try {
        const fetch = (await import('node-fetch')).default;
        const osrmResponse = await fetch(url);
        const data = await osrmResponse.json();

        if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
            return res.status(404).json({ error: 'Não foi possível calcular a rota.' });
        }

        const rota = data.routes[0];
        const distanciaEmMetros = rota.distance;
        const distanciaEmKm = (distanciaEmMetros / 1000).toFixed(2);
        const geometria = rota.geometry; // O "desenho" da rota para o mapa

        res.json({ distanciaKm: distanciaEmKm, geometria: geometria });
        
    } catch (error) {
        console.error("Erro ao contatar OSRM:", error);
        res.status(500).json({ error: 'Erro interno ao calcular a rota.' });
    }
});

app.get('/api/abastecimentos', (req, res) => {
    const sql = `
        SELECT a.*, v.placa as veiculo_placa 
        FROM abastecimentos a
        JOIN veiculos v ON a.veiculo_id = v.id
        ORDER BY a.data DESC, a.id DESC
    `;
    db.all(sql, [], (err, rows) => {
        if (err) return res.status(500).json({ "error": err.message });
        res.json(rows);
    });
});

app.get('/api/analise/resumo_frota', (req, res) => {
    // Pega filtros da URL, se existirem
    const { veiculoId, dataInicio, dataFim } = req.query;
    
    let params = [];
    let filtroVeiculo = '';
    
    if (veiculoId && veiculoId !== 'todos') {
        filtroVeiculo = 'WHERE v.id = ?';
        params.push(veiculoId);
    }

    // A query agora busca o resumo de cada veículo
    const sql = `
        SELECT
            v.id,
            v.placa,
            v.modelo,
            v.km_atual,
            (
                SELECT AVG(media_kml) FROM (
                    SELECT CAST(MAX(km_odometro) - MIN(km_odometro) AS REAL) / SUM(litros) as media_kml
                    FROM abastecimentos
                    WHERE veiculo_id = v.id
                    HAVING COUNT(id) > 1
                )
            ) as consumo_medio_geral
        FROM veiculos v
        ${filtroVeiculo}
        ORDER BY v.placa
    `;

    db.all(sql, params, (err, rows) => {
        if (err) return res.status(500).json({ "error": err.message });
        res.json(rows);
    });
});

app.get('/api/analise/detalhes_veiculo/:id', (req, res) => {
    const { id } = req.params;
    console.log(`\n--- [IA DOSSIÊ DEBUG] Recebido pedido para dossiê do veículo ID: ${id} ---`);

    const viagensSql = `
        SELECT CAST(peso_carga_kg / 1000 AS INTEGER) as faixa_tonelada,
               COUNT(id) as total_viagens,
               SUM(km_final - km_inicial) as total_km_rodado
        FROM viagens
        WHERE status = 'Finalizada' AND veiculo_id = ? AND peso_carga_kg IS NOT NULL
        GROUP BY faixa_tonelada ORDER BY faixa_tonelada ASC
    `;
    const abastecimentosSql = `SELECT * FROM abastecimentos WHERE veiculo_id = ? ORDER BY data DESC LIMIT 5`;

    // 1. Primeiro, a gente busca as viagens
    db.all(viagensSql, [id], (err, viagensPorFaixa) => {
        if (err) return res.status(500).json({ "error": err.message });
        console.log(`[IA DOSSIÊ DEBUG] Viagens encontradas: ${viagensPorFaixa.length}`);

        // 2. DEPOIS que as viagens chegam, a gente busca os abastecimentos
        db.all(abastecimentosSql, [id], (abastErr, ultimosAbastecimentos) => {
            if (abastErr) return res.status(500).json({ "error": abastErr.message });
            console.log(`[IA DOSSIÊ DEBUG] Abastecimentos encontrados: ${ultimosAbastecimentos.length}`);

            // 3. SÓ DEPOIS que TUDO chegar, a gente manda a resposta final
            res.json({
                viagens_por_faixa: viagensPorFaixa,
                ultimos_abastecimentos: ultimosAbastecimentos
            });
        });
    });
});

app.get('/api/veiculo/:id/viagem_ativa', (req, res) => {
    const { id } = req.params;
    const sql = `SELECT id FROM viagens WHERE veiculo_id = ? AND status = 'Em Trânsito'`;
    db.get(sql, [id], (err, row) => {
        if (err) return res.status(500).json({ "error": err.message });
        res.json(row || null); // Retorna a viagem se encontrar, ou null se não
    });
});

app.get('/api/viagem/:id/detalhes', (req, res) => {
    const { id } = req.params;
    const viagemSql = `
        SELECT vi.*, ori.nome as origem_nome, dest.nome as destino_nome, ve.placa as veiculo_placa, ve.km_atual as veiculo_km_atual
        FROM viagens vi
        LEFT JOIN clientes ori ON vi.origem_id = ori.id
        LEFT JOIN clientes dest ON vi.destino_id = dest.id
        LEFT JOIN veiculos ve ON vi.veiculo_id = ve.id
        WHERE vi.id = ?
    `;
    const abastecimentosSql = `SELECT * FROM abastecimentos WHERE viagem_id = ?`;

    db.get(viagemSql, [id], (err, viagem) => {
        if (err || !viagem) return res.status(404).json({ error: "Viagem não encontrada." });

        db.all(abastecimentosSql, [id], (abastErr, abastecimentos) => {
            if (abastErr) return res.status(500).json({ error: abastErr.message });

            // A MATEMÁTICA EM TEMPO REAL ACONTECE AQUI!
            let distanciaReal;
            if (viagem.status === 'Finalizada') {
                distanciaReal = viagem.km_final - viagem.km_inicial;
            } else {
                distanciaReal = viagem.veiculo_km_atual - viagem.km_inicial;
            }

            const custoCombustivel = abastecimentos.reduce((total, abast) => total + (abast.litros * abast.valor_por_litro), 0);
            const custoTotalViagem = custoCombustivel + (viagem.custo_pedagios || 0);
            const lucroViagem = viagem.valor_frete - custoTotalViagem;
            const custoPorKm = distanciaReal > 0 ? (custoTotalViagem / distanciaReal) : 0;
            const totalLitros = abastecimentos.reduce((total, abast) => total + abast.litros, 0);
            const consumoRealKML = totalLitros > 0 && distanciaReal > 0 ? (distanciaReal / totalLitros) : 0;

            const dossieCompleto = { ...viagem, abastecimentos, calculos: { distanciaReal, custoCombustivel, custoTotalViagem, lucroViagem, custoPorKm, consumoRealKML } };
            res.json(dossieCompleto);
        });
    });
});

// ======== ROTA DA IA PREDITIVA ========
app.get('/api/analise/previsao_consumo', (req, res) => {
    const { veiculoId, distanciaKm } = req.query;

    if (!veiculoId || !distanciaKm) {
        return res.status(400).json({ error: "ID do veículo e distância são obrigatórios." });
    }

    // A NOVA QUERY "LENDÁRIA" E PRECISA
    const sqlMedia = `
        WITH ConsumoPorTrecho AS (
            SELECT
                -- Calcula a distância percorrida desde o último abastecimento
                km_odometro - LAG(km_odometro, 1, NULL) OVER (PARTITION BY veiculo_id ORDER BY data, id) as km_percorrido,
                -- Pega os litros do abastecimento ANTERIOR, que foram usados para percorrer este trecho
                LAG(litros, 1, NULL) OVER (PARTITION BY veiculo_id ORDER BY data, id) as litros_consumidos
            FROM abastecimentos
            WHERE veiculo_id = ?
        )
        SELECT 
            -- Soma todas as distâncias e divide pela soma de todos os litros para ter a média real
            SUM(km_percorrido) / SUM(litros_consumidos) as media_kml
        FROM ConsumoPorTrecho
        WHERE km_percorrido > 0 AND litros_consumidos > 0
    `;

    db.get(sqlMedia, [veiculoId], (err, mediaRow) => {
        if (err) return res.status(500).json({ "error": err.message });

        const mediaKML = mediaRow ? mediaRow.media_kml : 0;
        if (mediaKML === 0) {
            return res.json({ litrosEstimados: 0, custoEstimado: 0, mediaUtilizada: 0, erro: "Dados de abastecimento insuficientes para calcular a média." });
        }

        // A lógica de buscar o preço médio e fazer a previsão continua a mesma
        const sqlPreco = `SELECT AVG(valor_por_litro) as preco_medio FROM (SELECT valor_por_litro FROM abastecimentos ORDER BY data DESC LIMIT 5)`;
        db.get(sqlPreco, [], (errPreco, precoRow) => {
            if (errPreco) return res.status(500).json({ "error": errPreco.message });

            const precoMedioCombustivel = precoRow ? precoRow.preco_medio : 5.50;
            const litrosEstimados = Number(distanciaKm) / mediaKML;
            const custoEstimado = litrosEstimados * precoMedioCombustivel;

            res.json({
                litrosEstimados: litrosEstimados,
                custoEstimado: custoEstimado,
                mediaUtilizada: mediaKML
            });
        });
    });
});


// --- 6. INICIANDO O SERVIDOR ---
// O 'app.listen' faz o servidor começar a "ouvir" por requisições na porta que definimos.
app.listen(PORTA, () => {
  console.log(`Servidor rodando liso na porta ${PORTA}. Acesse http://localhost:${PORTA}`);
});