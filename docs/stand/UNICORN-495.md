# UNICORN-495: Einstellungen vereinfacht, Konto getrennt, fertige Touren schließen sich von selbst

Stand 28.12.2026, gebaut im Chat mit Felix (Auftrag vom 28.12. mit drei Bildern).

- **Einstellungen:** Je Abenteuer eine Karte im selben Aufbau (`partyKarte`, `routeKarte`, `wichtelKarte` in `app/konto.js`): oben Bild, Name und Stand (führt hinein), darunter „Zum Ausdrucken“, „Links teilen“, „Mails“, was es dort eben gibt, unten Löschen. Links und Mails sind zugeklappt (`<details data-es-auf>`), die Zeile sagt, was drin ist. „Party öffnen“ und „Gäste“ sind weg: Das eine ist der Kopf der Karte, das andere steht auf der Party-Seite.
- **Bommi:** keine eigene Zeile mehr rechts, sondern eine Karte wie alle anderen. Der Schalter „Mail am Vorabend“ steht nur da, solange noch eine Geschichte kommt.
- **Schnellstart:** eigene Karte mit „Zum Ausdrucken“ und „Tour starten“, Löschen mit „Rückgängig“. Unter „Meine Abenteuer“ steht er bei „Läuft“ statt bei „Entwürfe“, auf den kleinen Karten heißt er „Schnellstart, Route …“ und hat nach dem Drucken weiter „Ausdrucken“.
- **Druckdateien** auch bei der Party: „Alle Blätter“ (auf Papier) oder „Schatzkarte und Wegkarten“ (mit Tablet), dazu „Einladung und Urkunden“. Auf Papier gibt es keinen Link fürs Tablet.
- **Fertige Tour:** `Stand.wichtel` kennt die Stufe „abschluss“ nicht mehr, alles gesehen heißt geschafft, auch ohne Feedback. `Stand.schnell(plan)` ist die eine Quelle für den Schnellstart. `vorlesen.html` schreibt nach der letzten Station `plan.geschafft` (Schnellstart) oder `tourEnde` (eigene Party, erst ab dem Partytag). „Noch einmal“ nimmt es zurück, eine neue Route auch.
- **Party:** schließt sich mit dem Danke. Neu daneben „Ohne Danke abschließen“ (`party.abgeschlossen`), sonst wie bisher nach 7 Tagen.
- **Konto:** Der Kreis oben rechts öffnet auf jeder Seite das Fenster „Euer Konto“ (`Konto.bereich`): Adresse und „Abmelden“, sonst nichts. Startseite und Landingpages führen mit `/app/#konto` dorthin (vorher „Einstellungen“, „Meine Abenteuer“ oder „Meine Wichtel“). `Konto.anmelden(thema)` öffnet das Anmelde-Fenster ohne Umweg.
- **„Schatzweg“** oben links führt überall zu `/` (in der App `../`, damit es auch auf GitHub Pages stimmt). „Alle Abenteuer“ führt weiter zur Übersicht und springt dorthin zurück, wo man war.
- **Falle:** Nach dem Abmelden auf einer Seite, die gerade die Party zeigt (Planer, Papier, Party), geht es beim Schließen des Fensters zur Übersicht. Sonst würde die Seite die Party wieder aufs Gerät schreiben.
- **Tests:** `tests/tour-schluss.test.cjs` (neu), angepasst `stand`, `kopf`, `konto`, `gaeste`, `abmelden`, `meinung`, `kurzer-weg`, `einstellungen-menue`, `landing-karte`, `wichtel-kopf`.
