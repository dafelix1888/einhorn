# UNICORN-574: Schnell-Test vor dem Push

Felix, 2.1.2027 (COO-85, Maßnahme 3). 22 von 164 beendeten Testläufen am Pull Request waren rot (25.12. bis 2.1.), jeder kostete rund 12 Minuten.

- `tests/schnell.cjs`: gleiche Auswahl wie am Pull Request (`auswahl.cjs`), verglichen mit `origin/main`, auch Ungesichertes. Selbst geänderte Tests zuerst, dann kürzeste zuerst, bis 2 Minuten voll sind, auf bis zu 3 Bahnen. Rotes läuft einmal allein nach (KM-50).
- Die Tests am Pull Request sind unverändert.
- Nachgerechnet an 20 roten Läufen: In 16 wäre der rote Test dabei gewesen. Nicht dabei: lange Touren (`ritter`) und Tests, die die Auswahl bei diesen Dateien nicht nimmt.
- Die Testreihe ist voll (610 Sekunden je Teil): Jede neue Testdatei macht `auswahl.test.cjs` rot, das war der Grund in 4 der 20 Läufe (in einem fünften fehlte nur die gemessene Dauer). Die Fälle stehen deshalb in `auswahl.test.cjs`.
- Ziel: rote Läufe unter 5 %. Nachzählen am 18.1.2027 mit `gh api repos/dafelix1888/einhorn/actions/workflows/tests.yml/runs`.

**Randfälle:** kein `origin/main`, Port schon belegt, Test hängt, Zeit um, nur unter Last rot, Test ohne gemessene Dauer (`tests/auswahl.test.cjs`, Abschnitt UNICORN-574)
