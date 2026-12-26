# UNICORN-415: Trailer Fassung 3, Muster Einhorn

25. Dezember 2026, Lauf 22:02-303c5c

- Neues Drehbuch `stimmen/trailer/fassung3/einhorn.json` und eine Aufnahme `stimmen/trailer/fassung3/einhorn.mp3` (Emilia, `eleven_v4`, 668 Punkte, 77,1 s). Satzzeiten mit `silencedetect` gemessen.
- `node stimmen/trailer.cjs einhorn 3` baut beide Fassungen: `app/themen/einhorn/trailer-3a.mp4` (ohne Druckmappe, 71,9 s) und `trailer-3b.mp4` (mit Druckmappe und „per Post“, 81,5 s), je mit `.json`. Ohne `3` baut das Skript wie bisher den heutigen Trailer (unverändert).
- Tafeln: Geschichte, Ziel, So läuft es, Wo?, Womit? (je Weg Material und Zeit, „Nur Material, ohne Versand“, Preis-Wort der Tour), Ohne Tablet, Vorher (Zeitleiste aus `Party.aufgaben`, Zeit je Weg), Am Partytag, Druckmappe (nur B, gezeichnete Beispiel-Wegkarte, ohne Preis), Start.
- Zahlen aus den Daten (`daten3` in `stimmen/trailer-daten.cjs`). Material nur als grobe Spanne („rund 170 €“), wie HPM-2 A10/F6 Fassung 12 seit 25.12. verlangt; das Beispiel „Station 7 selbst machen = 80 €“ aus dem Ticket fällt deshalb weg.
- Für Piraten, Dino, Ritter: nur `stimmen/trailer/fassung3/<thema>.json` und Aufnahme anlegen, dann `node stimmen/trailer.cjs <thema> 3`.
- Nicht im Katalog: Familien sehen weiter den heutigen Trailer. Nach Felix' „passt“ Fassung A in `app/themen/index.json` eintragen (`trailer`, `trailerSek`) und A10 in HPM-2 anpassen (HPM-16).
- Test: `tests/trailer.test.cjs` (Fassung 3: Länge, 8 MB, Zahlen je Weg wie Steckbrief, „Nur Material“, Druckmappe ohne Preis, Fassung B nirgends verlinkt).

26. Dezember 2026, Lauf 07:58-26ee7c (Felix: „A passt“, bei B Karten, die von Station zu Station führen)

- Fassung A im Katalog: `app/themen/index.json` nennt beim Einhorn `themen/einhorn/trailer-3a.mp4`, `trailerSek` 72; ebenso das Haus auf der Startseite (`index.html`, `start/index.html`, „Trailer 1:12“). Vorschaubild bleibt `trailer.jpg`.
- Noch der alte Trailer: `app/landing.html` und `einhorn/index.html` haben den Knopf fest im Text (Marketer-Seiten, Schnittstelle). Umstellen per MAR-Ticket.
- Fassung B: Satz „druckmappe“ einzeln neu aufgenommen (`stimmen/trailer/fassung3/einhorn-druckmappe.mp3`, Emilia, 64 Punkte): „… und für eure Kinder Wegkarten, die sie von Station zu Station führen.“ Tafel: „Alle Blätter fertig gesetzt, dazu Wegkarten von Station zu Station“. Neu 83,1 s.
- Drehbuch: Feld `aufnahme` je Satz (`datei`, `zeit`, `regie`) für einzeln neu aufgenommene Sätze; `node stimmen/trailer.cjs einhorn 3 b` baut nur Fassung B (A bleibt wie abgenommen).
- Tests: `trailer.test.cjs` (Katalog höchstens A mit ihrer Länge, nie B; neu aufgenommener Satz), Länge als m:ss in `startseite.test.cjs`, `steckbrief-kachel.test.cjs` „1:12“.
