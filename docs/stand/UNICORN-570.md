# UNICORN-570: Kleine Reibung auf den ersten Seiten

Stand 31.12.2026, gebaut im Chat mit Felix. Neun Punkte: sieben gerichtet, zwei mit Grund geschlossen.

- **Party anlegen (Punkt 1):** Die Meldung nennt das Feld beim Namen: „Bitte bei „Wird“ das Alter eingeben.“, in der Sammel-Meldung „Alter (bei „Wird“)“. Die Meldungen zu Vorname und Datum bleiben.
- **Start ohne Party (Punkt 2):** Unter „Wer feiert als Nächstes?“ steht, was zu tun ist: „Sucht unten ein Abenteuer für das Geburtstagskind aus. Mit Alter und Ort bleiben nur die stehen, die passen.“
- **„Bald im Shop“ (Punkt 3):** steht als Wort da, nicht mehr als Knopf, der nichts tut. Am Angebot ändert sich nichts.
- **Kinderzahl (Punkt 4):** mit Grund geschlossen. Jede Zahl sagt, wofür sie gilt: die Box „für 10 Kinder“, die Kosten „grob gerundet für 8 Kinder“ (HPM-2 F6). Die Zahl an der Box gehört zum Angebot, eine Änderung dort braucht vorher ein Ticket in MAR.
- **Blatt für Erwachsene (Punkt 5):** Ohne Party steht „Vorbereiten, etwa 20 Minuten“ da, ohne „ohne Einladen“ (`app/papier-kern.js`, `app/papier.html`).
- **Seite einer Figur (Punkt 6):** „Figur · Aufgaben-Vorleser“, ohne „(wählbar)“.
- **„Route planen“ dreimal (Punkt 7):** mit Grund geschlossen. Nachgestellt am Handy: Es stehen nie zwei der Knöpfe zugleich im Bild, die Leiste unten erscheint erst, wenn der Knopf oben aus dem Bild ist.
- **Zwei Druck-Knöpfe (Punkt 8):** Der zweite heißt „Nur die Wegkarten drucken“, vorher „Karten ausdrucken“ unter „Alles ausdrucken“.
- **Reihenfolge der Entwürfe (Punkt 9):** „Meine Abenteuer“ zeigt begonnene Schatzsuchen wie der Start: zuletzt benutzt zuerst (`app/ueb-meine.js`). Vorher in der Reihenfolge des Katalogs.

**Randfälle:** Formular leer, ohne Alter, ohne Datum; Start mit und ohne Auswahl nach Alter; Blatt mit und ohne Party; vier Entwürfe mit verschiedener letzter Nutzung (tests/neuling-drei.test.cjs, tests/alter.test.cjs, tests/party-datum.test.cjs)
