# UNICORN-436: Tour verkaufen, App (26. Dezember 2026)

Teil 6 von UNICORN-12, gehört zu UNICORN-435 (Server). Lauf 21:00-24040a. Sichtbar nur bei Schalter `test` oder `an`,
nur für Schatzsuchen in `produkte.themen` (Piraten, Dino, Ritter) und nur für Partys ab dem Stichtag `produkte.ab`.

- **Baustein `app/kauf.js`** kennt jetzt das Produkt `tour`. Betrag, Schatzsuchen und Stichtag kommen nur aus `stand`.
  Eine Party braucht den Kauf, wenn `party.erstellt` (im Gerät) am oder nach dem Stichtag liegt; ohne Datum ist sie frei
  wie beim Server. `stand` wird im Gerät gemerkt (`sj.zahlung.stand`), damit die Sperre im Spiel auch ohne Netz gilt.
- **Preis vor dem Planen:** Seite des Abenteuers (`app/index.html`, `#/abenteuer/<thema>`, dort ersetzt er das Preis-Wort)
  und Anfang des Planers (`#tour-preis`): „19,90 € je Party, für alle Kinder zusammen.“ plus Satz zu Station 1 und Material.
- **Party-Übersicht:** Karte „Tour freischalten“ unter der Party (`#tour`) mit Häkchen zum Widerruf und „Tour kaufen · <Preis>“.
  Nach `bezahlt` in `kaeufe`: „Danke, ist freigeschaltet“ und `party.tourFrei = 'gekauft'` (geht mit der Party auf
  andere Geräte und den Tablet-Link). Nach einer Erstattung fällt das wieder weg. `kasse` mit `{kostenlos:true}` setzt
  `tourFrei = 'kostenlos'`.
- **Spiel:** Station 1 frei, danach Hinweis „Station 1 geschafft!“ mit „Zur Party-Übersicht“ (`tourZu()` in `app/spiel.html`,
  auch beim Sprung über den Ablauf). Gilt auch für die Generalprobe. Die Party-Übersicht sagt es schon vorher.
- **Druckmappe in der Tour** (`enthaelt = {druck_pdf}`): einzeln nicht mehr angeboten, solange die Tour fehlt; nach dem
  Tour-Kauf lädt „Druckmappe herunterladen“ über den Tour-Kauf.
- **Marketer:** `checkout_started` mit `produkt = abenteuer:<thema>`.
- **Server:** Rückkehr von der Kasse jetzt `party.html?thema=<thema>#gekauft-tour` (Tour) bzw. `#gekauft` (Druckmappe),
  vorher landete sie ohne `thema` beim Einhorn.

Test: `tests/tour-kauf.test.cjs` (Function nachgestellt, Stichtag im Test in der Vergangenheit, 390 px).
Abnahme-Bilder: `BILDER=<ordner> node tests/tour-kauf.test.cjs`.
