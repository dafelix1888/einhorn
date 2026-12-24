# UNICORN-406: Bezahlung Server, Tabellen und Function `zahlung`

24. Dezember 2026, Lauf 00:04-0803d2 (Teil 2 von UNICORN-12, Bauplan `docs/bezahlung.md`)

- `server/supabase.sql`, Abschnitt „Bezahlung“: Tabellen `produkte` (ohne Beträge), `einstellungen` (`bezahlung = 'aus'`), `kaeufe` (nur der Besitzer liest, nur die Function schreibt), privater Speicher `druck`. `kaeufe.thema` dazu, für das feste PDF je Schatzsuche.
- `supabase/functions/zahlung/`: `zahlung-kern.js` (Regeln, ohne Datenbank) und `index.ts` (Datenbank, Stripe, Marketer). Betrag nur aus `produkte`. Im Testmodus geht nichts an Marketer; `purchase` und `refund` nur bei echten Zahlungen (`livemode`).
- `tests/zahlung.test.cjs`: Signatur richtig, falsch, veraltet; gleiche Meldung zweimal; Erstattung; Schalter aus und test; fremde Party; Betrag aus dem Browser wird übergangen; Marketer weg oder lehnt ab.
- Familien sehen nichts: Die App fragt `stand` noch nicht ab (kommt mit der Kaufseite, Teil 3).
