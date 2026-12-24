# UNICORN-384: Stimmen-Technik (Teil 1 von UNICORN-382)

23. Dezember 2026, Lauf 22:13-b84070. Nimmt nichts auf, kostet kein Guthaben.

- **Regie je Thema:** `stimmen/regie-<thema>.json`, `{ "<Satz-Schlüssel>": "Text mit [Anweisungen]" }`, bei Sätzen mit `teile` eine Liste (ein Text je Teil). Schlüssel wie in `node stimmen/erzeugen.mjs --thema <t> --liste`, Einträge mit `_` vorne sind Notizen. Ohne die Teile in eckigen Klammern muss der Text genau dem Satz im Spiel entsprechen (Leerzeichen vor Satzzeichen zählen nicht), sonst bricht `erzeugen.mjs` vor jeder Aufnahme ab.
- **Schalter je Figur** in `stimmen/rollen*.json`: `"modell": "eleven_v4"` und `"regie": true`. Nur dann geht der Regie-Text an ElevenLabs, und nur die Sätze dieser Figur bekommen einen neuen Fingerabdruck. Ohne Schalter bleibt jeder `fassungVon` gleich: einhorn, piraten, dino, ritter zeigen „0 Sätze neu“.
- **Namens-Sätze** (`supabase/functions/namen`, `app/namen-kern.js` → `stimme()`): Stimme aus `namenSaetze.stimme`, dazu neu `namenSaetze.modell` und `namenSaetze.einstellungen`. Ohne Angaben gleicher Speicher-Schlüssel wie bisher. Neuere Modelle (`eleven_v3`, `eleven_v4`) bekommen statt `<break …>` 300 ms Stille als MP3-Rahmen vor die Aufnahme (`stilleMp3()`).
- **Ortsansagen** (`worker/stimmen.js`): Stimme, Modell und Einstellungen aus `namenSaetze`, Rolle aus `stimmen.live.rolle`, Vorlagen aus `stationen[].ansage` der veröffentlichten `tour.json` (10 Minuten gemerkt). Einhorn bleibt bei Funkel mit gleichem Speicher-Schlüssel, Rolle `spiegel` und alte Ansagen gehen weiter. Neu: Piraten, Dino, Ritter und Detektiv bekommen damit auch Ortsansagen (vorher „Thema unbekannt“).
- Umgeschaltet wird noch nichts: erst in den Teilen Einhorn, Piraten, Dino und Ritter von UNICORN-382.
- **Aufnahmen gleichzeitig** (`concurrency` je Thema in `.github/workflows/stimmen.yml`): eigener kleiner PR, weil Abläufe geschützt sind.
- Test: `tests/stimmen-regie.test.cjs`.
