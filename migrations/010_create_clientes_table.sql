-- Arquivo: migrations/010_create_clientes_table.sql

CREATE TABLE IF NOT EXISTS clientes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    telefone TEXT,
    endereco TEXT,
    latitude REAL,
    longitude REAL
);