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
