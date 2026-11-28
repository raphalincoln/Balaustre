-- ════════════════════════════════════════════════════════════════
-- Versão 021 — correções de dados
-- ════════════════════════════════════════════════════════════════

-- 1) Nomes das lojas em maiúsculas
update lojas set nome = upper(nome) where nome <> upper(nome);

-- 2) Membros da ADONAI (5c381ada), conforme o balaústre nº 31:
--    criados (Mestre, Ativo, perfil comum, senha aleatória — definir pela tela Membros):
--      Luig (V.M.), Anderson (G.T.I.), Salin (Sec./Orador), Ronald (Hosp./M.Cer.),
--      Vitor (1º Vig.), Rafael (2º Vig.), Avila (Tesoureiro)
--    vinculados (já existiam na Acácia de Pinheiros): Higor Henrique da Costa (1º Diác.),
--      Robson Santos (2º Diác.)
--    (executado via SQL com gen_random_bytes para a senha)

-- 3) Campos duplicados em usuarios: grau/filosofico/status só tinham o valor padrão;
--    os válidos são Grau_Membro/Filosofico_Membro/Status_Membro.
--    Valores antigos preservados em privado.usuarios_backup_019.
alter table public.usuarios drop column grau, drop column filosofico, drop column status;

-- 4) Espaços repetidos em nomes de usuários
update public.usuarios set nome = regexp_replace(trim(nome), '\s{2,}', ' ', 'g')
 where nome <> regexp_replace(trim(nome), '\s{2,}', ' ', 'g');
