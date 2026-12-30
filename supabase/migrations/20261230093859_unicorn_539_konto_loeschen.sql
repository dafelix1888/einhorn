-- Konto selbst löschen (UNICORN-539, Auftrag von Felix, 30. Dezember): Löscht die Function „konto“ ein Konto, geht alles mit, was daran
-- hängt. Nur Belege für Käufe bleiben (10 Jahre, § 147 AO, LEG-16), dann ohne Verbindung zum Konto. Vorher hätte das Löschen eines
-- Kontos sie mitgenommen. Die eigenen Käufe liest weiter nur, wem sie gehören: Zeilen ohne Konto sieht niemand außer dem Server.
alter table public.kaeufe alter column owner drop not null;
alter table public.kaeufe drop constraint if exists kaeufe_owner_fkey;
alter table public.kaeufe add constraint kaeufe_owner_fkey foreign key (owner) references auth.users(id) on delete set null;
