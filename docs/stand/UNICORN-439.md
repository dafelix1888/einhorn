# UNICORN-439: Material-Kosten nur als grobe, weiche Spanne (25.12.2026)

Felix, 25.12.: keine krummen Beträge mehr, Ton „wer wirklich alles kaufen will – vieles ist optional“. Regel: HPM-2 A8, F6 (Fassung 12).

- `app/steckbrief.js`: `Steckbrief.grob(spanne)` rundet unten auf volle 10 € ab, oben auf volle 10 € auf. Die Kosten-Zeile kommt nur
  noch von hier (`kostenZeile`), die rechte Spalte der Übersicht (`app/ueb-spalte.js`) nutzt sie mit. `kosten.grob` steht im Ergebnis.
- Landingpages Einhorn, Piraten, Dino, Ritter: Steckbrief „Material ab 0 €“ plus weicher Satz, Karten „Gemischt“ und „Alles kaufen“
  mit „bis rund … €“, Vergleich und „Was kostet das?“ gleich. Wichtel: Karten „bis rund 80 €“ und „bis rund 30 €“.
- Startseite (`index.html` = `start/index.html`): „Beim Einhorn bis rund 170 €“; die drei Handys bei „So läuft eine Schatzsuche“
  schließen am Rechner unten bündig ab (`.st{flex:1 0 auto}`).
- `/wichtel/` nach dem Advent: Abstand unter dem Kasten „Bommi kommt im Advent wieder“.
- Drei Testbilder `bescheid-*.png` aus dem Hauptordner entfernt; `tests/bescheid.test.cjs` legt sie jetzt im Temp-Ordner ab.
- Tests: `tests/steckbrief.test.cjs` (grobe Spanne deckt die Daten, Zeile nennt nur sie, keine krummen Beträge auf den
  Landingpages; Einhorn jetzt `einhorn/index.html`), `tests/startseite.test.cjs` (Beträge aus `grob` statt fester Grenzen).
- Offen bei Marketer (MAR-176): Themenseiten `ideen/dino-schatzsuche.html`, `ideen/ritter-schatzsuche.html` nennen noch
  „Material 0 bis 53 €“ bzw. „0 bis 52 €“; `app/landing.html` (301 auf /einhorn/) bleibt unverändert.
