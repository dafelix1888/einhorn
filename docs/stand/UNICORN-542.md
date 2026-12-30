# UNICORN-542: Startseite füllt am Laptop und auf großen Bildschirmen den Platz

Stand 30.12.2026, gebaut im Chat mit Felix (Bild von schatzweg.de am Laptop: „auf dem laptop füllt die seite den space nicht optimal“). Ergänzt UNICORN-540, nur `start/start.css`.

- **Ursache:** Der erste Bildschirm war auf 1180 px Breite und 440 px Kartenhöhe gedeckelt. Felix' Browser ist verkleinert, das Fenster dadurch rund 2265 × 1256 px groß: ein Drittel der Höhe und die Hälfte der Breite blieben leer.
- **Oben, ab 1440 px:** `--g` ist ein Punkt der Vorlage (1440 × 800) und wächst mit der kleineren Fensterseite. Überschrift, Karten, Abstände, Schrift in den Szenen: alles in `calc(var(--g)*…)`. Neue Maße dort genauso schreiben. Kleine Schrift wächst nur etwa halb so stark mit.
- **Unten, ab 1000 px:** links die Überschrift, rechts der Inhalt, die vier Zeiten in einer Reihe, die vier Geschichten am Ende zu zweit nebeneinander. Vorher eine Spalte mit 712 px wie am Handy.
- **Cookie-Frage am Rechner:** Die Karten enden darüber, solange sie offen ist, und werden danach groß. Unter etwa 960 px Fensterhöhe verdeckt sie wie bisher einen Teil der vierten Karte.
- **Unverändert:** Handy, Tablet hoch, und oben alles unter 1440 px Breite.
- **Nebenbei:** `CLAUDE.md` war seit UNICORN-540 über 8 KB (`tests/status-groesse.test.cjs` rot auf main), die Zeile zur Startseite ist gekürzt. Wer die vier Geschichten bestimmt, steht in Regel A11.

**Randfälle:** 1000 bis 2560 px, sehr breit und niedrig, verkleinerter Browser, offene Cookie-Frage, weniger Bewegung, Handy und Tablet hoch bleiben gleich (tests/startseite.test.cjs)
