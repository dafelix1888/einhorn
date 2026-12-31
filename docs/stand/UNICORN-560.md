# UNICORN-560: Textfunde in den vier Schatzsuchen, die keine Entscheidung brauchten

Stand 31.12.2026, gebaut im Chat mit Felix. Alle Aufgaben und Erklärungen gelesen, mit Tablet und auf Papier, draußen und drinnen. Was eine Entscheidung braucht, steht in UNICORN-561 bis UNICORN-569.

- **Einhorn, Station 3 (Straße):** „Ein Erwachsener geht vorn. Seid ihr mehrere, geht einer hinten.“ Vorher „Ein Erwachsener geht vorn, einer hinten“, das ging bei einer Party mit einem Erwachsenen nicht auf (das Formular erlaubt einen). Die Regel aus UNICORN-89 bleibt: Ist der zweite Erwachsene als Vorausgeher unterwegs, wartet die Gruppe an der Straße auf ihn. Der Satz für „Ganz digital“ sagt „Dann geht ihr vorn“ statt „gehst du“.
- **Einhorn, Wörter:** „eine Einhorn-Schatzsuche“ in der gedruckten Einladung, „Bei jedem in den Spiegel schauen“ (gemeint ist das Band).
- **Nicht gebaut, mit Grund:** „Ein Helfer als Vorausgeher“ in den Grundlisten des Einhorns (Wortliste: Erwachsener). Der Text einer Zeile der Packliste ist der Schlüssel ihres Hakens. Eine Umbenennung nähme Partys von früher den Haken und machte „Taschen packen“ wieder offen. Das Wort wechselt mit einem Umzug der Haken in UNICORN-561, ein Test hält den alten Text bis dahin fest.
- **Piraten, Station 5:** Die Aufgabe sagt „Zählt laut mit: Bumm, eins! Bumm, zwei!“. Kringel sagt „Ich zähle mit“, das Fernrohr zählt aber nicht. Im Planer „Kniffel entschuldigt sich“ statt „sagt sorry“.
- **Dino auf Papier, Station 2:** drinnen wie draußen „Macht Riesen-Schritte wie ein Dino!“. Vorher drinnen „Lauft in der Spur!“, dort liegt keine.
- **Ritter, Blatt für Erwachsene:** „Ein Stein hilft gegen Wind.“ und die Karte „Burggraben“ an Station 2 stehen jetzt dabei.
- **Wechsel der Spielart (`wechsel` in `app/spielart.js`):** Welche Stationen andere Texte bekommen, kommt aus `varianten.<v>.st`. Vorher stand fest „Station 2, 4 und 6“, das Extra beim Einhorn ändert 2, 4 und 7.
- **Preis-Prüfung:** Die Texte im Einhorn sind absichtlich geändert, der Fingerabdruck ist mit `node tests/preis-pruefung.test.cjs --neu` neu geschrieben. Preise, Links und Artikelnummern sind gleich (50 Felder verglichen).
- **Gesprochene Sätze** sind unverändert.

**Randfälle:** ein Erwachsener und mehrere, drinnen und draußen auf Papier, Wechsel ohne geänderte Stationen, Haken von früher (Zeile behält ihren Text) (tests/neuling-drei.test.cjs, tests/preis-pruefung.test.cjs)
