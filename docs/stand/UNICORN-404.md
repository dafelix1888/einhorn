# UNICORN-404: Landingpages mit fünf Wegen und Kosten für 8 Kinder (aus MAR-157)

23. Dezember 2026, Lauf 23:16-2518ea

- Vier Seiten unverändert aus Marketer main übernommen (MAR-157, Marketer PR #156): `app/landing.html`, `piraten/index.html`, `dino/index.html`, `ritter/index.html`.
- `tests/steckbrief.test.cjs`: `WARTET` ist leer, die Zahlen auf allen vier Seiten stimmen mit `app/steckbrief.js` (8 Kinder).
- `tests/landing.test.cjs`: prüft jetzt „Material: fünf Wege“ (Ganz digital, Alles selbst machen, Gemischt, Alles kaufen, Auf Papier).
- Lokal grün: alle 20 Tests, die eine der vier Seiten öffnen.
