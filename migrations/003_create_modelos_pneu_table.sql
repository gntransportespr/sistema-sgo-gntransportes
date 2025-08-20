CREATE TABLE IF NOT EXISTS modelos_pneu (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  marca TEXT NOT NULL,
  modelo TEXT NOT NULL,
  vida_util_km_fabricante INTEGER, -- A referência do fabricante (opcional)
  
  -- Garante que não teremos dois modelos com a mesma marca/nome
  UNIQUE(marca, modelo) 
);