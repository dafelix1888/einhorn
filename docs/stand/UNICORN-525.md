# UNICORN-525: Startseite: klar sehen, wohin man tippt

Stand 29.12.2026, gebaut im Chat mit Felix (zwei Bilder der Startseite: „dann muss ich erstmal zu lange überlegen, dass ich jetzt auf einhorn, piraten oder so klicken muss“, dazu: „die trailer fordern einen ja ganz zum schluss auf auf ‚Route für eure Straße planen‘ zu klicken“).

- **Vorher:** Nach „Ausdrucken und losgehen“ stand derselbe Name noch einmal groß da, die Frage nach der Geschichte klein darunter. Die vier Geschichten sahen aus wie Kärtchen zum Lesen. Die bunten Zahlen 1, 2, 3 zogen den Blick an, waren aber nicht zum Tippen. Im Haus gab es außer dem Trailer keinen Knopf.
- **Wahl der Geschichte:** In `#schnellstart` und `#party` ist die Frage die Überschrift („Welche Geschichte soll es sein?“, „Welche Geschichte feiert ihr?“). Jede Karte trägt einen gelben Knopf mit Tu-Wort („Route planen“, „Party planen“), alle vier stehen am Handy ohne Scrollen da. Die ganze Karte ist der Link, `.los` ist nur gezeichnet. Himmelblau ist der Weg ohne Tablet, wiesengrün der mit Tablet.
- **Blick lenken:** Nach dem Tipp auf einen Weg hüpfen die vier Figuren einmal der Reihe nach (`.welche.da`), nicht bei „weniger Bewegung“. Die drei Schritte darunter sind klein und ohne Farbe.
- **Offene Cookie-Frage:** Beim ersten Besuch am Handy (390 × 664) verdeckt sie die unteren 184 px. Solange sie steht (`.ew-offen`), rücken die Karten zusammen, damit alle vier Knöpfe darüber zu sehen sind.
- **Häuser:** Neben dem Preis-Wort steht „Route planen“ und führt in den Schnellstart dieser Geschichte. Ein Tipp aufs übrige Haus führt weiter zur Seite des Abenteuers.
- **Trailer-Ende:** `app/film-ende.js`, auf Startseite, Landingpages und in der App. Am Ende bleibt das letzte Bild stehen, darauf die zwei Wege als echte Knöpfe und „Noch einmal ansehen“. In den letzten 2,9 Sekunden liegt der echte Knopf unsichtbar über dem gemalten. Wer schon angefangen hat, sieht nur „Weiter: …“. Damit ist Teil 3 aus UNICORN-487 erledigt.
- **Zurück:** `FilmZurueck.weiter(href)` ersetzt den Schritt des Films im Verlauf. Vom Planer führt Zurück auf die Seite, nicht noch einmal in den Film.
- **Messen:** `cta_clicked` wie bisher, neu mit `ort`: `haus`, `wahl` oder `trailer`. `trailer_completed` zählt einmal je geöffnetem Film, auch nach „Noch einmal ansehen“.
- **Start-Trailer (UNICORN-522):** endet mit dem gemalten Knopf „Sucht euch eine Geschichte aus“. Dort stehen am Ende dieselben zwei Wege wie im Kopf der Seite, sie schließen den Film und führen zur Wahl der Geschichte auf derselben Seite. Der gemalte Knopf liegt tiefer (80,8 %) und ist nur 1,1 Sekunden da, das steht als Angabe in `start/index.html`.
- **Falle:** Rückt der gemalte Knopf in einem neuen Trailer an eine andere Stelle, wird `tests/film-ende.test.cjs` rot (misst die Farbe im Video). Dann `.film-tipp` in `app/basis.css` oder `GEMALT` nachziehen.
- **Falle:** `app/landing.html` hat den Baustein nicht (Schnittstelle zu Marketer, leitet live auf `/einhorn/`), dort geht der Film am Ende zu.
- **Falle:** Marketer liefert `start/index.html` und die Landingpages aus eigenen Kopien (MAR-198, MAR-201). Wahl, Knöpfe im Haus und die Zeilen zu `film-ende.js` dort nachziehen, sonst sind sie bei der nächsten Lieferung weg.
- **Test-Reihe:** stand genau an der Grenze (4 × 610 Sekunden). `tests/abenteuer-regeln.test.cjs` prüft jetzt vier Seiten nebeneinander, dieselben 346 Prüfungen in 18 statt 38 Sekunden.

**Randfälle:** offene Cookie-Frage, kurzer und quer gehaltener Bildschirm (320 × 568, 390 × 664, 844 × 390), Tastatur, Zurück vom Planer, schon angefangen, Party da, Baustein fehlt, Start-Trailer ohne Geschichte, Stelle auf derselben Seite (tests/film-ende.test.cjs, tests/startseite.test.cjs, tests/trailer-zurueck.test.cjs)
