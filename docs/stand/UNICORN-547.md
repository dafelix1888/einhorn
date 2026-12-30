# UNICORN-547: Blätter und Stationen: ein Name je Station, der echte Ort, Aufgaben ohne Lücken

Stand 30.12.2026.

- **Ort aus der Route (`orte` in `app/papier-kern.js`):** Karte, Blatt für Erwachsene, Stationskarten und Vorlesen nennen denselben Ort. Ohne Straße steht die Strecke dabei („Ecke, nach etwa 650 m“), zwei gleiche Orte bekommen beide die Strecke. Fand der Planer nichts Passendes („Wegpunkt“, „Letzte Station“), steht dort der Platz aus der Geschichte mit der Strecke. Von Hand gesetzte Stationen heißen „Eure Stelle an der …“, im Planer steht dort weiter der Name aus der Geschichte. Fehlt die Strecke (Route über einen Link), wird sie aus der Route gemessen. Ohne Route und drinnen wie bisher.
- **Platz auf dem Papier:** Ist ein Ort zu lang für die gemalte Karte (zwei Zeilen zu 33 Zeichen) oder die Tabelle (50 Zeichen), steht dort „Kreuzung, nach etwa 530 m“. Auf der Stationskarte steht er ganz.
- **Ein Name je Station:** Auch die letzte Station hat in `tour.json` jetzt einen `title` („Eine Farbe fehlt“, „Der Schatz“, „Das warme Nest“, „Der Feuer-Trank“). Planer, Seite des Abenteuers, Blätter, Vorlesen und die Karte für Erwachsene nehmen ihn. Vorher nahm der Planer den ersten Schritt („Kniffel“, „Umrühren“). Eigene Titel in `papier.json` („Psst, ganz leise!“, „Der letzte Ort“) gelten nur noch auf der Karte für die Kinder. Titel der Schritte im Spiel und in den Trailern sind unverändert.
- **Blatt für Erwachsene:** Mit Route steht dort, dass die Plätze auf der Karte und in der Tabelle stehen, statt „Sucht für jede Station einen Platz“.
- **Planer, Papier oder Tablet noch offen (`planer.offen`):** kein Fernrohr, Spiegel, Zauberbuch und keine Lupe mehr, die Sätze stimmen für beide Wege.
- **Aufgaben:** Einhorn 1 mit Tablet: Das Horn ist die Hand an der Stirn. Ritter 4: was gilt, wenn nichts Rotes in der Nähe ist (Papier und Tablet). Dino 7: Die Urkunden kommen aus der Tasche. Drinnen nennt die Dino-Karte das Nest nicht mehr.
- **Einhorn und Dino auf Papier:** Der Schatz sind die Urkunden, „wer mag, legt etwas Süßes dazu“ steht jetzt unter „So läuft es“, vorn bei „Wer mag, nimmt dazu“ und beim Schatz auf der Karte (freiwillig, F8). „Ihr braucht“ nennt weiter nur Blätter, Schere und Stift.
- Gesprochene Sätze sind unverändert. Fingerabdruck in `tests/preis-pruefung.json` neu, weil sich Texte im Einhorn geändert haben, Preise und Links nicht.

**Randfälle:** ohne Route, drinnen, zwei gleiche Orte, ohne Straßennamen, sehr lange Straße sechsmal, Station von Hand gesetzt, Route über einen Link ohne Strecken, alter Name aus einer früheren Fassung, Schwarz-Weiß (tests/papier.test.cjs, tests/schatzkarte.test.cjs)
