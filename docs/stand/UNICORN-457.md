# UNICORN-457: Fast Lane, Route planen und Karten ausdrucken ohne Party (27. Dezember 2026)

Auftrag Felix im Chat („Fast Lane je Schnitzeljagd … nur Routenplaner und das gesamte Druckpaket“, danach „ja alles umsetzen“). Gebaut im Chat mit Felix (Lauf felix-chat-2712), zusammen mit UNICORN-458 und UNICORN-459. In allen vier Schatzsuchen gleich.

Vom Einstieg `planer.html?thema=<x>&ziel=karten` bis zum Druckfenster sind es 3 Tipps und 1 Eingabe (Adresse antippen, „Karten ausdrucken“, „… drucken“), mit dem Knopf einer Landingpage 4. Vorher führte der sichtbare Weg über die Party: 8 Tipps und 4 Eingaben.

- **Planer, Knöpfe fest unten:** „Andere Route“ und „Route übernehmen“ stehen in `#sheet-fuss` und bleiben am unteren Rand des Blatts stehen (`position:sticky`). Darüber der Textknopf „Karten ausdrucken“ (`#schatzkarte`, vorher „Schatzkarte in A3 drucken“ unter dem Rand bei 743 px). „Alle Stationen, Höhen, Link“ rollt darunter durch.
- **`?ziel=karten` und `?ziel=wege`:** „Wo spielt ihr?“ entfällt (draußen), über dem Adressfeld steht „Schritt 1 von 2 · Route“ mit einem Satz. Nach der Route ist „Karten ausdrucken“ der gefüllte Hauptknopf, „Party anlegen“ (mit Party: „Zur Party“) der Textknopf (`fussOrdnen()` in `planer.js`). `?ziel=papier`: „Route übernehmen“ führt zurück zu „Schatzsuche auf Papier“.
- **Rückweg:** „Route planen“ auf einer Druckseite hängt das passende `ziel` an. Nach der Route landet man wieder auf derselben Druckseite, nicht im Party-Formular.
- **Druckseite für Karte und Wegkarten (`papier.html?teil=karte`):** oben zwei Reiter (Name der Karte, „Wegkarten“). Größe, Straßennamen und Druckart stehen in einer Zeile „So wird gedruckt … ändern“ (`#pp-einst`), danach kommt gleich das Blatt, ohne eigene Überschrift. Ohne Party steht „Schritt 2 von 2 · Karten“ darüber und unter dem Blatt das Angebot „Party anlegen“.
- **Leiste fest unten auf jeder Druckseite (`#pp-leiste`):** „… drucken“ gefüllt, auf den Karten-Seiten daneben der Textknopf „Als PDF sichern“. Was das PDF gerade tut, steht darüber. Auf „Schatzsuche auf Papier“ bleiben die Fragen offen wie bisher, „Bitte einseitig drucken“ steht in der Leiste.
- **Am Rechner** (ab 900 px Breite) steht das Blatt des Planers links neben der Karte statt darüber. Die Route passt sich dem freien Teil an (`kartenRand()`).
- **Messen:** `druck_geoeffnet` und `druck_gedruckt` jetzt auch auf `papier.html`, mit `vorlage` (`karte`, `wegkarten`, `papier`, `selbst`) und bei einzelnen Teilen `teil`. Neu `pdf_gesichert` mit `vorlage` und `groesse`. `route_planned` kommt auch beim Ausgang „Karten ausdrucken“, dort höchstens einmal je Sitzung; „Route übernehmen“ meldet wie bisher. Marketer nimmt die neuen Punkte in den Trichter (MAR-Ticket).

Nicht geändert: Startseite und Landingpages (Marketer), Regeln in HPM-2, Kauf, Daten auf dem Server.

Tests: neu `fast-lane.test.cjs` (Tipps je Schatzsuche, Knöpfe im Bild bei 390 × 664, Rückweg, Messpunkte, Rechner). Angepasst: `schatzkarte.test.cjs`, `wegkarte.test.cjs`, `wegkarten-druck.test.cjs` (klappen die Einstellungen auf, neuer Knopftext im Planer). `klickzahl.test.cjs` bleibt bei 8 Tipps bis zum Tourstart.
