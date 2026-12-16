-- Inici de sessió amb Google: el perfil es crea amb el nom de Google.
-- Aditiva: només substitueix la funció del trigger on_auth_user_created.
-- El nom d'usuari ha de ser únic i tenir entre 3 i 20 caràcters.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  base text;
  uname text;
begin
  base := nullif(trim(new.raw_user_meta_data->>'username'), '');
  if base is not null then
    uname := base;
  else
    -- Google envia full_name / name; deixem només lletres, xifres i _
    base := nullif(regexp_replace(
      coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
      '[^[:alnum:]_]+', '', 'g'), '');
    if base is null or char_length(base) < 3 then
      uname := 'vei' || substr(new.id::text, 1, 6);
    else
      uname := left(base, 14) || '_' || substr(new.id::text, 1, 4);
    end if;
  end if;
  insert into public.profiles (id, username) values (new.id, uname);
  return new;
end $$;
