-- Símbolo da Albert Pike (loja 19d87578).
-- O símbolo antigo era o da Luz Suprema; foi guardado em privado.logos_backup (nada apagado).
-- Novo símbolo: imagem enviada pelo usuário ("A.R.L.S. ALBERT PIKE Nº 31 — Fundada em 30.09.6020 V.L."),
-- 260x247 JPEG, gravado via API em lojas.logo_b64.
create table if not exists privado.logos_backup (loja_id uuid, nome text, logo_b64 text, motivo text, salvo_em timestamptz default now());

-- Cadastro corrigido conforme o símbolo (aprovado pelo usuário):
update lojas set nome = 'ALBERT PIKE', numero = '31', fundacao_vl = '30-09-6020', fundacao_cv = '30-09-2020'
 where id = '19d87578-0da5-43b7-b1d4-338b67206adc';
-- valores anteriores: nome 'ALBERT PIK', numero '35', fundacao_vl '11-09-6017', fundacao_cv '11/09/2017'
