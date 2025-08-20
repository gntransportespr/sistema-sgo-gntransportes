-- Arquivo: migrations/015_add_tolls_to_viagens.sql

ALTER TABLE viagens ADD COLUMN custo_pedagios REAL DEFAULT 0;
