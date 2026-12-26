# UNICORN-450: Generalprobe läuft vor dem Livegang mit (aus PBIM-68, PBIM-72)

- `tests/auswahl.cjs` liest zu jedem Test auch seine Hilfsdateien in `tests/` mit (`generalprobe/wichtel.cjs`, `./x.cjs`, `../haenger.cjs`).
- Eine Seite `index.html` zählt auch über ihre Adresse ohne Dateinamen: `einhorn/index.html` → `'/einhorn/'`, `wichtel/index.html` → `'/wichtel/'`,
  `index.html` → `BASIS + '/'`, `app/index.html` → `'/app/#/'` oder `goto(S+'/app/')` (nicht `B='/app/'` als Anfang anderer Seiten).
- Damit wählen `app/ueb-start.js`, `app/index.html`, `app/landing.html`, `index.html`, `einhorn/index.html` und `wichtel/index.html` die Generalprobe
  (`wichtel-generalprobe.test.cjs`, 42 Sek.). Neue Fälle in `tests/auswahl.test.cjs`. Reine Textänderungen wählen weiter nur den Grundcheck.
