-- Esborrar incidències (l'autor només les seves; els moderadors totes) i referència oficial de l'Ajuntament.
-- Només suma: una columna nova, dues funcions i una política de fotos. No canvia res d'existent.

alter table public.incidents
  add column if not exists official_ref text check (official_ref is null or char_length(official_ref) <= 40);

-- Esborra una incidència (i, per cascada, els seus suports, historial i seguiments).
-- Retorna la URL de la foto perquè el client en retiri el fitxer.
create or replace function public.delete_incident(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v public.incidents;
begin
  if auth.uid() is null then raise exception 'Cal iniciar sessió'; end if;
  select * into v from public.incidents where id = p_id for update;
  if not found then raise exception 'Incidència no trobada'; end if;
  if v.author_id <> auth.uid() and not public.is_moderator() then
    raise exception 'Només pots esborrar les teves incidències';
  end if;
  delete from public.incidents where id = p_id;
  return v.photo_url;
end $$;

revoke all on function public.delete_incident(uuid) from public, anon;
grant execute on function public.delete_incident(uuid) to authenticated;

-- Referència que l'Ajuntament dóna en rebre l'avís. Només moderadors.
create or replace function public.set_incident_ref(p_id uuid, p_ref text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'Només moderadors'; end if;
  update public.incidents set official_ref = nullif(left(trim(coalesce(p_ref, '')), 40), '') where id = p_id;
  if not found then raise exception 'Incidència no trobada'; end if;
end $$;

revoke all on function public.set_incident_ref(uuid, text) from public, anon;
grant execute on function public.set_incident_ref(uuid, text) to authenticated;

-- Els moderadors també poden retirar la foto d'una incidència d'un altre usuari (els autors ja poden retirar les seves).
drop policy if exists "photos delete moderators" on storage.objects;
create policy "photos delete moderators" on storage.objects for delete to authenticated
  using (bucket_id = 'incident-photos' and public.is_moderator());
