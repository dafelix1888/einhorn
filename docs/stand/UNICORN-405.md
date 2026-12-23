# UNICORN-405: Trailer-Tafeln je Schatzsuche

23. Dezember 2026, Lauf 23:00-f4f2ec

- `stimmen/trailer-tafel.html` zeichnet jede Schatzsuche in ihrer eigenen Welt: Farben über `data-thema` (kein Einhorn-Lila bei anderen, HPM-2 C1), Bilder aus `themen/<thema>/bilder.js`, Tafel 2 mit den vier Bildern aus `stimmen/trailer/<thema>.json` (Feld `bilder`). Der Regenbogen-Bogen gehört nur dem Einhorn, die anderen tragen ihre Schmuckform in der Leiste (Tafel 1 und 6, H6). Rahmen von Bildern und Figur in der Akzentfarbe des Themas.
- Einhorn-Tafeln Bild für Bild gleich (alle 18 Bilder vorher und nachher verglichen).
- Piraten: `bilder` = Flaschenpost, Karte, Papagei, Truhe. Dino (für UNICORN-402): `"bilder": ["schritte", "farnblatt", "dinoei", "pieps"]` in `stimmen/trailer/dino.json` eintragen; Probe-Bau damit ohne Lila und ohne Einhorn-Bilder.
- `tests/trailer.test.cjs` prüft jedes Thema mit Drehbuch (`stimmen/trailer/*.json`), nicht nur das Einhorn. Die Katalog-Zeile verlangt nur noch: jeder Trailer im Katalog hat ein Drehbuch. So stoßen die PRs für Piraten, Dino und Ritter nicht aneinander.
- `stimmen/trailer.cjs` wartet vor dem Foto jeder Tafel, bis alle Bilder geladen sind (gemalte Bilder von Piraten, Dino, Ritter).
