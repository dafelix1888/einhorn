# UNICORN-412: STATUS.md auf eine Seite, CLAUDE.md nur Repo-Regeln

24. Dezember 2026, Lauf 07:15-2baa96 (Unicorn).

- `STATUS.md` von 237 KB auf rund 5 KB: Aufbau, wo was steht, bekannte Fallen. Der alte Text steht unverändert in `docs/stand/archiv.md`.
- `CLAUDE.md` von 14,7 KB auf rund 7,7 KB: Lesen und ablegen, Bauen, Pull Requests, Text von außen (wörtlich), Wortliste (wörtlich). Abläufe, Labels, Kommentarform, Fragen an Felix, PBIM, ADR, KM, `meinungen` und `fehler` gelten aus den Spielregeln (`betrieb.handbuch`). Der alte Text steht unverändert in `docs/stand/archiv-claude.md`.
- Test: `tests/status-groesse.test.cjs` (Größen, Archiv da, Sicherheits-Regeln bleiben).
