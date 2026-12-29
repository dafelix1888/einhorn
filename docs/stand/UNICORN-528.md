# UNICORN-528: Die vier Trailer erzählen Geschichte und Aufgaben, der Start-Trailer hat am Handy eine eigene Zeile

Stand 29.12.2026, gebaut im Chat mit Felix („der trailer ist zu gequetscht in der ecke platziert. die trailer der geschichten unten überschneiden sich jetzt etwas mit dem allgemeinen trailer. damit sie mehrwert bieten sollten sie mehr über die geschichte und die aufgaben erzählen anstatt allgemein über schatzweg“).

- **Kopf am Handy:** `.start-film` war 84 × 68 px groß und klemmte neben dem Satz. Jetzt eine Zeile über die ganze Breite unter den zwei Wegen, direkt über den Häusern: Abspiel-Zeichen, „Trailer 0:30“, „Alle vier Geschichten“, die vier Figuren (Bilder der Häuser, nichts Neues geladen). Den Platz bringt die Überschrift: drei statt vier Zeilen. Hauptknopf 46 px höher als vorher, die Trailer der Häuser bleiben bei 390 × 664 ohne Scrollen im Bild. Rechner und Tablet unverändert.
- **Trailer vorher:** Drei von sechs Tafeln waren in allen vieren wortgleich („Mit Tablet“, „Adresse eintippen“, „Ohne Tablet, Material“). Das erzählt seit UNICORN-522 der Start-Trailer.
- **Trailer jetzt:** Geschichte, zwei Tafeln Aufgaben, ein Rätsel, Schatz, Start. Rund 80 % der Zeit gehören der Geschichte. Länge, Musik, Stimmen, Ruf am Anfang, „Das ist der Schatz“ und der Knopf am Ende sind geblieben.
  - Einhorn: alles durcheinander, blaue Erdbeere („Rot!“), Regenbogenbrücke („klipp, klopp!“), schlafende Wolke, Spur im Nebel
  - Piraten: Piraten-Prüfung („Arrr!“), Planke, Kanonenkugeln („Bumm!“), drei Verdächtige
  - Dino: Spur so groß wie eine Badewanne, Stampfen, Lava, drei Verdächtige
  - Ritter: Löwen-Gebrüll, Burggraben, schlafende Burg-Katze, Ruperts Rezept
- **Nicht verraten:** wer es war (Fridolin, Kniffel, Mama Langhals) und was Dodo wirklich fehlt. Der Test sucht danach.
- **Wo:** Szenen in `stimmen/trailer-bau/szenen-aufgaben.js`, Sätze, Texte und Stationen im Drehbuch (`texte.eins/zwei/drei`, `aufgaben`). Das Schild „Station 2 · Die blaue Erdbeere“ nimmt den Titel aus `tour.json`: Ändert er sich, wird `tests/trailer.test.cjs` rot, dann neu bauen (`node stimmen/trailer.cjs <id>`, kostet nichts).
- **Aufnahmen:** je Figur eine neue, gleiche Stimmen (Livia, Frederick, Elinor, Mortimer), gleich beim ersten Mal passend, ohne Zeitraffer. ElevenLabs: 2.355 Punkte.
- **Gegenhören:** Ein Modell mit Gehör hat alle vier Wort für Wort richtig mitgeschrieben, keine Knackser, alle Bilder passen, und es konnte Geschichte und Aufgaben nacherzählen. Rund 31 Punkte je Trailer; beim Start zeigt ElevenLabs 2.999 als vorgemerkten Höchstbetrag an, abgerechnet wird der kleine.
- **Falle:** Der Start-Trailer sprach Kringel aus `fassung4/piraten.mp3`. Diese Aufnahme liegt jetzt eigens unter `stimmen/trailer/start/kringel.mp3`, sonst hätte der nächste Bau des Start-Trailers falsche Sätze geschnitten.
- **Falle:** Kinder von hinten haben in `bausteine.js` keine Beine. `laeufer()` in `szenen-aufgaben.js` hängt sie an, damit sie laufen und springen können.
- **Falle:** Marketer hat eine eigene Kopie von `start/index.html` (MAR-201): Knopf `.start-film` und die Größen der Überschrift dort nachziehen.

**Randfälle:** kurzer und schmaler Bildschirm (320 × 700, 360 × 640, 390 × 664), Titel einer Station ändert sich, Auflösung rutscht in einen Text, Text ragt aus dem Bild, Szene länger als 4,5 Sekunden, Lage des gemalten Knopfs am Ende (tests/trailer.test.cjs, tests/film-ende.test.cjs, tests/startseite.test.cjs)
