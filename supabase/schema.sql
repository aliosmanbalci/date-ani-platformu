-- =====================================================================
--  Date & Anı Platformu — Supabase Şeması
--  Supabase Dashboard → SQL Editor → New query → bu dosyanın tamamını
--  yapıştır → RUN. (Tekrar çalıştırılabilir / idempotent yazılmıştır.)
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1) Tipler
-- ---------------------------------------------------------------------
do $$ begin
  create type public.idea_status as enum ('fikir', 'planlandi', 'gerceklesti');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- 2) Tablolar
-- ---------------------------------------------------------------------

-- Ortak çalışma alanı (çift)
create table if not exists public.workspaces (
  id           uuid primary key default gen_random_uuid(),
  name         text not null default 'Bizim Alanımız',
  invite_code  text not null unique,
  created_by   uuid not null default auth.uid(),
  created_at   timestamptz not null default now()
);

-- Alan üyeleri (en fazla 2 kişi)
create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  joined_at    timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
-- Bir kullanıcı yalnızca bir alana üye olabilir
create unique index if not exists workspace_members_user_unique
  on public.workspace_members(user_id);

-- Date fikirleri
create table if not exists public.date_ideas (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  title         text not null check (char_length(title) between 1 and 120),
  description   text,
  category      text not null default 'Etkinlik',
  status        public.idea_status not null default 'fikir',
  budget_level  smallint check (budget_level between 0 and 3),
  duration      text,
  planned_date  date,
  created_by    uuid default auth.uid(),
  created_at    timestamptz not null default now()
);
create index if not exists date_ideas_ws_idx on public.date_ideas(workspace_id, status);

-- Anılar (her gerçekleşen fikir için 1 adet)
create table if not exists public.memories (
  id              uuid primary key default gen_random_uuid(),
  idea_id         uuid not null unique references public.date_ideas(id) on delete cascade,
  workspace_id    uuid not null references public.workspaces(id) on delete cascade,
  journal_text    text not null default '',
  media_urls      text[] not null default '{}',   -- Storage yolları (bucket: memories)
  date_completed  date not null default current_date,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists memories_ws_idx on public.memories(workspace_id, date_completed desc);

-- ---------------------------------------------------------------------
-- 3) Yardımcı fonksiyonlar
-- ---------------------------------------------------------------------

-- Giriş yapan kullanıcının alanı (RLS'te özyinelemeyi önlemek için SECURITY DEFINER)
create or replace function public.my_workspace_id()
returns uuid
language sql stable security definer
set search_path = public
as $$
  select workspace_id from public.workspace_members
  where user_id = auth.uid()
  limit 1
$$;

-- Okunması kolay davet kodu üretir (karışan karakterler yok: 0/O, 1/I)
create or replace function public.generate_invite_code()
returns text
language plpgsql
as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
  i int;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.workspaces where invite_code = code);
  end loop;
  return code;
end $$;

-- Yeni alan oluştur
create or replace function public.create_workspace(p_display_name text, p_name text default null)
returns public.workspaces
language plpgsql security definer
set search_path = public
as $$
declare
  ws public.workspaces;
begin
  if auth.uid() is null then
    raise exception 'Giriş yapılmamış';
  end if;
  if exists (select 1 from public.workspace_members where user_id = auth.uid()) then
    raise exception 'Zaten bir alana üyesin';
  end if;

  insert into public.workspaces (name, invite_code, created_by)
  values (coalesce(nullif(trim(p_name), ''), 'Bizim Alanımız'), public.generate_invite_code(), auth.uid())
  returning * into ws;

  insert into public.workspace_members (workspace_id, user_id, display_name)
  values (ws.id, auth.uid(), trim(p_display_name));

  return ws;
end $$;

-- Davet koduyla alana katıl
create or replace function public.join_workspace(p_code text, p_display_name text)
returns public.workspaces
language plpgsql security definer
set search_path = public
as $$
declare
  ws public.workspaces;
  member_count int;
begin
  if auth.uid() is null then
    raise exception 'Giriş yapılmamış';
  end if;
  if exists (select 1 from public.workspace_members where user_id = auth.uid()) then
    raise exception 'Zaten bir alana üyesin';
  end if;

  select * into ws from public.workspaces
  where invite_code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g'));

  if ws.id is null then
    raise exception 'Davet kodu bulunamadı';
  end if;

  select count(*) into member_count from public.workspace_members where workspace_id = ws.id;
  if member_count >= 2 then
    raise exception 'Bu alan zaten dolu (2/2)';
  end if;

  insert into public.workspace_members (workspace_id, user_id, display_name)
  values (ws.id, auth.uid(), trim(p_display_name));

  return ws;
end $$;

grant execute on function public.my_workspace_id() to authenticated;
grant execute on function public.create_workspace(text, text) to authenticated;
grant execute on function public.join_workspace(text, text) to authenticated;
revoke execute on function public.generate_invite_code() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 4) Trigger: "gerceklesti" olan fikir için otomatik Anı Sayfası
-- ---------------------------------------------------------------------
create or replace function public.handle_idea_completed()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if new.status = 'gerceklesti'
     and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    insert into public.memories (idea_id, workspace_id, date_completed)
    values (new.id, new.workspace_id, coalesce(new.planned_date, current_date))
    on conflict (idea_id) do nothing;
  end if;
  return new;
end $$;

drop trigger if exists on_idea_completed on public.date_ideas;
create trigger on_idea_completed
  after insert or update of status on public.date_ideas
  for each row execute function public.handle_idea_completed();

-- updated_at otomatik güncelle
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists memories_touch on public.memories;
create trigger memories_touch
  before update on public.memories
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 5) Row Level Security
-- ---------------------------------------------------------------------
alter table public.workspaces        enable row level security;
alter table public.workspace_members enable row level security;
alter table public.date_ideas        enable row level security;
alter table public.memories          enable row level security;

drop policy if exists "ws_select" on public.workspaces;
create policy "ws_select" on public.workspaces
  for select to authenticated using (id = public.my_workspace_id());

drop policy if exists "ws_update" on public.workspaces;
create policy "ws_update" on public.workspaces
  for update to authenticated using (id = public.my_workspace_id())
  with check (id = public.my_workspace_id());

drop policy if exists "members_select" on public.workspace_members;
create policy "members_select" on public.workspace_members
  for select to authenticated using (workspace_id = public.my_workspace_id());

drop policy if exists "members_update_self" on public.workspace_members;
create policy "members_update_self" on public.workspace_members
  for update to authenticated using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "ideas_all" on public.date_ideas;
create policy "ideas_all" on public.date_ideas
  for all to authenticated
  using (workspace_id = public.my_workspace_id())
  with check (workspace_id = public.my_workspace_id());

drop policy if exists "memories_all" on public.memories;
create policy "memories_all" on public.memories
  for all to authenticated
  using (workspace_id = public.my_workspace_id())
  with check (workspace_id = public.my_workspace_id());

-- ---------------------------------------------------------------------
-- 6) Storage: özel "memories" bucket'ı (dosya başı 50 MB, foto + video)
--    Dosya yolu biçimi: {workspace_id}/{memory_id}/{dosya}
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('memories', 'memories', false, 52428800, array['image/*', 'video/*'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "memories_media_select" on storage.objects;
create policy "memories_media_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'memories'
         and (storage.foldername(name))[1] = public.my_workspace_id()::text);

drop policy if exists "memories_media_insert" on storage.objects;
create policy "memories_media_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'memories'
              and (storage.foldername(name))[1] = public.my_workspace_id()::text);

drop policy if exists "memories_media_delete" on storage.objects;
create policy "memories_media_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'memories'
         and (storage.foldername(name))[1] = public.my_workspace_id()::text);

-- ---------------------------------------------------------------------
-- 7) Realtime: partnerin değişiklikleri anında görünsün
-- ---------------------------------------------------------------------
do $$ begin
  alter publication supabase_realtime add table public.date_ideas;
exception when duplicate_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.memories;
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- 8) Medya ekle/çıkar (atomik; iki kişi aynı anda yüklese de çakışmaz)
--    SECURITY INVOKER → RLS geçerli kalır
-- ---------------------------------------------------------------------
create or replace function public.add_memory_media(p_memory_id uuid, p_paths text[])
returns public.memories
language sql security invoker
set search_path = public
as $$
  update public.memories
     set media_urls = media_urls || p_paths
   where id = p_memory_id
  returning *
$$;

create or replace function public.remove_memory_media(p_memory_id uuid, p_path text)
returns public.memories
language sql security invoker
set search_path = public
as $$
  update public.memories
     set media_urls = array_remove(media_urls, p_path)
   where id = p_memory_id
  returning *
$$;

grant execute on function public.add_memory_media(uuid, text[]) to authenticated;
grant execute on function public.remove_memory_media(uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- 9) Alandan ayrıl (son kişi ayrılırsa alan ve tüm verisi silinir)
-- ---------------------------------------------------------------------
create or replace function public.leave_workspace()
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  ws_id uuid;
begin
  select workspace_id into ws_id from public.workspace_members where user_id = auth.uid();
  if ws_id is null then
    return;
  end if;

  delete from public.workspace_members where user_id = auth.uid();

  if not exists (select 1 from public.workspace_members where workspace_id = ws_id) then
    delete from public.workspaces where id = ws_id;
  end if;
end $$;

grant execute on function public.leave_workspace() to authenticated;

-- Partner katıldığında ilk kişinin ekranı anında güncellensin
do $$ begin
  alter publication supabase_realtime add table public.workspace_members;
exception when duplicate_object then null; end $$;
