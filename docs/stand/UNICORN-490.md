# UNICORN-490: Stichtag und Schatzsuche der Party können Eltern nicht mehr selbst ändern

Fund 3 aus dem Zweitblick [UNICORN-452](https://fepu.atlassian.net/browse/UNICORN-452).

- `supabase/functions/zahlung/zahlung-kern.js`, `angelegt()`: Für den Stichtag der Tour zählt nur die Spalte
  `parties.erstellt`. Das Feld `erstellt` im Party-JSON kommt vom Gerät und zählt nicht mehr.
- Neue Regel `parties_fest` (Trigger, Migration `supabase/migrations/20261231163000_unicorn_490_party_fest.sql`, auch in
  `server/supabase.sql`): Bei angemeldeten Eltern setzt der Server `erstellt` beim ersten Sichern auf jetzt; danach
  bleiben `erstellt` und `thema` beim Sichern unverändert (still, ohne Fehler, damit das Sichern aus der App nicht hängt).
  Der Server selbst (service_role) ist frei.
- `docs/bezahlung.md`: was Eltern nicht ändern können, und die bekannte Grenze: Die Sperre ab Station 2 gilt nur im
  Gerät (`app/kauf.js`, `tourGesperrt()`), bewusst, damit die Tour ohne Internet läuft.
- Folge: Eine Party, die nur im Gerät vor dem Stichtag (1.3.2027) angelegt und erst danach gesichert wird, zählt ab dem
  Tag des Sicherns.
- Schalter `bezahlung` unverändert `aus`.

Geprüft mit Postgres 16: Eltern legen mit altem Datum an → heute; Sichern (Upsert) mit anderem Datum und anderer
Schatzsuche → bleibt; Server darf; Migration zweimal eingespielt geht.

**Randfälle:** altes Datum nur im Party-JSON, Eltern legen mit altem Datum an, Sichern mit anderer Schatzsuche, direktes Ändern, Server ohne Eltern-Rolle, zweimal einspielen (tests/zahlung.test.cjs, Postgres-Probe oben); bleibt wie war: Einhorn und Wichtel kostenlos, Party vor dem Stichtag aus der Datenbank kostenlos
