# UNICORN-487: Seiten aus MAR-189 übernehmen

Teil 1 ersetzt durch UNICORN-492, Teil 2 kam mit UNICORN-519, Teil 3 mit UNICORN-525, Teil 4 durch UNICORN-495.
Das Übernahme-Skript aus MAR-189 wurde nicht ausgeführt (es setzt die Seiten zurück).

Teil 5 (kein Farbwert für Schatten in der Startseite, HPM-2 C1): erledigt mit UNICORN-537 (PR 675), das
`--schatten` in `app/basis.css` setzt und den Ersatzwert `rgba(0,0,0,.18)` aus `start/start.css` nahm.
Hier nur noch: `tests/startseite.test.cjs` nahm genau diesen Wert von der Farbprüfung aus; die Ausnahme ist weg,
damit er nicht zurückkommt.

**Randfälle:** keine Daten oder Abläufe betroffen, nur eine Testausnahme entfernt; mit rgba(0,0,0,.18) in start.css rot, auf main grün (tests/startseite.test.cjs)
