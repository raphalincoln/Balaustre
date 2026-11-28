-- Símbolo da Albert Pike (loja 19d87578).
-- O símbolo antigo era o da Luz Suprema; foi guardado em privado.logos_backup (nada apagado).
-- Novo símbolo: imagem enviada pelo usuário ("A.R.L.S. ALBERT PIKE Nº 31 — Fundada em 30.09.6020 V.L."),
-- 260x247 JPEG, gravado via API em lojas.logo_b64.
create table if not exists privado.logos_backup (loja_id uuid, nome text, logo_b64 text, motivo text, salvo_em timestamptz default now());
