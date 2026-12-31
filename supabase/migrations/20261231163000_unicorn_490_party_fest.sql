-- Party fest (UNICORN-490): Ob eine Party die Tour kaufen muss, zählt nur parties.erstellt und parties.thema. Beides
-- dürfen Eltern nicht selbst schreiben: erstellt setzt der Server beim ersten Sichern, danach bleiben erstellt und thema.
-- Nur für angemeldete Eltern (Rolle authenticated, per set role); der Server selbst (service_role) bleibt frei.
create or replace function public.parties_fest() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user <> 'authenticated' then return new; end if;
  if tg_op = 'INSERT' then new.erstellt := now();
  else new.erstellt := old.erstellt; new.thema := old.thema;
  end if;
  return new;
end $$;
drop trigger if exists parties_fest on public.parties;
create trigger parties_fest before insert or update on public.parties for each row execute function public.parties_fest();
