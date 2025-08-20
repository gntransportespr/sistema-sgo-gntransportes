-- Arquivo: migrations/005_update_pneus_table_with_model_id.sql

-- Primeiro, adicionamos a nova coluna que vai se conectar à nossa biblioteca
ALTER TABLE pneus ADD COLUMN modelo_pneu_id INTEGER REFERENCES modelos_pneu(id);

-- NOTA: Em um sistema real, aqui a gente faria um script para migrar os dados antigos
-- das colunas 'marca' e 'modelo' para a nova estrutura. Como estamos começando,
-- não precisamos nos preocupar com isso agora. No futuro, removeríamos as colunas antigas.