# UNICORN-440: Neue Startseite, Einhorn unter /einhorn/, Wichtel nach dem Advent (aus MAR-176)

**25. Dezember, Ja von Felix im Chat (9:07).** Seiten aus dem Marketer-Repo (`docs/research/mar-176/`) unverändert übernommen.

## Was sich geändert hat

- `start/index.html` (mit `bommi.webp`, `nachts.webp`, `morgen.webp`) ist die neue Startseite: Straße mit den Häusern, Saison-Fläche,
  Zeile „Weiter“ für Begonnene. `/index.html` ist dieselbe Seite plus eine kleine Weiche: nur `#tour` und `#einrichten` gehen ins Spiel.
  Keine Umleitung mehr zur Saison oder ins letzte Abenteuer (HPM-2 A9 Punkt 3, A11). Farben der Seite in `app/basis.css`.
- `einhorn/index.html`: Einhorn-Landingpage unter `/einhorn/` (Canonical `/einhorn/`, Besuch mit `thema: einhorn`).
- `_redirects`: `/app/landing`, `/app/landing.html`, `/funkel` und `/funkel/` für immer (301) nach `/einhorn/`. Cloudflare hängt den
  Anhang (`?utm_…`) an, solange das Ziel keinen eigenen hat (`tests/seiten-ort.test.cjs` prüft das). Die Datei `app/landing.html` bleibt
  (lokale Tests, Vorlage für `bauen.py` bei Marketer).
- `wichtel/index.html`: Kasten „Bommi kommt im Advent wieder“ und Streifen zur Startseite, nur außerhalb der Saison.
- `saison` in `app/themen/index.json` hat jetzt `ab` (Beginn) und `bis` (Ende, der Tag selbst gehört nicht mehr dazu). Startseite,
  Wichtel-Seite und Übersicht (`app/index.html`) lesen beides. Für den nächsten Advent beide Tage neu setzen.
- Links auf die Einhorn-Seite: `Weg.landing('einhorn')` und der Rückfall in `weg.js` sind `/einhorn/`; ebenso Zurück in Impressum und
  Datenschutz, `einladung.html`, `konto.js`, `tour-laden.js`, `app/sw.js`, Sitemap.
- `docs/abenteuer-regeln.md` auf HPM-2 Fassung 12 (A8 bis A12, F6, F7, G1, H4).

## Fallen

- Lokale Tests laufen ohne Cloudflare: `/app/landing.html` liefert dort die alte Datei, live leitet sie weiter.
- `tests/startseite-saison.test.cjs` braucht `timezoneId: 'Europe/Berlin'`, sonst kippt die Saison um 23 Uhr UTC.
