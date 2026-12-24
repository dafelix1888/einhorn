# UNICORN-410: Generalprobe kennt die fünf Material-Wege

- Der Schritt „Einhorn-Landingpage: fünf Material-Wege und Preis je Kind“ in `tests/generalprobe/wichtel.cjs` prüft jetzt die fünf Wege
  aus UNICORN-404 (Ganz digital, Alles selbst machen, Gemischt, Alles kaufen, Auf Papier) und den Preis für 8 Kinder.
- Ursache der roten Generalprobe: Die Karten tragen seit UNICORN-404 `data-weg="…"`, die alte Suche fand deshalb keine Karte.
