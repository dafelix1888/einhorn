# Stand je Ticket

Eine Datei je Ticket, Name wie der Schlüssel: `UNICORN-378.md`. So berühren zwei PRs nie dieselbe Stelle (UNICORN-378).

- Erste Zeile: `# <Schlüssel>: <Titel>`, darunter Datum und Lauf.
- Was sich geändert hat, wo es im Code steht, welcher Test es prüft. Kurz, wie bisher in `STATUS.md`.
- Eine Zeile `**Randfälle:**` mit dem Test (`tests/….test.cjs`) oder „keine, weil …“. Fehlt sie, wird der PR rot (UNICORN-510, Liste der Fragen: [`docs/randfaelle.md`](../randfaelle.md)).
- Einträge bis zum 23. Dezember 2026 stehen weiter in `STATUS.md`. Suchen über beides: `grep -rn "UNICORN-123" STATUS.md docs/stand`.
