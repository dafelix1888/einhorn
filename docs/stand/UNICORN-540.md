# UNICORN-540: Neue Startseite mit vier großen Szenen

Stand 30.12.2026, gebaut im Chat mit Felix aus dem Entwurf („bau den entwurf als echte startseite. die vier plätze auf der startseite bestimme ich. die lern schatzsuchen sollen weiterhin für ältere bleiben.“).

- **Vier Plätze:** `startseite` in `app/themen/index.json`, Reihenfolge wie auf der Seite. Tauschen: Liste ändern, `node tools/startseite.cjs`, fertig. Der Bau hält an, wenn es nicht genau vier sind, eine noch nicht spielbar ist oder keine Szene hat.
- **Aufbau:** `tools/startseite/vorlage.html` (Text), `tools/startseite/welten.cjs` (Szenen), `tools/startseite/weiche.html`. Alter, Preis-Wort, Zeiten und Kosten rechnet der Bau aus Touren und Steckbrief. Die Seite ist 28 statt 74 KB groß.
- **Neue Geschichte vorn:** Eintrag in `welten.cjs`, Funktion in `SZENEN` (`start/start.js`), drei Farben in `basis.css`, `start/welten/klein-<id>.webp`.
- **Bewegung:** Jede Szene bleibt stehen (`position:sticky`), `start.js` rechnet aus dem Scrollen eine Zahl von 0 bis 1. Kein eigenes Scrollen, kein Einrasten. Unsichtbare Szenen rechnen nicht. „Weniger Bewegung“ und ohne Skript: Klasse `ruhig`, fertige Bilder.
- **Weg:** Geschichte → Adresse → Papier oder Tablet. `planer.html?ziel=wahl` merkt `plan.offen`, danach fragt `papier.html?teil=route` unter der eigenen Karte (`#pr-wahl`), drinnen ohne Karte. Wer vorher weggeht, wird von Übersicht und Menü wieder dorthin geführt. Mit Party auf dem Gerät ist nichts offen, dann wie ohne `ziel`.
- **Landingpages, Übersicht und App** führen weiter direkt in Schnellstart oder Party.
- **Trailer:** auf der Startseite am Ende ein Knopf statt zwei. Nach dem Film in den Planer und zurück: Die Seite steht wieder an ihrer Stelle, vorher ganz oben (`film-zurueck.js`, `filmY`, gilt auch für Landingpages und App).
- **Alle Abenteuer:** Die Suche findet verwandte Wörter (`suchworte` in `index.json`), mehrere Wörter müssen alle passen. Der Filter nach Alter zählt nur Spielbares.
- **Lern-Schatzsuchen für Ältere:** „Mission Mondkäse“ steht wieder auf 5 bis 9 Jahre.
- **Messen:** `cta_clicked` mit `ziel` `geschichte`, `route`, `landing`, `alle`, `geschichten` und `ort` `oben`, `leiste`, `ende`, `trailer`; neu `weg_gewaehlt` (`weg` `papier` oder `tablet`) nach der Route. `schnellstart_wahl` und `party_wahl` kommen von der Startseite nicht mehr.
- **Weg von der Seite:** Häuser, zwei Türen, „Was ist Schatzweg?“, „Bald auf Schatzweg“ (steht unter „Alle Abenteuer“).
- **Falle:** `data-thema` nie auf Teile der Startseite setzen, sonst gelten dort die dunklen Farben des Abenteuers. `data-welt` nehmen.
- **Falle:** Die Karte „Kringels Seekarte“ mit sieben Fetzen (`start/welten/fetzen-*.webp`) ist aus `piraten/muster-karte.webp` geschnitten. Ändert sich das Muster, neu schneiden.
- **Trailer bauen:** Die Trailer zeigen weiter die vier Häuser. Sie kamen live von der alten Startseite und liegen jetzt fertig in `stimmen/trailer-bau/haeuser/`.
- **Falle:** Marketer hat eigene Kopien der Startseite (MAR-198, MAR-201, MAR-214). Die alte Seite dort nicht mehr liefern.

**Randfälle:** offene Cookie-Frage, 320 bis 1440 px, weniger Bewegung, ohne Skript, Zurück aus Szene, Planer und Trailer, Party oder Route schon da, weggegangen vor der Wahl, drinnen ohne Karte, falsche oder doppelte Geschichte in der Liste (tests/startseite.test.cjs, tests/zwei-wege.test.cjs, tests/zurueck-wege.test.cjs, tests/film-ende.test.cjs)
