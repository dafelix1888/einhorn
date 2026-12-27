# UNICORN-420: Stufe „Einfach“ und „Knifflig“

Stand 27. Dezember 2026. Schalter für die Lern-Schatzsuchen (HPM-20, Regel L2). Die fünf neuen Abenteuer (UNICORN-421 bis 425) nutzen ihn als Daten.

- `app/party.js`: `Party.stufe(party, tour)` (gewählt in `party.stufe`, sonst Vorschlag aus „Wird“: bis 6 „Einfach“, ab 7 „Knifflig“), `Party.stufeDa(tour)` (mindestens eine Station hat `knifflig`), `Party.fassung` legt den Block `knifflig` zuletzt über die Station (6. Argument `ohneStufe` für den Vergleich der Sätze). `stufeListen` filtert Zeilen mit `"stufe"` in Packliste, Material, „Basteln und drucken“ und `druckvorlagen`; ohne solche Zeilen bleibt die Tour unberührt. Spiel-Link nimmt `stufe` mit (`partyKern`).
- `app/party.html`: „So spielt ihr“ zeigt „Wie knifflig?“ mit zwei Pillen und dem Satz darunter, nur bei Abenteuern mit Block. Die Zeile „So spielt ihr“ in der Übersicht nennt die Stufe.
- `app/spiel.html`: Stationen mit Block nehmen Satz, Aufgabe, Knopf, Titel, Bild und Antworten des Blocks; Sätze mit eigenem Text haben den Schlüssel `….knifflig` (ohne Aufnahme nur gezeigt). Stichpunkte aus `knifflig.info`. Ereignis `activated` nennt `stufe` (nur bei Abenteuern mit Block).
- `stimmen/erzeugen.mjs --liste` nennt die Sätze `….knifflig`.
- Vorbild: `app/themen/probe/` Station 1. Test: `tests/stufe.test.cjs`. Doku: `docs/neues-abenteuer.md`, Wortliste in `CLAUDE.md`.
- Einhorn, Piraten, Dino, Ritter, Detektiv: keine Wahl, nichts geändert.
