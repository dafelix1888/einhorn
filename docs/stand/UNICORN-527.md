# UNICORN-527: Einwilligung an die eigene Statistik weitergeben

Aus MAR-206 (Marketer), Texte wörtlich aus LEG-25 (Legal Counsel, 30.12.2026). Live erst nach der Nachprüfung in LEG-25, darum ist der PR ein Entwurf.

- `app/einwilligung.js`: Mit Ja ruft die Seite `marketer.einwilligung(true)`, bevor der erste `visit` geht (beide Skripte `defer`, m.js steht vorn). Dann hält m.js die Zufallszahl `mk_aid`. Ohne Antwort, bei Nein und beim Widerruf: `marketer.einwilligung(false)` und `mk_aid` wird gelöscht, auch auf Datenschutz und Einstellungen, wo keine Messung läuft.
- `FASSUNG` 1 → 2: Wer schon Ja gesagt hat, wird neu gefragt. Bis dahin keine Kennung.
- Banner-Satz nach LEG-25. Er ist länger, darum etwas kleinere Schrift (0,84 rem) und weniger Rand, damit er am Handy höchstens ein Drittel deckt (390 px: 31 %, 320 px: 35 %).
- Datenschutz Abschnitt 6: Satz ersetzt, neuer Absatz zur Zufallszahl, dazu „Ohne euer Ja können wir euch damit nicht … verfolgen“ (sonst wäre der alte Satz falsch).
- Einstellungen → Cookies: „Für die Statistik auf unseren Seiten … Beim Spiel der Kinder nie.“ Der Weg zum Widerruf in der App war schon da (UNICORN-520).
- Offen für Marketer: `app/wichtel-kind.html` (Kinder-Ansicht von Bommi) lädt m.js, und m.js liest eine vorhandene Kennung auf jeder Seite. Dafür braucht m.js einen Schalter, der sie nie liest ([MAR-227](https://fepu.atlassian.net/browse/MAR-227)).
- Tests: `tests/einwilligung-kennung.cjs`, aufgerufen aus `tests/einwilligung.test.cjs` (läuft nebenher, die Testreihe ist voll, UNICORN-574). m.js wird nachgestellt.

**Randfälle:** Banner noch offen, Ja aus alter Fassung, alte Kennung ohne Ja, Nein beim ersten Mal, Widerruf auf Seite ohne Messung, Speicher gesperrt, Kinder-Seiten, kurzer Bildschirm 320 und 390 px (`tests/einwilligung-kennung.cjs`, `tests/einwilligung.test.cjs`)
