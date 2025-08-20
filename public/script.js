// public/script.js

// Este evento espera que todo o conteúdo do HTML seja carregado antes de executar o código.
// É uma boa prática para evitar erros de script tentando acessar elementos que ainda não existem.
document.addEventListener('DOMContentLoaded', () => {

    let debounceTimer;
    let viagemParaConfirmar = null;
    
    const nomesAmigaveis = {
    motorista: 'Motorista',
    veiculo: 'Veículo',
    viagem: 'Viagem',
    pneu: 'Pneu em Estoque',
    modelo_pneu: 'Modelo de Pneu'
    };
    
    // Selecionamos o container no HTML onde vamos mostrar os dados.
    const container = document.getElementById('dados-container');


     // 1. Pegamos TODOS os botões que têm a classe 'botaoDropdown'.
    // O querySelectorAll retorna uma lista (NodeList) com todos eles.
    const todosOsBotoes = document.querySelectorAll('.botaoDropdown');

    // 2. Usamos um 'forEach' para passar por cada botão encontrado na lista.
    // O código dentro do forEach vai ser configurado para cada um dos botões.
    todosOsBotoes.forEach(botao => {
        // Adicionamos o evento de clique para CADA botão.
        botao.addEventListener('click', (event) => {
            // Impede que o clique se propague para outros elementos, como o 'window'.
            event.stopPropagation();
            
            // Pega a lista que é "irmã" do botão clicado (o 'ul' que vem logo depois dele no HTML).
            const listaDoBotao = botao.nextElementSibling;
            
            // Fecha todos os outros menus que possam estar abertos antes de abrir o novo.
            fecharTodosOsMenus(listaDoBotao);

            // Adiciona ou remove a classe 'mostrar' APENAS na lista correspondente ao botão clicado.
            listaDoBotao.classList.toggle('mostrar');
        });
    });

    // Função para fechar todos os menus abertos.
    function fecharTodosOsMenus(menuAbertoAgora = null) {
        const todasAsListas = document.querySelectorAll('.listaDropdown');
        todasAsListas.forEach(lista => {
            // Se a lista não for a que acabamos de clicar pra abrir, ela fecha.
            if (lista !== menuAbertoAgora) {
                lista.classList.remove('mostrar');
            }
        });
    }

    // Adiciona um evento na janela inteira para fechar os menus se clicar em qualquer lugar fora.
    window.addEventListener('click', () => {
        fecharTodosOsMenus();
    });

     // =================================================
    // PARTE 2: LÓGICA DO MODAL (ATUALIZADA PARA A NOVA ARQUITETURA)
    // =================================================
    const fundoModal = document.getElementById('fundoModal');
    const modalTitulo = document.getElementById('modalTitulo');
    const formModal = document.getElementById('formModal');
    const camposFormulario = document.getElementById('camposFormulario');
    const botaoFecharModal = document.getElementById('botaoFecharModal');

    // Mapa de configuração dos formulários. A ESTRUTURA MUDOU!
    // Agora os nomes dos campos são específicos (placa, cnh, etc).
    const configFormularios = {
        'veiculo': {
            titulo: 'Adicionar Novo Veículo',
            campos: [
                { nome: 'placa', label: 'Placa do Veículo', tipo: 'text' },
                { nome: 'modelo', label: 'Marca/Modelo', tipo: 'text' },
                { nome: 'km_atual', label: 'KM Atual (Opcional)', tipo: 'number' },
                { nome: 'layout_pneus', label: 'Layout de Pneus (Ex 2 4 4 "Use espaço para separar os eixos"', tipo: 'text' }
            ]
        },
        'motorista': {
            titulo: 'Adicionar Novo Motorista',
            campos: [
                { nome: 'nome', label: 'Nome do Motorista', tipo: 'text' },
                { nome: 'cnh', label: 'CNH', tipo: 'text' },
                { nome: 'datavencimento_cnh', label: 'Vencimento da CNH', tipo: 'date' }
            ]
        },
        'viagem': {
        titulo: 'Registrar Nova Viagem',
        campos: [
        { nome: 'destino', label: 'Descrição da Viagem', tipo: 'text' },
        { nome: 'data', label: 'Data de Saída', tipo: 'date' },
        { nome: 'valor_frete', label: 'Valor do Frete (R$)', tipo: 'text', inputmode: 'decimal', 'data-mask': 'decimal_2' },
        { nome: 'custo_pedagios', label: 'Custo de Pedágios (R$)', tipo: 'text', inputmode: 'decimal', 'data-mask': 'decimal_2' },
        { nome: 'carga', label: 'Material da Carga', tipo: 'text' },
        { nome: 'peso_carga_kg', label: 'Peso da Carga (kg)', tipo: 'number' },
        { nome: 'origem_id', label: 'Local de Embarque (Origem)', tipo: 'select', fonte: 'locais/embarque' },
        { nome: 'destino_id', label: 'Local de Descarga (Destino)', tipo: 'select', fonte: 'locais/descarga' },
        { nome: 'motorista_id', label: 'Motorista', tipo: 'select', fonte: 'motoristas' },
        { nome: 'veiculo_id', label: 'Veículo', tipo: 'select', fonte: 'veiculos_disponiveis' },
        { nome: 'km_inicial', label: 'KM de Saída (do Odômetro)', tipo: 'number' },
        { nome: 'km_final', label: 'KM Final (do Odômetro)', tipo: 'number' }
        ]
        },
        'pneu': {
        titulo: 'Cadastrar Novo Pneu no Estoque',
        campos: [
        // O campo de texto foi trocado por um dropdown inteligente!
        { nome: 'modelo_pneu_id', label: 'Modelo do Pneu', tipo: 'select', fonte: 'modelos_pneu' },
        { nome: 'dot', label: 'DOT (Código de Fabricação)', tipo: 'text' },
        { nome: 'data_compra', label: 'Data da Compra', tipo: 'date' },
        { nome: 'valor_compra', label: 'Valor de Compra (R$)', tipo: 'text', inputmode: 'decimal', 'data-mask': 'decimal_2'}
        ]
        },
        'modelo_pneu': {
        titulo: 'Adicionar Novo Modelo de Pneu',
        campos: [
        { nome: 'marca', label: 'Marca', tipo: 'text' },
        { nome: 'modelo', label: 'Modelo', tipo: 'text' },
        { nome: 'vida_util_km_fabricante', label: 'Vida Útil (KM) do Fabricante', tipo: 'number' }
        ]
        },
        'cliente': {
        titulo: 'Adicionar Novo Cliente',
        campos: [
        { nome: 'nome', label: 'Nome do Cliente', tipo: 'text' },
        { nome: 'telefone', label: 'Telefone', tipo: 'text' },
        { nome: 'endereco', label: 'Endereço (digite para buscar)', tipo: 'address_search' },
        { nome: 'tipo_local',
          label: 'Tipo de Local',
          tipo: 'select_manual',
          opcoes: ['Embarque', 'Descarga', 'Ambos']
        }
        ]
        },
        'abastecimento': {
        titulo: 'Lançar Novo Abastecimento',
        campos: [
        { nome: 'veiculo_id', label: 'Veículo', tipo: 'select', fonte: 'veiculos' },
        { nome: 'info_viagem_ativa', tipo: 'info_display'},
        { nome: 'data', label: 'Data', tipo: 'date' },
        { nome: 'litros', label: 'Litros', tipo: 'text', inputmode: 'decimal', 'data-mask': 'decimal_2' },
        { nome: 'valor_por_litro', label: 'Valor por Litro (R$)', tipo: 'text', inputmode: 'decimal', 'data-mask': 'decimal_2' },
        { nome: 'km_odometro', label: 'KM do Odômetro', tipo: 'number' }
    ]
    },
    };

    async function abrirModal(tipo, item = null) {
    const config = configFormularios[tipo];

    if (!config) {
        console.error(`Configuração para o tipo "${tipo}" não encontrada!`);
        return;
    }

    const ehEdicao = item !== null;
    modalTitulo.textContent = ehEdicao ? `Editar ${nomesAmigaveis[tipo]}` : `Adicionar Novo ${nomesAmigaveis[tipo]}`;
    
    camposFormulario.innerHTML = ''; // Limpa o formulário antes de construir
    formModal.dataset.tipo = tipo;
    formModal.dataset.id = ehEdicao ? item.id : '';

    for (const campo of config.campos) {
        const grupo = document.createElement('div');
        grupo.className = 'grupo-form';
        const valor = (ehEdicao && item[campo.nome] != null) ? item[campo.nome] : '';

        if (campo.nome === 'km_final' && !ehEdicao) {
            continue;
        }

        

        // Habilidade de construir campos <select>
        if (campo.tipo === 'select') {
            const opcoesResponse = await fetch(`/api/lista/${campo.fonte}`);
            const opcoes = await opcoesResponse.json();
            const valorSelecionado = ehEdicao ? item[campo.nome] : null;
            const opcoesHTML = '<option value="">-- Selecione uma opção --</option>' + 
            opcoes.map(opt => {
            const isSelected = opt.id == valorSelecionado ? 'selected' : '';
            return `<option value="${opt.id}" ${isSelected}>${opt.nome}</option>`;
            }).join('');
            grupo.innerHTML = `<label for="${campo.nome}">${campo.label}</label><select id="${campo.nome}" name="${campo.nome}" class="select-estilizado" required>${opcoesHTML}</select>`;
        
        // Habilidade de construir o 'axle_builder'
        } else if (campo.tipo === 'select_manual') {
            const valorSelecionado = ehEdicao ? item[campo.nome] : null;
            const opcoesHTML = '<option value="">-- Selecione uma opção --</option>' + 
            campo.opcoes.map(opt => {
            const isSelected = opt == valorSelecionado ? 'selected' : '';
            return `<option value="${opt}" ${isSelected}>${opt}</option>`;
            }).join('');
            grupo.innerHTML = `
            <label for="${campo.nome}">${campo.label}</label>
            <select id="${campo.nome}" name="${campo.nome}" class="select-estilizado" required>${opcoesHTML}</select>
            `;
        } else if (campo.tipo === 'axle_builder') {
            const eixosAtuais = valor ? valor.split('x') : [];
            const numEixos = eixosAtuais.length;
            grupo.innerHTML = `
                <label>${campo.label}</label>
                <div class="axle-builder">
                    <div class="grupo-form" style="max-width: 150px;">
                        <label for="numEixos">Nº de Eixos</label>
                        <select id="numEixos" class="select-estilizado">
                            <option value="0">0</option>
                            <option value="1" ${numEixos === 1 ? 'selected' : ''}>1</option>
                            <option value="2" ${numEixos === 2 ? 'selected' : ''}>2</option>
                            <option value="3" ${numEixos === 3 ? 'selected' : ''}>3</option>
                            <option value="4" ${numEixos === 4 ? 'selected' : ''}>4</option>
                            <option value="5" ${numEixos === 5 ? 'selected' : ''}>5</option>
                        </select>
                    </div>
                    <div id="eixosInputsContainer" class="eixos-inputs"></div>
                </div>
            `;
            setTimeout(() => {
                const selectNumEixos = grupo.querySelector('#numEixos');
                const containerInputs = grupo.querySelector('#eixosInputsContainer');
                const gerarInputs = (quantidade) => {
                    containerInputs.innerHTML = '';
                    for (let i = 0; i < quantidade; i++) {
                        const valorEixo = eixosAtuais[i] || '';
                        containerInputs.innerHTML += `<div class="grupo-form"><label>Pneus no Eixo ${i + 1}</label><input type="number" class="input-eixo" value="${valorEixo}" min="1" required></div>`;
                    }
                };
                selectNumEixos.addEventListener('change', () => gerarInputs(selectNumEixos.value));
                if (ehEdicao) gerarInputs(numEixos);
            }, 0);

        // Habilidade de construir o 'address_search'
        } else if (campo.tipo === 'address_search') {
            grupo.innerHTML = `
                <label for="${campo.nome}">${campo.label}</label>
                <input type="text" id="${campo.nome}" name="${campo.nome}" value="${valor}" autocomplete="off" class="address-input">
                <div class="address-results"></div>
                <input type="hidden" name="latitude" value="${ehEdicao ? (item.latitude || '') : ''}">
                <input type="hidden" name="longitude" value="${ehEdicao ? (item.longitude || '') : ''}">
            `;
            const inputEndereco = grupo.querySelector('.address-input');
            const resultsContainer = grupo.querySelector('.address-results');
            let searchTimeout;
            inputEndereco.addEventListener('input', () => {
                clearTimeout(searchTimeout);
                const query = inputEndereco.value;
                if (query.length < 3) { resultsContainer.innerHTML = ''; return; }
                searchTimeout = setTimeout(async () => {
                    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`);
                    const results = await response.json();
                    resultsContainer.innerHTML = '';
                    results.slice(0, 5).forEach(result => {
                        const li = document.createElement('li');
                        li.textContent = result.display_name;
                        li.onclick = () => {
                            inputEndereco.value = result.display_name;
                            grupo.querySelector('input[name="latitude"]').value = result.lat;
                            grupo.querySelector('input[name="longitude"]').value = result.lon;
                            resultsContainer.innerHTML = '';
                        };
                        resultsContainer.appendChild(li);
                    });
                }, 500);
            });

        // Habilidade padrão para 'text', 'number', 'date', etc.
        } else if (campo.tipo === 'info_display') {

            grupo.innerHTML = `<div id="${campo.nome}" class="info-display"></div>`;

        } else {
            const inputModeAttr = campo.inputmode ? `inputmode="${campo.inputmode}"` : '';
            const maskAttr = campo['data-mask'] ? `data-mask="${campo['data-mask']}"` : '';
            grupo.innerHTML = `
            <label for="${campo.nome}">${campo.label}</label>
            <input type="${campo.tipo}" id="${campo.nome}" name="${campo.nome}" value="${valor}" ${inputModeAttr} ${maskAttr} required>
            `;
        }
        
        camposFormulario.appendChild(grupo);
    }
    if (tipo === 'viagem' && ehEdicao && item.status === 'Em Trânsito') {
        const motoristaSelect = document.getElementById('motorista_id');
        const veiculoSelect = document.getElementById('veiculo_id');
        if (motoristaSelect) motoristaSelect.disabled = true;
        if (veiculoSelect) veiculoSelect.disabled = true;
    } else {
        // Garante que os campos não fiquem travados em outros formulários
        const motoristaSelect = document.getElementById('motorista_id');
        const veiculoSelect = document.getElementById('veiculo_id');
        if (motoristaSelect) motoristaSelect.disabled = false;
        if (veiculoSelect) veiculoSelect.disabled = false;
    }
    fundoModal.style.display = 'flex';
}

function formatarDecimal(valor, casasDecimais) {
    // 1. Pega só os números que o usuário digitou
    let digitsOnly = valor.replace(/\D/g, '');
    if (!digitsOnly) return '';

    // 2. Remove zeros à esquerda para não bugar (ex: 005 vira 5)
    digitsOnly = String(parseInt(digitsOnly, 10));

    // 3. Lógica inteligente para posicionar a vírgula
    if (digitsOnly.length <= casasDecimais) {
        // Se temos menos dígitos que as casas decimais, preenche com zeros
        // Ex: 3 -> 0,03 | 34 -> 0,34
        const padded = digitsOnly.padStart(casasDecimais, '0');
        return `0,${padded}`;
    } else {
        // Se temos mais dígitos, a vírgula "flutua" para a esquerda
        // Ex: 345 -> 3,45 | 3456 -> 34,56
        const splitPoint = digitsOnly.length - casasDecimais;
        const integerPart = digitsOnly.slice(0, splitPoint);
        const fractionalPart = digitsOnly.slice(splitPoint);
        return `${integerPart},${fractionalPart}`;
    }
}

// Adicione este 'ouvinte' no seu 'DOMContentLoaded'
camposFormulario.addEventListener('input', (event) => {
    const el = event.target;
    
    // Age apenas nos campos que a gente marcou com 'data-mask'
    if (el.dataset.mask === 'decimal_2') {
        el.value = formatarDecimal(el.value, 2);
    }
    if (el.dataset.mask === 'decimal_3') {
        el.value = formatarDecimal(el.value, 3);
    }
});

    function fecharModal() {
        fundoModal.style.display = 'none';
    }

    // Eventos para abrir e fechar o modal (continua quase igual)
    // Pega TODAS as listas de menu dropdown, não só a primeira
        const todasAsListasDropdown = document.querySelectorAll('.listaDropdown');

    // Adiciona um 'ouvinte' para CADA uma delas
todasAsListasDropdown.forEach(lista => {
    lista.addEventListener('click', (event) => {
        // Se o clique não foi num link <a>, ignora
        if (event.target.tagName !== 'A') return;
        
        // Impede o link de tentar navegar para '#' (que faz a página pular)
        event.preventDefault();

        const textoLink = event.target.textContent;

        // Tenta extrair o 'tipo' do texto do link (ex: "Adicionar Veiculo" -> "Veiculo")
        const tipoMatch = textoLink.match(/Adicionar (\w+)/i);

        // SE NÃO FOR UM LINK DE "Adicionar...", a gente simplesmente para. Sem erro!
        if (!tipoMatch) {
            console.log(`Link clicado ("${textoLink}") não é uma ação de cadastro. Ignorando.`);
            fecharTodosOsMenus();
            return;
        }

        // Se achou, pega o tipo, abre o modal e fecha o menu.
        const tipo = tipoMatch[1].toLowerCase();
        abrirModal(tipo);
        fecharTodosOsMenus();
    });
});
    botaoFecharModal.addEventListener('click', fecharModal);
    fundoModal.addEventListener('click', (event) => {
        if (event.target === fundoModal) fecharModal();
    });

    // O 'submit' do formulário ficou MAIS INTELIGENTE!
    formModal.addEventListener('submit', async (event) => {
    event.preventDefault();

    try {
        const tipo = formModal.dataset.tipo;
        const id = formModal.dataset.id;
        const ehEdicao = id !== '';
        const formData = new FormData(formModal);
        const dados = Object.fromEntries(formData.entries());

        // =================================================================
        // LÓGICAS DE PRÉ-PROCESSAMENTO (O "PREPARO" ANTES DO ATAQUE)
        // =================================================================
        if (formModal.dataset.contextoViagemId) {
        dados.viagem_id = formModal.dataset.contextoViagemId;
        }
        // 1. Se estamos salvando uma DESPESA, pega o ID da viagem do "bolso secreto"
        if (tipo === 'despesa' && formModal.dataset.contextoViagemId) {
            dados.viagem_id = formModal.dataset.contextoViagemId;
        }

        // 2. Se for VIAGEM com peso zero, define a carga como "Vazia"
        if (tipo === 'viagem' && (!dados.peso_carga_kg || Number(dados.peso_carga_kg) === 0)) {
            dados.carga = 'Carga Vazia / Retorno';
        }

        // 3. O "Conversor de Calibre" (vírgula para ponto)
        ['litros', 'valor_por_litro', 'valor_frete', 'custo_pedagios', 'valor', 'valor_compra'].forEach(key => {
            if (dados[key]) dados[key] = dados[key].toString().replace(',', '.');
        });

        // 4. Formatação do layout de pneus
        if (tipo === 'veiculo' && dados.layout_pneus) {
            dados.layout_pneus = dados.layout_pneus.trim().replace(/\s+/g, ' ').replace(/ /g, 'x');
        }

        // =================================================================
        // LÓGICA PRINCIPAL (O "ATAQUE")
        // =================================================================

        // Se for CRIAR uma VIAGEM, a gente intercepta para mostrar o "Briefing da Rota"
        if (tipo === 'viagem' && !ehEdicao) {
            const origemId = dados.origem_id;
            const destinoId = dados.destino_id;
            if (!origemId || !destinoId) return alert("Origem e Destino são obrigatórios.");

            const [resOrigem, resDestino] = await Promise.all([
                fetch(`/api/registro/cliente/${origemId}`),
                fetch(`/api/registro/cliente/${destinoId}`)
            ]);
            const origem = await resOrigem.json();
            const destino = await resDestino.json();

            if (!origem.latitude || !destino.latitude) {
               return alert('Locais selecionados não têm coordenadas de mapa cadastradas!');
            }

            const rotaResponse = await fetch(`/api/rota?origemLat=${origem.latitude}&origemLon=${origem.longitude}&destinoLat=${destino.latitude}&destinoLon=${destino.longitude}`);
            rotaAtual = await rotaResponse.json();
            
            viagemParaConfirmar = dados;
            fecharModal();
            abrirModalRota(origem, destino, rotaAtual);
    
            // ======== A NOVA "CALL" PARA A IA PREDITIVA ========
            const veiculoId = dados.veiculo_id;
            const previsaoResponse = await fetch(`/api/analise/previsao_consumo?veiculoId=${veiculoId}&distanciaKm=${rotaAtual.distanciaKm}`);
            const previsao = await previsaoResponse.json();
            // =================================================

            viagemParaConfirmar = dados;
            fecharModal();
            abrirModalRota(origem, destino, rotaAtual, previsao); // Agora a gente manda a previsão junto!
            return;
        }
        

        // Para TODOS OS OUTROS casos (edição de viagem e CRUDs normais)
        const url = ehEdicao ? `/api/registros/${tipo}/${id}` : '/api/registros';
        const method = ehEdicao ? 'PUT' : 'POST';
        const corpoDaRequisicao = ehEdicao ? { dados } : { tipo, dados };
        
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(corpoDaRequisicao)
        });

        if (!response.ok) {
            const erro = await response.json();
            throw new Error(erro.error || 'Falha ao salvar.');
        }

        console.log(`Registro ${ehEdicao ? 'atualizado' : 'salvo'} com sucesso!`);
        fecharModal();
        
        // Lógica final para atualizar a lista certa na tela
        if (tipo === 'despesa') {
            const cardAtivo = document.querySelector(`.item-viagem.ativo`);
            if (cardAtivo) {
                const detalhesDiv = cardAtivo.querySelector('.card-detalhes');
                detalhesDiv.dataset.carregado = 'false';
                cardAtivo.classList.remove('ativo'); // Fecha
                cardAtivo.querySelector('.card-header').click(); // Reabre e força recarregar
            }
        } else if (tipo === 'modelo_pneu') {
            carregarModelosPneu();
        } else if (tipo === 'cliente') {
            carregarClientes();
        } else if (tipo === 'abastecimento') {
            carregarAbastecimentos();
        } else {
            carregarRegistros();
        }

    } catch (error) {
        console.error('Erro ao salvar:', error);
        alert(error.message || 'Ocorreu um erro. Verifique o console.');
    }
});

    // ======== NOVA FUNÇÃO DE CONFIRMAÇÃO INTELIGENTE (USA PROMISE) ========
function mostrarConfirmacao(mensagem) {
    // Cria uma "promessa" de que vai retornar uma resposta (true ou false)
    return new Promise(resolve => {
        const fundoModal = document.getElementById('fundoModalConfirmacao');
        const mensagemEl = document.getElementById('mensagemConfirmacao');
        const botaoConfirmar = document.getElementById('botaoConfirmarAcao');
        const botaoCancelar = document.getElementById('botaoCancelarAcao');

        mensagemEl.textContent = mensagem;
        fundoModal.style.display = 'flex'; // Usamos flex pra centralizar o modal
        fundoModal.querySelector('.modal-confirmacao').style.display = 'block';

        // Criamos funções separadas para os cliques para poder removê-las depois
        const onConfirmar = () => {
            fundoModal.style.display = 'none';
            cleanup();
            resolve(true); // Se clicou em "Sim", a promessa é resolvida como 'true'
        };

        const onCancelar = () => {
            fundoModal.style.display = 'none';
            cleanup();
            resolve(false); // Se clicou em "Cancelar", a promessa é resolvida como 'false'
        };

        // Função para remover os "ouvintes" e evitar bugs de múltiplos cliques
        const cleanup = () => {
            botaoConfirmar.removeEventListener('click', onConfirmar);
            botaoCancelar.removeEventListener('click', onCancelar);
        };
        
        botaoConfirmar.addEventListener('click', onConfirmar);
        botaoCancelar.addEventListener('click', onCancelar);
    });
}

// ======== LÓGICA DE NAVEGAÇÃO ENTRE TELAS ========
const containerPrincipal = document.querySelector('main');
const containerModelosPneu = document.getElementById('modelos-pneu-container');
const linkGerenciarModelos = document.getElementById('linkGerenciarModelos');
const botaoVoltarPrincipal = document.getElementById('botaoVoltarPrincipal');
const botaoNovoModeloPneu = document.getElementById('botaoNovoModeloPneu');

linkGerenciarModelos.addEventListener('click', (event) => {
    event.stopPropagation();
    containerPrincipal.style.display = 'none';
    containerModelosPneu.style.display = 'block';
    carregarModelosPneu(); // Função que vamos criar agora
});

botaoVoltarPrincipal.addEventListener('click', () => {
    containerPrincipal.style.display = 'block';
    containerModelosPneu.style.display = 'none';
});

botaoNovoModeloPneu.addEventListener('click', () => {
    // Reutilizando nossa função de modal!
    abrirModal('modelo_pneu'); 
});

// ======== LÓGICA DA OFICINA VIRTUAL ========
const containerOficina = document.getElementById('oficina-container');
const linkOficina = document.getElementById('linkOficina');
const botaoVoltarDaOficina = document.getElementById('botaoVoltarDaOficina');
const selecaoVeiculoOficina = document.getElementById('selecaoVeiculoOficina');
const layoutVeiculoOficina = document.getElementById('layoutVeiculoOficina');
let contextoMontagem = null; // Guarda { veiculoId, veiculoKmAtual, posicao, slotElemento }

// Lógica para mostrar/esconder a tela da oficina
linkOficina.addEventListener('click', (event) => {
    event.stopPropagation();
    containerPrincipal.style.display = 'none';
    containerModelosPneu.style.display = 'none';
    containerOficina.style.display = 'block';
    carregarVeiculosNaOficina();
});

botaoVoltarDaOficina.addEventListener('click', () => {
    containerPrincipal.style.display = 'block';
    containerOficina.style.display = 'none';
});

// Função para carregar os veículos no dropdown da oficina
async function carregarVeiculosNaOficina() {
    try {
        const response = await fetch('/api/lista/veiculos');
        const veiculos = await response.json();
        
        selecaoVeiculoOficina.innerHTML = '<option value="">-- Escolha um veículo --</option>'; // Limpa e adiciona a opção padrão
        veiculos.forEach(v => {
            const option = document.createElement('option');
            option.value = v.id;
            option.textContent = v.nome; // A API já manda a placa como 'nome'
            selecaoVeiculoOficina.appendChild(option);
        });

    } catch (error) {
        console.error("Erro ao carregar veículos na oficina:", error);
    }
}

const fundoModalDesmontagem = document.getElementById('fundoModalDesmontagem');
const botaoFecharDesmontagem = document.getElementById('botaoFecharDesmontagem');
const formDesmontagem = document.getElementById('formDesmontagem');
const infoPneuDesmontagem = document.getElementById('infoPneuDesmontagem');
let pneuSelecionadoParaDesmontar = null;

function abrirModalDesmontagem(pneu, veiculoKm) {
    pneuSelecionadoParaDesmontar = { ...pneu, veiculoKm };
    const kmRodadosNesteUso = veiculoKm - pneu.km_instalacao;
    infoPneuDesmontagem.innerHTML = `
    <h4>${pneu.marca} ${pneu.modelo}</h4>
    <p>Posição: <strong>${pneu.posicao}</strong> | DOT: <strong>${pneu.dot}</strong></p>
    <p>KM de Instalação: <strong>${pneu.km_instalacao.toLocaleString('pt-BR')}</strong></p>
    <p>KM Atual do Veículo: <strong>${veiculoKm.toLocaleString('pt-BR')}</strong></p>
    <p style="font-size: 1.2em; color: #ff8c00;">KM Rodados neste uso: <strong>${kmRodadosNesteUso.toLocaleString('pt-BR')}</strong></p>
    `;
    fundoModalDesmontagem.style.display = 'flex';
}

function fecharModalDesmontagem() {
    fundoModalDesmontagem.style.display = 'none';
    pneuSelecionadoParaDesmontar = null;
}

botaoFecharDesmontagem.addEventListener('click', fecharModalDesmontagem);

    // =================================================
    // PARTE 3: EXIBIR OS REGISTROS (ATUALIZADA)
    // =================================================
    const containerDeRegistros = document.getElementById('dados-container');

    // A função agora carrega da rota nova e sabe lidar com tipos diferentes!
    async function carregarRegistros(termoBusca = '') {
    try {
        const url = termoBusca ? `/api/registros?busca=${encodeURIComponent(termoBusca)}` : '/api/registros';
        const response = await fetch(url);
        if (!response.ok) throw new Error('Falha na resposta do servidor.');

        const resultado = await response.json();
        const containerDeRegistros = document.getElementById('dados-container');
        containerDeRegistros.innerHTML = '';

        if (!resultado.data || resultado.data.length === 0) {
            containerDeRegistros.innerHTML = '<p>Nenhum registro encontrado.</p>';
            return;
        }
        
        resultado.data.forEach(item => {
    const itemDiv = document.createElement('div');
    itemDiv.className = 'item';
    itemDiv.classList.add(`item-${item.tipo}`);

    // ==========================================================
    // ETAPA 1: PREPARAR TODAS AS PEÇAS PRIMEIRO
    // ==========================================================

    // Peça 1: Os Botões
    let botoesHTML = `
        <button class="botao-editar" data-id="${item.id}" data-tipo="${item.tipo}">✏️</button>
        <button class="botao-deletar" data-id="${item.id}" data-tipo="${item.tipo}">&times;</button>
    `;
    if (item.tipo === 'viagem' && item.status === 'Em Trânsito') {
        botoesHTML += `<button class="botao-finalizar-viagem botao-salvar" data-id="${item.id}">Finalizar</button>`;
    }

    // Peça 2: Os Detalhes
    let detalhesHTML = '';
    if (item.tipo === 'viagem') {
        const partes = item.detalhe ? item.detalhe.split(' | Motorista: ') : ['Status não informado', 'Não definido'];
        detalhesHTML = `
            <div class="detalhe-viagem">
                <span><strong>Status:</strong> ${partes[0]}</span>
                <span><strong>Condutor:</strong> ${partes[1]}</span>
            </div>
        `;
    } else {
        detalhesHTML = `<p>${item.detalhe || ''}</p>`;
    }
    
    // ==========================================================
    // ETAPA 2: MONTAR O ITEM SÓ DEPOIS QUE TODAS AS PEÇAS ESTÃO PRONTAS
    // ==========================================================
    
    if (item.tipo === 'viagem') {
        itemDiv.classList.add('item-viagem');
        const novoTitulo = `Viagem: ${item.origem_nome || '?'} a ${item.destino_nome || '?'}`;

itemDiv.innerHTML = `
    <div class="card-header">
        <div>
            <span class="item-tipo">${nomesAmigaveis[item.tipo]}</span>
            <h2>${novoTitulo}</h2>
            <div class="viagem-resumo-detalhes">
                <span><strong>Veículo:</strong> ${item.veiculo_placa || 'N/A'}</span>
                <span><strong>Peso:</strong> ${item.peso_carga_kg ? item.peso_carga_kg.toLocaleString('pt-BR') + ' kg' : 'N/A'}</span>
            </div>
        </div>
        <div class="item-botoes">${botoesHTML}</div>
    </div>
    <div class="card-detalhes">
        <div class="viagem-grid-detalhes">
            <span><strong>Status:</strong> ${item.status || 'N/A'}</span>
            <span><strong>Condutor:</strong> ${item.detalhe.replace('Motorista: ', '')}</span>
            <span><strong>KM Saída:</strong> ${item.km_inicial ? item.km_inicial.toLocaleString('pt-BR') : 'N/A'}</span>
            <span><strong>Distância:</strong> ${item.distancia_km_estimada ? item.distancia_km_estimada + ' km' : 'N/A'}</span>
            <span><strong>Frete:</strong> R$ ${item.valor_frete ? item.valor_frete.toLocaleString('pt-BR', {minimumFractionDigits: 2}) : 'N/A'}</span>
            <span><strong>Pedágios:</strong> R$ ${item.custo_pedagios ? item.custo_pedagios.toLocaleString('pt-BR', {minimumFractionDigits: 2}) : 'N/A'}</span>
        </div>
    </div>
`;

    } else {
        itemDiv.innerHTML = `
            <div class="item-botoes">${botoesHTML}</div>
            <span class="item-tipo">${nomesAmigaveis[item.tipo] || item.tipo}</span>
            <h2>${item.nome}</h2>
            ${detalhesHTML}
        `;
    }
    
    containerDeRegistros.appendChild(itemDiv);
});
    } catch (error) {
        console.error('Erro ao buscar dados:', error);
        const containerDeRegistros = document.getElementById('dados-container');
        if (containerDeRegistros) containerDeRegistros.innerHTML = '<p>Falha ao carregar os dados.</p>';
    }
}

    async function carregarModelosPneu() {
    try {
        const response = await fetch('/api/modelos_pneu'); // Rota nova que vamos criar!
        const modelos = await response.json();
        
        const containerLista = document.getElementById('lista-modelos-pneu');
        containerLista.innerHTML = ''; // Limpa a lista antiga

        modelos.forEach(item => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'item'; // Reutilizando a classe de estilo que já temos
            itemDiv.innerHTML = `
                <div class="item-botoes">
                    <button class="botao-editar" data-id="${item.id}" data-tipo="modelo_pneu">✏️</button>
                    <button class="botao-deletar" data-id="${item.id}" data-tipo="modelo_pneu">&times;</button>
                </div>
                <h2>${item.marca} ${item.modelo}</h2>
                <p>Vida Útil Esperada: ${item.vida_util_km_fabricante || 'N/A'} km</p>
            `;
            containerLista.appendChild(itemDiv);
        });
    } catch (error) {
        console.error('Erro ao carregar modelos de pneu:', error);
    }
}

    containerDeRegistros.addEventListener('click', async (event) => {
    // 1. A gente "recruta" todos os possíveis alvos do clique primeiro
    const botaoEditar = event.target.closest('.botao-editar');
    const botaoDeletar = event.target.closest('.botao-deletar');
    const botaoFinalizar = event.target.closest('.botao-finalizar-viagem');
    const cardHeaderViagem = event.target.closest('.item-viagem .card-header');

    if (botaoEditar) {
        const id = botaoEditar.dataset.id;
        const tipo = botaoEditar.dataset.tipo;
        try {
            const response = await fetch(`/api/registro/${tipo}/${id}`);
            if (!response.ok) throw new Error('Não foi possível buscar os dados para edição.');
            const itemCompleto = await response.json();
            abrirModal(tipo, itemCompleto);
        } catch (error) {
            console.error("Erro ao preparar edição:", error);
            alert(error.message);
        }
        return; // Ação concluída, para aqui.
    }
    if (botaoDeletar) {
        const id = botaoDeletar.dataset.id;
        const tipo = botaoDeletar.dataset.tipo;
        const nomeAmigavel = nomesAmigaveis[tipo] || 'registro';
        const confirmado = await mostrarConfirmacao(`Tem certeza que quer excluir este ${nomeAmigavel}?`);
        if (confirmado) {
            try {
                const response = await fetch(`/api/registros/${tipo}/${id}`, { method: 'DELETE' });
                if (!response.ok) throw new Error('Falha ao deletar.');
                botaoDeletar.closest('.item').remove();
            } catch (error) {
                console.error('Erro ao deletar:', error);
                alert(error.message);
            }
        }
        return; // Ação concluída, para aqui.
    }
    if (botaoFinalizar) {
        const viagemId = botaoFinalizar.dataset.id;
        abrirModalFinalizar(viagemId);
        return;
    }
    if (cardHeaderViagem) {
        const card = cardHeaderViagem.closest('.item-viagem');
        const detalhesDiv = card.querySelector('.card-detalhes');
        const jaCarregado = detalhesDiv.dataset.carregado === 'true';
        

        card.classList.toggle('ativo');

        if (card.classList.contains('ativo') && !jaCarregado) {
            const viagemId = card.querySelector('.botao-editar').dataset.id;
            detalhesDiv.innerHTML = '<p>Buscando dossiê da missão...</p>';
            detalhesDiv.dataset.carregado = 'true';

            try {
    const response = await fetch(`/api/viagem/${viagemId}/detalhes`);
    const dossie = await response.json();
    detalhesDiv.dataset.carregado = 'true';

    // ==========================================================
    // A NOVA "CALCULADORA DE ELITE" COMEÇA AQUI
    // ==========================================================
    const c = dossie.calculos;
    const eFinalizada = dossie.status === 'Finalizada';
    const statusLabel = eFinalizada ? '' : ' (Parcial)';

    // 1. A gente garante que todos os valores são números antes de formatar
    const valorFrete = Number(dossie.valor_frete) || 0;
    const custoTotal = Number(c.custoTotalViagem) || 0;
    const lucro = Number(c.lucroViagem) || 0;
    const distanciaReal = Number(c.distanciaReal) || 0;
    const consumoReal = Number(c.consumoRealKML) || 0;
    
    // 2. O CÁLCULO CORRETO DO CUSTO POR KM
    const custoPorKm = distanciaReal > 0 ? (custoTotal / distanciaReal) : 0;

    // 3. Formatação "Lendária" com toLocaleString
    const freteFormatado = `R$ ${valorFrete.toLocaleString('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    const custoTotalFormatado = `R$ ${custoTotal.toLocaleString('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    const lucroFormatado = `R$ ${lucro.toLocaleString('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    const distanciaEstimadaFormatada = dossie.distancia_km_estimada ? `${Math.round(dossie.distancia_km_estimada)} km` : 'N/A';
    
    // ==========================================================
    // FIM DA CALCULADORA
    // ==========================================================

    detalhesDiv.innerHTML = `
                    <div class="dossie-grid">
                        <div class="dossie-secao">
                            <h4>🗺️ Rota</h4>
                            <p><strong>Origem:</strong> ${dossie.origem_nome || 'N/A'}</p>
                            <p><strong>Destino:</strong> ${dossie.destino_nome || 'N/A'}</p>
                            <p><strong>Dist. Estimada:</strong> ${distanciaEstimadaFormatada}</p>
                            <p><strong>Dist. Real ${statusLabel}:</strong> ${Math.round(c.distanciaReal || 0)} km</p>
                        </div>
                        <div class="dossie-secao">
                            <h4>💰 Finanças</h4>
                            <p><strong>Custos Totais ${statusLabel}:</strong> ${custoTotalFormatado}</p>
                            <p class="kpi-lucro"><strong>Lucro ${statusLabel}: ${lucroFormatado}</strong></p>
                            <hr style="border-color: #4f4f4f; margin: 10px 0; border-style: solid; border-width: 1px 0 0 0;">
                            <p style="font-size: 12px; color: #ccc;"><strong>Receita (Frete):</strong> ${freteFormatado}</p>
                        </div>
                        <div class="dossie-secao">
                            <h4>⛽ Performance ${statusLabel}</h4>
                            <p><strong>Consumo Real:</strong> ${(c.consumoRealKML || 0).toFixed(2)} km/L</p>
                            <p><strong>Custo por KM:</strong> R$ ${(c.custoPorKm || 0).toFixed(2)}</p>
                        </div>
                    </div>
                `;


            } catch (error) {
                console.error("Erro ao buscar dossiê da viagem:", error);
                detalhesDiv.innerHTML = '<p>Erro ao carregar informações.</p>';
            }
        }
        return;
    }

});

document.getElementById('lista-modelos-pneu').addEventListener('click', async (event) => {
    // A lógica aqui é uma cópia da que já temos, mostrando como nosso sistema é reutilizável!
    const botaoEditar = event.target.closest('.botao-editar');
    const botaoDeletar = event.target.closest('.botao-deletar');

    // Lógica de Edição para Modelos de Pneu
    if (botaoEditar) {
        const id = botaoEditar.dataset.id;
        const tipo = botaoEditar.dataset.tipo; // Será 'modelo_pneu'

        try {
            const response = await fetch(`/api/registro/${tipo}/${id}`);
            if (!response.ok) throw new Error('Não foi possível buscar os dados para edição.');
            const itemCompleto = await response.json();
            abrirModal(tipo, itemCompleto);
        } catch (error) {
            console.error("Erro ao preparar edição:", error);
            alert(error.message);
        }
        return;
    }

    // Lógica de Deleção para Modelos de Pneu
    if (botaoDeletar) {
        const id = botaoDeletar.dataset.id;
        const tipo = botaoDeletar.dataset.tipo; // Será 'modelo_pneu'
        
        const nomeAmigavel = nomesAmigaveis[tipo] || 'registro'; // Pega o nome bonito no dicionário
        const confirmado = await mostrarConfirmacao(`Tem certeza que quer excluir este ${nomeAmigavel}?`);

        //const confirmado = await mostrarConfirmacao(`Tem certeza que quer excluir este ${tipo}?`);
        if (confirmado) {
            try {
                const response = await fetch(`/api/registros/${tipo}/${id}`, { method: 'DELETE' });
                if (!response.ok) throw new Error('Falha ao deletar.');
                botaoDeletar.closest('.item').remove();
            } catch (error) {
                console.error('Erro ao deletar:', error);
                alert(error.message);
            }
        }
    }
});

function calcularCorDegrade(percentual) {
    // Garante que o percentual fique entre 0 e 100
    const p = Math.max(0, Math.min(100, percentual));
    // O 'Hue' no HSL vai de 120 (verde) até 0 (vermelho)
    const hue = (120 * (1 - (p / 100))).toFixed(0);
    return `hsl(${hue}, 80%, 45%)`; // Usamos HSL para um degradê perfeito
}

async function desenharLayoutVeiculo(veiculoId) {
    const containerLayout = document.getElementById('layoutVeiculoOficina');
    if (!veiculoId) {
        containerLayout.innerHTML = '<p>Selecione um veículo para ver o layout dos pneus.</p>';
        return;
    }

    try {
        const response = await fetch(`/api/veiculo/${veiculoId}/detalhes`);
        const detalhes = await response.json();

        containerLayout.innerHTML = '';
        if (!detalhes.layout_pneus) {
            containerLayout.innerHTML = '<p>Este veículo não tem um layout de pneus configurado.</p>';
            return;
        }

        // --- A INTELIGÊNCIA ARTIFICIAL EM AÇÃO ---
        // 1. Identifica os modelos de pneu únicos que estão no veículo
        const modelosIds = [...new Set(detalhes.pneus_montados.map(p => p.modelo_pneu_id))];

        // 2. Busca a "vida útil" (real ou do fabricante) para cada modelo, tudo de uma vez!
        const promessasDeMedia = modelosIds.map(id => fetch(`/api/modelos_pneu/${id}/media_real`).then(res => res.json()));
        const resultadosMedia = await Promise.all(promessasDeMedia);

        // 3. Cria um mapa de acesso rápido com as médias
        const mediasReaisMap = {};
        modelosIds.forEach((id, index) => {
            mediasReaisMap[id] = resultadosMedia[index].vida_util;
        });

        // 4. Cria o mapa de pneus montados (como antes)
        const pneusMapeados = {};
        detalhes.pneus_montados.forEach(pneu => { pneusMapeados[pneu.posicao] = pneu; });
        
        // 5. Desenha o layout usando a média REAL que a gente buscou
        const eixos = detalhes.layout_pneus.split('x');
        eixos.forEach((pneusPorEixo, index) => {
            const eixoDiv = document.createElement('div');
            eixoDiv.className = 'eixo';
            eixoDiv.innerHTML = `<strong>Eixo ${index + 1}</strong>`;

            for (let i = 1; i <= pneusPorEixo; i++) {
                const nomePosicao = `E${index + 1}P${i}`;
                const slotDiv = document.createElement('div');
                slotDiv.dataset.posicao = nomePosicao;

                const pneuMontado = pneusMapeados[nomePosicao];

                if (pneuMontado) {
    // --- LÓGICA DA "HP BAR" (Calcula o desgaste e a cor) ---
    const kmRodadosNesteUso = detalhes.km_atual - pneuMontado.km_instalacao;
    
    // Usando a média real que a gente buscou!
    const vidaUtil = mediasReaisMap[pneuMontado.modelo_pneu_id] || pneuMontado.vida_util_km_fabricante || 50000;
    
    let percentualDesgaste = vidaUtil > 0 ? (kmRodadosNesteUso / vidaUtil) * 100 : 0;

    slotDiv.className = 'slot-pneu slot-ocupado';
    slotDiv.style.backgroundColor = calcularCorDegrade(percentualDesgaste);
    slotDiv.style.borderColor = calcularCorDegrade(percentualDesgaste + 10);
    const eRecapado = pneuMontado.ciclo_vida > 1;
    const tagRecapado = eRecapado ? `<span class="tag-recapado">RECAPADO</span>` : '';


    // --- LÓGICA DO TEXTO (A parte que provavelmente faltou ou estava desatualizada) ---
    slotDiv.innerHTML = `
        <span class="posicao">${nomePosicao}</span>
        ${tagRecapado} 
        <div class="pneu-info">
            <strong>${pneuMontado.marca} ${pneuMontado.modelo}</strong>
            <br>
            <span>${kmRodadosNesteUso.toLocaleString('pt-BR')} km</span>
            <br>
            <small>(${percentualDesgaste.toFixed(1)}% de desgaste)</small>
        </div>
    `;
} else {
                    slotDiv.className = 'slot-pneu slot-vazio';
                    slotDiv.innerHTML = `<span class="posicao">${nomePosicao}</span>`;
                }
                eixoDiv.appendChild(slotDiv);
            }
            containerLayout.appendChild(eixoDiv);
        });

    } catch (error) {
        console.error("Erro ao desenhar layout:", error);
        containerLayout.innerHTML = '<p>Erro ao carregar o layout do veículo.</p>';
    }
}

    selecaoVeiculoOficina.addEventListener('change', () => {
    contextoMontagem = null; // <-- ADICIONE ESTA LINHA PARA LIMPAR A MEMÓRIA
    const veiculoId = selecaoVeiculoOficina.value;
    desenharLayoutVeiculo(veiculoId);
    });

    const fundoModalArsenal = document.getElementById('fundoModalArsenal');
const botaoFecharArsenal = document.getElementById('botaoFecharArsenal');
const listaPneusEstoque = document.getElementById('listaPneusEstoque');

// Função para ABRIR o modal do arsenal
async function abrirModalArsenal() {
    listaPneusEstoque.innerHTML = '<p>Carregando pneus do estoque...</p>';
    fundoModalArsenal.style.display = 'flex';

    try {
        const response = await fetch('/api/pneus/estoque');
        const pneus = await response.json();

        listaPneusEstoque.innerHTML = ''; // Limpa o container
        if (pneus.length === 0) {
            listaPneusEstoque.innerHTML = '<p>Nenhum pneu em estoque.</p>';
            return;
        }

        pneus.forEach(pneu => {
            const pneuDiv = document.createElement('div');
            pneuDiv.className = 'item-arsenal';
            // Guardamos os dados importantes no próprio elemento
            pneuDiv.dataset.pneuId = pneu.id; 
            pneuDiv.innerHTML = `
                <h4>${pneu.marca} ${pneu.modelo}</h4>
                <p>DOT: ${pneu.dot} | Valor: R$ ${pneu.valor_compra}</p>
            `;
            listaPneusEstoque.appendChild(pneuDiv);
        });

    } catch (error) {
        console.error("Erro ao carregar pneus do estoque:", error);
        listaPneusEstoque.innerHTML = '<p>Erro ao carregar pneus.</p>';
    }
}

// Função para FECHAR o modal do arsenal
function fecharModalArsenal() {
    fundoModalArsenal.style.display = 'none';
}

// Evento para ABRIR o modal quando um slot vazio é clicado
layoutVeiculoOficina.addEventListener('click', (event) => {
    // Primeiro, a gente verifica qual tipo de slot foi clicado
    const slotVazio = event.target.closest('.slot-vazio');
    const slotOcupado = event.target.closest('.slot-ocupado');

    // TÁTICA 1: Se clicou num slot VAZIO para montar um pneu...
    if (slotVazio) {
        // Validação para garantir que temos um veículo selecionado
        if (!selecaoVeiculoOficina.value) {
            alert("Primeiro, selecione um veículo!");
            return;
        }

        contextoMontagem = {
            veiculoId: selecaoVeiculoOficina.value,
            posicao: slotVazio.dataset.posicao
        };
        abrirModalArsenal();
        return; // Para a execução aqui
    }

    // TÁTICA 2: Se clicou num slot OCUPADO para desmontar...
    if (slotOcupado) {
        const posicao = slotOcupado.dataset.posicao;
        const veiculoId = selecaoVeiculoOficina.value;

        // Validação para garantir que temos um veículo selecionado
        if (!veiculoId) return; 

        // Busca os dados mais recentes do veículo e seus pneus
        fetch(`/api/veiculo/${veiculoId}/detalhes`)
            .then(res => res.json())
            .then(detalhes => {
                const pneu = detalhes.pneus_montados.find(p => p.posicao === posicao);
                if (pneu) {
                    abrirModalDesmontagem(pneu, detalhes.km_atual);
                }
            })
            .catch(err => {
                console.error("Erro ao buscar detalhes do pneu para desmontagem:", err);
                alert("Não foi possível carregar os dados do pneu.");
            });
        return; // Para a execução aqui
    }
});

// Eventos para FECHAR o modal
botaoFecharArsenal.addEventListener('click', fecharModalArsenal);
fundoModalArsenal.addEventListener('click', (event) => {
    if (event.target === fundoModalArsenal) {
        fecharModalArsenal();
    }
});

// ======== LÓGICA DE CLIQUE NO ARSENAL PARA MONTAR O PNEU ========
listaPneusEstoque.addEventListener('click', async (event) => {
    const pneuClicado = event.target.closest('.item-arsenal');
    if (!pneuClicado) return;

    const pneuId = pneuClicado.dataset.pneuId;
    const pneuNome = pneuClicado.querySelector('h4').textContent;
    
    // ======== MUDANÇA 1: FECHANDO O ARSENAL PRIMEIRO ========
    // A gente fecha o modal do Arsenal ANTES de mostrar a confirmação.
    // Isso evita aquele conflito visual com um modal por cima do outro.
    fecharModalArsenal();

    const confirmado = await mostrarConfirmacao(
        `Montar o pneu ${pneuNome} na posição ${contextoMontagem ? contextoMontagem.posicao : ''}?`
    );

    if (confirmado) {
        // ======== MUDANÇA 2 (PRINCIPAL): A TRAVA DE SEGURANÇA ========
        // Esta é a verificação crucial. Ela garante que temos um alvo válido.
        if (!contextoMontagem || !contextoMontagem.veiculoId) {
            alert("Erro tático: Veículo não selecionado. Por favor, selecione um veículo na oficina antes de montar um pneu.");
            return; // Aborta a missão se não tiver um veículo selecionado
        }
        // ======== FIM DA TRAVA DE SEGURANÇA ========

        try {
            // O resto do código continua como estava...
            const veiculoResponse = await fetch(`/api/veiculo/${contextoMontagem.veiculoId}/detalhes`);
            const detalhesVeiculo = await veiculoResponse.json();

            const corpoDaRequisicao = {
                pneuId: pneuId,
                veiculoId: contextoMontagem.veiculoId,
                posicao: contextoMontagem.posicao,
                kmAtualVeiculo: detalhesVeiculo.km_atual
            };
            
            const montarResponse = await fetch('/api/pneu/montar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(corpoDaRequisicao)
            });

            if (!montarResponse.ok) {
                const erro = await montarResponse.json();
                throw new Error(erro.error || 'Falha ao montar pneu.');
            }

            // Se deu tudo certo, redesenha o mapa e limpa a memória
            desenharLayoutVeiculo(contextoMontagem.veiculoId);
            contextoMontagem = null;

        } catch(error) {
            console.error("Erro na operação de montagem:", error);
            alert(error.message);
        }
    }
});

const campoBusca = document.getElementById('campoBusca');
campoBusca.addEventListener('input', () => {
    // Limpa o timer antigo toda vez que uma tecla é pressionada
    clearTimeout(debounceTimer);

    // Cria um novo timer
    debounceTimer = setTimeout(() => {
        const termoBusca = campoBusca.value.trim();
        carregarRegistros(termoBusca); // Chama a busca depois de 300ms
    }, 300);
});

formDesmontagem.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!pneuSelecionadoParaDesmontar) return;

    const motivo = document.getElementById('motivoDesmontagem').value;
    const corpoDaRequisicao = {
        pneuId: pneuSelecionadoParaDesmontar.id,
        motivo: motivo,
        kmAtualVeiculo: pneuSelecionadoParaDesmontar.veiculoKm
    };

    try {
        const response = await fetch('/api/pneu/desmontar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(corpoDaRequisicao)
        });

        if (!response.ok) {
            const erro = await response.json();
            throw new Error(erro.error || 'Falha ao desmontar pneu.');
        }

        fecharModalDesmontagem();
        desenharLayoutVeiculo(selecaoVeiculoOficina.value); // Redesenha o mapa!
        
    } catch (error) {
        console.error("Erro na operação de desmontagem:", error);
        alert(error.message);
    }
});

document.getElementById('motivoDesmontagem').addEventListener('change', function() {
    const custoContainer = document.getElementById('custoRecapeContainer');
    custoContainer.style.display = this.value === 'recape' ? 'block' : 'none';
});

// ======== LÓGICA DO QUARTEL-GENERAL DE PNEUS ========
const containerQG = document.getElementById('pneus-container');
const linkGerenciarPneus = document.getElementById('linkGerenciarPneus');
const botaoVoltarDoQG = document.getElementById('botaoVoltarDoQG');

// Navegação para a nova tela
linkGerenciarPneus.addEventListener('click', (event) => {
    event.stopPropagation();
    containerPrincipal.style.display = 'none';
    containerModelosPneu.style.display = 'none';
    containerOficina.style.display = 'none';
    containerQG.style.display = 'block';
    carregarGerenciamentoPneus();
});

botaoVoltarDoQG.addEventListener('click', () => {
    containerPrincipal.style.display = 'block';
    containerQG.style.display = 'none';
});

// Função principal que carrega todas as listas
const desenharLista = (containerId, lista, acao = '') => {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    if(!lista || lista.length === 0) {
        container.innerHTML = '<p style="font-size: 14px; color: #888;">Nenhum pneu aqui.</p>';
        return;
    }

    lista.forEach(pneu => {
        let botaoAcao = '';
        if (acao === 'finalizar_recape') {
            botaoAcao = `<button class="botao-salvar botao-acao-qg" data-pneu-id="${pneu.id}">Finalizar Recape</button>`;
        }

        let detalhesHTML = `<strong>${pneu.marca} ${pneu.modelo}</strong> (DOT: ${pneu.dot})`;

        if (containerId === 'lista-pneus-em-uso-qg') {
            detalhesHTML += `
                <div class="detalhe-item-qg">
                    → Montado em: <strong>${pneu.veiculo_placa}</strong> (Pos: ${pneu.posicao})
                    <br>
                    → Rodou: <strong>${pneu.km_rodados_neste_uso.toLocaleString('pt-BR')} km</strong>
                </div>
            `;
        }
        
        container.innerHTML += `
            <div class="item-qg" data-pneu-id="${pneu.id}">
                ${detalhesHTML}
                ${botaoAcao}
            </div>
        `;
    });
};

async function carregarGerenciamentoPneus() {
    const status = ['estoque', 'em_uso', 'reformando'];
    try {
        const promessas = status.map(s => fetch(`/api/pneus/status/${s}`).then(res => res.json()));
        const [estoque, emUso, reformando] = await Promise.all(promessas);

        desenharLista('lista-pneus-estoque-qg', estoque);
        desenharLista('lista-pneus-em-uso-qg', emUso);
        desenharLista('lista-pneus-reformando-qg', reformando, 'finalizar_recape');
    } catch (error) {
        console.error("Erro ao carregar gerenciamento de pneus:", error);
    }
}

// "Ouvinte" de cliques para as ações dentro do QG
containerQG.addEventListener('click', async (event) => {
    if (event.target.textContent === 'Finalizar Recape') {
        const pneuId = event.target.dataset.pneuId;
        
        const response = await fetch('/api/pneu/finalizar_recape', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pneuId })
        });

        if (response.ok) {
            carregarGerenciamentoPneus(); // Atualiza as listas
        } else {
            alert('Falha ao finalizar recape.');
        }
    }
});

// ======== LÓGICA DO PILOTO AUTOMÁTICO DE KM INICIAL ========
camposFormulario.addEventListener('change', async (event) => {
    // HABILIDADE 1: Piloto Automático de KM (para formulário de VIAGEM)
    if (event.target.id === 'veiculo_id' && formModal.dataset.tipo === 'viagem') {
        const veiculoId = event.target.value;
        const campoKmInicial = document.getElementById('km_inicial');
        if (!veiculoId) {
            if (campoKmInicial) campoKmInicial.value = '';
            return;
        }
        try {
            const response = await fetch(`/api/registro/veiculo/${veiculoId}`);
            const veiculo = await response.json();
            if (campoKmInicial) campoKmInicial.value = veiculo.km_atual;
        } catch (error) {
            console.error("Erro ao buscar KM do veículo:", error);
        }
    }

    // HABILIDADE 2: O Espião de Viagem Ativa (para formulário de ABASTECIMENTO)
    if (event.target.id === 'veiculo_id' && formModal.dataset.tipo === 'abastecimento') {
        const veiculoId = event.target.value;
        const infoDisplay = document.getElementById('info_viagem_ativa');
        const form = event.target.closest('form');
        
        // Limpa a memória antiga
        delete form.dataset.contextoViagemId;
        if (infoDisplay) infoDisplay.innerHTML = '';

        if (!veiculoId) return;

        // Chama a rota espiã
        const response = await fetch(`/api/veiculo/${veiculoId}/viagem_ativa`);
        const viagem = await response.json();
        
        if (viagem) {
            if (infoDisplay) infoDisplay.innerHTML = `🧠 **Inteligência Ativada:** Custo será lançado na Viagem #${viagem.id}.`;
            // Guarda o ID da viagem no 'post-it' (dataset)
            form.dataset.contextoViagemId = viagem.id;
        }
    }
});

// ======== LÓGICA DE GERENCIAMENTO DE CLIENTES ========
const containerClientes = document.getElementById('clientes-container');
const linkGerenciarClientes = document.getElementById('linkGerenciarClientes');
const botaoVoltarDosClientes = document.getElementById('botaoVoltarDosClientes');
const botaoNovoCliente = document.getElementById('botaoNovoCliente');

linkGerenciarClientes.addEventListener('click', (event) => {
    event.stopPropagation();
    // Esconde todos os outros containers principais
    document.querySelectorAll('main, .container-principal').forEach(c => c.style.display = 'none');
    containerClientes.style.display = 'block';
    carregarClientes();
});

botaoVoltarDosClientes.addEventListener('click', () => {
    containerPrincipal.style.display = 'block';
    containerClientes.style.display = 'none';
});

botaoNovoCliente.addEventListener('click', () => abrirModal('cliente'));

async function carregarClientes() {
    try {
        // Rota nova que vamos criar no backend
        const response = await fetch('/api/clientes');
        const clientes = await response.json();
        
        const containerLista = document.getElementById('lista-clientes');
        containerLista.innerHTML = '';
        let tagHTML = '';
        
        if (clientes.length === 0) {
            containerLista.innerHTML = '<p>Nenhum cliente cadastrado.</p>';
            return;
        }

        clientes.forEach(cliente => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'item'; // Reutilizando nosso estilo padrão
            let tagHTML = '';
            if (cliente.tipo_local) {
            const tipoClasse = cliente.tipo_local.toLowerCase(); // Ex: 'embarque'
            tagHTML = `<span class="tag-local ${tipoClasse}">${cliente.tipo_local}</span>`;
            }
            itemDiv.innerHTML = `
                <div class="item-botoes">
                <button class="botao-editar" data-id="${cliente.id}" data-tipo="cliente">✏️</button>
                <button class="botao-deletar" data-id="${cliente.id}" data-tipo="cliente">&times;</button>
                </div>
                <h2>${cliente.nome} ${tagHTML}</h2>
                <p>${cliente.endereco || 'Endereço não informado'}</p>
                <small style="color: #ccc;">Tel: ${cliente.telefone || 'N/A'}</small>
            `;
            containerLista.appendChild(itemDiv);
        });
    } catch (error) {
        console.error('Erro ao carregar clientes:', error);
    }
}

document.getElementById('lista-clientes').addEventListener('click', async (event) => {
    // A lógica aqui é uma cópia da que já temos, mostrando como nosso sistema é reutilizável!
    const botaoEditar = event.target.closest('.botao-editar');
    const botaoDeletar = event.target.closest('.botao-deletar');

    if (botaoEditar) {
        const id = botaoEditar.dataset.id;
        const tipo = botaoEditar.dataset.tipo;

        try {
            const response = await fetch(`/api/registro/${tipo}/${id}`);
            if (!response.ok) throw new Error('Não foi possível buscar os dados para edição.');
            const itemCompleto = await response.json();
            abrirModal(tipo, itemCompleto);
        } catch (error) {
            console.error("Erro ao preparar edição:", error);
            alert(error.message);
        }
        return;
    }

    if (botaoDeletar) {
        const id = botaoDeletar.dataset.id;
        const tipo = botaoDeletar.dataset.tipo;
        const nomeAmigavel = nomesAmigaveis[tipo] || 'registro';

        const confirmado = await mostrarConfirmacao(`Tem certeza que quer excluir este ${nomeAmigavel}?`);
        if (confirmado) {
            try {
                const response = await fetch(`/api/registros/${tipo}/${id}`, { method: 'DELETE' });
                if (!response.ok) throw new Error('Falha ao deletar.');
                // Atualiza a lista de clientes depois de deletar
                carregarClientes(); 
            } catch (error) {
                console.error('Erro ao deletar:', error);
                alert(error.message);
            }
        }
    }
});

// ======== LÓGICA PARA FINALIZAR VIAGEM ========

// 1. PRIMEIRO, a gente declara nossas 'tropas' (as variáveis)
const fundoModalFinalizar = document.getElementById('fundoModalFinalizarViagem');
const formFinalizarViagem = document.getElementById('formFinalizarViagem');
const botaoFecharFinalizar = document.getElementById('botaoFecharFinalizar');

// 2. DEPOIS, a gente define as 'habilidades' (as funções)
function abrirModalFinalizar(viagemId) {
    formFinalizarViagem.querySelector('input[name="viagemId"]').value = viagemId;
    fundoModalFinalizar.style.display = 'flex';
}

function fecharModalFinalizar() {
    fundoModalFinalizar.style.display = 'none';
    formFinalizarViagem.reset(); // Limpa o formulário
}

// 3. POR ÚLTIMO, a gente atribui as 'missões' (os event listeners)
botaoFecharFinalizar.addEventListener('click', fecharModalFinalizar);

// 'Ouvinte' para o botão de 'Finalizar Viagem' na lista principal
// Usamos o containerDeRegistros que já existe
containerDeRegistros.addEventListener('click', (event) => {
    if (event.target.classList.contains('botao-finalizar-viagem')) {
        const viagemId = event.target.dataset.id;
        abrirModalFinalizar(viagemId);
    }
});

// 'Ouvinte' para o formulário de finalização
formFinalizarViagem.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(formFinalizarViagem);
    const dados = Object.fromEntries(formData.entries());
    
    try {
        const response = await fetch(`/api/viagem/${dados.viagemId}/finalizar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dados)
        });
        if (!response.ok) {
            const erro = await response.json();
            throw new Error(erro.error || "Falha ao finalizar viagem.");
        }
        
        fecharModalFinalizar();
        carregarRegistros(); // Atualiza a lista principal!
    } catch(error) {
        alert(error.message);
    }
});

// ======== LÓGICA DO "GPS TÁTICO" E BRIEFING DE ROTA ========
const fundoModalRota = document.getElementById('fundoModalRota');
const botaoFecharRota = document.getElementById('botaoFecharRota');
const botaoCancelarRota = document.getElementById('botaoCancelarRota');
const botaoConfirmarRota = document.getElementById('botaoConfirmarRota');
const mapaRotaContainer = document.getElementById('mapaRota');
const infoRota = document.getElementById('infoRota');
let mapaRota = null; // Guarda a instância do mapa
let rotaAtual = null; // Guarda os dados da rota calculada


function abrirModalRota(origem, destino, rota, previsao) {
    fundoModalRota.style.display = 'flex';
    
    // Monta o novo HUD de informações com a previsão
    let infoHTML = `Distância: <strong>${rota.distanciaKm} km</strong>`;
    if (previsao && previsao.litrosEstimados > 0) {
        const custoFormatado = previsao.custoEstimado.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        infoHTML += ` | Combustível Est.: <strong>${previsao.litrosEstimados.toFixed(2).replace('.',',')} L</strong>`;
        infoHTML += ` | Custo Est.: <strong>R$ ${custoFormatado}</strong>`;
    } else if (previsao) {
        // Se a previsão veio, mas sem dados, a gente avisa
        infoHTML += ` | <span style="color: #e74c3c; font-size: 14px;">Dados de consumo insuficientes para previsão.</span>`;
    }
    infoRota.innerHTML = infoHTML;

    // Lógica para desenhar o mapa no container
    setTimeout(() => {
        // Se o mapa nunca foi criado, cria ele
        if (!mapaRota) {
            mapaRota = L.map(mapaRotaContainer).setView([origem.latitude, origem.longitude], 13);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; OpenStreetMap' // Requerido pelo OpenStreetMap
            }).addTo(mapaRota);
        }

        // Limpa qualquer rota ou marcador antigo do mapa para a nova consulta
        mapaRota.eachLayer(layer => {
            if (layer instanceof L.Marker || layer instanceof L.GeoJSON) {
                mapaRota.removeLayer(layer);
            }
        });
        
        // Desenha a nova rota na cor laranja
        const rotaLayer = L.geoJSON(rota.geometria, {
            style: { color: '#ff8c00', weight: 5, opacity: 0.8 }
        }).addTo(mapaRota);
        
        // Adiciona os marcadores de início e fim
        L.marker([origem.latitude, origem.longitude]).addTo(mapaRota).bindPopup(`<b>Origem:</b> ${origem.nome}`);
        L.marker([destino.latitude, destino.longitude]).addTo(mapaRota).bindPopup(`<b>Destino:</b> ${destino.nome}`);
        
        // Ajusta o zoom para mostrar a rota inteira na tela
        mapaRota.fitBounds(rotaLayer.getBounds().pad(0.1));
    }, 150); // Um pequeno delay para garantir que o modal está visível antes de renderizar o mapa
}

function fecharModalRota() {
    fundoModalRota.style.display = 'none';
}

botaoFecharRota.addEventListener('click', fecharModalRota);
botaoCancelarRota.addEventListener('click', fecharModalRota);

// Ação final: confirmar a rota e usar os dados
botaoConfirmarRota.addEventListener('click', async () => {
    if (!viagemParaConfirmar || !rotaAtual) return;

    // Adiciona a distância calculada aos dados que vamos salvar
    viagemParaConfirmar.distancia_km_estimada = rotaAtual.distanciaKm;

    try {
        const response = await fetch('/api/registros', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tipo: 'viagem', dados: viagemParaConfirmar })
        });

        if (!response.ok) {
            const erro = await response.json();
            throw new Error(erro.error || 'Falha ao salvar a viagem.');
        }

        // Se deu tudo certo...
        fecharModalRota();
        carregarRegistros(); // Atualiza a lista principal!
        viagemParaConfirmar = null; // Limpa a memória
        rotaAtual = null; // Limpa a memória

    } catch (error) {
        console.error("Erro ao confirmar e salvar viagem:", error);
        alert(error.message);
    }
});

// ======== LÓGICA DE GERENCIAMENTO DE ABASTECIMENTOS ========
const containerAbastecimento = document.getElementById('abastecimento-container');
const linkAbastecimento = document.getElementById('linkAbastecimento');
const botaoVoltarDoAbastecimento = document.getElementById('botaoVoltarDoAbastecimento');
const botaoNovoAbastecimento = document.getElementById('botaoNovoAbastecimento');

// Navegação para a nova tela
linkAbastecimento.addEventListener('click', (event) => {
    event.stopPropagation();
    // Esconde todos os outros containers principais
    document.querySelectorAll('main, .container-principal, #oficina-container, #pneus-container, #clientes-container, #modelos-pneu-container').forEach(c => c.style.display = 'none');
    containerAbastecimento.style.display = 'block';
    carregarAbastecimentos();
});

botaoVoltarDoAbastecimento.addEventListener('click', () => {
    containerPrincipal.style.display = 'block';
    containerAbastecimento.style.display = 'none';
});

botaoNovoAbastecimento.addEventListener('click', () => abrirModal('abastecimento'));

// Função para carregar e mostrar a lista de abastecimentos
async function carregarAbastecimentos() {
    try {
        const response = await fetch('/api/abastecimentos'); // Rota nova!
        const abastecimentos = await response.json();
        
        const containerLista = document.getElementById('lista-abastecimentos');
        containerLista.innerHTML = '';

        abastecimentos.forEach(item => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'item';
            const custoTotal = (item.litros * item.valor_por_litro).toFixed(2);
            itemDiv.innerHTML = `
                <div class="item-botoes">
                    <button class="botao-editar" data-id="${item.id}" data-tipo="abastecimento">✏️</button>
                    <button class="botao-deletar" data-id="${item.id}" data-tipo="abastecimento">&times;</button>
                </div>
                <h2>Veículo: ${item.veiculo_placa}</h2>
                <p>Data: ${new Date(item.data).toLocaleDateString('pt-BR', {timeZone: 'UTC'})} | ${item.litros} L @ R$ ${item.valor_por_litro}/L</p>
                <p style="font-weight: bold; color: #ff8c00;">Custo Total: R$ ${custoTotal}</p>
                <small style="color: #ccc;">Odômetro: ${item.km_odometro} km</small>
            `;
            containerLista.appendChild(itemDiv);
        });
    } catch (error) {
        console.error('Erro ao carregar abastecimentos:', error);
    }
}

// "Guarda" para os botões de editar/deletar da lista de abastecimentos
document.getElementById('lista-abastecimentos').addEventListener('click', async (event) => {
    // A lógica de editar e deletar aqui é a mesma das outras telas,
    // usando data-id e data-tipo="abastecimento"
});

// ======== LÓGICA DA SALA DE GUERRA V2.0 ========
const containerRelatorioConsumo = document.getElementById('relatorio-consumo-container');
const linkAnaliseConsumo = document.getElementById('linkAnaliseConsumo');
const botaoVoltarDoRelatorio = document.getElementById('botaoVoltarDoRelatorio');
const filtroVeiculoRelatorio = document.getElementById('filtroVeiculoRelatorio');
const botaoFiltrarRelatorio = document.getElementById('botaoFiltrarRelatorio');
const listaRelatorioConsumo = document.getElementById('lista-relatorio-consumo');

// Navegação
linkAnaliseConsumo.addEventListener('click', (event) => {
    event.stopPropagation();
    document.querySelectorAll('main, .container-principal, #oficina-container, #pneus-container, #clientes-container, #modelos-pneu-container, #abastecimento-container').forEach(c => c.style.display = 'none');
    containerRelatorioConsumo.style.display = 'block';
    popularFiltroVeiculosRelatorio();
    carregarRelatorioConsumo();
});
botaoVoltarDoRelatorio.addEventListener('click', () => {
    containerPrincipal.style.display = 'block';
    containerRelatorioConsumo.style.display = 'none';
});

// Ação de filtrar
botaoFiltrarRelatorio.addEventListener('click', () => carregarRelatorioConsumo());

// Popula o dropdown de veículos
async function popularFiltroVeiculosRelatorio() {
    // ... (esta função continua igual à que fizemos antes)
}

// Função principal que busca e desenha os cards de resumo
async function carregarRelatorioConsumo() {
    listaRelatorioConsumo.innerHTML = '<p>Analisando dados...</p>';
    const veiculoId = filtroVeiculoRelatorio.value;
    
    try {
        const url = `/api/analise/resumo_frota?veiculoId=${veiculoId}`;
        const response = await fetch(url);
        const resumos = await response.json();

        if (resumos.length === 0) {
            listaRelatorioConsumo.innerHTML = '<p>Nenhum veículo com dados suficientes para análise.</p>';
            return;
        }

        listaRelatorioConsumo.innerHTML = '';
        resumos.forEach(veiculo => {
            const cardDiv = document.createElement('div');
            cardDiv.className = 'relatorio-card';
            cardDiv.dataset.veiculoId = veiculo.id; // Guarda o ID no card

            const mediaFormatada = veiculo.consumo_medio_geral 
                ? `${veiculo.consumo_medio_geral.toFixed(2)} km/L` 
                : 'Dados Insuficientes';
            
            cardDiv.innerHTML = `
                <div class="card-header">
                    <h3>${veiculo.placa} - ${veiculo.modelo}</h3>
                    <div class="card-resumo">
                        <span><strong>KM Atual:</strong> ${veiculo.km_atual.toLocaleString('pt-BR')}</span>
                        <span><strong>Média Geral:</strong> ${mediaFormatada}</span>
                    </div>
                </div>
                <div class="card-detalhes">
                    <p>Carregando detalhes...</p>
                </div>
            `;
            listaRelatorioConsumo.appendChild(cardDiv);
        });
    } catch (error) {
        console.error("Erro ao carregar resumo da frota:", error);
        listaRelatorioConsumo.innerHTML = '<p>Erro ao carregar relatório.</p>';
    }
}
listaRelatorioConsumo.addEventListener('click', async (event) => {
    // 1. A gente só age se o clique foi no header do card
    const header = event.target.closest('.card-header');
    if (!header) return;

    const card = header.closest('.relatorio-card');
    const detalhesDiv = card.querySelector('.card-detalhes');
    const veiculoId = card.dataset.veiculoId;

    // 2. A gente alterna a classe 'ativo' para o CSS fazer a animação de abrir/fechar
    card.classList.toggle('ativo');

    // 3. JOGADA DE MESTRE (Lazy Loading): A gente só busca os dados se o card ESTÁ ABRINDO
    // e se os dados ainda NÃO FORAM CARREGADOS
    const jaCarregado = detalhesDiv.dataset.carregado === 'true';
    if (card.classList.contains('ativo') && !jaCarregado) {
        try {
            detalhesDiv.innerHTML = '<p>Buscando dossiê completo do veículo...</p>';
            console.log(`--- [IA DOSSIÊ DEBUG] Frontend pedindo dossiê para o veículo ID: ${veiculoId} ---`);
            const response = await fetch(`/api/analise/detalhes_veiculo/${veiculoId}`);
            const detalhes = await response.json();
            console.log("[IA DOSSIÊ DEBUG] Dossiê recebido do backend:", detalhes);
            // Marca que os dados foram carregados para não buscar de novo
            detalhesDiv.dataset.carregado = 'true';

            // 4. "Builda" o HTML do dossiê completo
            let detalhesHTML = '<h4>Análise por Faixa de Peso:</h4>';
            if (detalhes.viagens_por_faixa && detalhes.viagens_por_faixa.length > 0) {
                detalhesHTML += `
                    <table class="tabela-detalhes">
                        <tr><th>Faixa (ton)</th><th>Nº Viagens</th><th>KM Total</th></tr>
                `;
                detalhes.viagens_por_faixa.forEach(faixa => {
                    detalhesHTML += `
                        <tr>
                            <td>${faixa.faixa_tonelada}-${faixa.faixa_tonelada + 1}t</td>
                            <td>${faixa.total_viagens}</td>
                            <td>${faixa.total_km_rodado.toLocaleString('pt-BR')} km</td>
                        </tr>`;
                });
                detalhesHTML += '</table>';
            } else {
                detalhesHTML += '<p>Sem dados de viagens com peso para analisar.</p>';
            }

            detalhesHTML += '<h4>Últimos 5 Abastecimentos:</h4>';
            if (detalhes.ultimos_abastecimentos && detalhes.ultimos_abastecimentos.length > 0) {
                 detalhesHTML += '<ul>';
                 detalhes.ultimos_abastecimentos.forEach(abast => {
                    detalhesHTML += `<li>${new Date(abast.data).toLocaleDateString('pt-BR',{timeZone:'UTC'})}: <strong>${abast.litros}Litros</strong> Valor R$${abast.valor_por_litro}/L (Odômetro: ${abast.km_odometro})</li>`;
                 });
                 detalhesHTML += '</ul>';
            } else {
                detalhesHTML += '<p>Nenhum abastecimento registrado.</p>';
            }

            detalhesDiv.innerHTML = detalhesHTML;
            
        } catch (error) {
            console.error("Erro ao buscar detalhes do veículo:", error);
            detalhesDiv.innerHTML = '<p>Erro ao carregar detalhes.</p>';
        }
    }
});



    // Carrega os registros pela primeira vez
    carregarRegistros();
});