CREATE TABLE IF NOT EXISTS motoristas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  cnh TEXT
);

-- Tabela 'veiculos'
CREATE TABLE IF NOT EXISTS veiculos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  placa TEXT NOT NULL,
  modelo TEXT,
  km_atual INTEGER DEFAULT 0
);

-- Tabela 'pneus'
CREATE TABLE IF NOT EXISTS pneus (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  marca TEXT NOT NULL,
  modelo TEXT,
  dot TEXT,
  data_compra TEXT NOT NULL,
  valor_compra REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'estoque',
  veiculo_id INTEGER,
  posicao TEXT,
  km_rodados INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (veiculo_id) REFERENCES veiculos (id) ON DELETE SET NULL
);

-- Tabela 'viagens'
CREATE TABLE IF NOT EXISTS viagens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  destino TEXT NOT NULL,
  data TEXT NOT NULL,
  valor_frete REAL NOT NULL DEFAULT 0,
  km_inicial INTEGER NOT NULL,
  km_final INTEGER NOT NULL,
  motorista_id INTEGER,
  veiculo_id INTEGER,
  FOREIGN KEY (motorista_id) REFERENCES motoristas (id),
  FOREIGN KEY (veiculo_id) REFERENCES veiculos (id)
);

-- Tabela 'despesas'
CREATE TABLE IF NOT EXISTS despesas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  descricao TEXT NOT NULL,
  valor REAL NOT NULL,
  data TEXT NOT NULL,
  tipo_despesa TEXT,
  viagem_id INTEGER,
  veiculo_id INTEGER,
  FOREIGN KEY (viagem_id) REFERENCES viagens (id),
  FOREIGN KEY (veiculo_id) REFERENCES veiculos (id)
);