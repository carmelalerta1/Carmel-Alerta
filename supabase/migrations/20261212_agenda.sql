-- Agenda del barri: activitats amb data, hora i lloc. Les llegeix tothom; només els moderadors les gestionen.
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
