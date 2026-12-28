-- ===================================================================
--  TRIBU · esquema completo (Supabase / Postgres)
--  Ejecutar entero en el SQL Editor de un proyecto nuevo.
--  Idempotente: se puede volver a lanzar.
--
--  Modelo: multi-tenant por `house_id`. Una "casa" = una madre de día.
--  La seguridad vive en las políticas RLS de abajo, no en el cliente.
-- ===================================================================

create extension if not exists "pgcrypto";

-- -------------------------------------------------------------------
-- 1. TABLAS
-- -------------------------------------------------------------------

create table if not exists public.houses (
  id                  uuid primary key default gen_random_uuid(),
  slug                text unique not null,
  name                text not null,
  brand_color         text not null default '#8a6a52',
  bg_color            text not null default '#faf7f4',
  logo_url            text,
  instagram_url       text,
  website_url         text,
  tagline             text,
  admin_links         jsonb not null default '[]'::jsonb,
  current_school_year text not null default '2026-2027',
  plan                text not null default 'trial'
                      check (plan in ('trial','active','past_due','canceled')),
  trial_ends_at       date,
  stripe_customer_id  text,
  created_at          timestamptz not null default now()
);

-- Un perfil por usuario de auth.
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  house_id   uuid not null references public.houses(id) on delete cascade,
  role       text not null default 'parent' check (role in ('admin','parent')),
  full_name  text not null default '',
  email      text not null default '',
  phone      text,
  avatar_url text,
  created_at timestamptz not null default now()
);
create index if not exists profiles_house_idx on public.profiles(house_id);

create table if not exists public.children (
  id                 uuid primary key default gen_random_uuid(),
  house_id           uuid not null references public.houses(id) on delete cascade,
  short_name         text not null,
  full_name          text not null default '',
  birthdate          date not null,
  photo_url          text,
  allergies          text,
  other_info         text,
  emergency_contact  text,
  joined_school_year text not null,
  -- Curso en el que se fue. null = sigue en la casa.
  -- Marca el final de lo que su familia puede ver del blog.
  left_school_year   text,
  active             boolean not null default true,
  created_at         timestamptz not null default now()
);
create index if not exists children_house_idx on public.children(house_id);

-- Qué adulto puede ver a qué peque (N:M).
create table if not exists public.guardians (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  child_id   uuid not null references public.children(id) on delete cascade,
  relation   text,
  primary key (profile_id, child_id)
);

create table if not exists public.daily_logs (
  id         uuid primary key default gen_random_uuid(),
  house_id   uuid not null references public.houses(id) on delete cascade,
  child_id   uuid not null references public.children(id) on delete cascade,
  date       date not null,
  sleep      text check (sleep in ('nada','poco','bien')),
  food       text check (food in ('nada','poco','bien')),
  poo        boolean,
  comment    text,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null,
  unique (child_id, date)
);
create index if not exists daily_logs_date_idx on public.daily_logs(house_id, date);

create table if not exists public.supplies (
  id         uuid primary key default gen_random_uuid(),
  house_id   uuid not null references public.houses(id) on delete cascade,
  child_id   uuid not null references public.children(id) on delete cascade,
  item       text not null,
  label      text not null,
  level      text not null default 'mucho' check (level in ('nada','poco','mucho')),
  updated_at date not null default current_date,
  unique (child_id, item)
);

create table if not exists public.posts (
  id           uuid primary key default gen_random_uuid(),
  house_id     uuid not null references public.houses(id) on delete cascade,
  title        text not null,
  body         text not null default '',
  school_year  text not null,
  photo_url    text,
  published    boolean not null default true,
  published_at timestamptz not null default now()
);
create index if not exists posts_house_idx on public.posts(house_id, published_at desc);

create table if not exists public.documents (
  id              uuid primary key default gen_random_uuid(),
  house_id        uuid not null references public.houses(id) on delete cascade,
  child_id        uuid references public.children(id) on delete cascade,
  kind            text not null default 'nota' check (kind in ('contrato','nota','factura','otro')),
  title           text not null,
  description     text,
  file_url        text,
  signed_file_url text,
  status          text not null default 'informativo'
                  check (status in ('pendiente','firmado','informativo')),
  created_at      timestamptz not null default now()
);
create index if not exists documents_house_idx on public.documents(house_id, created_at desc);

-- Invitaciones: la madre de día "da de alta" a una familia por email.
-- Cuando esa persona se registra, el trigger de abajo crea su perfil.
create table if not exists public.invites (
  id         uuid primary key default gen_random_uuid(),
  house_id   uuid not null references public.houses(id) on delete cascade,
  email      text not null,
  full_name  text not null default '',
  phone      text,
  role       text not null default 'parent' check (role in ('admin','parent')),
  child_ids  uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  unique (house_id, email)
);

-- -------------------------------------------------------------------
-- 2. FUNCIONES AUXILIARES (SECURITY DEFINER para evitar recursión RLS)
-- -------------------------------------------------------------------

create or replace function public.my_house_id()
returns uuid language sql stable security definer set search_path = public as $$
  select house_id from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.my_child_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select child_id from public.guardians where profile_id = auth.uid()
$$;

-- ¿Puede el usuario actual ver una entrada de este curso?
--
-- Una familia ve el blog SOLO de los cursos en los que su peque estuvo:
--   · nada anterior a su curso de entrada (no ve la historia previa),
--   · nada posterior al curso en que se fue (deja de ver la casa al irse).
-- Con varios peques, vale la unión de sus ventanas.
create or replace function public.post_visible(p_year text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.children c
    join public.guardians g on g.child_id = c.id
    where g.profile_id = auth.uid()
      and p_year >= c.joined_school_year
      and (c.left_school_year is null or p_year <= c.left_school_year)
  )
$$;

-- Al dar de alta un peque, crear su caja con los 3 básicos.
create or replace function public.seed_supplies()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.supplies (house_id, child_id, item, label, level)
  values
    (new.house_id, new.id, 'ropa',      'Ropa de cambio', 'mucho'),
    (new.house_id, new.id, 'panales',   'Pañales',        'mucho'),
    (new.house_id, new.id, 'toallitas', 'Toallitas',      'mucho')
  on conflict do nothing;
  return new;
end $$;

drop trigger if exists trg_seed_supplies on public.children;
create trigger trg_seed_supplies after insert on public.children
for each row execute function public.seed_supplies();

-- -------------------------------------------------------------------
--  ALTAS POR INVITACIÓN (lista blanca)
--
--  Nadie puede crearse una cuenta por su cuenta. Para entrar, su email
--  tiene que estar en `invites`, que solo escribe la madre de día desde
--  la app. Esto es lo que impide que un desconocido se registre y empiece
--  a hacer preguntas a la base de datos.
-- -------------------------------------------------------------------

-- Crea el perfil y los vínculos con los peques a partir de la invitación.
create or replace function public.provision_from_invite(p_uid uuid, p_email text)
returns boolean language plpgsql security definer set search_path = public as $$
declare inv public.invites%rowtype; cid uuid;
begin
  if exists (select 1 from public.profiles where id = p_uid) then
    return true; -- ya estaba dado de alta
  end if;

  select * into inv from public.invites
   where lower(email) = lower(p_email) and accepted_at is null
   order by created_at desc limit 1;
  if not found then return false; end if;

  insert into public.profiles (id, house_id, role, full_name, email, phone)
  values (p_uid, inv.house_id, inv.role, coalesce(inv.full_name, ''), p_email, inv.phone)
  on conflict (id) do nothing;

  foreach cid in array inv.child_ids loop
    insert into public.guardians (profile_id, child_id) values (p_uid, cid)
    on conflict do nothing;
  end loop;

  update public.invites set accepted_at = now() where id = inv.id;
  return true;
end $$;

-- Al registrarse: si no hay invitación, se aborta el alta.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.provision_from_invite(new.id, new.email) then
    raise exception 'no-invite: este correo no está invitado a ninguna casa'
      using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists trg_handle_new_user on auth.users;
create trigger trg_handle_new_user after insert on auth.users
for each row execute function public.handle_new_user();

-- Red de seguridad: si alguien ya tenía cuenta y se le reinvita después
-- (p. ej. cambió de casa, o se le quitó el acceso y se le vuelve a dar),
-- la app llama a esta función tras iniciar sesión.
create or replace function public.claim_invite()
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  return public.provision_from_invite(
    auth.uid(),
    coalesce(auth.jwt() ->> 'email', '')
  );
end $$;

revoke all on function public.claim_invite() from public;
grant execute on function public.claim_invite() to authenticated;

-- Las familias solo pueden tocar la firma de sus documentos.
create or replace function public.guard_document_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if new.title is distinct from old.title
     or new.description is distinct from old.description
     or new.file_url is distinct from old.file_url
     or new.kind is distinct from old.kind
     or new.child_id is distinct from old.child_id
     or new.house_id is distinct from old.house_id then
    raise exception 'Solo puedes subir el documento firmado.';
  end if;
  if new.status not in ('firmado','pendiente') then
    raise exception 'Estado no permitido.';
  end if;
  return new;
end $$;

drop trigger if exists trg_guard_document_update on public.documents;
create trigger trg_guard_document_update before update on public.documents
for each row execute function public.guard_document_update();

-- -------------------------------------------------------------------
-- 3. RLS
-- -------------------------------------------------------------------

alter table public.houses     enable row level security;
alter table public.profiles   enable row level security;
alter table public.children   enable row level security;
alter table public.guardians  enable row level security;
alter table public.daily_logs enable row level security;
alter table public.supplies   enable row level security;
alter table public.posts      enable row level security;
alter table public.documents  enable row level security;
alter table public.invites    enable row level security;

-- houses
drop policy if exists houses_select on public.houses;
create policy houses_select on public.houses for select to authenticated
  using (id = public.my_house_id());
drop policy if exists houses_update on public.houses;
create policy houses_update on public.houses for update to authenticated
  using (id = public.my_house_id() and public.is_admin())
  with check (id = public.my_house_id() and public.is_admin());

-- profiles: cada uno se ve a sí mismo; la madre de día ve a todos los de su casa
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or (house_id = public.my_house_id() and public.is_admin()));
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or (house_id = public.my_house_id() and public.is_admin()))
  with check (house_id = public.my_house_id());
drop policy if exists profiles_delete on public.profiles;
create policy profiles_delete on public.profiles for delete to authenticated
  using (house_id = public.my_house_id() and public.is_admin() and id <> auth.uid());

-- children
drop policy if exists children_select on public.children;
create policy children_select on public.children for select to authenticated
  using (house_id = public.my_house_id()
         and (public.is_admin() or id in (select public.my_child_ids())));
drop policy if exists children_write on public.children;
create policy children_write on public.children for all to authenticated
  using (house_id = public.my_house_id() and public.is_admin())
  with check (house_id = public.my_house_id() and public.is_admin());

-- guardians
drop policy if exists guardians_select on public.guardians;
create policy guardians_select on public.guardians for select to authenticated
  using (profile_id = auth.uid()
         or exists (select 1 from public.children c
                    where c.id = child_id and c.house_id = public.my_house_id()
                      and public.is_admin()));
drop policy if exists guardians_write on public.guardians;
create policy guardians_write on public.guardians for all to authenticated
  using (public.is_admin() and exists (select 1 from public.children c
          where c.id = child_id and c.house_id = public.my_house_id()))
  with check (public.is_admin() and exists (select 1 from public.children c
          where c.id = child_id and c.house_id = public.my_house_id()));

-- daily_logs
drop policy if exists logs_select on public.daily_logs;
create policy logs_select on public.daily_logs for select to authenticated
  using (house_id = public.my_house_id()
         and (public.is_admin() or child_id in (select public.my_child_ids())));
drop policy if exists logs_write on public.daily_logs;
create policy logs_write on public.daily_logs for all to authenticated
  using (house_id = public.my_house_id() and public.is_admin())
  with check (house_id = public.my_house_id() and public.is_admin());

-- supplies
drop policy if exists supplies_select on public.supplies;
create policy supplies_select on public.supplies for select to authenticated
  using (house_id = public.my_house_id()
         and (public.is_admin() or child_id in (select public.my_child_ids())));
drop policy if exists supplies_write on public.supplies;
create policy supplies_write on public.supplies for all to authenticated
  using (house_id = public.my_house_id() and public.is_admin())
  with check (house_id = public.my_house_id() and public.is_admin());

-- posts: la familia solo ve su curso en adelante
drop policy if exists posts_select on public.posts;
create policy posts_select on public.posts for select to authenticated
  using (house_id = public.my_house_id()
         and (public.is_admin()
              or (published and public.post_visible(school_year))));
drop policy if exists posts_write on public.posts;
create policy posts_write on public.posts for all to authenticated
  using (house_id = public.my_house_id() and public.is_admin())
  with check (house_id = public.my_house_id() and public.is_admin());

-- documents
drop policy if exists documents_select on public.documents;
create policy documents_select on public.documents for select to authenticated
  using (house_id = public.my_house_id()
         and (public.is_admin() or child_id is null
              or child_id in (select public.my_child_ids())));
drop policy if exists documents_insert on public.documents;
create policy documents_insert on public.documents for insert to authenticated
  with check (house_id = public.my_house_id() and public.is_admin());
drop policy if exists documents_delete on public.documents;
create policy documents_delete on public.documents for delete to authenticated
  using (house_id = public.my_house_id() and public.is_admin());
-- update: admin todo; familia solo la firma (lo limita el trigger de arriba)
drop policy if exists documents_update on public.documents;
create policy documents_update on public.documents for update to authenticated
  using (house_id = public.my_house_id()
         and (public.is_admin() or child_id in (select public.my_child_ids())))
  with check (house_id = public.my_house_id());

-- invites: solo la madre de día
drop policy if exists invites_all on public.invites;
create policy invites_all on public.invites for all to authenticated
  using (house_id = public.my_house_id() and public.is_admin())
  with check (house_id = public.my_house_id() and public.is_admin());

-- -------------------------------------------------------------------
-- 3bis. PERMISOS DE TABLA
--   Supabase ya concede esto por defecto a anon/authenticated, pero lo
--   dejamos explícito para que el esquema se baste a sí mismo. Quien
--   decide qué FILAS se ven son las políticas RLS de arriba.
-- -------------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

-- -------------------------------------------------------------------
-- 4. STORAGE
-- -------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', false), ('papeles', 'papeles', false)
on conflict (id) do nothing;

-- Convención de rutas: <house_id>/<lo-que-sea>
drop policy if exists storage_read on storage.objects;
create policy storage_read on storage.objects for select to authenticated
  using (bucket_id in ('fotos','papeles')
         and (storage.foldername(name))[1] = public.my_house_id()::text);

drop policy if exists storage_write on storage.objects;
create policy storage_write on storage.objects for insert to authenticated
  with check (bucket_id in ('fotos','papeles')
              and (storage.foldername(name))[1] = public.my_house_id()::text);

drop policy if exists storage_update on storage.objects;
create policy storage_update on storage.objects for update to authenticated
  using (bucket_id in ('fotos','papeles')
         and (storage.foldername(name))[1] = public.my_house_id()::text);


-- ===================================================================
--  5. ALTA DE LA PRIMERA CASA
--
--  👉 CAMBIA SOLO LAS 6 LÍNEAS DE "configura aquí" Y EJECUTA.
--
--  Esto crea la casa y deja invitada a la madre de día como admin.
--  A partir de ahí, ella entra en la app con ese correo y da de alta
--  a los peques y a las familias desde el móvil. No hay que volver
--  a tocar SQL nunca más.
-- ===================================================================

do $$
declare
  ---------------------------- configura aquí ----------------------------
  v_admin_email text := 'latribudezurbano@gmail.com';            -- email REAL de la madre de día
  v_admin_name  text := 'Nebaí';
  v_slug        text := 'la-tribu-de-zurbano';
  v_name        text := 'La Tribu de Zurbano';
  v_tagline     text := 'Un hogar en Chamberí · 0-3 años';
  v_instagram   text := 'https://instagram.com/la_tribu_de_zurbano';
  v_website     text := 'https://latribudezurbano.carrd.co/';
  v_brand       text := '#8a6a52';   -- color de marca (barro)
  v_bg          text := '#faf7f4';   -- color de fondo
  ------------------------------------------------------------------------
  v_house uuid;
  v_year  text;
begin
  if v_admin_email like 'cambia-esto@%' or position('@' in v_admin_email) = 0 then
    raise exception 'Pon el email real de la madre de día en v_admin_email antes de ejecutar.';
  end if;

  -- Curso escolar actual (en España empieza en septiembre)
  v_year := case when extract(month from current_date) >= 9
                 then extract(year from current_date)::int || '-' || (extract(year from current_date)::int + 1)
                 else (extract(year from current_date)::int - 1) || '-' || extract(year from current_date)::int
            end;

  insert into public.houses (slug, name, tagline, instagram_url, website_url,
                            brand_color, bg_color, current_school_year, plan, trial_ends_at)
  values (v_slug, v_name, v_tagline, v_instagram, v_website,
          v_brand, v_bg, v_year, 'trial', current_date + 30)
  on conflict (slug) do update set name = excluded.name
  returning id into v_house;

  if v_house is null then
    select id into v_house from public.houses where slug = v_slug;
  end if;

  insert into public.invites (house_id, email, full_name, role)
  values (v_house, lower(v_admin_email), v_admin_name, 'admin')
  on conflict (house_id, email) do update
    set role = 'admin', full_name = excluded.full_name, accepted_at = null;

  raise notice 'Casa "%" creada. Ya puedes entrar en la app con %', v_name, v_admin_email;
end $$;

-- ===================================================================
--  COMPROBACIONES RÁPIDAS (opcional, pero recomendado)
-- ===================================================================
-- Debe devolver 1 casa y 1 invitación de admin pendiente:
--   select name, slug, current_school_year, plan from public.houses;
--   select email, role, accepted_at from public.invites;
--
-- Todas las tablas deben tener rowsecurity = true:
--   select tablename, rowsecurity from pg_tables
--    where schemaname = 'public' order by tablename;
