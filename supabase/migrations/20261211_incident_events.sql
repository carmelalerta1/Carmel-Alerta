-- Historial d'estats: permet mostrar quan es va comunicar cada incidència i quant va tardar a resoldre's.
-- Només suma: una taula nova + un trigger. No toca res d'existent.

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
