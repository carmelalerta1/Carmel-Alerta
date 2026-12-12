-- Avisos push: subscripcions dels dispositius + trigger que avisa la funció «send-push» a cada canvi d'estat.
-- Només suma. Substitueix <PROJECT_REF> pel de Supabase si es reutilitza en un altre projecte.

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
