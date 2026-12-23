# UNICORN-400: Startseite mit fünf Wegen und Kosten für 8 Kinder (aus MAR-158)

23. Dezember 2026, Lauf 23:32-c8a501

- `start/index.html` unverändert aus Marketer main übernommen (`docs/research/mar-155/start/index.html`, Stand 2d6ed68, bis 116f794 gleich).
- `index.html` (Weiche) neu erzeugt: Startseite plus der bisherige Block „Weiche“ nach `<meta charset>`.
- `tests/startseite.test.cjs` aus Marketer übernommen: jeder Weg der Karten der Wahl steht auf der Seite, keiner mehr, und „Material für 8 Kinder.“ steht bei den Kosten.
- Lokal grün: `startseite` (57 ok), `startseite-saison`, `start-kompakt`, `abenteuer-regeln`, `text-regeln`.
