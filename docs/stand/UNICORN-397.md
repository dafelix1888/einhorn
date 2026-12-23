# UNICORN-397: Detektiv, Figurenblatt und Bilder (Teil 1 von UNICORN-336)

23. Dezember 2026, Lauf 23:00-a46517

- Figurenblatt `app/themen/detektiv/figurenblatt.md`: Stil wie Piraten und Dino, Kommissarin Krümel, Schnuffel, die drei Verdächtigen, die Spur zur Lösung (Krümel am Kragen, blauer Schlafanzug, Haare platt) und die Liste der 21 Bilder mit Namen aus `bilder.js`.
- Zwei Vorlagen erzeugt (`bilder/vorlage-a.jpg`, `bilder/vorlage-b.jpg`), je eine Fassung, Modell `gemini-3.1-flash-image`, Ablauf `PQbzjeXzo8VQm2hkuGcn`.
- Test: `tests/detektiv.test.cjs` prüft, dass beide Vorlagen da sind und jedes Bild aus `bilder.js` im Figurenblatt steht.
- Im Spiel noch nichts geändert: Platzhalter bleiben, Detektiv steht auf „bald“. Nächster Teil: nach der Abnahme die 21 Bilder erzeugen und in `bilder.js` einbauen, Cover und „Drinnen“.
