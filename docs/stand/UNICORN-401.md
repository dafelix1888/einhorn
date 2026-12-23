# UNICORN-401: Piraten-Trailer mit Käpt’n Kringel (Rufus), Teil 1

23. Dezember 2026, Lauf 22:37-60caad

- Drehbuch `stimmen/trailer/piraten.json` nach HPM-16 (Fassung 2): Sätze, Tafel-Texte, Regie-Marken nur in `regie`, Pausen wie beim Einhorn.
- Aufnahme `stimmen/trailer/piraten.mp3`: eine Aufnahme mit Rufus (`6H3bSMYtaOIq4PGDaXum`), `eleven_v4`, 378 Punkte, 43,2 s. Satzzeiten aus den Wortzeiten von ElevenLabs, mit `silencedetect` nachgemessen. Probebau ergab 44,19 s.
- Noch nicht im Katalog, noch kein `app/themen/piraten/trailer.*`: `stimmen/trailer-tafel.html` zeichnet heute für jedes Thema die Einhorn-Bilder (Tafel 2: Hufe, Erdbeere, Horn, Regenbogen; Regenbogen-Bögen auf Tafel 1 und 6; Farben ohne `data-thema`). Das muss einmal für alle Schatzsuchen gelöst werden (gemeldet in UNICORN-401). Danach: `node stimmen/trailer.cjs piraten`, Trailer-Zeilen in `app/themen/index.json`, die Liste in `tests/trailer.test.cjs` erweitern.
- `node stimmen/erzeugen.mjs --neu`: 0 Sätze neu.

## Teil 2

- `app/themen/piraten/trailer.mp4` (44,19 s, 720 × 1280), Vorschaubild und `trailer.json` mit `node stimmen/trailer.cjs piraten` gebaut; im Katalog `trailer`, `trailerBild`, `trailerSek` bei den Piraten.
- Fehler aus UNICORN-405 behoben: `basis.css` färbt `html[data-thema]` ein, dadurch war die Schicht „vorn“ bei Piraten, Dino und Ritter deckend und das Video zeigte keine Figur, keine Bilder und kein Tablet. `stimmen/trailer-tafel.html` hält jetzt auch `html[data-thema]` durchsichtig; `tests/trailer.test.cjs` prüft das. Einhorn unverändert (kein `data-thema`).
- Test „Thema ohne Trailer behält die Hörprobe“ nimmt das erste verfügbare Thema ohne Trailer statt fest Piraten.
- `node stimmen/erzeugen.mjs --neu`: 0 Sätze neu.
