# UNICORN-538: Alle Schatzsuchen für 3 bis 6 Jahre

Stand 30.12.2026, gebaut im Chat mit Felix („Ja, stell überall auf 3 bis 6 Jahre um“).

- **Umgestellt:** Piraten, Dino, Ritter und Keksdiebe (vorher 4 bis 8), Mondkäse (6 bis 10), Feenwald (3 bis 5). Daten, Startseite, drei Landingpages, 12 Ideen-Seiten mit den Angaben für Suchmaschinen, Start-Trailer (Bild „3 bis 6 Jahre“, neu gebaut, Stimmen unverändert).
- **Filter nach Alter:** steht nur noch da, wenn sich die Schatzsuchen im Alter unterscheiden (`altersWahl` in `app/ueb-kachel.js`), heute also nicht: „Alle Abenteuer“, Übersicht am Rechner und „Wer feiert als Nächstes?“ (dort bleibt der Ort). Kommt eine Schatzsuche für Ältere dazu (`altersgruppen`), ist er von selbst wieder da.
- **Planer:** Der Rat zur Länge hing am Alter (UNICORN-531). Er hängt jetzt an der Voreinstellung: Bei 800 m steht weiter „Ab 4 Jahren gehen gut 800 m. Mit Kleineren lieber 500 m.“ Die Voreinstellung selbst ist gleich geblieben.
- **Gleich geblieben:** Wichtel Bommi (3 bis 8 Jahre, keine Schatzsuche). Aufgaben und Stimmen der Schatzsuchen.
- **Falle:** Das Drehbuch Weltraum ist für 5 bis 9 mit der Stufe „Knifflig“ geplant (UNICORN-421, UNICORN-476). Vor dem Bau klären.
- **Falle:** Marketer liefert Startseite, Landingpages und `ideen/` aus eigenen Kopien. Dort nachziehen, sonst kommen die alten Zahlen zurück.

**Randfälle:** Filter ohne Treffer, spätere Schatzsuche für Ältere, Rat zur Länge bei 800 m ab 3 Jahren, Angaben für Suchmaschinen gleich dem Text (tests/alter-einheitlich.test.cjs, tests/start-gross.test.cjs)
