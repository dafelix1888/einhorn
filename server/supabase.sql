-- Zauberspiegel: Datenbank für gespeicherte Partys und geschützte Links.
-- Gesamtstand zum Nachlesen und für die Tests. Eingespielt wird nicht mehr diese Datei: Jede Änderung kommt als neue Datei in
-- supabase/migrations/ und geht nach dem Merge von selbst in die Datenbank (UNICORN-414). Dieselben Zeilen hier nachtragen.
-- Nur für ein neues, leeres Projekt: Dashboard → SQL Editor → einfügen → Run. Kann gefahrlos noch einmal ausgeführt werden.
--
-- Zweitblick (UNICORN-451): Änderungen an dieser Datei mergen erst nach Zustimmung eines anderen Laufs (docs/zweitblick.md).
-- Prinzip:
--  * Eltern, die feiern, melden sich per E-Mail-Code an. Nur sie sehen und ändern ihre Partys (Row Level Security).
--  * Gäste, Vorausgeher und Tablet brauchen kein Konto. Sie bekommen einen Link mit einem langen Zufallsschlüssel.
--    Der Schlüssel zeigt nur das, was die Rolle braucht (die Daten legt die App beim Speichern pro Rolle ab).
--  * Ein Link lässt sich sperren, indem die Eltern einen neuen erzeugen (alte Zeile wird gelöscht).
--  * 30 Tage nach der Party werden die Daten gelöscht.

create table if not exists public.parties (
  id          uuid primary key,
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  thema       text not null check (thema ~ '^[a-z0-9-]{1,40}$'),
  party       jsonb not null,
  plan        jsonb,
  datum       date,
  erstellt    timestamptz not null default now(),
  aktualisiert timestamptz not null default now(),
  constraint parties_groesse check (pg_column_size(party) + coalesce(pg_column_size(plan),0) < 400000)
);
create index if not exists parties_owner on public.parties(owner);

create table if not exists public.links (
  token     text primary key check (token ~ '^[A-Za-z0-9_-]{22,64}$'),
  party_id  uuid not null references public.parties(id) on delete cascade,
  owner     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  rolle     text not null check (rolle in ('gast','vorausgeher','spiel')),
  daten     jsonb not null,
  erstellt  timestamptz not null default now(),
  constraint links_groesse check (pg_column_size(daten) < 200000)
);
create index if not exists links_party on public.links(party_id);

-- Zeitstempel bei jeder Änderung
create or replace function public.zeit_setzen() returns trigger language plpgsql set search_path = public as $$
begin new.aktualisiert := now(); return new; end $$;
drop trigger if exists parties_zeit on public.parties;
create trigger parties_zeit before update on public.parties for each row execute function public.zeit_setzen();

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

-- Zugriff: nur die eigenen Zeilen, und nur für angemeldete Eltern. Ohne Anmeldung (anon) geht nichts direkt.
alter table public.parties enable row level security;
alter table public.links   enable row level security;

drop policy if exists "eigene Partys" on public.parties;
create policy "eigene Partys" on public.parties for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

drop policy if exists "eigene Links" on public.links;
create policy "eigene Links" on public.links for all to authenticated
  using (owner = auth.uid())
  with check (owner = auth.uid() and exists (select 1 from public.parties p where p.id = party_id and p.owner = auth.uid()));

revoke all on public.parties, public.links from anon;
grant select, insert, update, delete on public.parties, public.links to authenticated;

-- Link einlösen: einziger Weg für Gäste, Vorausgeher und Tablet. Gibt nur die Daten dieses einen Links zurück.
create or replace function public.link_lesen(t text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('rolle', l.rolle, 'daten', l.daten)
  from public.links l join public.parties p on p.id = l.party_id
  where l.token = t
    and (p.datum is null or p.datum >= current_date - 30)
  limit 1
$$;
revoke all on function public.link_lesen(text) from public;
grant execute on function public.link_lesen(text) to anon, authenticated;

-- Aufräumen: Partys 30 Tage nach dem Termin löschen (Links gehen mit).
create or replace function public.alte_partys_loeschen() returns integer
language sql security definer set search_path = public as $$
  with weg as (delete from public.parties where datum < current_date - 30 returning 1)
  select count(*)::int from weg
$$;
revoke all on function public.alte_partys_loeschen() from public, anon, authenticated;

-- Täglich um 3:17 Uhr aufräumen, falls pg_cron verfügbar ist (Supabase: Database → Extensions → pg_cron).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.unschedule(jobid) from cron.job where jobname = 'alte-partys';
    perform cron.schedule('alte-partys', '17 3 * * *', 'select public.alte_partys_loeschen()');
  end if;
end $$;

-- Vorausgeher live: Haken „Station steht“ für Tablet und Eltern. Schreiben darf nur der Vorausgeher-Link,
-- lesen dürfen Vorausgeher- und Tablet-Link (und die Eltern über ihre Party). Gäste sehen nichts.
create table if not exists public.aufbau (
  party_id     uuid primary key references public.parties(id) on delete cascade,
  stationen    jsonb not null default '{}',
  aktualisiert timestamptz not null default now()
);
alter table public.aufbau enable row level security;
drop policy if exists "eigener Aufbau" on public.aufbau;
create policy "eigener Aufbau" on public.aufbau for select to authenticated
  using (exists (select 1 from public.parties p where p.id = party_id and p.owner = auth.uid()));
revoke all on public.aufbau from anon;
grant select on public.aufbau to authenticated;

create or replace function public.aufbau_setzen(t text, stationen jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare pid uuid; sauber jsonb;
begin
  select l.party_id into pid from public.links l join public.parties p on p.id = l.party_id
    where l.token = t and l.rolle = 'vorausgeher' and (p.datum is null or p.datum >= current_date - 30);
  if pid is null then return null; end if;
  if jsonb_typeof(stationen) is distinct from 'object' then return null; end if;
  select coalesce(jsonb_object_agg(key, true), '{}') into sauber
    from jsonb_each(stationen) where key ~ '^[0-9]{1,2}$' and value = 'true'::jsonb;
  insert into public.aufbau(party_id, stationen, aktualisiert) values (pid, sauber, now())
    on conflict (party_id) do update set stationen = excluded.stationen, aktualisiert = now();
  return jsonb_build_object('stationen', sauber);
end $$;
revoke all on function public.aufbau_setzen(text, jsonb) from public;
grant execute on function public.aufbau_setzen(text, jsonb) to anon, authenticated;

create or replace function public.aufbau_lesen(t text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('stationen', coalesce(a.stationen, '{}'), 'aktualisiert', a.aktualisiert)
  from public.links l join public.parties p on p.id = l.party_id
  left join public.aufbau a on a.party_id = l.party_id
  where l.token = t and l.rolle in ('vorausgeher','spiel') and (p.datum is null or p.datum >= current_date - 30)
  limit 1
$$;
revoke all on function public.aufbau_lesen(text) from public;
grant execute on function public.aufbau_lesen(text) to anon, authenticated;

-- Nach der Party: Gast-Eltern geben mit einem Tipp Rückmeldung (1 = geht so, 2 = gut, 3 = super).
-- Schreiben nur mit dem Einladungs-Link, höchstens 100 je Party; lesen nur die Eltern der Party.
create table if not exists public.feedback (
  id        bigint generated always as identity primary key,
  party_id  uuid not null references public.parties(id) on delete cascade,
  wert      smallint not null check (wert between 1 and 3),
  erstellt  timestamptz not null default now()
);
create index if not exists feedback_party on public.feedback(party_id);
alter table public.feedback enable row level security;
drop policy if exists "eigenes Feedback" on public.feedback;
create policy "eigenes Feedback" on public.feedback for select to authenticated
  using (exists (select 1 from public.parties p where p.id = party_id and p.owner = auth.uid()));
revoke all on public.feedback from anon;
grant select on public.feedback to authenticated;

create or replace function public.feedback_geben(t text, wert int) returns boolean
language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  if wert is null or wert < 1 or wert > 3 then return false; end if;
  select l.party_id into pid from public.links l join public.parties p on p.id = l.party_id
    where l.token = t and l.rolle = 'gast' and (p.datum is null or p.datum >= current_date - 30);
  if pid is null then return false; end if;
  if (select count(*) from public.feedback f where f.party_id = pid) >= 100 then return false; end if;
  insert into public.feedback(party_id, wert) values (pid, wert);
  return true;
end $$;
revoke all on function public.feedback_geben(text, int) from public;
grant execute on function public.feedback_geben(text, int) to anon, authenticated;

-- Namens-Sätze (Edge Function „namen“, nur der Server liest und schreibt)
create table if not exists public.namen (
  party_id     uuid primary key references public.parties(id) on delete cascade,
  erzeugungen  int not null default 0,
  hash         text,
  saetze       jsonb,
  aktualisiert timestamptz not null default now(),
  constraint namen_groesse check (saetze is null or pg_column_size(saetze) < 1500000)
);
alter table public.namen enable row level security;
revoke all on public.namen from anon, authenticated;

-- Verbrauch der Stimme je Monat (UNICORN-8, Schwelle STRAT-2: 20 Erzeugungen/Monat). Ohne Namen, ohne Party-Bezug.
-- Ablesen: select * from stimm_verbrauch order by monat desc;
create table if not exists public.stimm_verbrauch (
  monat        date primary key,
  erzeugungen  int not null default 0,
  zeichen      int not null default 0,
  aktualisiert timestamptz not null default now()
);
alter table public.stimm_verbrauch enable row level security;
revoke all on public.stimm_verbrauch from anon, authenticated;
create or replace function public.stimm_verbrauch_zaehlen(z int)
returns void language sql security definer set search_path = public as $$
  insert into public.stimm_verbrauch(monat, erzeugungen, zeichen)
  values (date_trunc('month', now() at time zone 'Europe/Berlin')::date, 1, greatest(z, 0))
  on conflict (monat) do update set erzeugungen = stimm_verbrauch.erzeugungen + 1,
                                    zeichen = stimm_verbrauch.zeichen + excluded.zeichen,
                                    aktualisiert = now();
$$;
revoke all on function public.stimm_verbrauch_zaehlen(int) from public, anon, authenticated;
grant execute on function public.stimm_verbrauch_zaehlen(int) to service_role;

-- Stimmen-Speicher über alle Partys (UNICORN-49, ADR-28): gleicher gesprochener Text = gleiche Aufnahme, für alle Kunden.
-- Ohne Party, ohne Konto, ohne Zeitpunkt. Dateien im privaten Storage-Bucket „stimmen“ (<schluessel>/<aufnahme>.mp3).
-- Ablesen: select text, aufnahme, wert, nutzungen from stimm_cache order by nutzungen desc;
create table if not exists public.stimm_cache (
  schluessel  text not null check (schluessel ~ '^[0-9a-f]{40}$'),
  aufnahme    int  not null check (aufnahme between 1 and 3),
  text        text not null check (length(text) <= 300),
  datei       text not null,
  wert        int  not null default 0,
  nutzungen   int  not null default 0,
  primary key (schluessel, aufnahme)
);
alter table public.stimm_cache enable row level security;
revoke all on public.stimm_cache from anon, authenticated;
create or replace function public.stimm_cache_werten(s text, a int, d int, n int)
returns void language sql security definer set search_path = public as $$
  update public.stimm_cache set wert = wert + d, nutzungen = nutzungen + greatest(n, 0) where schluessel = s and aufnahme = a;
$$;
revoke all on function public.stimm_cache_werten(text, int, int, int) from public, anon, authenticated;
grant execute on function public.stimm_cache_werten(text, int, int, int) to service_role;
insert into storage.buckets (id, name, public) values ('stimmen', 'stimmen', false) on conflict (id) do nothing;

-- Tagesbremse für neue Aufnahmen über alle Partys (UNICORN-49): erst zählen, dann erzeugen; über der Grenze → false
create table if not exists public.stimm_tag (
  tag     date primary key,
  saetze  int not null default 0
);
alter table public.stimm_tag enable row level security;
revoke all on public.stimm_tag from anon, authenticated;
create or replace function public.stimm_tag_buchen(n int, grenze int)
returns boolean language plpgsql security definer set search_path = public as $$
declare t date := (now() at time zone 'Europe/Berlin')::date; ist int;
begin
  insert into public.stimm_tag(tag, saetze) values (t, 0) on conflict (tag) do nothing;
  update public.stimm_tag set saetze = saetze + n where tag = t and saetze + n <= grenze returning saetze into ist;
  delete from public.stimm_tag where tag < t - 60;
  return ist is not null;
end $$;
revoke all on function public.stimm_tag_buchen(int, int) from public, anon, authenticated;
grant execute on function public.stimm_tag_buchen(int, int) to service_role;

-- Fehlermeldungen aus der App (anonym, technisch). Schreiben über fehler_melden, lesen nur der Server/Dashboard.
-- Gleiche Meldung wird gezählt statt neu angelegt (kennung = md5 aus Seite, Meldung, Datei, Zeile). Löschen nach 90 Tagen.
create table if not exists public.fehler (
  id           bigint generated always as identity primary key,
  kennung      text not null unique,
  seite        text not null,
  meldung      text not null,
  quelle       text,
  zeile        int,
  stapel       text,
  version      text,
  geraet       text,
  anzahl       int not null default 1,
  erstmals     timestamptz not null default now(),
  zuletzt      timestamptz not null default now(),
  ticket       text
);
alter table public.fehler enable row level security;
revoke all on public.fehler from anon, authenticated;

create or replace function public.fehler_melden(seite text, meldung text, quelle text, zeile int, stapel text, version text, geraet text)
returns boolean language plpgsql security definer set search_path = public as $$
declare k text;
begin
  if meldung is null or length(meldung) = 0 then return false; end if;
  seite := left(regexp_replace(coalesce(seite,''), '[?#].*$', ''), 200);
  meldung := left(regexp_replace(meldung, '\?[^\s):''"]*', '', 'g'), 500);
  quelle := left(regexp_replace(coalesce(quelle,''), '[?#].*$', ''), 300);
  stapel := left(regexp_replace(coalesce(stapel,''), '\?[^\s):]*', '', 'g'), 2000);
  version := left(version, 40);
  geraet := left(geraet, 160);
  k := md5(seite || '|' || meldung || '|' || quelle || '|' || coalesce(zeile, 0));
  if (select count(*) from public.fehler) >= 5000 and not exists (select 1 from public.fehler where kennung = k) then return false; end if;
  insert into public.fehler(kennung, seite, meldung, quelle, zeile, stapel, version, geraet)
    values (k, seite, meldung, quelle, zeile, stapel, version, geraet)
  on conflict (kennung) do update set anzahl = public.fehler.anzahl + 1, zuletzt = now(),
    version = excluded.version, geraet = excluded.geraet;
  return true;
end $$;
revoke all on function public.fehler_melden(text, text, text, int, text, text, text) from public;
grant execute on function public.fehler_melden(text, text, text, int, text, text, text) to anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'alte-fehler';
    perform cron.schedule('alte-fehler', '27 3 * * *', $c$delete from public.fehler where zuletzt < now() - interval '90 days'$c$);
  end if;
end $$;

-- Gästeliste (UNICORN-29): Gast-Eltern sagen über den Einladungs-Link zu oder ab. Gespeichert werden nur der Vorname
-- des Kindes und ja/nein. Schreiben nur mit dem Einladungs-Link (höchstens 60 je Party, bis zum Partytag);
-- lesen und entfernen nur die Eltern der Party. Geht mit der Party weg (30 Tage danach).
create table if not exists public.antworten (
  party_id  uuid not null references public.parties(id) on delete cascade,
  kennung   text not null check (kennung ~ '^[A-Za-z0-9_-]{16,40}$'),
  name      text not null check (char_length(name) between 1 and 40),
  kommt     boolean not null,
  erstellt  timestamptz not null default now(),
  geaendert timestamptz not null default now(),
  primary key (party_id, kennung)
);
alter table public.antworten enable row level security;
drop policy if exists "eigene Antworten lesen" on public.antworten;
create policy "eigene Antworten lesen" on public.antworten for select to authenticated
  using (exists (select 1 from public.parties p where p.id = party_id and p.owner = auth.uid()));
drop policy if exists "eigene Antworten entfernen" on public.antworten;
create policy "eigene Antworten entfernen" on public.antworten for delete to authenticated
  using (exists (select 1 from public.parties p where p.id = party_id and p.owner = auth.uid()));
revoke all on public.antworten from anon, authenticated;
grant select, delete on public.antworten to authenticated;

-- t = Schlüssel des Einladungs-Links, k = Kennung des Geräts (damit „Antwort ändern“ denselben Eintrag trifft),
-- n = Vorname des Kindes, ja = kommt oder kommt nicht.
create or replace function public.antwort_geben(t text, k text, n text, ja boolean) returns boolean
language plpgsql security definer set search_path = public as $$
declare pid uuid; sauber text;
begin
  if ja is null or k is null or k !~ '^[A-Za-z0-9_-]{16,40}$' then return false; end if;
  sauber := btrim(left(btrim(regexp_replace(regexp_replace(coalesce(n,''), '[[:cntrl:]<>]', '', 'g'), '\s+', ' ', 'g')), 40));
  if char_length(sauber) < 1 then return false; end if;
  select l.party_id into pid from public.links l join public.parties p on p.id = l.party_id
    where l.token = t and l.rolle = 'gast' and (p.datum is null or p.datum >= current_date);
  if pid is null then return false; end if;
  if not exists (select 1 from public.antworten a where a.party_id = pid and a.kennung = k)
     and (select count(*) from public.antworten a where a.party_id = pid) >= 60 then return false; end if;
  insert into public.antworten(party_id, kennung, name, kommt) values (pid, k, sauber, ja)
    on conflict (party_id, kennung) do update set name = excluded.name, kommt = excluded.kommt, geaendert = now();
  return true;
end $$;
revoke all on function public.antwort_geben(text, text, text, boolean) from public;
grant execute on function public.antwort_geben(text, text, text, boolean) to anon, authenticated;

-- Wie oft die Einladung geöffnet wurde: nur ein Zähler am Einladungs-Link, die App meldet jedes Gerät einmal.
alter table public.links add column if not exists geoeffnet int not null default 0;
create or replace function public.einladung_gesehen(t text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.links set geoeffnet = geoeffnet + 1 where token = t and rolle = 'gast' and geoeffnet < 100000;
  return found;
end $$;
revoke all on function public.einladung_gesehen(text) from public;
grant execute on function public.einladung_gesehen(text) to anon, authenticated;

-- Feedback zur App (UNICORN-30): 1 bis 5 Sterne und freier Text, ohne Namen und ohne Bezug zu Konto oder Party.
-- Schreiben über meinung_geben (auch ohne Anmeldung), lesen nur Server/Dashboard. Gelöscht nach 12 Monaten,
-- außer Elternstimmen mit Zustimmung (UNICORN-320).
-- Nicht zu verwechseln mit „feedback“ oben: Das ist die Rückmeldung der Gäste nach der Party.
create table if not exists public.meinungen (
  id       bigint generated always as identity primary key,
  sterne   int  not null check (sterne between 1 and 5),
  text     text not null default '' check (char_length(text) <= 1000),
  wo       text not null default '',   -- von welcher Stelle: start, bereich, party, nach-party
  stand    text not null default '',   -- ohne-party, in-planung, gefeiert
  ticket   text,                        -- verarbeitet: Ticket-Schlüssel oder „gelesen“ (Ablauf in CLAUDE.md)
  erstellt timestamptz not null default now()
);
-- Nur mit Zustimmung gefüllt (Elternstimmen, UNICORN-320, siehe unten), sonst leer
alter table public.meinungen add column if not exists vorname    text;
alter table public.meinungen add column if not exists abenteuer  text;
alter table public.meinungen add column if not exists zugestimmt timestamptz;
alter table public.meinungen add column if not exists wortlaut   text;
alter table public.meinungen add column if not exists geprueft   boolean;
alter table public.meinungen enable row level security;
revoke all on public.meinungen from anon, authenticated;

create or replace function public.meinung_geben(p_sterne int, p_text text, p_wo text, p_stand text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if p_sterne is null or p_sterne < 1 or p_sterne > 5 then return false; end if;
  -- Bremse gegen Missbrauch: höchstens 300 am Tag, 20000 insgesamt
  if (select count(*) from public.meinungen where erstellt > now() - interval '1 day') >= 300 then return false; end if;
  if (select count(*) from public.meinungen) >= 20000 then return false; end if;
  insert into public.meinungen(sterne, text, wo, stand) values (p_sterne,
    btrim(left(regexp_replace(coalesce(p_text,''), '[\x01-\x08\x0B\x0C\x0E-\x1F]', '', 'g'), 1000)),
    left(regexp_replace(coalesce(p_wo,''), '[^a-z-]', '', 'g'), 20),
    left(regexp_replace(coalesce(p_stand,''), '[^a-z-]', '', 'g'), 20));
  return true;
end $$;
revoke all on function public.meinung_geben(int, text, text, text) from public;
grant execute on function public.meinung_geben(int, text, text, text) to anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'alte-meinungen';
    perform cron.schedule('alte-meinungen', '37 3 * * *', $c$delete from public.meinungen where erstellt < now() - interval '365 days' and zugestimmt is null$c$);
  end if;
end $$;

-- Elternstimmen (UNICORN-320, Texte und Bedingung aus LEG-12): Feedback, das mit Vorname auf schatzweg.de stehen darf.
-- Zustimmen kann nur, wer angemeldet ist und eine eigene Party hat, deren Partytag vorbei ist. Das prüft der Server beim
-- Speichern selbst, nur dann steht geprueft = true. Gespeichert wird kein Bezug zu Konto oder Party.
-- wortlaut = Fassung des Häkchen-Textes. Ändert sich der Text, hier und in app/konto.js (STIMME_FASSUNG) eine neue Fassung eintragen.
--   2026-12-18: „Ja, ihr dürft meinen Text mit meinem Vornamen und unserem Abenteuer öffentlich auf schatzweg.de zeigen.
--               Ihr dürft ihn kürzen, aber nicht ändern. Das ist freiwillig, und ich kann es jederzeit per Mail an
--               hallo@schatzweg.de widerrufen. Mehr dazu: Datenschutz“
-- Widerruf: die Zeile über Vorname und Text suchen und löschen.

-- Für welche Abenteuer darf die angemeldete Person gerade zustimmen? Neueste Party zuerst, leer = kein Häkchen.
create or replace function public.stimme_moeglich() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(thema order by datum desc), '{}') from (
    select thema, max(datum) as datum from public.parties
    where owner = auth.uid() and datum < (now() at time zone 'Europe/Berlin')::date group by thema) p
$$;
revoke all on function public.stimme_moeglich() from public, anon;
grant execute on function public.stimme_moeglich() to authenticated;

create or replace function public.stimme_geben(p_sterne int, p_text text, p_wo text, p_vorname text, p_thema text, p_wortlaut text) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  t text := btrim(left(regexp_replace(coalesce(p_text,''), '[\x01-\x08\x0B\x0C\x0E-\x1F]', '', 'g'), 1000));
  v text := btrim(left(regexp_replace(coalesce(p_vorname,''), '[\x01-\x1F<>]', '', 'g'), 40));
begin
  if auth.uid() is null or not (coalesce(p_thema,'') = any(public.stimme_moeglich())) then return false; end if;
  if t = '' or v = '' or p_wortlaut is distinct from '2026-12-18' then return false; end if;
  if p_sterne is null or p_sterne < 1 or p_sterne > 5 then return false; end if;
  if (select count(*) from public.meinungen where erstellt > now() - interval '1 day') >= 300 then return false; end if;
  if (select count(*) from public.meinungen) >= 20000 then return false; end if;
  insert into public.meinungen(sterne, text, wo, stand, vorname, abenteuer, zugestimmt, wortlaut, geprueft)
    values (p_sterne, t, left(regexp_replace(coalesce(p_wo,''), '[^a-z-]', '', 'g'), 20), 'gefeiert', v, p_thema, now(), p_wortlaut, true);
  return true;
end $$;
revoke all on function public.stimme_geben(int, text, text, text, text, text) from public, anon;
grant execute on function public.stimme_geben(int, text, text, text, text, text) to authenticated;

-- Für Marketer (MAR-128): nur geprüfte Stimmen mit Zustimmung. Lesen nur Server/Dashboard.
create or replace view public.elternstimmen with (security_invoker = true) as
  select id, text, vorname, abenteuer, sterne, zugestimmt::date as datum from public.meinungen
  where geprueft and zugestimmt is not null and vorname <> '' order by zugestimmt desc;
revoke all on public.elternstimmen from public, anon, authenticated;

-- Mail bei neuem Feedback (UNICORN-31): Jeder neue Eintrag in meinungen schickt über pg_net eine Mail über die Brevo-API.
-- Schlüssel und Empfänger stehen im Supabase Vault, nicht hier:
--   brevo_api_key     Brevo-API-Schlüssel (trägt Felix im Dashboard ein: Integrations → Vault → Secrets)
--   feedback_mail_an  Empfänger-Adresse
-- Fehlt eines davon oder geht etwas schief, passiert nichts; das Feedback wird immer gespeichert.
-- Bremse: höchstens 20 Mails in 24 Stunden, damit Spam das Brevo-Tageslimit (300, auch für Login-Codes) nicht aufbraucht.
-- gemeldet = Zeitpunkt, zu dem die Mail an Brevo übergeben wurde. Antwort von Brevo: net._http_response (201 = angenommen).
alter table public.meinungen add column if not exists gemeldet timestamptz;

create or replace function public.meinung_melden() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  schluessel text;
  an text;
  bisher int;
  wo_text text;
  stand_text text;
  inhalt text;
begin
  begin
    select decrypted_secret into schluessel from vault.decrypted_secrets where name = 'brevo_api_key';
    select decrypted_secret into an from vault.decrypted_secrets where name = 'feedback_mail_an';
    if coalesce(btrim(schluessel), '') = '' or coalesce(btrim(an), '') = '' then return new; end if;
    select count(*) into bisher from public.meinungen where gemeldet > now() - interval '1 day';
    if bisher >= 20 then return new; end if;
    wo_text := case new.wo when 'start' then 'Startseite' when 'bereich' then 'Mein Bereich'
      when 'party' then 'Party-Seite' when 'nach-party' then 'Party-Seite, nach der Party'
      else coalesce(nullif(new.wo, ''), 'unbekannt') end;
    stand_text := case new.stand when 'ohne-party' then 'noch keine Party' when 'in-planung' then 'Party in Planung'
      when 'gefeiert' then 'Party gefeiert' else coalesce(nullif(new.stand, ''), 'unbekannt') end;
    inhalt := repeat('★', new.sterne) || repeat('☆', 5 - new.sterne) || '  ' || new.sterne || ' von 5 Sternen' || E'\n\n'
      || case when new.text = '' then '(ohne Text)' else new.text end || E'\n\n'
      || 'Wo: ' || wo_text || E'\n'
      || 'Stand: ' || stand_text || E'\n'
      || 'Wann: ' || to_char(now() at time zone 'Europe/Berlin', 'DD.MM.YYYY, HH24:MI') || E' Uhr\n\n'
      || 'Alle Rückmeldungen: https://supabase.com/dashboard/project/fsqnzmwuojngopffcxso/editor/' || tg_relid::text || '?schema=public'
      || case when bisher = 19 then E'\n\nDas war die 20. Mail in 24 Stunden. Weitere Rückmeldungen stehen bis morgen nur in der Tabelle.' else '' end;
    perform net.http_post(
      url := 'https://api.brevo.com/v3/smtp/email',
      body := jsonb_build_object(
        'sender', jsonb_build_object('name', 'Schatzweg Feedback', 'email', 'code@schatzweg.de'),
        'to', jsonb_build_array(jsonb_build_object('email', btrim(an))),
        'subject', 'Schatzweg-Feedback: ' || new.sterne || ' von 5 Sternen',
        'textContent', inhalt,
        'tags', jsonb_build_array('feedback')),
      headers := jsonb_build_object('api-key', btrim(schluessel), 'Content-Type', 'application/json', 'accept', 'application/json'),
      timeout_milliseconds := 10000);
    new.gemeldet := now();
  exception when others then
    new.gemeldet := null;
  end;
  return new;
end $$;
revoke all on function public.meinung_melden() from public, anon, authenticated;

drop trigger if exists meinung_melden on public.meinungen;
create trigger meinung_melden before insert on public.meinungen
  for each row execute function public.meinung_melden();

-- ---------- Wichtel Bommi (UNICORN-144): Plan je Konto ----------
-- Geschichte 1 läuft ohne Konto. Ab Geschichte 2 melden sich Eltern mit demselben Konto an wie bei der Einhorn-Tour.
-- Eine Zeile je Konto: Auswahl, Material-Weg, Zeitplan und gespielte Geschichten (daten), dazu das Häkchen
-- „Bommi darf mich erinnern“ (erinnern, nie vorausgewählt). Die Mails (UNICORN-139) lesen nur Zeilen mit erinnern = true.
create table if not exists public.wichtel (
  owner        uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  daten        jsonb not null,
  erinnern     boolean not null default false,
  erinnern_seit timestamptz,
  erstellt     timestamptz not null default now(),
  aktualisiert timestamptz not null default now(),
  constraint wichtel_groesse check (pg_column_size(daten) < 50000)
);
drop trigger if exists wichtel_zeit on public.wichtel;
create trigger wichtel_zeit before update on public.wichtel for each row execute function public.zeit_setzen();
alter table public.wichtel enable row level security;
drop policy if exists "eigener Wichtel" on public.wichtel;
create policy "eigener Wichtel" on public.wichtel for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());
revoke all on public.wichtel from anon;
grant select, insert, update, delete on public.wichtel to authenticated;
-- Wichtel-Plan nach der Saison löschen: am 31. Januar (Datenschutzerklärung, Abschnitt „Bommi“).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'alte-wichtel';
    perform cron.schedule('alte-wichtel', '47 3 31 1 *', $c$delete from public.wichtel$c$);
  end if;
end $$;

-- ---------- Wichtel Bommi (UNICORN-139): Erinnerung am Vorabend ----------
-- Täglich um 18:03 Uhr (Winterzeit) eine Mail an jedes Konto mit Häkchen „Bommi darf mich erinnern“, dessen Plan für morgen
-- eine Geschichte hat: Titel, Aufbau in Schritten, Link zur Eltern-Ansicht, Abbestell-Link. Jede Mail höchstens einmal je
-- Konto und Geschichte (wichtel_mails). Die Termine rechnet das Gerät (WichtelKern.termine) und legt sie in daten.termine ab.
-- Versand über Brevo wie UNICORN-31 (Schlüssel brevo_api_key im Vault). Gezählt wird verschickt hier, geöffnet und
-- geklickt bei Brevo (Tag „wichtel-erinnerung“, Statistik je Tag) und über utm im Link (Messung UNICORN-140).
alter table public.wichtel add column if not exists abmelde uuid not null default gen_random_uuid();
alter table public.wichtel add column if not exists abbestellt timestamptz;
create unique index if not exists wichtel_abmelde on public.wichtel (abmelde);

create table if not exists public.wichtel_texte (
  nr     int primary key check (nr between 1 and 8),
  titel  text not null,
  aufbau jsonb not null
);
alter table public.wichtel_texte add column if not exists material text not null default '';
alter table public.wichtel_texte enable row level security;
revoke all on public.wichtel_texte from anon, authenticated;

-- wichtel_texte:anfang (erzeugt mit stimmen/wichtel-mail-texte.cjs)
insert into public.wichtel_texte (nr, titel, aufbau, material) values
  (1, 'Bommi zieht ein', '["Wichteltür unten an eine Wand stellen oder kleben, den kleinen Karton davor.","Etwas Puderzucker oder Mehl auf den Boden streuen, einen Hausschuh umgekippt daneben legen.","Den Brief von Oma Mooswinkel, die Wollschnur und einen roten Bommel vor die Tür legen.","Zum Schluss: einen roten Bommel dazulegen, falls er noch fehlt. Wo ein Bommel liegt, war Bommi da."]'::jsonb, 'Wichteltür-Set mit Baustelle (oder: Tür aus Pappe oder Druckvorlage) und Brief von Oma Mooswinkel (ausgedruckt)'),
  (2, 'Der Keks-Krümel-Krimi', '["Die kleine Keksdose offen hinstellen, Kekskrümel als Spur bis zu einem Schrank streuen.","Einen weißen Bommel neben die Dose legen, als hätte Bommi ihn verloren.","Hinter den Schrank einen halben Keks legen, dazu den Brief und einen hellbraunen Bommel.","Zum Schluss: einen hellbraunen Bommel dazulegen, falls er noch fehlt. Wo ein Bommel liegt, war Bommi da."]'::jsonb, 'Mini-Keksdose mit Keksen (oder: Flaschendeckel als Dose, echte Keksbrösel) und Brief von Oma Mooswinkel (ausgedruckt)'),
  (3, 'Flitz buddelt im Blumentopf', '["Etwas Erde aus einem Blumentopf auf eine Unterlage streuen, die kleine Bank und den Besen danebenstellen.","Fünf Walnüsse in der Schale oder Kastanien in der Wohnung verstecken, zum Beispiel in einem Hausschuh oder einer Tasse. Sie sind zum Suchen, nicht zum Essen.","Den Brief und einen grünen Bommel auf die Bank legen.","Zum Schluss: einen grünen Bommel dazulegen, falls er noch fehlt. Wo ein Bommel liegt, war Bommi da."]'::jsonb, 'Mini-Garten (oder: Bank aus Eisstielen, Besen aus Zahnstocher und Wollfaden) und Brief von Oma Mooswinkel (ausgedruckt)'),
  (4, 'Der große Waschtag', '["Eine Wollfaden-Leine zwischen zwei Gegenstände spannen und die kleinen Socken mit Klammern aufhängen.","Die Waschmittel-Vorlage oder eine kleine Flasche aus dem Kinderzimmer umgekippt hinlegen, etwas Watte als Schaum daneben.","Ein paar Socken durcheinander auf den Boden legen, dazu den Brief und einen hellblauen Bommel.","Zum Schluss: einen hellblauen Bommel dazulegen, falls er noch fehlt. Wo ein Bommel liegt, war Bommi da."]'::jsonb, 'Wichtel-Kleidung mit Wäscheleine (oder: Leine aus Wollfaden, Büroklammern, eine kleine Flasche aus dem Kinderzimmer) und Brief von Oma Mooswinkel (ausgedruckt)'),
  (5, 'Die Nachtbaustelle', '["Die Mini-Baustelle mit Absperrband und Schildern aufbauen, ein paar Bauklötze als halbe Höhle.","Einen Helm oder eine Kappe aus Papier dazulegen, etwas Moos oder Watte in die Höhle.","Den Brief und einen gelben Bommel vor die Höhle legen.","Zum Schluss: einen gelben Bommel dazulegen, falls er noch fehlt. Wo ein Bommel liegt, war Bommi da."]'::jsonb, 'Baustelle aus dem Tür-Set (oder: Bauklotz, Zahnstocher, rot-weißes Klebeband) und Brief von Oma Mooswinkel (ausgedruckt)'),
  (6, 'Die Mehlschnee-Panne', '["Die Mini-Backstube auf ein Tablett stellen und etwas Mehl darüberstreuen.","Eine Papierkugel aus der Druckvorlage in drei Stücke reißen und unter ein Tuch legen. Bitte keine echte Glaskugel.","Den Koffer halb gepackt danebenstellen, dazu den Brief und einen weißen Bommel.","Zum Schluss: einen weißen Bommel dazulegen, falls er noch fehlt. Wo ein Bommel liegt, war Bommi da."]'::jsonb, 'Mini-Backstube (oder: Nudelholz aus Wattestäbchen, Backblech aus Alufolie) und Brief von Oma Mooswinkel (ausgedruckt)'),
  (7, 'Fina kann alles besser', '["Die Mini-Malstube aufbauen, daneben zwei winzige Bilder, eins schön und eins krumm gemalt.","Einen Glitzer-Bommel oder ein Stück Alufolie halb in Bommis Koffer oder eine Schachtel stecken.","Den Brief und einen violetten Bommel neben die Bilder legen.","Zum Schluss: einen violetten Bommel dazulegen, falls er noch fehlt. Wo ein Bommel liegt, war Bommi da."]'::jsonb, 'Mini-Malstube (oder: Bild in Briefmarken-Größe malen) und Brief von Oma Mooswinkel (ausgedruckt)'),
  (8, 'Die Bommel-Kette', '["Die Bommel-Kette mit allen gesammelten Bommeln ins Fenster hängen, die Mini-Lichterkette dazu.","Die Mini-Ski an die Wichteltür lehnen, die Tür einen Spalt offen lassen.","Einen großen weißen Bommel, einen goldenen Bommel und den Brief aufs Fensterbrett legen.","Zum Schluss: einen goldenen Bommel dazulegen, falls er noch fehlt. Wo ein Bommel liegt, war Bommi da."]'::jsonb, 'Mini-Lichterkette, 90 cm (oder: normale Lichterkette oder Taschenlampe), Mini-Ski (oder: Ski aus zwei Eisstielen) und Brief von Oma Mooswinkel (ausgedruckt)')
on conflict (nr) do update set titel = excluded.titel, aufbau = excluded.aufbau, material = excluded.material;
-- wichtel_texte:ende

-- Welche Mail ging an wen (art: erinnerung, feedback1, feedback2). Fällt mit der Zeile in wichtel weg (31. Januar).
create table if not exists public.wichtel_mails (
  owner    uuid not null references public.wichtel(owner) on delete cascade,
  art      text not null,
  nr       int not null default 0,
  gesendet timestamptz not null default now(),
  primary key (owner, art, nr)
);
alter table public.wichtel_mails enable row level security;
revoke all on public.wichtel_mails from anon, authenticated;

create or replace function public.wichtel_html(t text) returns text language sql immutable set search_path = public as $$
  select replace(replace(replace(coalesce(t, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;')
$$;

-- tag = der Tag der Geschichte (Standard: morgen). nur = ein einzelnes Konto (Probe mit Testkonto). Liefert die Zahl der Mails.
create or replace function public.wichtel_erinnerung(tag date default ((now() at time zone 'Europe/Berlin')::date + 1), nur uuid default null)
returns integer language plpgsql security definer set search_path = public as $$
declare
  schluessel text;
  r record;
  n int := 0;
  link text;
  ab text;
  schritte text;
  schritte_html text;
begin
  select decrypted_secret into schluessel from vault.decrypted_secrets where name = 'brevo_api_key';
  if coalesce(btrim(schluessel), '') = '' then return 0; end if;
  for r in
    select w.owner, w.abmelde, t.nr, t.titel, t.aufbau, t.material, u.email
    from public.wichtel w
    join auth.users u on u.id = w.owner
    cross join lateral jsonb_each_text(coalesce(w.daten->'termine', '{}'::jsonb)) as e(k, d)
    join public.wichtel_texte t on t.nr::text = e.k
    where w.erinnern and w.abbestellt is null and e.d = tag::text and coalesce(u.email, '') <> ''
      and (nur is null or w.owner = nur)
      and not exists (select 1 from public.wichtel_mails m where m.owner = w.owner and m.art = 'erinnerung' and m.nr = t.nr)
    order by w.owner, t.nr
    limit 150   -- Brevo erlaubt 300 Mails am Tag, auch für Login-Codes
  loop
    begin
      insert into public.wichtel_mails (owner, art, nr) values (r.owner, 'erinnerung', r.nr) on conflict do nothing;
      if not found then continue; end if;
      link := 'https://schatzweg.de/app/wichtel.html?vorbereiten=' || r.nr || '&utm_source=mail&utm_medium=email&utm_campaign=wichtel-erinnerung';
      ab := 'https://schatzweg.de/app/abbestellen.html?t=' || r.abmelde;
      select string_agg(i || '. ' || s, E'\n' order by i), string_agg('<li>' || public.wichtel_html(s) || '</li>', '' order by i)
        into schritte, schritte_html
        from jsonb_array_elements_text(r.aufbau) with ordinality as a(s, i)
        where i <= 3;   -- der vierte Schritt (Bommel) steht in Marketers Text als eigene Zeile
      perform net.http_post(
        url := 'https://api.brevo.com/v3/smtp/email',
        body := jsonb_build_object(
          'sender', jsonb_build_object('name', 'Bommi von Schatzweg', 'email', 'code@schatzweg.de'),
          'to', jsonb_build_array(jsonb_build_object('email', r.email, 'contactPixelTrackingConsent', false)),   -- nur anonym zählen (UNICORN-339)
          'subject', 'Morgen kommt Bommi: ' || r.titel,
          -- Text von Marketer (MAR-74, Abschnitt 4.4; UNICORN-139, Kommentar vom 22.11.)
          'textContent', 'Hallo,' || E'\n\n'
            || 'morgen früh wartet Geschichte ' || r.nr || ': „' || r.titel || '“.' || E'\n\n'
            || 'Leg heute Abend bereit: ' || r.material || E'\n\n'
            || 'So baust du auf:' || E'\n' || schritte || E'\n\n'
            || 'Und nicht vergessen: einen neuen Bommel dazulegen.' || E'\n\n'
            || 'Material und Brief ansehen: ' || link || E'\n\n'
            || 'Viel Freude morgen früh!' || E'\n' || 'Bommi von Schatzweg' || E'\n\n'
            || 'Du willst keine Erinnerung mehr? Abbestellen: ' || ab,
          'htmlContent', '<div style="font-family:sans-serif;font-size:16px;line-height:1.5;max-width:520px">'
            || '<span style="display:none;max-height:0;overflow:hidden">In zwei Minuten aufgebaut. Hier ist, was du brauchst.</span>'
            || '<p>Hallo,</p><p>morgen früh wartet Geschichte ' || r.nr || ': <b>„' || public.wichtel_html(r.titel) || '“</b>.</p>'
            || '<p><b>Leg heute Abend bereit:</b> ' || public.wichtel_html(r.material) || '</p>'
            || '<p><b>So baust du auf:</b></p><ol>' || schritte_html || '</ol>'
            || '<p>Und nicht vergessen: einen neuen Bommel dazulegen.</p>'
            || '<p><a href="' || link || '" style="display:inline-block;background:#c0392b;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none">Material und Brief ansehen</a></p>'
            || '<p>Viel Freude morgen früh!<br>Bommi von Schatzweg</p>'
            || '<p style="font-size:13px;color:#777">Du willst keine Erinnerung mehr? <a href="' || ab || '" style="color:#777">Abbestellen</a></p></div>',
          'headers', jsonb_build_object('List-Unsubscribe', '<' || ab || '>'),
          'tags', jsonb_build_array('wichtel-erinnerung')),
        headers := jsonb_build_object('api-key', btrim(schluessel), 'Content-Type', 'application/json', 'accept', 'application/json'),
        timeout_milliseconds := 10000);
      n := n + 1;
    exception when others then
      null;   -- eine fehlerhafte Mail hält die anderen nicht auf
    end;
  end loop;
  return n;
end $$;
revoke all on function public.wichtel_erinnerung(date, uuid) from public, anon, authenticated;

-- Abbestellen ohne Anmeldung, nur mit dem Schlüssel aus der Mail. Liefert true, wenn es den Schlüssel gibt.
create or replace function public.wichtel_abbestellen(t uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.wichtel set erinnern = false, erinnern_seit = null, abbestellt = coalesce(abbestellt, now()) where abmelde = t;
  return found;
end $$;
revoke all on function public.wichtel_abbestellen(uuid) from public;
grant execute on function public.wichtel_abbestellen(uuid) to anon, authenticated;

-- Wer das Häkchen im Konto selbst wieder setzt, bekommt wieder Erinnerungen.
create or replace function public.wichtel_wieder_erinnern() returns trigger language plpgsql set search_path = public as $$
begin
  if new.erinnern and not coalesce(old.erinnern, false) then new.abbestellt := null; end if;
  return new;
end $$;
drop trigger if exists wichtel_wieder_erinnern on public.wichtel;
create trigger wichtel_wieder_erinnern before update on public.wichtel for each row execute function public.wichtel_wieder_erinnern();

-- Täglich um 17:03 UTC = 18:03 Uhr in Deutschland (Winterzeit; die Saison liegt ganz in der Winterzeit).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'wichtel-erinnerung';
    perform cron.schedule('wichtel-erinnerung', '3 17 * * *', 'select public.wichtel_erinnerung()');
  end if;
end $$;

-- ---------- Wichtel Bommi (UNICORN-139): Feedback-Mails mit freiwilligem Beitrag ----------
-- Feedback-Mail 1, sobald drei Geschichten gespielt sind (gespielt = letztes Bild der Bildergeschichte geöffnet, daten.gespielt
-- vom Gerät). Feedback-Mail 2, sobald Geschichte 8 gespielt ist. Ist 8 schon dabei, bevor Mail 1 rausging, kommt nur Mail 2.
-- Passend zum Zeitplan (UNICORN-222): Mail 1 erst ab dem Tag des dritten Termins, Mail 2 erst ab dem Tag des letzten Termins
-- (daten.termine, deutsche Zeit). Wer vorab alles durchklickt, bekommt den Dank also nicht schon im November. Ohne Termine wie bisher.
-- Gleiche Regeln wie die Erinnerung: nur mit Häkchen „Bommi darf mich erinnern“ (Einwilligung, Datenschutz „Bommi“), nicht nach
-- dem Abbestellen, jede Mail höchstens einmal je Konto (wichtel_mails, art feedback1/feedback2, nr 0). Texte von Marketer
-- (UNICORN-139, Kommentar vom 22.11.). Gezählt: verschickt hier, geöffnet und geklickt bei Brevo (Tags wichtel-feedback1/2),
-- Klicks zusätzlich über utm_campaign. Die Antworten kommen über app/wichtel-feedback.html in meinungen (wo = wichtel).
create or replace function public.wichtel_feedback(nur uuid default null)
returns integer language plpgsql security definer set search_path = public as $$
declare
  schluessel text;
  r record;
  n int := 0;
  art text;
  fb text;
  ab text;
  qr constant text := 'https://schatzweg.de/app/themen/wichtel/beitrag-qr.png';
  -- Der Knopf geht über schatzweg.de (zählt wichtel_contribution_clicked, UNICORN-140) weiter zu PayPal
  -- (https://www.paypal.com/qrcodes/p2pqrc/5NZXSWFW4PQKC, steht in app/wichtel-beitrag.html). Der QR-Code führt direkt zu PayPal.
  beitrag text;
  betreff text;
  vorschau text;
  absatz text;
  bitte text;
  gruss text;
  heute date := (now() at time zone 'Europe/Berlin')::date;
begin
  select decrypted_secret into schluessel from vault.decrypted_secrets where name = 'brevo_api_key';
  if coalesce(btrim(schluessel), '') = '' then return 0; end if;
  for r in
    select x.* from (
      select w.owner, w.abmelde, u.email,
             (select count(distinct g) from jsonb_array_elements_text(case when jsonb_typeof(w.daten->'gespielt') = 'array' then w.daten->'gespielt' else '[]'::jsonb end) as a(g)
               where g in ('1','2','3','4','5','6','7','8')) as anzahl,
             coalesce(w.daten->'gespielt' @> '[8]'::jsonb or w.daten->'gespielt' @> '["8"]'::jsonb, false) as schluss,
             -- Termine aus daten.termine ({"1":"2026-12-01", …}), nur gültige Tage, aufsteigend: der dritte und der letzte
             (select d::date from jsonb_each_text(case when jsonb_typeof(w.daten->'termine') = 'object' then w.daten->'termine' else '{}'::jsonb end) as t(k, d)
               where d ~ '^\d{4}-\d{2}-\d{2}$' order by d offset 2 limit 1) as dritter,
             (select max(d)::date from jsonb_each_text(case when jsonb_typeof(w.daten->'termine') = 'object' then w.daten->'termine' else '{}'::jsonb end) as t(k, d)
               where d ~ '^\d{4}-\d{2}-\d{2}$') as letzter,
             exists (select 1 from public.wichtel_mails m where m.owner = w.owner and m.art = 'feedback1') as mail1_raus,
             -- Familien-Kennung für die Messung (UNICORN-223): zufällig je Konto, nie E-Mail oder Konto-ID
             case when coalesce(w.daten->>'familie', '') ~ '^f-[a-z0-9]{6,20}$' then w.daten->>'familie' end as familie
      from public.wichtel w
      join auth.users u on u.id = w.owner
      where w.erinnern and w.abbestellt is null and coalesce(u.email, '') <> ''
        and (nur is null or w.owner = nur)
        and not exists (select 1 from public.wichtel_mails m where m.owner = w.owner and m.art = 'feedback2')
    ) x
    -- Nur wer heute wirklich dran ist, damit Wartende die 150 Plätze nicht belegen
    where (x.schluss and (x.letzter is null or x.letzter <= heute))
       or (x.anzahl >= 3 and not x.mail1_raus and (x.dritter is null or x.dritter <= heute))
    order by x.owner
    limit 150   -- Brevo erlaubt 300 Mails am Tag, auch für Login-Codes und Erinnerungen
  loop
    begin
      if r.schluss and (r.letzter is null or r.letzter <= heute) then
        art := 'feedback2';
      elsif r.anzahl >= 3 and not r.mail1_raus and (r.dritter is null or r.dritter <= heute) then
        art := 'feedback1';
      else
        continue;
      end if;
      insert into public.wichtel_mails (owner, art, nr) values (r.owner, art, 0) on conflict do nothing;
      if not found then continue; end if;
      -- Mail 2 ersetzt eine noch nicht verschickte Mail 1, damit niemand beide auf einmal bekommt.
      if art = 'feedback2' then insert into public.wichtel_mails (owner, art, nr) values (r.owner, 'feedback1', 0) on conflict do nothing; end if;
      fb := 'https://schatzweg.de/app/wichtel-feedback.html?m=' || right(art, 1) || '&utm_source=mail&utm_medium=email&utm_campaign=wichtel-' || art
        || coalesce('&f=' || r.familie, '');
      ab := 'https://schatzweg.de/app/abbestellen.html?t=' || r.abmelde;
      beitrag := 'https://schatzweg.de/app/wichtel-beitrag.html?von=' || art;
      if art = 'feedback1' then
        betreff := 'Drei Bommel an der Kette! Wie gefällt es euch?';
        vorschau := 'Drei kurze Fragen, eine Minute.';
        absatz := 'drei Bommel hängen schon an eurer Kette. Schön, dass Bommi bei euch wohnen darf.' || E'\n\n'
          || 'Wir wollen Bommi noch besser machen. Sagst du uns in einer Minute, wie es bei euch läuft?';
        bitte := 'Bommi ist gratis und bleibt es. Wenn er euch Freude macht, freuen wir uns über einen freiwilligen Beitrag, zum Beispiel 3 €, 5 € oder 10 €, oder was es dir wert ist:';
        gruss := 'Danke!';
      else
        betreff := 'Bommi ist auf dem Heimweg. Danke!';
        vorschau := 'Wie war euer Wichtel-Dezember?';
        absatz := 'die Bommel-Kette hat Bommi den Weg nach Hause gezeigt. Seinen Mützen-Bommel hat er euch dagelassen. Danke, dass ihr ihn aufgenommen habt.' || E'\n\n'
          || 'Wie war euer Wichtel-Dezember? Drei kurze Fragen helfen uns sehr, Bommi fürs nächste Jahr besser zu machen:';
        bitte := 'Wenn Bommi euch den Advent leichter gemacht hat, freuen wir uns über einen freiwilligen Beitrag, zum Beispiel 3 €, 5 € oder 10 €, oder was es dir wert war:';
        gruss := 'Frohe Weihnachten!';
      end if;
      perform net.http_post(
        url := 'https://api.brevo.com/v3/smtp/email',
        body := jsonb_build_object(
          'sender', jsonb_build_object('name', 'Bommi von Schatzweg', 'email', 'code@schatzweg.de'),
          'to', jsonb_build_array(jsonb_build_object('email', r.email, 'contactPixelTrackingConsent', false)),   -- nur anonym zählen (UNICORN-339)
          'subject', betreff,
          'textContent', 'Hallo,' || E'\n\n' || absatz || E'\n\n'
            || 'Drei Fragen beantworten: ' || fb || E'\n\n'
            || bitte || E'\n' || 'Freiwilligen Beitrag geben: ' || beitrag || E'\n\n'
            || gruss || E'\n' || 'Bommi von Schatzweg' || E'\n\n'
            || 'Keine Mails mehr: ' || ab,
          'htmlContent', '<div style="font-family:sans-serif;font-size:16px;line-height:1.5;max-width:520px">'
            || '<span style="display:none;max-height:0;overflow:hidden">' || vorschau || '</span>'
            || '<p>Hallo,</p><p>' || replace(public.wichtel_html(absatz), E'\n\n', '</p><p>') || '</p>'
            || '<p><a href="' || fb || '" style="display:inline-block;background:#c0392b;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none">Drei Fragen beantworten</a></p>'
            || '<p>' || replace(public.wichtel_html(bitte), 'freiwilligen Beitrag', '<b>freiwilligen Beitrag</b>') || '</p>'
            || '<p><a href="' || beitrag || '" style="display:inline-block;border:2px solid #c0392b;color:#c0392b;padding:10px 16px;border-radius:10px;text-decoration:none">Freiwilligen Beitrag geben</a></p>'
            || '<p><img src="' || qr || '" width="160" height="160" alt="QR-Code für den freiwilligen Beitrag"></p>'
            || '<p>' || gruss || '<br>Bommi von Schatzweg</p>'
            || '<p style="font-size:13px;color:#777"><a href="' || ab || '" style="color:#777">Keine Mails mehr</a></p></div>',
          'headers', jsonb_build_object('List-Unsubscribe', '<' || ab || '>'),
          'tags', jsonb_build_array('wichtel-' || art)),
        headers := jsonb_build_object('api-key', btrim(schluessel), 'Content-Type', 'application/json', 'accept', 'application/json'),
        timeout_milliseconds := 10000);
      n := n + 1;
    exception when others then
      null;   -- eine fehlerhafte Mail hält die anderen nicht auf
    end;
  end loop;
  return n;
end $$;
revoke all on function public.wichtel_feedback(uuid) from public, anon, authenticated;

-- Täglich um 10:07 Uhr deutscher Zeit (9:07 UTC, Winterzeit): wer gestern Abend die dritte oder achte Geschichte gespielt hat,
-- bekommt die Mail am nächsten Vormittag, nicht nachts.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'wichtel-feedback';
    perform cron.schedule('wichtel-feedback', '7 9 * * *', 'select public.wichtel_feedback()');
  end if;
end $$;

-- Anmelde-Mail ohne Zählen (UNICORN-255, LEG-4 Fund 2): Supabase schickt den Anmelde-Code nicht mehr über
-- Brevo-SMTP (dort zählt Brevo Öffnen und Klicks), sondern ruft diese Funktion als „Send Email Hook“ auf.
-- Die Mail geht über die Brevo-API nur als Text (kein HTML, also kein Zähl-Pixel) und ohne Link (nichts zu klicken).
-- Zusätzlich contactPixelTrackingConsent = false (anonym, falls Brevo das fürs Konto freischaltet).
-- Einschalten (einmal, Felix): Authentication → Hooks → „Send Email hook“ → Postgres → public.anmelde_mail.
-- Zurück auf SMTP: denselben Hook ausschalten. Schlüssel: brevo_api_key im Vault (wie UNICORN-31).
-- ============================================================================================================

create or replace function public.anmelde_mail_inhalt(event jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'sender', jsonb_build_object('name', 'Schatzweg', 'email', 'code@schatzweg.de'),
    'to', jsonb_build_array(jsonb_build_object(
      'email', event->'user'->>'email',
      'contactPixelTrackingConsent', false)),
    'subject', 'Dein Code für Schatzweg: ' || coalesce(event->'email_data'->>'token', ''),
    'textContent',
      'Hallo,' || E'\n\n'
      || 'dein Code zum Anmelden bei Schatzweg:' || E'\n\n'
      || '    ' || coalesce(event->'email_data'->>'token', '') || E'\n\n'
      || 'Tipp den Code in der App ein.' || E'\n\n'
      || 'Du hast keinen Code angefordert? Dann kannst du diese Mail einfach löschen.' || E'\n\n'
      || 'Viele Grüße' || E'\n' || 'Schatzweg',
    'tags', jsonb_build_array('anmeldung'))
$$;

create or replace function public.anmelde_mail(event jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  schluessel text;
begin
  select decrypted_secret into schluessel from vault.decrypted_secrets where name = 'brevo_api_key';
  if coalesce(btrim(schluessel), '') = '' or coalesce(event->'user'->>'email', '') = ''
     or coalesce(event->'email_data'->>'token', '') = '' then
    return jsonb_build_object('error', jsonb_build_object('http_code', 500, 'message', 'Anmelde-Mail nicht möglich'));
  end if;
  perform net.http_post(
    url := 'https://api.brevo.com/v3/smtp/email',
    body := public.anmelde_mail_inhalt(event),
    headers := jsonb_build_object('api-key', btrim(schluessel), 'Content-Type', 'application/json', 'accept', 'application/json'),
    timeout_milliseconds := 10000);
  return '{}'::jsonb;
exception when others then
  return jsonb_build_object('error', jsonb_build_object('http_code', 500, 'message', 'Anmelde-Mail nicht möglich'));
end $$;

revoke all on function public.anmelde_mail(jsonb) from public, anon, authenticated;
revoke all on function public.anmelde_mail_inhalt(jsonb) from public, anon, authenticated;
grant execute on function public.anmelde_mail(jsonb) to supabase_auth_admin;

-- Erinnerung am Morgen nach der Party (UNICORN-80): eine Mail an die Eltern, die feiern, mit Link zur Karte „Nach der Party“
-- (Danke-Link für die Gäste, Feedback zur App). Einmal je Partytag (neues Datum: UNICORN-509, unten). Ohne Brevo-Schlüssel passiert nichts.
-- Gelöschte Partys sind weg (alte_partys_loeschen, Löschen in der App), bekommen also nichts.
-- Nur mit eigenem Häkchen (UNICORN-254, LEG-3): „Schickt mir am Morgen nach der Party eine Mail …“ in „Mein Bereich“, nie
-- vorausgewählt. nachher_mail_seit = ob und seit wann es gesetzt ist (kommt beim Speichern der Party mit). Abbestellen ohne
-- Anmeldung über den Link „Keine Mails mehr“ (abbestellen.html?p=<abmelde>) setzt nachher_abbestellt; wer das Häkchen danach
-- selbst wieder setzt, bekommt die Mail wieder. Rechtsgrundlage: Einwilligung (Datenschutz Abschnitt 2, „Mail nach der Party“).
-- Erst einspielen, wenn Felix den PR gemergt hat. Die Spalten sind schon vorher da (die App schickt nachher_mail_seit mit).
alter table public.parties add column if not exists erinnert_am timestamptz;
alter table public.parties add column if not exists nachher_mail_seit timestamptz;
alter table public.parties add column if not exists nachher_abbestellt timestamptz;
alter table public.parties add column if not exists abmelde uuid not null default gen_random_uuid();
create unique index if not exists parties_abmelde on public.parties (abmelde);

create or replace function public.erinnerung_nach_party(nur uuid default null) returns integer
language plpgsql security definer set search_path = public as $$
declare
  schluessel text;
  r record;
  n int := 0;
  link text;
  ab text;
  gestern date := (now() at time zone 'Europe/Berlin')::date - 1;
begin
  select decrypted_secret into schluessel from vault.decrypted_secrets where name = 'brevo_api_key';
  if coalesce(btrim(schluessel), '') = '' then return 0; end if;
  for r in
    select p.id, p.thema, p.abmelde, u.email
    from public.parties p join auth.users u on u.id = p.owner
    where p.datum = gestern and p.erinnert_am is null and coalesce(u.email, '') <> ''
      and p.nachher_mail_seit is not null and p.nachher_abbestellt is null
      and (nur is null or p.id = nur)
    order by p.id
    limit 100   -- Brevo erlaubt 300 Mails am Tag, auch für Login-Codes und Wichtel-Mails
  loop
    begin
      -- Erst merken, dann schicken: lieber eine Mail zu wenig als zwei.
      update public.parties set erinnert_am = now() where id = r.id and erinnert_am is null;
      if not found then continue; end if;
      link := 'https://schatzweg.de/app/party.html?thema=' || r.thema
        || '&utm_source=mail&utm_medium=email&utm_campaign=erinnerung-nach-party#nach-der-party';
      ab := 'https://schatzweg.de/app/abbestellen.html?p=' || r.abmelde;
      perform net.http_post(
        url := 'https://api.brevo.com/v3/smtp/email',
        body := jsonb_build_object(
          'sender', jsonb_build_object('name', 'Schatzweg', 'email', 'code@schatzweg.de'),
          'to', jsonb_build_array(jsonb_build_object('email', r.email, 'contactPixelTrackingConsent', false)),   -- nur anonym zählen (UNICORN-339)
          'subject', 'Wie war eure Schatzsuche?',
          'textContent', 'Hallo,' || E'\n\n'
            || 'wir hoffen, die Schatzsuche gestern war ein Fest! Wenn ihr mögt, schickt den Gast-Eltern noch ein Danke mit Funkels Urkunde für jedes Kind. Und sagt uns in einer Minute, wie es war.' || E'\n\n'
            || 'Zur Party: ' || link || E'\n\n'
            || 'Diese Mail kommt nur einmal, weil ihr das Häkchen gesetzt habt. 30 Tage nach der Party löschen wir eure Party von selbst.' || E'\n\n'
            || 'Schatzweg' || E'\n\n'
            || 'Keine Mails mehr: ' || ab,
          'htmlContent', '<div style="font-family:sans-serif;font-size:16px;line-height:1.5;max-width:520px">'
            || '<p>Hallo,</p><p>wir hoffen, die Schatzsuche gestern war ein Fest! Wenn ihr mögt, schickt den Gast-Eltern noch ein Danke mit Funkels Urkunde für jedes Kind. Und sagt uns in einer Minute, wie es war.</p>'
            || '<p><a href="' || link || '" style="display:inline-block;background:#7b4bb7;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none">Zur Party</a></p>'
            || '<p style="font-size:13px;color:#777">Diese Mail kommt nur einmal, weil ihr das Häkchen gesetzt habt. 30 Tage nach der Party löschen wir eure Party von selbst.</p>'
            || '<p>Schatzweg</p>'
            || '<p style="font-size:13px;color:#777"><a href="' || ab || '" style="color:#777">Keine Mails mehr</a></p></div>',
          'tags', jsonb_build_array('erinnerung-nach-party')),
        headers := jsonb_build_object('api-key', btrim(schluessel), 'Content-Type', 'application/json', 'accept', 'application/json'),
        timeout_milliseconds := 10000);
      n := n + 1;
    exception when others then
      null;   -- eine fehlerhafte Mail hält die anderen nicht auf
    end;
  end loop;
  return n;
end $$;
revoke all on function public.erinnerung_nach_party(uuid) from public, anon, authenticated;

-- „Keine Mails mehr“ aus der Mail (UNICORN-254): ohne Anmeldung, nur mit dem Schlüssel. Liefert true, wenn es ihn gibt.
create or replace function public.party_abbestellen(t uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.parties set nachher_abbestellt = coalesce(nachher_abbestellt, now()) where abmelde = t;
  return found;
end $$;
revoke all on function public.party_abbestellen(uuid) from public;
grant execute on function public.party_abbestellen(uuid) to anon, authenticated;

-- Wer das Häkchen selbst neu setzt (neuer Zeitpunkt), bekommt die Mail wieder.
create or replace function public.party_wieder_erinnern() returns trigger language plpgsql set search_path = public as $$
begin
  if new.nachher_mail_seit is not null and new.nachher_mail_seit is distinct from old.nachher_mail_seit then new.nachher_abbestellt := null; end if;
  return new;
end $$;
drop trigger if exists party_wieder_erinnern on public.parties;
create trigger party_wieder_erinnern before update on public.parties for each row execute function public.party_wieder_erinnern();

-- Täglich um 9:07 Uhr deutscher Zeit (8:07 UTC, Winterzeit)
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'erinnerung-nach-party';
    perform cron.schedule('erinnerung-nach-party', '7 8 * * *', 'select public.erinnerung_nach_party()');
  end if;
end $$;

-- Erinnerung am Tag vor der Party (UNICORN-447, Auftrag von Felix, 26. Dezember): eine Mail an die Eltern, die feiern, mit
-- Link zu „Startklar“, damit Stimmen, Ton, GPS und Akku noch im WLAN geprüft sind. Einmal je Party und Partytag.
-- Nur mit eigenem Häkchen „Mail am Tag vor der Party“ (nie vorausgewählt), getrennt von der Mail nach der Party (UNICORN-254, LEG-3).
-- vortag_mail_seit = ob und seit wann es gesetzt ist (kommt beim Speichern der Party mit). In der Mail stehen keine Namen und
-- kein Tablet-Link mit Schlüssel. Rechtsgrundlage: Einwilligung (Datenschutz Abschnitt 2, „Mail am Tag vor der Party“).
alter table public.parties add column if not exists vortag_mail_seit timestamptz;
alter table public.parties add column if not exists vortag_erinnert_am timestamptz;
alter table public.parties add column if not exists vortag_abbestellt timestamptz;

create or replace function public.erinnerung_vor_party(nur uuid default null) returns integer
language plpgsql security definer set search_path = public as $$
declare
  schluessel text;
  r record;
  n int := 0;
  papier boolean;
  link text;
  tablet text;
  ab text;
  satz text;
  knopf text;
  zusatz text;
  morgen date := (now() at time zone 'Europe/Berlin')::date + 1;
begin
  select decrypted_secret into schluessel from vault.decrypted_secrets where name = 'brevo_api_key';
  if coalesce(btrim(schluessel), '') = '' then return 0; end if;
  for r in
    select p.id, p.thema, p.abmelde, p.party->>'material' as material, p.party->>'ort' as ort, u.email
    from public.parties p join auth.users u on u.id = p.owner
    where p.datum = morgen and p.vortag_erinnert_am is null and coalesce(u.email, '') <> ''
      and p.vortag_mail_seit is not null and p.vortag_abbestellt is null
      and (nur is null or p.id = nur)
    order by p.id
    limit 100   -- Brevo erlaubt 300 Mails am Tag, auch für Login-Codes und Wichtel-Mails
  loop
    begin
      -- Erst merken, dann schicken: lieber eine Mail zu wenig als zwei.
      update public.parties set vortag_erinnert_am = now() where id = r.id and vortag_erinnert_am is null;
      if not found then continue; end if;
      papier := coalesce(r.material, '') = 'papier';   -- „Auf Papier“ spielt ohne Tablet
      tablet := 'https://schatzweg.de/app/party.html?thema=' || r.thema
        || '&utm_source=mail&utm_medium=email&utm_campaign=erinnerung-vor-party';
      link := case when papier then tablet else 'https://schatzweg.de/app/bereit.html?thema=' || r.thema end;
      knopf := case when papier then 'Zur Party' else 'Tablet startklar machen' end;
      satz := case when papier
        then 'morgen ist eure Schatzsuche! Legt heute noch die gedruckten Blätter und das Material bereit. Was in welche Station kommt, steht in eurer Packliste.'
        else 'morgen ist eure Schatzsuche! Macht das Tablet heute noch startklar. Das dauert etwa fünf Minuten im WLAN: Stimmen herunterladen, Ton' || case when r.ort = 'drinnen' then '' else ', GPS' end || ' und Akku prüfen.' end;
      zusatz := 'Lest ihr diese Mail auf einem anderen Gerät als dem, auf dem die Kinder spielen? Dann schickt euch von der Party-Seite den Link fürs Tablet.';
      ab := 'https://schatzweg.de/app/abbestellen.html?p=' || r.abmelde;
      perform net.http_post(
        url := 'https://api.brevo.com/v3/smtp/email',
        body := jsonb_build_object(
          'sender', jsonb_build_object('name', 'Schatzweg', 'email', 'code@schatzweg.de'),
          'to', jsonb_build_array(jsonb_build_object('email', r.email, 'contactPixelTrackingConsent', false)),   -- nur anonym zählen (UNICORN-339)
          'subject', 'Morgen ist eure Schatzsuche',
          'textContent', 'Hallo,' || E'\n\n' || satz || E'\n\n'
            || knopf || ': ' || link || E'\n\n'
            || case when papier then '' else zusatz || E'\n' || 'Zur Party: ' || tablet || E'\n\n' end
            || 'Viel Spaß morgen!' || E'\n' || 'Schatzweg' || E'\n\n'
            || 'Diese Mail kommt nur einmal, weil ihr das Häkchen gesetzt habt.' || E'\n'
            || 'Keine Mails mehr: ' || ab,
          'htmlContent', '<div style="font-family:sans-serif;font-size:16px;line-height:1.5;max-width:520px">'
            || '<p>Hallo,</p><p>' || satz || '</p>'
            || '<p><a href="' || link || '" style="display:inline-block;background:#7b4bb7;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none">' || knopf || '</a></p>'
            || case when papier then '' else '<p>' || zusatz || ' <a href="' || tablet || '">Zur Party</a></p>' end
            || '<p>Viel Spaß morgen!<br>Schatzweg</p>'
            || '<p style="font-size:13px;color:#777">Diese Mail kommt nur einmal, weil ihr das Häkchen gesetzt habt. <a href="' || ab || '" style="color:#777">Keine Mails mehr</a></p></div>',
          'tags', jsonb_build_array('erinnerung-vor-party')),
        headers := jsonb_build_object('api-key', btrim(schluessel), 'Content-Type', 'application/json', 'accept', 'application/json'),
        timeout_milliseconds := 10000);
      n := n + 1;
    exception when others then
      null;   -- eine fehlerhafte Mail hält die anderen nicht auf
    end;
  end loop;
  return n;
end $$;
revoke all on function public.erinnerung_vor_party(uuid) from public, anon, authenticated;

-- „Keine Mails mehr“ gilt für beide Mails zur Party (vorher und nachher).
create or replace function public.party_abbestellen(t uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.parties set nachher_abbestellt = coalesce(nachher_abbestellt, now()), vortag_abbestellt = coalesce(vortag_abbestellt, now()) where abmelde = t;
  return found;
end $$;
revoke all on function public.party_abbestellen(uuid) from public;
grant execute on function public.party_abbestellen(uuid) to anon, authenticated;

-- Wer ein Häkchen selbst neu setzt (neuer Zeitpunkt), bekommt diese Mail wieder. Verschobene Party: am neuen Vortag kommt sie noch einmal.
create or replace function public.party_wieder_erinnern() returns trigger language plpgsql set search_path = public as $$
begin
  if new.nachher_mail_seit is not null and new.nachher_mail_seit is distinct from old.nachher_mail_seit then new.nachher_abbestellt := null; end if;
  if new.vortag_mail_seit is not null and new.vortag_mail_seit is distinct from old.vortag_mail_seit then new.vortag_abbestellt := null; end if;
  if new.datum is distinct from old.datum then new.vortag_erinnert_am := null; end if;
  return new;
end $$;

-- Täglich um 16:07 Uhr deutscher Zeit (15:07 UTC, Winterzeit; im Sommer 17:07 Uhr)
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'erinnerung-vor-party';
    perform cron.schedule('erinnerung-vor-party', '7 15 * * *', 'select public.erinnerung_vor_party()');
  end if;
end $$;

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

-- =====================================================================================================
-- Bezahlung (UNICORN-406, Bauplan docs/bezahlung.md). Schalter steht auf „aus“: Familien sehen nichts.
-- Kein Preis im Repo: Beträge trägt Felix nach STRAT-8 in `produkte` ein. Auf „an“ schaltet nur Felix.
-- Geschrieben wird nur von der Edge Function `zahlung` (service_role).

create table if not exists public.produkte (
  id        text primary key check (id ~ '^[a-z0-9_]{1,40}$'),
  betrag    integer check (betrag is null or betrag >= 299),  -- Cent, Mindestpreis 2,99 € (STRAT-8)
  waehrung  text not null default 'eur',
  aktiv     boolean not null default false,                   -- Schalter je Produkt
  anbieter_preis text                                         -- Preis-Kennung beim Anbieter (price_…), kein Geheimnis
);
insert into public.produkte (id) values ('druck_pdf'), ('paket_post') on conflict do nothing;
alter table public.produkte enable row level security;
drop policy if exists "Produkte lesen" on public.produkte;
create policy "Produkte lesen" on public.produkte for select to anon, authenticated using (true);
revoke all on public.produkte from anon, authenticated;
grant select on public.produkte to anon, authenticated;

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

create table if not exists public.einstellungen (
  name        text primary key,
  wert        text not null,
  test_konten uuid[] not null default '{}',                   -- bei wert = 'test': nur diese Konten sehen den Kauf
  constraint einstellungen_bezahlung check (name <> 'bezahlung' or wert in ('aus','test','an'))
);
insert into public.einstellungen (name, wert) values ('bezahlung', 'aus') on conflict do nothing;
alter table public.einstellungen enable row level security;
revoke all on public.einstellungen from anon, authenticated;
comment on table public.einstellungen is 'Schalter der App (UNICORN-406). „bezahlung“ stellt nur Felix auf „an“.';

create table if not exists public.kaeufe (
  id          uuid primary key default gen_random_uuid(),
  party_id    uuid references public.parties(id) on delete set null,   -- Belege bleiben 10 Jahre (§ 147 AO, LEG-16)
  owner       uuid references auth.users(id) on delete set null,          -- leer, wenn das Konto gelöscht ist (UNICORN-539)
  produkt     text not null references public.produkte(id),
  thema       text check (thema is null or thema ~ '^[a-z0-9-]{1,40}$'),  -- für das feste PDF je Schatzsuche
  betrag      integer not null,          -- Cent, vom Server aus produkte übernommen
  waehrung    text not null default 'eur',
  anbieter    text not null default 'stripe',
  checkout_id uuid not null,             -- vom Browser (MAR-61), auch an den Anbieter
  sitzung     text unique,               -- Kennung der Kasse beim Anbieter (cs_…)
  beleg       text unique,               -- Kennung der Zahlung beim Anbieter (pi_…), Schutz gegen doppelte Webhooks
  status      text not null default 'offen' check (status in ('offen','bezahlt','erstattet','abgebrochen')),
  testmodus   boolean not null default true,
  erstellt    timestamptz not null default now(),
  bezahlt     timestamptz,
  erstattet   timestamptz
);
create index if not exists kaeufe_owner on public.kaeufe(owner);
create index if not exists kaeufe_party on public.kaeufe(party_id, produkt);
alter table public.kaeufe enable row level security;
drop policy if exists "eigene Käufe" on public.kaeufe;
create policy "eigene Käufe" on public.kaeufe for select to authenticated using (owner = auth.uid());
revoke all on public.kaeufe from anon, authenticated;
grant select on public.kaeufe to authenticated;

-- Konto selbst löschen (UNICORN-539, Auftrag von Felix, 30. Dezember): Löscht die Function „konto“ ein Konto, geht alles mit, was daran
-- hängt. Nur Belege für Käufe bleiben (10 Jahre, § 147 AO, LEG-16), dann ohne Verbindung zum Konto. Vorher hätte das Löschen eines
-- Kontos sie mitgenommen. Die eigenen Käufe liest weiter nur, wem sie gehören: Zeilen ohne Konto sieht niemand außer dem Server.
alter table public.kaeufe alter column owner drop not null;
alter table public.kaeufe drop constraint if exists kaeufe_owner_fkey;
alter table public.kaeufe add constraint kaeufe_owner_fkey foreign key (owner) references auth.users(id) on delete set null;
-- Teil-Erstattung (UNICORN-489): Summe aller Erstattungen in Cent; gesperrt wird nur, wenn alles zurück ist
alter table public.kaeufe add column if not exists erstattet_betrag integer not null default 0 check (erstattet_betrag >= 0);

-- Druckpaket als PDF: privater Speicher, Links nur über die Function (10 Minuten gültig)
insert into storage.buckets (id, name, public) values ('druck', 'druck', false) on conflict (id) do nothing;
