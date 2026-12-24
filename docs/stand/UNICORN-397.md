# UNICORN-397: Detektiv, Figurenblatt und Bilder (Teil 1 von UNICORN-336)

23. Dezember 2026, Lauf 23:00-a46517

- Figurenblatt `app/themen/detektiv/figurenblatt.md`: Stil wie Piraten und Dino, Kommissarin Krümel, Schnuffel, die drei Verdächtigen, die Spur zur Lösung (Krümel am Kragen, blauer Schlafanzug, Haare platt) und die Liste der 21 Bilder mit Namen aus `bilder.js`.
- Zwei Vorlagen erzeugt (`bilder/vorlage-a.jpg`, `bilder/vorlage-b.jpg`), je eine Fassung, Modell `gemini-3.1-flash-image`, Ablauf `PQbzjeXzo8VQm2hkuGcn`.
- Test: `tests/detektiv.test.cjs` prüft, dass beide Vorlagen da sind und jedes Bild aus `bilder.js` im Figurenblatt steht.
- Im Spiel noch nichts geändert: Platzhalter bleiben, Detektiv steht auf „bald“. Nächster Teil: nach der Abnahme die 21 Bilder erzeugen und in `bilder.js` einbauen, Cover und „Drinnen“.

24. Dezember 2026, Lauf 12:43-3302d7

- 24.12. (Lauf 12:43-3302d7): 21 gemalte Bilder in `app/themen/detektiv/bilder/`, `bilder.js` nutzt sie statt der Platzhalter. Figuren `figuren/kruemel.svg` und `figuren/schnuffel.svg` enthalten das gemalte Bild. Katalog-Bild `detektiv/cover.webp` (in `index.json`), neues `spielart/drinnen.svg`. Detektiv bleibt auf „bald“.
- Verbrauch: 11.571 Punkte, 1.071 über dem Rahmen von 10.500 (voller Schätzpreis abgebucht).
- Falle: Bei ElevenLabs wird inzwischen der volle Schätzpreis abgebucht. Rahmen mit dem Schätzpreis rechnen, nicht mit der Hälfte.
