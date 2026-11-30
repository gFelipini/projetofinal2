-- Rode no console SQL do Neon (só precisa uma vez)
CREATE TABLE IF NOT EXISTS produto (
    id_produto   SERIAL PRIMARY KEY,
    descricao    VARCHAR(100) NOT NULL,
    id_categoria INTEGER NOT NULL REFERENCES categoria(id_categoria)
);
