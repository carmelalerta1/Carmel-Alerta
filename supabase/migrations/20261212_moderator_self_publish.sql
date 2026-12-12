-- Els moderadors poden publicar directament les seves incidències (verificant-les), però sense guanyar punts.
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
