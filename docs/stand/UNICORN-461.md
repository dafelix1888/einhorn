# UNICORN-461: Ein PDF für alle Karten, am Handy teilen

Stand 29.12.2026, Lauf Unicorn 21:14-e133c6.

- **Vorher:** „Als PDF sichern“ auf den Karten-Seiten (`papier.html?teil=karte`) baute nur den gerade gewählten Reiter (Karte oder Wegkarten) und lud ihn herunter.
- **Jetzt:** Ein PDF mit beiden Teilen: zuerst die Karte in der gewählten Größe (A3, zwei Blätter A4, ein Blatt A4), dann die Wegkarten („Zwei je Blatt“ oder „Eine je Blatt“). Dateiname `<Name der Karte>-und-Wegkarten.pdf`, z. B. `Seekarte-und-Wegkarten.pdf`. Gibt es keine Wegkarten (drinnen, ohne Route, Abenteuer ohne Wegkarten), bleibt es beim alten Namen und nur der Karte.
- **Bau:** `pdfSeiten()` in `app/papier.html` holt die Blätter beider Teile aus `PapierKern.blaetter` (`blattWahl(teil)`, dieselben Wahlen wie die Vorschau), Maße aus `format` und `quer` des Blatts. `app/karte-pdf.js` bleibt unverändert.
- **Handy:** Kann das Gerät Dateien teilen (`navigator.canShare({files})`), baut der erste Tipp, danach heißt der Knopf „PDF teilen“ und der zweite Tipp öffnet das Teilen-Menü (die Geste gilt nicht so lange, wie der Bau dauert). Abgebrochen: nichts passiert, der Knopf bleibt. Klappt das Teilen nicht: das PDF wird gespeichert. Jede andere Wahl baut neu.
- **Messen:** `pdf_gesichert` mit `vorlage: 'alle'`, dazu `groesse` und `wegmass`; nach dem Teilen mit `geteilt: 1`.
- **Schatzsuche auf Papier:** bleibt beim Druckfenster, der Satz „Im Druckfenster geht auch „Als PDF sichern““ stand schon unter dem Hauptknopf.

**Randfälle:** Teilen abgebrochen, Teilen verweigert (dann Download), Gerät ohne Teilen (Download), andere Wahl nach dem Bau, alle Größen von Karte und Wegkarten, Handy 390 × 664 (tests/wegkarte.test.cjs, tests/schatzkarte.test.cjs)
