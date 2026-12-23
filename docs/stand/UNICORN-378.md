# UNICORN-378: Parallele PRs ohne Konflikt in `app/sw.js` und `STATUS.md`

23. Dezember 2026, Lauf 19:24-e779db

- `app/sw.js` trägt den Platzhalter `schnitzeljagd-__APP__`. `.github/workflows/cloudflare.yml` setzt beim Veröffentlichen eine Version aus dem Inhalt von `app/`, `stimmen/pakete/`, `funkel3d.js` und `three.module.min.js`. Kein PR ändert die Zeile mehr.
- Ändert sich nur etwas außerhalb davon (Tests, Doku), bleibt die Version gleich, und niemand lädt die App neu.
- Die alte Adresse auf GitHub Pages wird ohne diesen Schritt veröffentlicht, dort bleibt der Platzhalter stehen. Seiten, Skripte und Daten kommen trotzdem frisch aus dem Netz, nur schon geladene Bilder und Töne bleiben dort im Vorrat.
- Einträge je Ticket stehen in `docs/stand/`, nicht mehr oben in `STATUS.md`.
- `tests/sw-version.test.cjs` prüft Platzhalter und Ablauf und spielt zwei Zweige durch, die nacheinander gemergt werden.
