# UNICORN-403: Ritter-Trailer mit Drache Dodo (Mortimer)

23. Dezember 2026, Lauf 23:26-ca6773

- Drehbuch `stimmen/trailer/ritter.json` nach HPM-16 (Fassung 2): Sätze von Dodo, Tafel-Texte, Regie-Marken nur in `regie`. Tafel 5 mit dem Satz fürs Zielbild, denn der Ritter hat alle fünf Wege. Tafel 2: Burggraben, Krümel, Kessel, Feuer.
- Aufnahme `stimmen/trailer/ritter.mp3`: eine Aufnahme mit Mortimer (`oxnbzdXqVokeUrUyaExS`), `eleven_v4`, 383 Punkte (Schätzung 910), 43,4 s. Satzzeiten aus den Wortzeiten von ElevenLabs, mit `silencedetect` nachgemessen. Pausen etwas kürzer als beim Einhorn (vor 0,2 s, nach 0,3 s, Schluss 1,6 s), damit der Trailer unter 45 s bleibt.
- Gebaut: `app/themen/ritter/trailer.mp4` (44,7 s, 1,5 MB), `trailer.jpg`, `trailer.json`; Katalog-Zeilen in `app/themen/index.json` (`trailerSek` 45).
- Fehler für alle Schatzsuchen außer Einhorn behoben: `basis.css` gibt `html[data-thema]` einen festen Grund. Dadurch war die Schicht „vorn“ nicht durchsichtig und deckte im Video Titel, Figur, Bilder und Spiel zu. `stimmen/trailer-tafel.html` setzt den Grund jetzt auch mit `data-thema` durchsichtig; `tests/trailer.test.cjs` prüft das je Thema. Betrifft auch Piraten (UNICORN-401) und Dino (UNICORN-402).
- `node stimmen/erzeugen.mjs --neu`: 0 Sätze neu.
