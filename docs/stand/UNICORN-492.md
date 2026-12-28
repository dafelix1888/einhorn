# UNICORN-492: Schnellstart ist der Hauptweg, „Ganze Party planen“ steht darunter

Stand 28.12.2026, gebaut im Chat mit Felix (Auftrag vom 28.12. mit Bild der Startseite am Handy).

- **Startseite:** Der gelbe Knopf heißt „Ausdrucken und losgehen“ und springt zu `#schnellstart`: Die vier Geschichten stehen zuerst da, die drei Schritte darunter. Darunter im Kopf „Ganze Party planen“ → `#party` (vorher „So läuft eine Schatzsuche“, `#ablauf`), ebenfalls mit den vier Geschichten. Beide Wege: 2 Tipps bis zur Adresse, vorher 3 über den Hauptknopf.
- **Landingpages:** Hauptknopf oben, Leiste und Schluss führen in den Schnellstart (`planer.html?thema=<x>&ziel=karten`), darunter `.ganze` mit „Ganze Party planen“. Der Knopf heißt weiter „Route für eure Straße planen“: So steht es im letzten Bild aller Trailer (`tests/trailer.test.cjs`).
- **App:** `ziel(id)` in `app/index.html` führt ohne Party und ohne Route in den Schnellstart, `partyWeg(id)` ist der zweite Weg. Die Leiste (`schritte` in `ueb-karte.js`) zeigt dann drei statt sieben Schritte.
- **Wiederkommen:** Der Planer schreibt im Schnellstart `plan.weg='schnell'`, die Druckseite nach dem Drucken `plan.gedruckt=1`. `Party.nachRoute` und `weitermachen.js` führen damit zu „Ausdrucken“ und „Tour starten“. Vorher landeten alle bei „Karten ansehen“ und „Party anlegen“. Wer danach die ganze Party plant, verliert `weg` wieder.
- **Schritt 1:** Die Stationskarte im Planer erscheint im Schnellstart erst beim Antippen (`body.nur-weg`), so ist der Weg auf der Karte groß zu sehen.
- **Schritt 2:** Zuerst die eigene Karte (`#pp-bild`, mit eigenen Kennungen im SVG, damit der Druck nichts von ihr braucht), dann alles andere. Hier ist der Platz für ein Angebot zum Kaufen, siehe unten.
- **Handy → Rechner:** „Drucker am Rechner? Link schicken“ (`app/druck-link.js`). Die Route steht hinter dem `#`, geht also an keinen Server, ohne Adresse und ohne Namen. Eine eigene Route auf dem Rechner bleibt liegen.
- **Messen:** `cta_clicked` mit `ziel` `schnellstart_wahl`, `schnellstart`, `party_wahl`, `party`; `route_planned`, `druck_geoeffnet` und `druck_gedruckt` tragen im Schnellstart `weg: 'schnell'`; neu `druck_link_geschickt` {art: teilen, kopiert}. Ereignisnamen von früher sind unverändert.
- **Kauf, noch nicht gebaut:** `app/kauf.js` und die Function `zahlung` kennen nur Käufe zu einer gesicherten Party (`party_id`, Anmeldung). Im Schnellstart gibt es beides nicht. Wer dort verkaufen will, braucht zuerst einen Kauf ohne Party (eigener PR mit Zweitblick).
- **Falle:** `data-thema` an einem Element färbt es über `basis.css` um. An den Kacheln der Startseite heißt es darum `data-geschichte`.
- **Falle:** `docs/research/mar-189/uebernehmen.py` (Marketer, UNICORN-487) schreibt die ganze Startseite neu und löscht damit diesen Stand. Nur den Trailer-Teil übernehmen.
