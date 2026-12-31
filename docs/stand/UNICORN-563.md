# UNICORN-563: Dino: Schluss bei „Gemischt“, Ortsname verrät das Versteck, eine Ecke für Farnblatt 4

Stand 31.12.2026, gebaut im Chat mit Felix. Alle sieben Punkte sind nachgestellt und gerichtet, bei Punkt 2 bleibt der Text mit Tablet mit Grund.

- **Ortsname (Punkt 1):** Drinnen heißt der Ort von Station 6 „Ruhiges Zimmer“. Wo das Ei liegt („unter dem Tisch“), steht nur für Erwachsene da.
- **Haustür drinnen (Punkt 2):** Auf Papier „1, wo sich alle treffen“. Mit Tablet bleibt „An der Haustür liegt Farnblatt 1“: Die Liste sagt dasselbe („Farnblatt 1 an die Haustür legen“), und der Text der Zeile ist der Schlüssel ihres Hakens.
- **Ecke für Farnblatt 4 (Punkt 3):** Liste, Aufgabe, Planer und Hilfe sagen „an der nächsten Ecke Richtung Station 5“, wie das Papier.
- **„Gemischt“ (Punkt 4):** Neue Regel `Party.schlussWeg` (`app/party.js`): Der Schluss folgt der Wahl der letzten Station, außer der Schatz ist schon an einer früheren Station gekauft dabei („wann: Schatz“ in den Utensilien). Mit Station 6 „Kaufen“ und Station 7 „Digital“ endet die Tour jetzt wie „Alles kaufen“: „Das Ei aufklappen: Für jedes Kind liegt ein kleiner Dino darin.“ Vorher trug die Gruppe das Ei mit, und niemand öffnete es. Sind beide Stationen „Digital“, winken alle Pieps, und die Hilfe am Schluss nennt kein Ei mehr (sie suchte vorher einen Eintrag, den es nicht gibt, und zeigte immer „Das Ei aufklappen“). Das Spiel fragt für Schatz-Bild und Hilfe dieselbe Regel ab (`app/spiel.html`). Bei Einhorn, Piraten und Ritter ändert sich nichts.
- **Station 5 auf Papier (Punkt 5):** „auf einem Platz Pflastersteine oder Fugen, auf der Wiese Schatten, Blätter oder Stöcke“, Farnblatt 5 liegt „am Ende der Lava“.
- **Papier (Punkt 6):** „2, sieben Riesen-Schritte weiter (etwa fünf Meter)“. Nach „Ich zeige sie euch noch mal!“ steht für die Erwachsenen: „Zeigt die Karte „Rund und riesig“ noch einmal kurz. Dann wieder mischen.“
- **Kleines (Punkt 7):** „abwaschbarer Filzstift“, der Namens-Satz heißt im Zeitstrahl „Pieps ist geschlüpft“, die Liste sagt bei den Kissen „Etwa sechs, einen Hüpfer auseinander.“
- **Nicht geändert:** fertig aufgenommene Sätze (0 Sätze neu), Preise, Links und Artikelnummern.

**Randfälle:** „Gemischt“ in allen drei Fällen (6 kaufen und 7 digital, beide digital, 6 digital und 7 kaufen), feste Wege, die anderen drei Schatzsuchen; draußen und drinnen; alle Schlüssel der Haken gegen den Stand vorher verglichen (tests/neuling-drei.test.cjs, tests/dino.test.cjs, tests/papier.test.cjs)
