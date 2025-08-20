-- Arquivo: migrations/014_refactor_viagens_for_lifecycle.sql

-- 1. Renomeia a tabela antiga para um nome temporário
ALTER TABLE viagens RENAME TO viagens_old;

-- 2. Cria a nova tabela de viagens com as regras CORRETAS
--    (km_final e data_chegada não são mais NOT NULL)
CREATE TABLE viagens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    destino TEXT NOT NULL,
    data TEXT NOT NULL,
    valor_frete REAL NOT NULL DEFAULT 0,
    km_inicial INTEGER NOT NULL,
    km_final INTEGER, -- << NÃO É MAIS OBRIGATÓRIO
    motorista_id INTEGER,
    veiculo_id INTEGER,
    origem_id INTEGER REFERENCES clientes(id),
    destino_id INTEGER REFERENCES clientes(id),
    cliente_id INTEGER REFERENCES clientes(id),
    carga TEXT,
    status TEXT NOT NULL DEFAULT 'Agendada',
    data_saida TEXT,
    data_chegada TEXT -- << NÃO É MAIS OBRIGATÓRIO
);

-- 3. Copia os dados da tabela antiga para a nova
INSERT INTO viagens (id, destino, data, valor_frete, km_inicial, motorista_id, veiculo_id, origem_id, destino_id, cliente_id, carga, status)
SELECT id, destino, data, valor_frete, km_inicial, motorista_id, veiculo_id, origem_id, destino_id, cliente_id, carga, status FROM viagens_old;

-- 4. Apaga a tabela antiga
DROP TABLE viagens_old;