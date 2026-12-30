# UNICORN-541: Ein Start für alle, die keine Party haben, und eine Bestätigung nach „Alles von diesem Gerät löschen“

Stand 30.12.2026, gebaut im Chat mit Felix (Auftrag mit Bild der App nach dem Löschen). Löst die Startansicht aus UNICORN-128 und UNICORN-287 ab.

- **Start der App (`app/ueb-start.js`):** Es gibt nur noch zwei Ansichten: die große Karte für die nächste Party und „Wer feiert als Nächstes?“ mit den Kacheln. Ganz neue, abgemeldete Besucher sahen bisher etwas Eigenes (am Handy eine Bühne mit Funkel, am Rechner vier breite Karten mit viermal denselben Schritten). Das ist weg, samt Code und Stilen (`handyHtml`, `neuZeile`, `nochMehrHtml`, `baldUndFiguren`, `produktHtml`, `weitermachenHtml`).
- **Preis dafür:** „Route planen“ steht erst nach einem Tipp auf die Kachel da, ein Tipp mehr als vorher (Felix weiß es und wollte es so). Die Reihe „Figuren“ steht nicht mehr auf dem Start, die Figuren sind auf der Seite jedes Abenteuers.
- **Saison-Kachel:** steht jetzt auch für neue Besucher direkt unter der Frage und vor den Kacheln, nicht mehr ganz oben. Ohne Scrollen zu sehen.
- **Suche:** „Start“ zeigt nie Suchergebnisse. Steht noch ein Wort im Feld, leert ein Tipp auf „Start“ es.
- **Meldung:** Nach „Alles von diesem Gerät löschen“ steht auf dem Start 8 Sekunden „Alles von diesem Gerät gelöscht.“ Der Vermerk dafür (`sj.alles-weg`, nur in der Sitzung) wird beim Lesen gelöscht und gilt höchstens eine Minute. Eine Stelle für alle kurzen Meldungen der Übersicht: `melden()` in `app/ueb-karte.js`.
- **Leiste am Handy:** Kurze Meldungen liegen jetzt darüber. Vorher verdeckte auch „Entwurf gelöscht. Rückgängig“ das Menü.
- **Kleinigkeit:** Das Einhorn in der Figurenreihe war links abgeschnitten.
- **Test:** `tests/abenteuer-regeln.test.cjs` prüft jetzt wie ein echtes Handy (Finger statt Maus). Die Trailer-Knöpfe der Kacheln sind dort 44 px hoch, mit der Maus kleiner.
- **Randfälle:** neu, angemeldet ohne Party, alles gelöscht, neu geladen, alter Vermerk, Katalog lädt nicht, Suchwort noch im Feld, Saison, 390 × 664 (`tests/start-kompakt.test.cjs`, `tests/wichtel-start.test.cjs`)
