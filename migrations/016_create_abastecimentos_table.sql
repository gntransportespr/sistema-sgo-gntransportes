-- Arquivo: migrations/016_create_abastecimentos_table.sql

CREATE TABLE IF NOT EXISTS abastecimentos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  veiculo_id INTEGER NOT NULL,
  data TEXT NOT NULL,
  litros REAL NOT NULL,
  valor_por_litro REAL NOT NULL,
  km_odometro INTEGER NOT NULL,
  
  FOREIGN KEY (veiculo_id) REFERENCES veiculos (id)
);