-- Tour verkaufen, Server (UNICORN-435). Dieselben Zeilen stehen in server/supabase.sql (Gesamtstand).

-- Tour je Party verkaufen (UNICORN-435, Verkauf ab 1.3.2027, STRAT-8). Ohne Betrag und nicht aktiv: Felix trägt den
-- Betrag ein und schaltet frei. themen = Schatzsuchen, für die die Tour etwas kostet; ab = Stichtag (Partys, die vorher
-- angelegt wurden, bleiben kostenlos); enthaelt = Produkte, die mit dem Kauf mit freigeschaltet sind (z. B. druck_pdf,
-- Entscheidung offen in STRAT-8). Alles nur hier in der Datenbank, nie im Code.
alter table public.produkte add column if not exists themen text[];
alter table public.produkte add column if not exists ab date;
alter table public.produkte add column if not exists enthaelt text[] not null default '{}';
insert into public.produkte (id) values ('tour') on conflict do nothing;
update public.produkte set themen = array['piraten','dino','ritter'] where id = 'tour' and themen is null;
update public.produkte set ab = date '2027-03-01' where id = 'tour' and ab is null;
