-- Neues Datum nach der Feier (UNICORN-509, Fund aus UNICORN-508, Auftrag von Felix, 29. Dezember): Wählen Eltern nach der Party
-- einen neuen Tag, kommt auch die Mail am Morgen nach der Party noch einmal, wie die Mail am Vortag (UNICORN-447).
-- Nur bei einem Tag ab heute: Ein Datum in der Vergangenheit löst keine zweite Mail aus. Häkchen und „Keine Mails mehr“ bleiben,
-- wie sie sind: Ohne Einwilligung kommt nichts (UNICORN-254, LEG-3). Der Datenschutz sagt es dazu (Abschnitt 2).
create or replace function public.party_wieder_erinnern() returns trigger language plpgsql set search_path = public as $$
begin
  if new.nachher_mail_seit is not null and new.nachher_mail_seit is distinct from old.nachher_mail_seit then new.nachher_abbestellt := null; end if;
  if new.vortag_mail_seit is not null and new.vortag_mail_seit is distinct from old.vortag_mail_seit then new.vortag_abbestellt := null; end if;
  if new.datum is distinct from old.datum then
    new.vortag_erinnert_am := null;
    if new.datum >= (now() at time zone 'Europe/Berlin')::date then new.erinnert_am := null; end if;
  end if;
  return new;
end $$;

-- Der Satz am Ende beider Mails stimmt sonst nicht mehr. Nur dieser Satz ändert sich, Rechte und alles andere bleiben.
do $$
declare f regprocedure;
begin
  foreach f in array array['public.erinnerung_nach_party(uuid)'::regprocedure, 'public.erinnerung_vor_party(uuid)'::regprocedure] loop
    execute replace(pg_get_functiondef(f), 'Diese Mail kommt nur einmal, weil', 'Diese Mail kommt einmal je Partytag, weil');
  end loop;
end $$;
