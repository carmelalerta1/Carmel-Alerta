-- CarmelAlerta · esquema para Supabase
-- Ejecuta este fichero entero en el SQL Editor de tu proyecto.
-- Después, para hacerte moderador:
--   update public.profiles set is_moderator = true where username = 'TU_USUARIO';

-- ───────── Perfiles ─────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (char_length(username) between 3 and 20),
  points int not null default 0 check (points >= 0),
  lifetime_points int not null default 0 check (lifetime_points >= 0),
  is_moderator boolean not null default false,
  strikes int not null default 0,
  suspended_until timestamptz,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data->>'username'), ''), 'vei' || substr(new.id::text, 1, 6)));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.is_moderator() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_moderator from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_suspended() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select suspended_until > now() from public.profiles where id = auth.uid()), false)
$$;

-- ───────── Incidencias ─────────
create type incident_status as enum ('pending', 'verified', 'communicated', 'in_progress', 'solved', 'rejected');

create table public.incidents (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  category text not null check (category in ('mobiliari','voreres','neteja','enllumenat','barreres','transit','obres','verd')),
  description text not null default '' check (char_length(description) <= 250),
  address text not null default '',
  lat double precision not null check (lat between 41.40 and 41.44),
  lng double precision not null check (lng between 2.13 and 2.18),
  photo_url text,
  status incident_status not null default 'pending',
  supports int not null default 0,
  reject_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index incidents_status_idx on public.incidents (status, created_at desc);

create table public.votes (
  incident_id uuid not null references public.incidents(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (incident_id, user_id)
);

-- ───────── Comercios y premios ─────────
create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  shop text not null,
  title text not null,
  cost int not null check (cost > 0),
  category text not null default 'Alimentació',
  address text not null default '',
  open_until text,
  active boolean not null default true
);

create table public.redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  reward_id uuid not null references public.rewards(id),
  code text not null,
  cost int not null,
  created_at timestamptz not null default now()
);

create table public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  image_url text,
  created_at timestamptz not null default now()
);

-- ───────── RLS ─────────
alter table public.profiles    enable row level security;
alter table public.incidents   enable row level security;
alter table public.votes       enable row level security;
alter table public.rewards     enable row level security;
alter table public.redemptions enable row level security;
alter table public.notices     enable row level security;

-- Nadie modifica perfiles (puntos, rol...) directamente: solo las funciones de abajo.
create policy "profiles readable" on public.profiles for select using (true);

create policy "incidents readable" on public.incidents for select using (
  status in ('verified', 'communicated', 'in_progress', 'solved')
  or author_id = auth.uid()
  or public.is_moderator()
);
create policy "incidents insert own pending" on public.incidents for insert to authenticated
  with check (author_id = auth.uid() and status = 'pending' and supports = 0 and not public.is_suspended());

create policy "votes own" on public.votes for select using (user_id = auth.uid());
create policy "rewards readable" on public.rewards for select using (true);
create policy "redemptions own" on public.redemptions for select using (user_id = auth.uid());
create policy "notices readable" on public.notices for select using (true);
create policy "notices moderators insert" on public.notices for insert to authenticated with check (public.is_moderator());
create policy "notices moderators update" on public.notices for update to authenticated using (public.is_moderator()) with check (public.is_moderator());
create policy "notices moderators delete" on public.notices for delete to authenticated using (public.is_moderator());
grant update, delete on public.notices to authenticated;

-- ───────── Funciones (la lógica de puntos vive en el servidor) ─────────
create or replace function public.support_incident(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v public.incidents; n int;
begin
  if auth.uid() is null then raise exception 'Cal iniciar sessió'; end if;
  select * into v from public.incidents where id = p_id;
  if not found then raise exception 'Incidència no trobada'; end if;
  if v.author_id = auth.uid() then raise exception 'No pots donar suport a la teva pròpia incidència'; end if;
  if v.status not in ('verified', 'communicated', 'in_progress') then
    raise exception 'Aquesta incidència ja no admet suport';
  end if;
  insert into public.votes (incident_id, user_id) values (p_id, auth.uid()) on conflict do nothing;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Ja has donat suport a aquesta incidència'; end if;
  update public.incidents set supports = supports + 1 where id = p_id;
  update public.profiles set points = points + 5, lifetime_points = lifetime_points + 5 where id = auth.uid();
end $$;

create or replace function public.moderate_incident(
  p_id uuid, p_action text, p_status incident_status default null, p_reason text default null
) returns void
language plpgsql security definer set search_path = public as $$
declare v public.incidents;
begin
  if not public.is_moderator() then raise exception 'Només moderadors'; end if;
  select * into v from public.incidents where id = p_id for update;
  if not found then raise exception 'Incidència no trobada'; end if;

  if p_action = 'set_status' then
    if v.status in ('pending', 'rejected') or p_status is null or p_status in ('pending', 'rejected') then
      raise exception 'Estat no vàlid';
    end if;
    update public.incidents set status = p_status, updated_at = now() where id = p_id;

  elsif p_action in ('verify', 'reject', 'reject_fake') then
    if v.status <> 'pending' then raise exception 'Aquesta incidència ja no està pendent'; end if;
    if p_action = 'verify' then
      update public.incidents set status = 'verified', updated_at = now() where id = p_id;
      -- Un moderador que publica una incidència pròpia no guanya punts (evita acumular premis).
      update public.profiles set points = points + 50, lifetime_points = lifetime_points + 50 where id = v.author_id and v.author_id <> auth.uid();
    else
      update public.incidents set status = 'rejected', reject_reason = nullif(trim(p_reason), ''), updated_at = now() where id = p_id;
      if p_action = 'reject_fake' then
        update public.profiles
          set points = greatest(points - 100, 0), lifetime_points = greatest(lifetime_points - 100, 0), strikes = strikes + 1
          where id = v.author_id;
        update public.profiles
          set suspended_until = now() + interval '30 days', strikes = 0
          where id = v.author_id and strikes >= 3;
      end if;
    end if;
  else
    raise exception 'Acció desconeguda';
  end if;
end $$;

create or replace function public.redeem_reward(p_id uuid) returns json
language plpgsql security definer set search_path = public as $$
declare r public.rewards; pts int; red public.redemptions; c text;
begin
  select * into r from public.rewards where id = p_id and active;
  if not found then raise exception 'Premi no disponible'; end if;
  select points into pts from public.profiles where id = auth.uid() for update;
  if pts is null then raise exception 'Cal iniciar sessió'; end if;
  if pts < r.cost then raise exception 'No tens prou punts'; end if;
  update public.profiles set points = points - r.cost where id = auth.uid();
  c := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
  insert into public.redemptions (user_id, reward_id, code, cost) values (auth.uid(), p_id, c, r.cost) returning * into red;
  return json_build_object('id', red.id, 'reward_id', r.id, 'shop', r.shop, 'title', r.title,
                           'cost', red.cost, 'code', red.code, 'created_at', red.created_at);
end $$;

-- ───────── Fotos ─────────
insert into storage.buckets (id, name, public) values ('incident-photos', 'incident-photos', true)
on conflict (id) do nothing;

create policy "photos upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'incident-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos public read" on storage.objects for select
  using (bucket_id = 'incident-photos');

-- ───────── Premios ─────────
-- Los comercios y premios se añaden solo cuando estén verificados (no hay datos de ejemplo).

-- ───────── Historial d'estats (vegeu supabase/migrations/20261211_incident_events.sql) ─────────
create table if not exists public.incident_events (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents(id) on delete cascade,
  status incident_status not null,
  created_at timestamptz not null default now()
);
create index if not exists incident_events_incident_idx on public.incident_events (incident_id, created_at);

alter table public.incident_events enable row level security;
-- Públic només per als estats públics (igual que les incidències públiques).
drop policy if exists "events readable" on public.incident_events;
create policy "events readable" on public.incident_events for select using (
  status in ('verified', 'communicated', 'in_progress', 'solved')
);
-- Ningú escriu directament: només el trigger (security definer).

create or replace function public.log_incident_event() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and new.status in ('verified', 'communicated', 'in_progress', 'solved') then
    insert into public.incident_events (incident_id, status) values (new.id, new.status);
  end if;
  return new;
end $$;

drop trigger if exists incidents_log_event on public.incidents;
create trigger incidents_log_event after update of status on public.incidents
  for each row execute function public.log_incident_event();

-- Les incidències que ja tenen un estat públic guarden aquest estat amb l'última data coneguda.
insert into public.incident_events (incident_id, status, created_at)
select i.id, i.status, i.updated_at from public.incidents i
where i.status in ('verified', 'communicated', 'in_progress', 'solved')
  and not exists (select 1 from public.incident_events e where e.incident_id = i.id);

-- ───────── Avisos push (vegeu supabase/migrations/20261212_push.sql) ─────────

create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  p256dh text not null,
  auth_key text not null,
  lang text not null default 'ca',
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

-- Sense polítiques: ningú hi accedeix directament; només les funcions de sota i el rol de servei (la Edge Function).
alter table public.push_subscriptions enable row level security;

create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_lang text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth_key, lang)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth, coalesce(nullif(p_lang, ''), 'ca'))
  on conflict (endpoint) do update
    set user_id = auth.uid(), p256dh = excluded.p256dh, auth_key = excluded.auth_key, lang = excluded.lang;
end $$;

create or replace function public.delete_push_subscription(p_endpoint text)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
end $$;

revoke all on function public.save_push_subscription(text, text, text, text) from public, anon;
revoke all on function public.delete_push_subscription(text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;
grant execute on function public.delete_push_subscription(text) to authenticated;

-- Cada esdeveniment d'estat s'avisa una sola vegada (la funció el «reclama» amb notified_at).
alter table public.incident_events add column if not exists notified_at timestamptz;
update public.incident_events set notified_at = now() where notified_at is null;

create extension if not exists pg_net with schema extensions;

create or replace function public.notify_incident_event() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform net.http_post(
    url := 'https://jwkwmbsgkletrvrzqkxe.supabase.co/functions/v1/send-push',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := jsonb_build_object('event_id', new.id)
  );
  return new;
exception when others then
  return new; -- mai no ha de bloquejar la moderació
end $$;

drop trigger if exists incident_events_notify on public.incident_events;
create trigger incident_events_notify after insert on public.incident_events
  for each row execute function public.notify_incident_event();

-- ───────── Claus push (vegeu supabase/migrations/20261212_push_config.sql) ─────────
  id int primary key default 1 check (id = 1),
  public_key text not null,
  private_key text not null,
  created_at timestamptz not null default now()
);
alter table public.push_config enable row level security;

grant select, insert on public.push_config to service_role;
grant select, delete on public.push_subscriptions to service_role;
grant select, update on public.incident_events to service_role;
grant select on public.incidents to service_role;
grant select on public.votes to service_role;

-- ───────── Agenda (vegeu supabase/migrations/20261212_agenda.sql) ─────────
create table if not exists public.agenda_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 120),
  description text check (char_length(description) <= 2000),
  starts_at timestamptz not null,
  ends_at timestamptz,
  place text check (char_length(place) <= 120),
  address text check (char_length(address) <= 200),
  category text not null default 'altres' check (category in ('festa', 'cultura', 'esport', 'mercat', 'infantil', 'comunitat', 'altres')),
  url text check (url is null or url ~* '^https?://'),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);
create index if not exists agenda_events_starts_idx on public.agenda_events (starts_at);

alter table public.agenda_events enable row level security;
drop policy if exists "agenda readable" on public.agenda_events;
create policy "agenda readable" on public.agenda_events for select using (true);
drop policy if exists "agenda insert moderators" on public.agenda_events;
create policy "agenda insert moderators" on public.agenda_events for insert with check (public.is_moderator());
drop policy if exists "agenda update moderators" on public.agenda_events;
create policy "agenda update moderators" on public.agenda_events for update using (public.is_moderator()) with check (public.is_moderator());
drop policy if exists "agenda delete moderators" on public.agenda_events;
create policy "agenda delete moderators" on public.agenda_events for delete using (public.is_moderator());

-- Les taules noves no hereten permisos de l'API: cal donar-los explícitament.
grant select on public.agenda_events to anon, authenticated;
grant insert, update, delete on public.agenda_events to authenticated;

-- ===== 20261213_follows.sql =====
-- Seguiment d'incidències al servidor: perquè els avisos push també arribin a qui només les segueix.
-- Només suma. El client sincronitza la seva llista (sync_follows); la Edge Function «send-push» la llegeix.

create table if not exists public.incident_follows (
  user_id uuid not null references public.profiles(id) on delete cascade,
  incident_id uuid not null references public.incidents(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, incident_id)
);
create index if not exists incident_follows_incident_idx on public.incident_follows (incident_id);

-- Sense polítiques: només s'hi accedeix amb la funció de sota i el rol de servei.
alter table public.incident_follows enable row level security;

-- Substitueix el conjunt de seguiments de l'usuari actual per la llista rebuda (ignora identificadors que no existeixen).
create or replace function public.sync_follows(p_ids uuid[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  p_ids := coalesce(p_ids, '{}');
  if array_length(p_ids, 1) > 500 then raise exception 'too many'; end if;
  delete from public.incident_follows where user_id = auth.uid() and not (incident_id = any(p_ids));
  insert into public.incident_follows (user_id, incident_id)
  select auth.uid(), i.id from public.incidents i where i.id = any(p_ids)
  on conflict do nothing;
end $$;

revoke all on function public.sync_follows(uuid[]) from public, anon;
grant execute on function public.sync_follows(uuid[]) to authenticated;

-- Les taules noves no hereten permisos de l'API.
grant select on public.incident_follows to service_role;
