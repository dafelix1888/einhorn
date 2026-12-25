# UNICORN-434: Schatzkarte in A3 mit der echten Umgebung, alle Druckdateien neu gestaltet

**24./25. Dezember, Auftrag Felix im Chat:** „sämtliche druckdateien nochmal viel schöner“ und die geplante Route als
„richtig schöne schatzkarte passend zur jeweiligen geschichte im din a3 format“, mit echter Umgebung und Stationen.

## Schatzkarte

- **Wege dorthin:** Planer („Schatzkarte in A3 drucken“), Party → Route, Party → Zum Ausdrucken, Schatzsuche auf Papier.
  Seite: `papier.html?thema=<id>&teil=karte`. Größe A3, zwei Blätter A4 zum Kleben oder ein Blatt A4, mit oder ohne Straßennamen,
  Farbe oder zum Ausmalen, Drucken oder „Als PDF sichern“ (A3 auch ohne A3-Drucker, für den Copyshop).
- **Wer hat eine:** Themen mit `druckkarte` in `app/themen/index.json` (Einhorn, Piraten „Seekarte“, Dino, Ritter, Detektiv „Stadtplan“).
- **Aufbau:** `app/schatzkarte-kern.js` zeichnet (Millimeter, SVG), `app/schatzkarte-welten.js` sagt, wie es in der Geschichte aussieht
  (Farben, Schrift, Bäume, Umland, Rahmen, Landschaft). `karte.welt` in `papier.json` wählt die Welt.
- **Umgebung:** `app/umgebung.js` liest Vektorkacheln von OpenFreeMap (Daten © OpenStreetMap) im Browser, immer über den eigenen
  Karten-Worker (`GET /kachel/14/x/y`, 30 Tage gemerkt). Gelesen wird im Browser, weil der Worker im kostenlosen Tarif kaum Rechenzeit hat.
  Ohne Karten-Dienst: Die Karte zeigt nur den Weg, mit Satz und „Noch einmal versuchen“.
- **Kachelnaht** (gefunden bei der Live-Prüfung am 25.12.): Kacheln überlappen sich am Rand. Deshalb ist jede Fläche ein eigener Pfad,
  Linien werden auf die eigene Kachel gekürzt, und ein Haus gehört zu der Kachel, in der seine Mitte liegt.
- **Kein Verrat:** `karte.stationen.<nr>.geheim` zeigt ein Fragezeichen statt des Bilds, `titel` ersetzt den Namen.
- **PDF:** `app/karte-pdf.js`, ohne Bibliothek (Bild je Seite, A3 mit 225 dpi, etwa 2 MB).

## Übrige Druckdateien

- **Schatzsuche auf Papier:** Rahmen, Titelschrift, Sprechblasen, kleine Landschaft, wenn Platz ist, neue Goldtaler. Sehr volle Karten
  bekommen weniger Luft statt kleinerer Schrift (Klasse `eng`).
- **Einladung und Urkunde** (`druck.html`) und **Urkunde als Bild** für Gäste (`danke.html`): gemeinsamer Schmuck in `app/druckschmuck.js`.
  Kann er nicht laden, zeichnet `danke.html` den einfachen Rand aus `druck.rand` wie bisher.
- **Piraten, `druckvorlagen.html`:** neue Schatzinsel (dieselbe wie auf Papier), Schilder am Seil, Krabbe mit Meer.
- **Wichtel, `druckvorlagen.html` und PDF:** Tür, Etiketten (9 statt 6), Bauschilder, Helm, Kugel und Briefe neu gezeichnet; dazu Zeitplan und
  einzelner Brief aus `wichtel.html`. Neu erzeugen: `node stimmen/wichtel-druck.cjs`, danach `node stimmen/wichtel-dateien.cjs`.
  Das PDF ist jetzt 1,6 MB groß (vorher 0,25 MB).
- Rahmen liegen mindestens 4,6 mm vom Blattrand, damit normale Drucker sie nicht abschneiden.

## Bilder und Schriften

- Figuren in `themen/<id>/karte/` sind die vorhandenen gemalten Bilder, nur freigestellt. Nichts neu erzeugt, keine Punkte verbraucht.
- Schriften in `app/pergament/schrift/` sind frei (OFL, Special Elite: Apache 2.0), nur mit den nötigen Zeichen, Lizenzen liegen daneben.
- Der Ordner heißt `pergament`, nicht `druck`: `druck/` neben `druck.html` stört die Adresse `/app/druck`.

## Tests

`tests/schatzkarte.test.cjs` (neu, erfundene Gegend), `tests/karte-worker.test.cjs` (Kachel), angepasst: `papier`, `piraten`, `danke`, `zum-drucken`.
