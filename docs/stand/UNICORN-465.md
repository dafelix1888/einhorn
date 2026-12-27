# UNICORN-465: Seite für falsche Adressen und Schatzweg-Icon (27. Dezember 2026)

- `404.html` im Hauptordner: Kopfzeile, „Diese Seite gibt es nicht.“, Knopf „Zur Startseite“, die vier Schatzsuchen, Impressum und Datenschutz. Alle Pfade mit `/` am Anfang, weil die Seite unter jeder falschen Adresse steht. `wrangler.jsonc`: `"not_found_handling": "404-page"`, GitHub Pages nimmt dieselbe Datei.
- Icon: `app/symbol/schatzweg.svg` (Ring wie `.kopf-logo`) und `schatzweg-180.png` (Home-Bildschirm). `app/fehler.js` hängt beides in jeden Kopf, der noch kein Icon hat (vor der Weiche „lokal nicht melden“). Wichtel-Seiten behalten ihr `apple-touch-icon`. `app/wichtel-beitrag.html` lädt `fehler.js` nicht und hat das Icon im eigenen Kopf. `app/landing.html` bleibt unverändert (Schnittstelle zu Marketer).
- Startseite, Themenseiten und Landingpages kommen von Marketer: MAR-Ticket.
- Tests: `tests/seiten.test.cjs` (404-Seite lädt, jede Seite hat das Icon), `tests/abenteuer-regeln.test.cjs` (404-Seite in SEITEN).
