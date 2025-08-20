-- Arquivo: migrations/013_refactor_viagens_origem_destino.sql

-- Adiciona as novas colunas para guardar os IDs
ALTER TABLE viagens ADD COLUMN origem_id INTEGER REFERENCES clientes(id);
ALTER TABLE viagens ADD COLUMN destino_id INTEGER REFERENCES clientes(id);