# UNICORN-407: Druckmappe kaufen, hinter dem Schalter (UNICORN-12 Teil 3)

24. Dezember 2026, Lauf 00:04-9566c6. Bauplan: `docs/bezahlung.md` Abschnitte 1, 6 und 7.

- Neuer Baustein `app/kauf.js` (`Kauf`), eingebunden in `app/party.html`, Schritt „Basteln und drucken“ unter „Zum Ausdrucken“. Gilt für alle Schatzsuchen.
- Die App fragt die Function `zahlung` (`{"aktion":"stand"}`, Projekt der App). Nur bei `test` oder `an` mit einem bekannten Produkt ab 2,99 € erscheint etwas. Bei `aus`, ohne Function (heute live), ohne Netz oder bei Fehlern: kein Knopf, kein Preis, kein Hinweis. Kein Preis im Code.
- Ablauf: Häkchen zum Widerruf (nur `druck_pdf`), Anmeldung und Sichern der Party vor dem Kauf, `checkout_started` mit `checkout_id` (MAR-61), Sprung zur Kasse (`kasse`). Zurück mit `#gekauft`: die App liest `kaeufe` und zeigt erst bei `bezahlt` „Danke, ist freigeschaltet“ und „Druckmappe herunterladen“ (`download`). 409 zeigt direkt den Download.
- `Konto.zahlung()` und `Konto.kaeufe()` in `app/konto.js`. `stand` schickt die Sitzung mit, wenn es eine gibt (Testmodus nur für Test-Konten).
- Wort: „Druckmappe“ (PDF) und „Druckmappe per Post“ (Paket), neu in der Wortliste in `CLAUDE.md`; „Druckpaket“ bleibt gesperrt. Vorschlag in HPM-2.
- Für den Server (Teil 2): `stand` ohne Anmeldung muss ohne JWT gehen (Function mit `verify_jwt = false` oder Prüfung in der Function); `success_url` am besten `…/app/party.html?thema=<thema>#gekauft`, sonst landet die Rückkehr beim Einhorn.
- Test: `tests/kauf.test.cjs` (Function nachgestellt, 390 px).
