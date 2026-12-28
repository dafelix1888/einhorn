# UNICORN-478: Route zuerst, Schnellstart in drei Schritten, Checkliste erkennbar

Stand 28.12.2026, gebaut im Chat mit Felix (Auftrag vom 27.12. mit drei Handy-Bildern).

- **Reihenfolge:** Nach „Route übernehmen“ kommt `papier.html?teil=route` („So sieht eure Route aus“: Schatzkarte und sechs Wegkarten), erst dann die Party. Neuer erster Schritt `karten` im Fahrplan. Bei „Gemischt“ bleiben es 9 Schritte, weil „Basteln und drucken“ dort nichts enthält und entfällt; vor der Party zählt `FAHRPLAN` genauso. Erledigt, sobald die Karten einmal gesehen wurden (`Party.kartenGesehen`, `plan.kartenDa`). Gibt es nichts zu basteln, entfällt der Schritt `basteln`; Urkunden und Einladung stehen dann bei den Karten.
- **Schnellstart (A13):** Route planen → Ausdrucken → Tour starten, ohne Party, ohne Tablet, ohne Konto. `Weg.schnell(nr, ziele)` zeigt „Schnellstart · Schritt n von 3“ in Planer, Druckseite und `vorlesen.html` (neu). `planer.html?ziel=karten` ist der Einstieg.
- **Nur mit den Ausdrucken:** `papier.json` aller vier Schatzsuchen braucht nur die Blätter und eine Schere. Alles andere steht unter `erwachsene.wermag` („Wer mag, nimmt dazu“). Neu: Urkunden (vier je Blatt, eine je Kind) und „Fridolins bunter Bau“ statt Anmalen.
- **Vorlesen am Handy:** `vorlesen.html` liest `papier-kern.js` und merkt sich die Stelle 12 Stunden (`sj.vorlesen.<thema>`). Ereignisse `karten_gesehen`, `papier_tour_gestartet`, `papier_tour_beendet`.
- **Checkliste (F8):** `.abhaken` in `party.html`: Überschrift „Zum Abhaken“, eckige Kästchen, „n von m“.
- **Keine Kleinigkeiten:** `NEBENBEI` in `party.js` hält Schere, Stifte, Decke, Wasser und „Nichts aufbauen“ aus allen Listen.
- **Rudi liest vor:** `ERZ_STANDARD` beim Einhorn ist `rudi`. Wer Kakapups selbst gewählt hat (`erzSelbst`), behält ihn. Rudi spricht jetzt auch bei „Ganz digital“ (`stimmen/rollen.json`, 7 neue Aufnahmen, 928 Zeichen).
- **Einrichten** hat überall denselben ruhigen Grund, die Landschaft gibt es nur in der Tour.
- **Startseite und Landingpages:** Abschnitt „Von Station zu Station durch eure eigene Straße“ mit den drei Schritten. Neues Bild `start/party.webp`; `app/landing/2-party.webp` bleibt (Marketer).
- **Trailer Einhorn** neu gebaut (Schritte und Bilder der Party-Seite).
- **Tests:** `fast-lane` neu geschrieben, dazu alle Tests mit fester Schrittzahl.
- **Falle:** `/index.html` ist `start/index.html` plus Block „Weiche“. Wer `start/index.html` ändert, zieht `/index.html` nach.
- **Wörter:** „Schnellstart“ (nie Fast Lane) mit „Route planen“, „Ausdrucken“, „Tour starten“. „Eure Karten“ heißt der Schritt nach dem Planer, „Von Station zu Station“ die Überschrift über den Wegkarten.
- **Adressfeld:** Wer schon tippt, bevor die Seite fertig geladen ist, bekommt jetzt trotzdem Vorschläge (`planer.js`).
- **Ein Wort für den ersten Knopf:** Übersicht, Kacheln und Seite des Abenteuers sagen „Route planen“ statt „Party planen“, der Satz dazu nennt dieselbe Reihenfolge. Lange Namen brechen im Knopf „Funkel sagt …“ um (UNICORN-462, UNICORN-463).
- **Nachtrag:** Startseite, „Planen“ und „Was ist Schatzweg?“ nennen Adresse und Schatzkarte statt Datum und Kinderzahl (MAR-189 Punkt 4).
