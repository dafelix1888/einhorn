# UNICORN-459: Drei Stolperstellen (27. Dezember 2026)

Auftrag Felix im Chat („Perfektionismus in User Experience und wenig Klicks“, danach „ja alles umsetzen“). Gebaut im Chat mit Felix (Lauf felix-chat-2712), im selben Pull Request wie UNICORN-457.

- **Party-Formular:** „Plan erstellen“ mit leeren Feldern markiert alle fehlenden Felder auf einmal, ein Satz nennt sie („Es fehlen noch: Vorname, Alter und Datum.“). Fehlt nur eins, bleibt der bekannte Satz. Beim Tippen verliert ein gefülltes Feld gleich seine Marke (`felderFehler`, `fehlerZeigen` in `party.html`). Vorher drei Anläufe.
- **Urkunden und Einladung (`druck.html`):** Zurück führt dorthin, woher man kam (`Weg.verdrahten`), ohne Verlauf zum Schritt `#s-basteln` oder `#einladung`. Vorher immer zum Überblick der Party.
- **Übersicht am Handy, abgemeldet:** Der Hinweis „Nur auf diesem Gerät … Anmelden und sichern“ steht unter der Karte der eigenen Party statt darüber (`neuHtml` in `ueb-start.js`). Am Rechner und ohne eigene Party bleibt er oben.

Tests: neu `stolperstellen.test.cjs` (auf dem alten Stand 10 Fehler, jetzt grün). `abmelden.test.cjs` und `alter.test.cjs` unverändert grün.
