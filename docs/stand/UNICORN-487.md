# UNICORN-487: Seiten aus MAR-189 übernehmen

Teil 1 ersetzt durch UNICORN-492, Teil 2 kam mit UNICORN-519, Teil 3 mit UNICORN-525, Teil 4 durch UNICORN-495.
Das Übernahme-Skript aus MAR-189 wurde nicht ausgeführt (es setzt die Seiten zurück).

Teil 5 (kein Farbwert für Schatten in der Startseite, HPM-2 C1): Die Musterkarten der neuen Startseite (UNICORN-540)
haben schon keinen eigenen Farbwert mehr (`--weich` aus `--text`). Übrig war ein Ersatzwert `rgba(0,0,0,.18)` im
Schatten des Konto-Menüs (`start/start.css`), weil `--schatten` nirgends gesetzt ist. Jetzt aus der Textfarbe gemischt.
`tests/startseite.test.cjs` nahm genau diesen Wert von der Prüfung aus; die Ausnahme ist weg.

**Randfälle:** keine Daten oder Abläufe betroffen, nur ein Schattenwert; Test auf altem Stand rot, danach grün (tests/startseite.test.cjs)
