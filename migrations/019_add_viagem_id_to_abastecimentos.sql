-- Arquivo: migrations/019_add_viagem_id_to_abastecimentos.sql

ALTER TABLE abastecimentos ADD COLUMN viagem_id INTEGER REFERENCES viagens(id);