# UNICORN-403: Ritter-Trailer mit Drache Dodo (Mortimer)

23. Dezember 2026, Lauf 23:26-ca6773

- Drehbuch `stimmen/trailer/ritter.json` nach HPM-16 (Fassung 2): Sätze von Dodo, Tafel-Texte, Regie-Marken nur in `regie`. Tafel 5 mit dem Satz fürs Zielbild, denn der Ritter hat alle fünf Wege. Tafel 2: Burggraben, Krümel, Kessel, Feuer.
- Aufnahme `stimmen/trailer/ritter.mp3`: eine Aufnahme mit Mortimer (`oxnbzdXqVokeUrUyaExS`), `eleven_v4`, 383 Punkte (Schätzung 910), 43,4 s. Satzzeiten aus den Wortzeiten von ElevenLabs, mit `silencedetect` nachgemessen. Pausen etwas kürzer als beim Einhorn (vor 0,2 s, nach 0,3 s, Schluss 1,6 s), damit der Trailer unter 45 s bleibt.
- Gebaut: `app/themen/ritter/trailer.mp4` (44,7 s, 1,5 MB), `trailer.jpg`, `trailer.json`; Katalog-Zeilen in `app/themen/index.json` (`trailerSek` 45).
- Tafel-Schicht „vorn“: Der Fehler (fester Grund aus `basis.css` deckte Bild und Figur zu) war hier zuerst gefunden, ist aber mit PR #561 (UNICORN-401) auf main behoben. Beim Zusammenführen am 24.12. (Lauf 01:33-1538a5) die Fassung von main übernommen; der Ritter-Trailer war schon mit der durchsichtigen Schicht gebaut.
- `node stimmen/erzeugen.mjs --neu`: 0 Sätze neu.
