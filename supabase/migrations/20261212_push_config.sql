-- Claus VAPID de l'aplicació: les genera la Edge Function «send-push» la primera vegada i les desa aquí.
-- Sense polítiques RLS: només hi accedeix el rol de servei (la funció). La clau pública es serveix per GET.
create table if not exists public.push_config (
  id int primary key default 1 check (id = 1),
  public_key text not null,
  private_key text not null,
  created_at timestamptz not null default now()
);
alter table public.push_config enable row level security;

-- La Edge Function usa el rol de servei: cal donar-li permisos explícits a les taules noves.
grant select, insert on public.push_config to service_role;
grant select, delete on public.push_subscriptions to service_role;
grant select, update on public.incident_events to service_role;
grant select on public.incidents to service_role;
grant select on public.votes to service_role;
