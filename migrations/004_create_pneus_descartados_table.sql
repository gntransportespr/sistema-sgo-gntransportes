CREATE TABLE IF NOT EXISTS pneus_descartados (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  modelo_pneu_id INTEGER NOT NULL,
  km_rodados_final INTEGER NOT NULL,
  data_descarte TEXT NOT NULL,
  motivo_descarte TEXT,
  
  FOREIGN KEY (modelo_pneu_id) REFERENCES modelos_pneu (id)
);