-- Arquivo: migrations/007_cleanup_pneus_table.sql

-- ATENÇÃO: O SQLite não tem um comando simples 'DROP COLUMN'.
-- O processo é criar uma tabela nova, copiar os dados e renomear.

-- 1. Cria uma nova tabela temporária com a estrutura CORRETA e LIMPA
CREATE TABLE pneus_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    modelo_pneu_id INTEGER REFERENCES modelos_pneu(id),
    dot TEXT,
    data_compra TEXT NOT NULL,
    valor_compra REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'estoque',
    veiculo_id INTEGER REFERENCES veiculos(id) ON DELETE SET NULL,
    posicao TEXT,
    km_rodados INTEGER NOT NULL DEFAULT 0
);

-- 2. Copia os dados importantes da tabela antiga para a nova
-- A gente ignora as colunas 'marca' e 'modelo' que não queremos mais
INSERT INTO pneus_new (id, modelo_pneu_id, dot, data_compra, valor_compra, status, veiculo_id, posicao, km_rodados)
SELECT id, modelo_pneu_id, dot, data_compra, valor_compra, status, veiculo_id, posicao, km_rodados FROM pneus;

-- 3. Apaga a tabela antiga
DROP TABLE pneus;

-- 4. Renomeia a tabela nova para o nome oficial
ALTER TABLE pneus_new RENAME TO pneus;