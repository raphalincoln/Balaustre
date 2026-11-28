-- ════════════════════════════════════════════════════════════════
-- Versão 020 — oculta registros duplicados (nada foi excluído)
-- ════════════════════════════════════════════════════════════════

-- Balaústres: mantém a versão mais completa / final / aprovada de cada número.
-- (atualizado_em foi preservado com o gatilho desligado)
--   Luz Suprema Nº 10  #2   ocultos c5250adf, 61e88d97 (6 campos) — mantido b2e3d0c9 (14 campos)
--   Luz Suprema Nº 10  #227 oculto  ae7a40eb               — mantido 24ea11d2 (aprovado)
--   Luz Suprema Nº 10  #229 oculto  d14d1f18 (rascunho)    — mantido 5e702c2e (final)
--   Luz Suprema Nº 10  #235 oculto  6b118f9d (rascunho)    — mantido d213c7aa (final)
alter table balaustres disable trigger trg_balaustres_atualizado;
update balaustres set oculto = true where id in (
  'c5250adf-92f8-4881-bec7-bb0c396269a8','61e88d97-2d46-4cce-a4e5-40ce7380fcf2',
  'ae7a40eb-c053-45b9-8549-b50cb9df4bf1','d14d1f18-7674-4bb8-bd83-bfe5d8a29741',
  '6b118f9d-79f0-42f3-831c-b1b20eceb637');
alter table balaustres enable trigger trg_balaustres_atualizado;

-- Lojas: novo campo "oculta". ADONAI estava cadastrada 3 vezes (dados idênticos);
-- mantida 5c381ada (a única com balaústre).
alter table lojas add column if not exists oculta boolean not null default false;
update lojas set oculta = true where id in
  ('a643b891-2410-4e9e-8c52-a31855b6be7e','a321eee9-b48f-4ab1-a701-5cbf4346864e');

-- Para desfazer: update ... set oculto/oculta = false where id in (...)
