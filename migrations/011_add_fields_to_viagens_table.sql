-- Arquivo: migrations/011_add_fields_to_viagens_table.sql

ALTER TABLE viagens ADD COLUMN cliente_id INTEGER REFERENCES clientes(id);
ALTER TABLE viagens ADD COLUMN origem TEXT;
ALTER TABLE viagens ADD COLUMN carga TEXT;
ALTER TABLE viagens ADD COLUMN status TEXT NOT NULL DEFAULT 'Agendada';
