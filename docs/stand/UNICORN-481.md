# UNICORN-481: Karussell 1 mit gemalter Funkel (30.12.2026)

- `app/themen/einhorn/posts/karussell-1/`: Bild 4, 5, 6 und 8 neu, nur gemalte Figuren (Funkel, Rudi), Texte unverändert. Bild 1, 2, 3 und 7 bleiben, wie sie waren (Felix: „das karussell ist weiterhin gut“).
- `docs/posts/karussell-1/nimm.cjs` läuft den Weg der App nach UNICORN-478 und UNICORN-486 (wie `reel-1-4/nimm.cjs` in UNICORN-482): Draußen vorgewählt, Planer plant selbst, nach „Route übernehmen“ erst die Karten, dann die Party mit „Mit Tablet“ und „Plan erstellen“.
- Bild 6: Das blasse Stationsbild hinter Funkel (zweites Horn) ist für die Aufnahme ausgeblendet, die Landschaft unter dem Text abgedunkelt, damit er lesbar ist. Bild 8 nimmt `funkel.webp` statt `funkel.svg`.
- Achtung beim nächsten Neubau: Die Karte zeigt heute einen anderen Ausschnitt; Bild 1 und 3 kämen anders heraus. Dann vorher ansehen.

**Randfälle:** keine, weil nur Bilder getauscht sind; geprüft, dass Bild 1, 2, 3, 7 unverändert bleiben und `karussell.html` keine alte SVG-Figur und keinen Fridolin mehr nimmt (`tests/einhorn-karussell-1.test.cjs`).
