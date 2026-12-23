# UNICORN-385: Einhorn-Trailer mit Funkels neuer Stimme (Emilia)

23. Dezember 2026, Lauf 22:13-1fb557

- Funkels Sätze im Trailer neu aufgenommen: eine Aufnahme mit Emilia (`ghgFyr7gmpr57xyTgX9q`), `eleven_v4`, 355 Punkte. Der Aufnahme-Text mit Regie-Marken steht in `stimmen/trailer/einhorn.json` → `regie`; angezeigt werden weiter nur die `saetze`.
- Satzzeiten aus den Wortzeiten von ElevenLabs, mit `silencedetect` nachgemessen. Die Aufnahme ist mit 41,5 s länger als die alte (37,4 s). Damit der Trailer unter 45 s bleibt, nimmt `stimmen/trailer.cjs` die Pausen jetzt aus dem Drehbuch (`pausen`: vor 0,3 s, nach 0,35 s, Schluss 1,8 s; ohne Angabe wie bisher 0,4 / 0,6 / 2,0).
- Neu gebaut: `app/themen/einhorn/trailer.mp4` (43,9 s, 1,7 MB), `trailerSek` im Katalog 44.
- `tests/trailer.test.cjs` prüft zusätzlich: Regie ohne Marken = Sätze, keine Marken im angezeigten Text, eine Zeit je Satz in Reihenfolge.
- `node stimmen/erzeugen.mjs --neu`: 0 Sätze neu.
