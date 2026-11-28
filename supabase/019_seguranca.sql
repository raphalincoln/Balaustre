-- ════════════════════════════════════════════════════════════════
-- Versão 019 — segurança do banco
--  * senhas com bcrypt (backup em privado.usuarios_backup_019)
--  * login por função; sessão por token no cabeçalho "x-sessao"
--  * regras de acesso (RLS) por perfil e loja
-- O schema "privado" NÃO é exposto pela API do Supabase.
-- ════════════════════════════════════════════════════════════════

create schema if not exists privado;
revoke all on schema privado from public;
grant usage on schema privado to anon, authenticated;

-- ─── Backup antes de criptografar ───────────────────────────────
create table if not exists privado.usuarios_backup_019 as table public.usuarios;
revoke all on privado.usuarios_backup_019 from public, anon, authenticated;

-- ─── Senhas: bcrypt ─────────────────────────────────────────────
create or replace function privado.hash_senha() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.senha is not null and new.senha !~ '^\$2[abxy]\$' then
    new.senha := extensions.crypt(new.senha, extensions.gen_salt('bf', 10));
  end if;
  return new;
end $$;

drop trigger if exists trg_usuarios_hash_senha on public.usuarios;
create trigger trg_usuarios_hash_senha
  before insert or update of senha on public.usuarios
  for each row execute function privado.hash_senha();

update public.usuarios set senha = senha where senha !~ '^\$2[abxy]\$';

-- ─── Sessões ────────────────────────────────────────────────────
create table if not exists privado.sessoes (
  token_hash text primary key,
  usuario_id uuid not null references public.usuarios(id) on delete cascade,
  criado_em  timestamptz not null default now(),
  expira_em  timestamptz not null default now() + interval '12 hours'
);
revoke all on privado.sessoes from public, anon, authenticated;

-- Usuário da sessão atual (lido do cabeçalho x-sessao)
create or replace function privado.usuario_atual() returns uuid
language sql stable security definer set search_path = '' as $$
  select s.usuario_id
  from privado.sessoes s
  where s.token_hash = encode(extensions.digest(
          coalesce(current_setting('request.headers', true)::json ->> 'x-sessao', ''), 'sha256'), 'hex')
    and s.expira_em > now()
$$;

create or replace function privado.perfil_atual() returns text
language sql stable security definer set search_path = '' as $$
  select u.perfil from public.usuarios u where u.id = privado.usuario_atual()
$$;

create or replace function privado.eh_adm_geral() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(privado.perfil_atual() = 'adm_geral', false)
$$;

create or replace function privado.eh_adm() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(privado.perfil_atual() in ('adm_geral','adm_loja'), false)
$$;

-- Lojas do usuário atual (adm geral: todas)
create or replace function privado.minhas_lojas() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select l.id from public.lojas l where privado.eh_adm_geral()
  union
  select ul.loja_id from public.usuario_lojas ul where ul.usuario_id = privado.usuario_atual()
$$;

-- Pode administrar a loja? (adm geral, ou adm loja vinculado a ela)
create or replace function privado.administra_loja(p_loja uuid) returns boolean
language sql stable set search_path = '' as $$
  select privado.eh_adm_geral()
      or (privado.perfil_atual() = 'adm_loja' and p_loja in (select privado.minhas_lojas()))
$$;

revoke all on all functions in schema privado from public;
grant execute on function privado.usuario_atual(), privado.perfil_atual(), privado.eh_adm_geral(),
  privado.eh_adm(), privado.minhas_lojas(), privado.administra_loja(uuid) to anon, authenticated;

-- ─── Login / logout (API pública) ───────────────────────────────
create or replace function public.login(p_nome text, p_senha text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  u public.usuarios;
  tok text;
begin
  select * into u from public.usuarios
   where lower(trim(nome)) = lower(trim(p_nome))
     and senha = extensions.crypt(p_senha, senha);
  if not found then
    perform pg_sleep(0.5);          -- dificulta tentativa e erro
    return null;
  end if;
  delete from privado.sessoes where expira_em < now();
  tok := encode(extensions.gen_random_bytes(32), 'hex');
  insert into privado.sessoes(token_hash, usuario_id)
    values (encode(extensions.digest(tok, 'sha256'), 'hex'), u.id);
  return json_build_object('token', tok, 'usuario', to_jsonb(u) - 'senha');
end $$;

create or replace function public.logout() returns void
language sql security definer set search_path = '' as $$
  delete from privado.sessoes
   where token_hash = encode(extensions.digest(
           coalesce(current_setting('request.headers', true)::json ->> 'x-sessao', ''), 'sha256'), 'hex')
$$;

revoke all on function public.login(text, text), public.logout() from public;
grant execute on function public.login(text, text), public.logout() to anon, authenticated;

-- ─── Permissões de tabela ───────────────────────────────────────
revoke all on public.lojas, public.graus, public.usuarios, public.usuario_lojas, public.balaustres
  from anon, authenticated;
grant select, insert, update, delete on public.lojas, public.graus, public.usuario_lojas, public.balaustres
  to anon, authenticated;
-- usuarios: a coluna senha nunca é lida pela API
grant select (id, nome, contato, perfil, criado_em, "Status_Membro", "Grau_Membro", grau, filosofico,
              status, "Filosofico_Membro", loja_principal_id) on public.usuarios to anon, authenticated;
grant insert, update, delete on public.usuarios to anon, authenticated;

-- ─── RLS ────────────────────────────────────────────────────────
-- lojas: nomes visíveis na tela de login
drop policy if exists lojas_ler on public.lojas;
create policy lojas_ler on public.lojas for select to anon, authenticated using (true);
drop policy if exists lojas_criar on public.lojas;
create policy lojas_criar on public.lojas for insert to anon, authenticated
  with check (privado.eh_adm_geral());
drop policy if exists lojas_editar on public.lojas;
create policy lojas_editar on public.lojas for update to anon, authenticated
  using (privado.administra_loja(id)) with check (privado.administra_loja(id));
drop policy if exists lojas_apagar on public.lojas;
create policy lojas_apagar on public.lojas for delete to anon, authenticated
  using (privado.eh_adm_geral());

-- graus: tabela de referência
drop policy if exists graus_ler on public.graus;
create policy graus_ler on public.graus for select to anon, authenticated using (true);
drop policy if exists graus_alterar on public.graus;
create policy graus_alterar on public.graus for all to anon, authenticated
  using (privado.eh_adm_geral()) with check (privado.eh_adm_geral());

-- usuarios
drop policy if exists usuarios_ler on public.usuarios;
create policy usuarios_ler on public.usuarios for select to anon, authenticated using (
  privado.eh_adm()
  or id = privado.usuario_atual()
  or exists (select 1 from public.usuario_lojas ul
              where ul.usuario_id = usuarios.id and ul.loja_id in (select privado.minhas_lojas()))
);
drop policy if exists usuarios_criar on public.usuarios;
create policy usuarios_criar on public.usuarios for insert to anon, authenticated
  with check (privado.eh_adm() and (perfil <> 'adm_geral' or privado.eh_adm_geral()));
drop policy if exists usuarios_editar on public.usuarios;
create policy usuarios_editar on public.usuarios for update to anon, authenticated
  using (privado.eh_adm() and (perfil <> 'adm_geral' or privado.eh_adm_geral()))
  with check (privado.eh_adm() and (perfil <> 'adm_geral' or privado.eh_adm_geral()));
drop policy if exists usuarios_apagar on public.usuarios;
create policy usuarios_apagar on public.usuarios for delete to anon, authenticated
  using (privado.eh_adm_geral());

-- usuario_lojas
drop policy if exists ul_ler on public.usuario_lojas;
create policy ul_ler on public.usuario_lojas for select to anon, authenticated using (
  privado.eh_adm() or usuario_id = privado.usuario_atual() or loja_id in (select privado.minhas_lojas())
);
drop policy if exists ul_alterar on public.usuario_lojas;
create policy ul_alterar on public.usuario_lojas for all to anon, authenticated
  using (privado.administra_loja(loja_id)) with check (privado.administra_loja(loja_id));

-- balaustres
drop policy if exists bal_ler on public.balaustres;
create policy bal_ler on public.balaustres for select to anon, authenticated
  using (loja_id in (select privado.minhas_lojas()));
drop policy if exists bal_criar on public.balaustres;
create policy bal_criar on public.balaustres for insert to anon, authenticated
  with check (loja_id in (select privado.minhas_lojas()));
drop policy if exists bal_editar on public.balaustres;
create policy bal_editar on public.balaustres for update to anon, authenticated
  using (loja_id in (select privado.minhas_lojas()))
  with check (loja_id in (select privado.minhas_lojas()));
drop policy if exists bal_apagar on public.balaustres;
create policy bal_apagar on public.balaustres for delete to anon, authenticated
  using (privado.administra_loja(loja_id));

-- Só administradores aprovam ou ocultam balaústres
create or replace function privado.protege_aprovacao() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated')   -- só chamadas vindas do site
     and not privado.administra_loja(new.loja_id)
     and (new.aprovado is distinct from old.aprovado or new.oculto is distinct from old.oculto) then
    raise exception 'Somente administradores podem aprovar ou ocultar balaústres';
  end if;
  return new;
end $$;
drop trigger if exists trg_bal_protege_aprovacao on public.balaustres;
create trigger trg_bal_protege_aprovacao before update on public.balaustres
  for each row execute function privado.protege_aprovacao();

-- Corrige alerta do Supabase (search_path)
alter function public.fn_set_atualizado_em() set search_path = '';
