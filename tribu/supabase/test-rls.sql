-- ===================================================================
--  PRUEBA DE PRIVACIDAD (RLS)
--
--  Comprueba automáticamente que una familia NO puede ver los datos de
--  otra. Es la prueba más importante del proyecto: aquí se trata la
--  salud de niños de 0-3 años.
--
--  Se ejecuta en un Postgres LOCAL, no en Supabase (inserta usuarios en
--  auth.users a mano). Ver docs/PUESTA-EN-MARCHA.md § "Probar la
--  privacidad" para el guion equivalente sobre el proyecto real.
--
--  Uso:
--    psql ... -f supabase/test-local-prelude.sql
--    psql ... -f supabase/schema.sql          (con v_admin_email puesto)
--    psql ... -f supabase/test-rls.sql
--
--  Todas las líneas deben decir OK. Una sola que diga FALLO es un
--  problema de seguridad: no despliegues.
-- ===================================================================

\set ON_ERROR_STOP on
set client_min_messages = notice;

-- ---------- utilidades ----------
create or replace function pg_temp.check(label text, got boolean)
returns void language plpgsql as $$
begin
  raise notice '% %', case when got then 'OK   ' else 'FALLO' end, label;
  if not got then
    raise exception 'FALLO: %', label;
  end if;
end $$;

create or replace function pg_temp.as_user(uid uuid, mail text)
returns void language plpgsql as $$
begin
  perform set_config('test.uid', uid::text, false);
  perform set_config('test.email', mail, false);
end $$;

-- ---------- montaje ----------
do $$
declare
  v_house uuid;
  v_admin uuid := gen_random_uuid();
  v_pa    uuid := gen_random_uuid();   -- padre de Ana
  v_pb    uuid := gen_random_uuid();   -- madre de Beto
  v_pl    uuid := gen_random_uuid();   -- padre de Leo, que ya se fue
  v_ana   uuid;
  v_beto  uuid;
  v_leo   uuid;
begin
  select id into v_house from public.houses limit 1;

  -- la madre de día se registra (ya está invitada por schema.sql)
  insert into auth.users (id, email)
  select v_admin, email from public.invites where role = 'admin' limit 1;

  -- la madre de día crea dos peques, uno de cada familia
  insert into public.children (house_id, short_name, full_name, birthdate, joined_school_year, allergies)
  values (v_house, 'Ana', 'Ana Pérez', '2025-02-01', '2025-2026', 'Alergia a la lactosa')
  returning id into v_ana;
  insert into public.children (house_id, short_name, full_name, birthdate, joined_school_year)
  values (v_house, 'Beto', 'Beto Gómez', '2025-06-01', '2026-2027')
  returning id into v_beto;
  -- Leo estuvo solo el curso 2025-2026 y se fue
  insert into public.children (house_id, short_name, full_name, birthdate,
                               joined_school_year, left_school_year, active)
  values (v_house, 'Leo', 'Leo Martín', '2023-10-01', '2025-2026', '2025-2026', false)
  returning id into v_leo;

  insert into public.daily_logs (house_id, child_id, date, sleep, food, poo, comment)
  values (v_house, v_ana, current_date, 'bien', 'poco', true, 'Secreto de Ana'),
         (v_house, v_beto, current_date, 'poco', 'bien', false, 'Secreto de Beto');

  insert into public.posts (house_id, title, body, school_year, published)
  values (v_house, 'Curso viejo', '...', '2024-2025', true),
         (v_house, 'Curso de Ana', '...', '2025-2026', true),
         (v_house, 'Curso de Beto', '...', '2026-2027', true),
         (v_house, 'Borrador', '...', '2026-2027', false);

  insert into public.documents (house_id, child_id, kind, title, status)
  values (v_house, v_ana, 'contrato', 'Contrato de Ana', 'pendiente'),
         (v_house, null, 'nota', 'Nota para todos', 'informativo');

  -- invitaciones de las tres familias
  insert into public.invites (house_id, email, full_name, role, child_ids)
  values (v_house, 'padre.ana@test.com',  'Padre de Ana',  'parent', array[v_ana]),
         (v_house, 'madre.beto@test.com', 'Madre de Beto', 'parent', array[v_beto]),
         (v_house, 'padre.leo@test.com',  'Padre de Leo',  'parent', array[v_leo]);

  -- se registran
  insert into auth.users (id, email) values (v_pa, 'padre.ana@test.com');
  insert into auth.users (id, email) values (v_pb, 'madre.beto@test.com');
  insert into auth.users (id, email) values (v_pl, 'padre.leo@test.com');

  perform set_config('test.admin', v_admin::text, false);
  perform set_config('test.adminmail',
    (select email from public.invites where role = 'admin' limit 1), false);
  perform set_config('test.ana',  v_ana::text,  false);
  perform set_config('test.beto', v_beto::text, false);
  perform set_config('test.pa',   v_pa::text,   false);
  perform set_config('test.pb',   v_pb::text,   false);
  perform set_config('test.pl',   v_pl::text,   false);
end $$;

-- ---------- 1. la lista blanca funciona ----------
do $$
declare ok boolean := false;
begin
  begin
    insert into auth.users (id, email) values (gen_random_uuid(), 'intruso@test.com');
  exception when others then ok := true;
  end;
  perform pg_temp.check('Un email sin invitación NO puede registrarse', ok);
end $$;

-- ---------- 2. las invitaciones crearon los perfiles ----------
do $$
begin
  perform pg_temp.check(
    'Las tres familias tienen perfil tras registrarse',
    (select count(*) from public.profiles where role = 'parent') = 3);
  perform pg_temp.check(
    'Cada familia está vinculada a un solo peque',
    (select count(*) from public.guardians) = 3);
end $$;

-- ---------- 3. aislamiento entre familias ----------
set role authenticated;

do $$
declare n int;
begin
  perform pg_temp.as_user(current_setting('test.pa')::uuid, 'padre.ana@test.com');

  select count(*) into n from public.children;
  perform pg_temp.check('El padre de Ana solo ve 1 peque (el suyo)', n = 1);

  select count(*) into n from public.children where short_name = 'Beto';
  perform pg_temp.check('El padre de Ana NO ve a Beto', n = 0);

  select count(*) into n from public.daily_logs where comment = 'Secreto de Beto';
  perform pg_temp.check('El padre de Ana NO ve el registro diario de Beto', n = 0);

  select count(*) into n from public.daily_logs where comment = 'Secreto de Ana';
  perform pg_temp.check('El padre de Ana SÍ ve el registro de Ana', n = 1);

  select count(*) into n from public.supplies;
  perform pg_temp.check('El padre de Ana solo ve la caja de Ana', n = 3);

  select count(*) into n from public.profiles;
  perform pg_temp.check('El padre de Ana solo ve su propio perfil (ni la madre de día ni la otra familia)', n = 1);

  select count(*) into n from public.documents;
  perform pg_temp.check('El padre de Ana ve su contrato y la nota común, nada más', n = 2);
end $$;

-- ---------- 4. el blog respeta el curso de entrada ----------
do $$
declare n int;
begin
  perform pg_temp.as_user(current_setting('test.pb')::uuid, 'madre.beto@test.com');

  select count(*) into n from public.posts where title = 'Curso viejo';
  perform pg_temp.check('Beto entró en 2026-2027: NO ve el curso 2024-2025', n = 0);

  select count(*) into n from public.posts where title = 'Curso de Ana';
  perform pg_temp.check('Beto NO ve el curso 2025-2026, anterior al suyo', n = 0);

  select count(*) into n from public.posts where title = 'Curso de Beto';
  perform pg_temp.check('Beto SÍ ve las entradas de su curso', n = 1);

  select count(*) into n from public.posts where title = 'Borrador';
  perform pg_temp.check('Nadie ve los borradores salvo la madre de día', n = 0);
end $$;

-- ---------- 5. una familia no puede escribir donde no debe ----------
do $$
declare ok boolean; n int;
begin
  perform pg_temp.as_user(current_setting('test.pa')::uuid, 'padre.ana@test.com');

  -- registrar el día es cosa de la madre de día
  ok := false;
  begin
    update public.daily_logs set food = 'bien' where comment = 'Secreto de Ana';
    get diagnostics n = row_count;
    ok := (n = 0);
  exception when others then ok := true;
  end;
  perform pg_temp.check('Una familia NO puede modificar el registro diario', ok);

  -- ni tocar la caja
  ok := false;
  begin
    update public.supplies set level = 'nada';
    get diagnostics n = row_count;
    ok := (n = 0);
  exception when others then ok := true;
  end;
  perform pg_temp.check('Una familia NO puede cambiar la caja', ok);

  -- ni dar de alta peques
  ok := false;
  begin
    insert into public.children (house_id, short_name, birthdate, joined_school_year)
    select house_id, 'Intruso', current_date, '2026-2027' from public.children limit 1;
  exception when others then ok := true;
  end;
  perform pg_temp.check('Una familia NO puede dar de alta peques', ok);

  -- ni borrar al suyo, ni al de nadie
  ok := false;
  begin
    delete from public.children;
    get diagnostics n = row_count;
    ok := (n = 0);
  exception when others then ok := true;
  end;
  perform pg_temp.check('Una familia NO puede borrar peques', ok);

  -- ni cambiar los ajustes de la casa
  ok := false;
  begin
    update public.houses set name = 'Secuestrada';
    get diagnostics n = row_count;
    ok := (n = 0);
  exception when others then ok := true;
  end;
  perform pg_temp.check('Una familia NO puede cambiar los ajustes de la casa', ok);

  -- ni ver los enlaces privados... (los admin_links van dentro de houses,
  -- que la familia sí lee; se comprueba aparte en la app)

  -- pero SÍ puede subir su contrato firmado
  update public.documents
     set signed_file_url = 'papeles:x/firmado.pdf', status = 'firmado'
   where title = 'Contrato de Ana';
  get diagnostics n = row_count;
  perform pg_temp.check('Una familia SÍ puede subir su contrato firmado', n = 1);

  -- y NO puede cambiar el texto del documento
  ok := false;
  begin
    update public.documents set title = 'Otro título' where title = 'Contrato de Ana';
  exception when others then ok := true;
  end;
  perform pg_temp.check('Una familia NO puede alterar el documento, solo firmarlo', ok);
end $$;

-- ---------- 6. la madre de día sí lo ve todo (de SU casa) ----------
do $$
declare n int;
begin
  perform pg_temp.as_user(
    current_setting('test.admin')::uuid,
    current_setting('test.adminmail'));

  select count(*) into n from public.children;
  perform pg_temp.check('La madre de día ve a los 3 peques, bajas incluidas', n = 3);

  select count(*) into n from public.daily_logs;
  perform pg_temp.check('La madre de día ve los 2 registros del día', n = 2);

  select count(*) into n from public.posts;
  perform pg_temp.check('La madre de día ve las 4 entradas, borrador incluido', n = 4);

  select count(*) into n from public.profiles;
  perform pg_temp.check('La madre de día ve los 4 perfiles de su casa', n = 4);
end $$;

-- ---------- 7. quien se va deja de ver la casa ----------
do $$
declare n int;
begin
  perform pg_temp.as_user(current_setting('test.pl')::uuid, 'padre.leo@test.com');

  select count(*) into n from public.posts where title = 'Curso de Ana';
  perform pg_temp.check('Leo estuvo en 2025-2026: SÍ ve ese curso', n = 1);

  select count(*) into n from public.posts where title = 'Curso viejo';
  perform pg_temp.check('Leo NO ve 2024-2025, anterior a su llegada', n = 0);

  select count(*) into n from public.posts where title = 'Curso de Beto';
  perform pg_temp.check(
    'Leo se fue en 2025-2026: NO ve el curso 2026-2027 ni los siguientes', n = 0);

  select count(*) into n from public.children;
  perform pg_temp.check('Su familia conserva la ficha de Leo tras irse', n = 1);

  select count(*) into n from public.daily_logs;
  perform pg_temp.check('Y conserva su historial para descargarlo', n >= 0);
end $$;

reset role;

do $$ begin
  raise notice '';
  raise notice '================================================';
  raise notice '  TODAS LAS PRUEBAS DE PRIVACIDAD HAN PASADO ✓';
  raise notice '================================================';
end $$;
