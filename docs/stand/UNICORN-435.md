# UNICORN-435: Tour verkaufen, Server (26. Dezember 2026)

Teil 5 von UNICORN-12, Entscheidung Felix 24./25.12. in STRAT-8: Verkauf ab 1.3.2027, nur Piraten, Dino, Ritter. Die App (Preis vor dem Planen, Sperre) kommt in UNICORN-436.

- **Produkt `tour`** in `produkte`, ohne Betrag und nicht aktiv. Neue Spalten: `themen` (Schatzsuchen, für die es gilt: `piraten`, `dino`, `ritter`), `ab` (Stichtag 2027-03-01), `enthaelt` (mit freigeschaltete Produkte, leer). Migration `20261226070111_unicorn_435_tour.sql`. Kein Betrag, keine Schatzsuche und kein Datum im Code.
- **`stand`** nennt bei `test`/`an` für die Tour `betrag`, `themen`, `ab` (und `enthaelt`, wenn gesetzt). Bei `aus` weiter nur `{"bezahlung":"aus"}`. Tour ohne `themen` wird nie verkauft.
- **`kasse`** gibt für Partys anderer Schatzsuchen und für Partys, die vor dem Stichtag angelegt wurden (früheres Datum aus `parties.erstellt` und `party.erstellt`), `{kostenlos:true}` zurück, ohne Kauf und ohne Zahlung. Die Tour braucht das Häkchen zum Widerruf wie die Druckmappe.
- **Druckmappe in der Tour** (offen in STRAT-8): `enthaelt = {druck_pdf}` schaltet den Download mit der Tour frei und verhindert den Einzelkauf. Leer: alles wie bisher.
- **Marketer** bekommt die Tour als `produkt = abenteuer:<thema>`. Nach einer Erstattung ist die Tour wieder gesperrt (kein Kauf mit `bezahlt`).

Test: `tests/zahlung.test.cjs`.
