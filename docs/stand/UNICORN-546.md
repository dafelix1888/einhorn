# UNICORN-546: „Alle Abenteuer“ und das Haus führen immer an denselben Ort, Einladen geht auch ohne Tablet

Stand 30.12.2026, aus dem Durchgang als Neuling.

- **„Alle Abenteuer“:** führt von jeder Seite der App zur Liste (`./#/alle`), vorher zum Start mit der eigenen Party. Gilt für Kopfzeile, Fehlerseiten, `kontakt.html` und den Knopf nach „Geschafft!“ (`Kopf.liste()`).
- **Dieselbe Stelle:** Wer aus der Liste kam, springt im Verlauf dorthin zurück (`kopf.js`, `istListe`, `frueher`). Das gilt für jeden Link auf die Liste, auch von der Seite eines Abenteuers in der Übersicht. Wechsel im Menü (Start, Alle, Meine) bleiben eigene Schritte.
- **Stelle je Adresse:** Die Übersicht merkt sich die Scroll-Stelle je Adresse (`sj.uebersicht.stelle` in `index.html`). Vorher zählte nur die letzte Seite: Liste → Seite des Abenteuers → Planer → „Alle Abenteuer“ stand an der falschen Stelle.
- **Haus-Zeichen:** `a.heim-link` steht fest auf `./` und heißt „Zum Start“ (Ausdrucken, Tour starten, Druckseite, Startklar). Vorher Party, Wichtel oder Landingpage. `data-heim` gibt es nicht mehr. Zur Party führt auf Druckseite und Startklar links „← Zur Party“.
- **Einladen ohne Tablet:** Unter den zwei Wegen steht „Gäste einladen und selbst vorlesen? Das wählt ihr bei ‚Ganze Party planen‘.“, nach der Route (`#pr-selbst`), auf der Seite des Abenteuers und im Steckbrief (`U.SELBST`). Marken und Knöpfe sind unverändert.
- **Drinnen ohne GPS:** „mit Einladungen und Checkliste“ (`U.partyGaben`), dazu „So spielt ihr“ und „Partytag“ der Party, Menü und „GPS-Punkte“ im Spiel, erste Karte der Einführung. Sätze wie „Drinnen gibt es kein GPS“ bleiben.
- **Falle:** Der offene Steckbrief ist ein eigener Eintrag im Verlauf mit derselben Adresse. `frueher()` nimmt den Eintrag davor, sonst täte „Zurück“ danach nichts.
- **Falle:** Über die Liste sind es drei Tipps zurück an die letzte Stelle (Liste, Kachel, „Weiter“), über das Haus zwei.
- **Offen:** Startseite und Landingpages im selben PR an anderer Stelle; die Ideen-Seiten (`ideen/`, liefert Marketer) zeigen noch auf `/app/`.

**Randfälle:** ohne Vorgeschichte, aus dem offenen Steckbrief, über die Seite des Abenteuers, Eintrag im Verlauf weg, langsamer Katalog, Menü-Wechsel und Zurück, Schnellstart mit Party auf dem Gerät, drinnen ohne Route (tests/zurueck-wege.test.cjs, tests/zwei-wege.test.cjs, tests/abenteuer-seite.test.cjs, tests/eintauchen.test.cjs)
