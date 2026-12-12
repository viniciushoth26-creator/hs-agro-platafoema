-- HS Agro: estrutura inicial do banco de dados
-- Perfis: produtor, investidor, parceiro, hs (equipe)
-- Todas as mudanças de etapa passam por funções que conferem o perfil e a etapa atual.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------
create type perfil as enum ('produtor', 'investidor', 'parceiro', 'hs');
create type etapa_pedido as enum ('cadastro', 'analise', 'oferta', 'aceito', 'depositado', 'repassado', 'quitado', 'cancelado');
create type status_documento as enum ('enviado', 'aprovado', 'recusado');
create type status_oferta as enum ('aguardando', 'aceito', 'recusado', 'encerrado');

-- ---------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------
create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  papel perfil not null default 'produtor',
  nome text not null default '',
  email text not null default '',
  telefone text not null default '',
  documento text not null default '',
  criado_em timestamptz not null default now()
);

create table public.investidores (
  id uuid primary key default gen_random_uuid(),
  parceiro_id uuid not null references public.perfis (id),
  usuario_id uuid unique references public.perfis (id),
  nome text not null,
  tipo text not null,
  documento text not null,
  email text not null unique,
  telefone text not null default '',
  capital numeric(14,2) not null check (capital >= 0),
  ticket_min numeric(14,2) not null default 0,
  ticket_max numeric(14,2) not null default 0,
  taxa_min numeric(5,2) not null default 0,
  culturas text[] not null default '{}',
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  produtor_id uuid not null references public.perfis (id),
  fazenda text not null,
  cidade text not null,
  uf char(2) not null,
  area_ha numeric(10,2) not null check (area_ha > 0),
  cultura text not null,
  valor numeric(14,2) not null check (valor > 0),
  finalidade text not null,
  prazo_meses int not null check (prazo_meses between 1 and 120),
  lgpd_aceite_em timestamptz not null,
  etapa etapa_pedido not null default 'cadastro',
  pendencia text not null default '',
  produtividade numeric(10,2),
  preco numeric(12,2),
  nota text check (nota in ('A', 'B', 'C')),
  garantia text not null default '',
  investidor_id uuid references public.investidores (id),
  valor_aprovado numeric(14,2),
  taxa_aa numeric(5,2),
  prazo_aprovado int,
  taxa_hs numeric(5,2) not null default 2.00,
  deposito_em timestamptz,
  deposito_arquivo text,
  repasse_em timestamptz,
  vencimento date,
  quitado_em timestamptz,
  criado_em timestamptz not null default now()
);

create table public.documentos (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.pedidos (id) on delete cascade,
  tipo text not null check (tipo in ('car', 'matricula', 'producao', 'identidade', 'outro')),
  arquivo text not null,
  nome_arquivo text not null,
  status status_documento not null default 'enviado',
  motivo text not null default '',
  criado_em timestamptz not null default now()
);

create table public.ofertas (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.pedidos (id) on delete cascade,
  investidor_id uuid not null references public.investidores (id),
  status status_oferta not null default 'aguardando',
  valor numeric(14,2),
  taxa_aa numeric(5,2),
  prazo_meses int,
  motivo text not null default '',
  respondido_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (pedido_id, investidor_id)
);

create table public.eventos (
  id bigint generated always as identity primary key,
  pedido_id uuid not null references public.pedidos (id) on delete cascade,
  autor_id uuid references public.perfis (id),
  texto text not null,
  criado_em timestamptz not null default now()
);

create index on public.pedidos (produtor_id);
create index on public.pedidos (etapa);
create index on public.documentos (pedido_id);
create index on public.ofertas (investidor_id);
create index on public.eventos (pedido_id);

-- ---------------------------------------------------------------
-- Funções auxiliares
-- ---------------------------------------------------------------
create or replace function public.meu_papel() returns perfil
language sql stable security definer set search_path = public as $$
  select papel from public.perfis where id = auth.uid()
$$;

create or replace function public.meu_investidor() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.investidores where usuario_id = auth.uid()
$$;

create or replace function public.registrar(p_pedido uuid, p_texto text) returns void
language sql security definer set search_path = public as $$
  insert into public.eventos (pedido_id, autor_id, texto) values (p_pedido, auth.uid(), p_texto)
$$;

-- Novo usuário: vira investidor se o e-mail foi cadastrado por um parceiro; senão, produtor.
-- Os papéis 'hs' e 'parceiro' são dados pela equipe HS (ver README).
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_inv uuid;
begin
  select id into v_inv from public.investidores where lower(email) = lower(new.email) and usuario_id is null;
  insert into public.perfis (id, papel, nome, email, telefone, documento)
  values (
    new.id,
    case when v_inv is not null then 'investidor'::perfil else 'produtor'::perfil end,
    coalesce(new.raw_user_meta_data ->> 'nome', ''),
    new.email,
    coalesce(new.raw_user_meta_data ->> 'telefone', ''),
    coalesce(new.raw_user_meta_data ->> 'documento', '')
  );
  if v_inv is not null then
    update public.investidores set usuario_id = new.id where id = v_inv;
  end if;
  return new;
end $$;

create trigger ao_criar_usuario after insert on auth.users
for each row execute function public.novo_usuario();

-- Investidor cadastrado depois de já ter conta: liga pelo e-mail.
create or replace function public.ligar_investidor() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  if new.usuario_id is null then
    select id into v_user from public.perfis where lower(email) = lower(new.email) and papel = 'produtor'
      and not exists (select 1 from public.pedidos where produtor_id = perfis.id);
    if v_user is not null then
      new.usuario_id := v_user;
      update public.perfis set papel = 'investidor' where id = v_user;
    end if;
  end if;
  return new;
end $$;

create trigger ao_criar_investidor before insert on public.investidores
for each row execute function public.ligar_investidor();

-- ---------------------------------------------------------------
-- Segurança por linha (RLS)
-- ---------------------------------------------------------------
alter table public.perfis enable row level security;
alter table public.investidores enable row level security;
alter table public.pedidos enable row level security;
alter table public.documentos enable row level security;
alter table public.ofertas enable row level security;
alter table public.eventos enable row level security;

-- perfis
create policy perfis_ver on public.perfis for select
  using (id = auth.uid() or meu_papel() = 'hs');
create policy perfis_editar on public.perfis for update
  using (id = auth.uid()) with check (id = auth.uid() and papel = meu_papel());

-- investidores
create policy inv_ver on public.investidores for select
  using (meu_papel() = 'hs' or parceiro_id = auth.uid() or usuario_id = auth.uid());
create policy inv_criar on public.investidores for insert
  with check (meu_papel() = 'parceiro' and parceiro_id = auth.uid());
create policy inv_editar on public.investidores for update
  using (meu_papel() = 'parceiro' and parceiro_id = auth.uid())
  with check (parceiro_id = auth.uid());

-- pedidos
create policy ped_ver on public.pedidos for select using (
  produtor_id = auth.uid()
  or meu_papel() = 'hs'
  or exists (select 1 from public.ofertas o where o.pedido_id = pedidos.id and o.investidor_id = meu_investidor())
  or exists (select 1 from public.ofertas o join public.investidores i on i.id = o.investidor_id
             where o.pedido_id = pedidos.id and i.parceiro_id = auth.uid())
);
create policy ped_criar on public.pedidos for insert with check (
  produtor_id = auth.uid() and meu_papel() = 'produtor' and etapa = 'cadastro'
  and investidor_id is null and deposito_em is null and repasse_em is null
);
-- Nenhuma política de update/delete: mudanças só pelas funções abaixo.

-- documentos
create policy doc_ver on public.documentos for select using (
  meu_papel() = 'hs'
  or exists (select 1 from public.pedidos p where p.id = documentos.pedido_id and p.produtor_id = auth.uid())
);
create policy doc_criar on public.documentos for insert with check (
  status = 'enviado'
  and exists (select 1 from public.pedidos p where p.id = documentos.pedido_id
              and p.produtor_id = auth.uid() and p.etapa = 'cadastro')
);

-- ofertas
create policy of_ver on public.ofertas for select using (
  meu_papel() = 'hs'
  or investidor_id = meu_investidor()
  or exists (select 1 from public.investidores i where i.id = ofertas.investidor_id and i.parceiro_id = auth.uid())
);

-- eventos
create policy ev_ver on public.eventos for select using (
  meu_papel() = 'hs'
  or exists (select 1 from public.pedidos p where p.id = eventos.pedido_id and p.produtor_id = auth.uid())
);

-- ---------------------------------------------------------------
-- Ações do fluxo (funções que conferem perfil e etapa)
-- ---------------------------------------------------------------
create or replace function public.exigir_hs() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if meu_papel() is distinct from 'hs' then raise exception 'Somente a equipe HS pode fazer isso'; end if;
end $$;

create or replace function public.criar_pedido_evento() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.eventos (pedido_id, autor_id, texto) values (new.id, auth.uid(), 'Pedido criado pelo produtor');
  return new;
end $$;
create trigger ao_criar_pedido after insert on public.pedidos
for each row execute function public.criar_pedido_evento();

create or replace function public.documento_enviado() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.pedidos set pendencia = '' where id = new.pedido_id;
  insert into public.eventos (pedido_id, autor_id, texto) values (new.pedido_id, auth.uid(), 'Produtor enviou documento: ' || new.nome_arquivo);
  return new;
end $$;
create trigger ao_enviar_documento after insert on public.documentos
for each row execute function public.documento_enviado();

-- HS aprova ou recusa um documento
create or replace function public.hs_avaliar_documento(p_doc uuid, p_aprovado boolean, p_motivo text default '')
returns void language plpgsql security definer set search_path = public as $$
declare d public.documentos;
begin
  perform exigir_hs();
  select * into d from public.documentos where id = p_doc for update;
  if d.id is null then raise exception 'Documento não encontrado'; end if;
  update public.documentos set status = case when p_aprovado then 'aprovado'::status_documento else 'recusado'::status_documento end,
    motivo = coalesce(p_motivo, '') where id = p_doc;
  if not p_aprovado then
    update public.pedidos set pendencia = 'Reenviar ' || d.nome_arquivo || coalesce(': ' || nullif(p_motivo, ''), '') where id = d.pedido_id;
  end if;
  perform registrar(d.pedido_id, case when p_aprovado then 'HS aprovou ' else 'HS recusou ' end || d.nome_arquivo);
end $$;

-- HS pede algo ao produtor
create or replace function public.hs_pedir_pendencia(p_pedido uuid, p_texto text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform exigir_hs();
  update public.pedidos set pendencia = p_texto, etapa = 'cadastro' where id = p_pedido and etapa in ('cadastro', 'analise');
  if not found then raise exception 'Pedido não está em cadastro ou análise'; end if;
  perform registrar(p_pedido, 'HS pediu ao produtor: ' || p_texto);
end $$;

-- HS aprova a documentação inteira e passa para análise
create or replace function public.hs_aprovar_documentacao(p_pedido uuid)
returns void language plpgsql security definer set search_path = public as $$
declare faltam int;
begin
  perform exigir_hs();
  select count(*) into faltam from (values ('car'), ('matricula'), ('producao'), ('identidade')) t(tipo)
   where not exists (select 1 from public.documentos d where d.pedido_id = p_pedido and d.tipo = t.tipo and d.status = 'aprovado');
  if faltam > 0 then raise exception 'Ainda faltam % documento(s) aprovado(s)', faltam; end if;
  update public.pedidos set etapa = 'analise', pendencia = '' where id = p_pedido and etapa = 'cadastro';
  if not found then raise exception 'Pedido não está em cadastro'; end if;
  perform registrar(p_pedido, 'HS aprovou a documentação');
end $$;

-- HS salva a análise
create or replace function public.hs_salvar_analise(p_pedido uuid, p_produtividade numeric, p_preco numeric, p_nota text, p_garantia text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform exigir_hs();
  update public.pedidos set produtividade = p_produtividade, preco = p_preco, nota = nullif(p_nota, ''), garantia = coalesce(p_garantia, '')
   where id = p_pedido and etapa in ('cadastro', 'analise');
  if not found then raise exception 'A análise só pode mudar antes do envio aos investidores'; end if;
  perform registrar(p_pedido, 'HS atualizou a análise');
end $$;

-- HS envia a análise a investidores
create or replace function public.hs_enviar_investidores(p_pedido uuid, p_investidores uuid[])
returns void language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform exigir_hs();
  if coalesce(array_length(p_investidores, 1), 0) = 0 then raise exception 'Escolha ao menos um investidor'; end if;
  update public.pedidos set etapa = 'oferta' where id = p_pedido and etapa = 'analise' and nota is not null;
  if not found then raise exception 'O pedido precisa estar em análise e ter nota de risco'; end if;
  delete from public.ofertas where pedido_id = p_pedido;
  insert into public.ofertas (pedido_id, investidor_id)
    select p_pedido, i.id from public.investidores i where i.id = any(p_investidores) and i.ativo;
  get diagnostics n = row_count;
  perform registrar(p_pedido, 'HS enviou a análise a ' || n || ' investidor(es)');
end $$;

-- HS cancela o envio e volta para análise
create or replace function public.hs_cancelar_envio(p_pedido uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform exigir_hs();
  update public.pedidos set etapa = 'analise' where id = p_pedido and etapa = 'oferta';
  if not found then raise exception 'Pedido não está com investidores'; end if;
  update public.ofertas set status = 'encerrado' where pedido_id = p_pedido and status = 'aguardando';
  perform registrar(p_pedido, 'HS cancelou o envio aos investidores');
end $$;

-- Investidor responde
create or replace function public.investidor_responder(p_oferta uuid, p_aceitar boolean, p_taxa numeric default null, p_prazo int default null, p_motivo text default '')
returns void language plpgsql security definer set search_path = public as $$
declare o public.ofertas; p public.pedidos; inv public.investidores; livre numeric;
begin
  select * into o from public.ofertas where id = p_oferta for update;
  if o.id is null or o.investidor_id is distinct from meu_investidor() then raise exception 'Oferta não encontrada'; end if;
  if o.status <> 'aguardando' then raise exception 'Esta oferta já foi respondida ou encerrada'; end if;
  select * into p from public.pedidos where id = o.pedido_id for update;
  if p.etapa <> 'oferta' then raise exception 'Esta operação não está mais aberta'; end if;
  select * into inv from public.investidores where id = o.investidor_id;

  if p_aceitar then
    if p_taxa is null or p_taxa <= 0 or p_prazo is null or p_prazo <= 0 then raise exception 'Informe taxa e prazo'; end if;
    select inv.capital - coalesce(sum(valor_aprovado), 0) into livre from public.pedidos
      where investidor_id = inv.id and etapa in ('aceito', 'depositado', 'repassado');
    if livre < p.valor then raise exception 'Capital livre insuficiente para esta operação'; end if;
    update public.ofertas set status = 'aceito', valor = p.valor, taxa_aa = p_taxa, prazo_meses = p_prazo, respondido_em = now() where id = o.id;
    update public.ofertas set status = 'encerrado' where pedido_id = p.id and id <> o.id and status = 'aguardando';
    update public.pedidos set etapa = 'aceito', investidor_id = inv.id, valor_aprovado = p.valor, taxa_aa = p_taxa, prazo_aprovado = p_prazo where id = p.id;
    perform registrar(p.id, inv.nome || ' aceitou financiar a ' || p_taxa || '% ao ano em ' || p_prazo || ' meses');
  else
    update public.ofertas set status = 'recusado', motivo = coalesce(p_motivo, ''), respondido_em = now() where id = o.id;
    perform registrar(p.id, inv.nome || ' não teve interesse');
    if not exists (select 1 from public.ofertas where pedido_id = p.id and status = 'aguardando') then
      update public.pedidos set etapa = 'analise' where id = p.id;
      perform registrar(p.id, 'Nenhum investidor aceitou; voltou para a HS');
    end if;
  end if;
end $$;

-- Investidor registra o comprovante do depósito na conta vinculada
create or replace function public.investidor_registrar_deposito(p_pedido uuid, p_arquivo text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.pedidos set deposito_arquivo = p_arquivo
   where id = p_pedido and etapa = 'aceito' and investidor_id = meu_investidor();
  if not found then raise exception 'Operação não encontrada ou não aguarda depósito'; end if;
  perform registrar(p_pedido, 'Investidor enviou o comprovante do depósito');
end $$;

-- HS confirma o depósito (após conferir o extrato da conta vinculada)
create or replace function public.hs_confirmar_deposito(p_pedido uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform exigir_hs();
  update public.pedidos set etapa = 'depositado', deposito_em = now() where id = p_pedido and etapa = 'aceito';
  if not found then raise exception 'Pedido não aguarda depósito'; end if;
  perform registrar(p_pedido, 'HS confirmou o depósito na conta vinculada');
end $$;

-- HS libera o recurso ao produtor
create or replace function public.hs_liberar_recurso(p_pedido uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform exigir_hs();
  update public.pedidos set etapa = 'repassado', repasse_em = now(),
    vencimento = (now() + make_interval(months => prazo_aprovado))::date
   where id = p_pedido and etapa = 'depositado';
  if not found then raise exception 'O depósito ainda não foi confirmado'; end if;
  perform registrar(p_pedido, 'HS liberou o recurso ao produtor');
end $$;

-- HS registra o pagamento do produtor
create or replace function public.hs_registrar_quitacao(p_pedido uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform exigir_hs();
  update public.pedidos set etapa = 'quitado', quitado_em = now() where id = p_pedido and etapa = 'repassado';
  if not found then raise exception 'Pedido não está em acompanhamento'; end if;
  perform registrar(p_pedido, 'Produtor quitou; retorno repassado ao investidor');
end $$;

revoke execute on all functions in schema public from anon;

-- ---------------------------------------------------------------
-- Arquivos (Storage): bucket privado 'arquivos', pasta = id do pedido
-- ---------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('arquivos', 'arquivos', false)
on conflict (id) do nothing;

create policy arq_enviar_produtor on storage.objects for insert to authenticated with check (
  bucket_id = 'arquivos'
  and exists (select 1 from public.pedidos p where p.id::text = (storage.foldername(name))[1]
              and p.produtor_id = auth.uid() and p.etapa = 'cadastro')
);
create policy arq_enviar_investidor on storage.objects for insert to authenticated with check (
  bucket_id = 'arquivos'
  and exists (select 1 from public.pedidos p where p.id::text = (storage.foldername(name))[1]
              and p.etapa = 'aceito' and p.investidor_id = public.meu_investidor())
);
create policy arq_ler on storage.objects for select to authenticated using (
  bucket_id = 'arquivos' and (
    public.meu_papel() = 'hs'
    or exists (select 1 from public.pedidos p where p.id::text = (storage.foldername(name))[1] and p.produtor_id = auth.uid())
    or exists (select 1 from public.pedidos p where p.id::text = (storage.foldername(name))[1] and p.investidor_id = public.meu_investidor())
  )
);

-- HS define o papel de um usuário (ex.: cadastrar um parceiro ou alguém da equipe)
create or replace function public.hs_definir_papel(p_email text, p_papel perfil)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform exigir_hs();
  update public.perfis set papel = p_papel where lower(email) = lower(p_email);
  if not found then raise exception 'Nenhuma conta com esse e-mail. A pessoa precisa criar a conta primeiro.'; end if;
end $$;

revoke execute on function public.hs_definir_papel(text, perfil) from anon;
