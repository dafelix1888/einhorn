# UNICORN-516: Erklärvideos „So geht es jetzt weiter“

Felix, 29.12.2026: An der Stelle „Alles gedruckt“ im Schnellstart ein kurzes Erklärvideo (20 bis 30 Sekunden), das sagt, was jetzt zu tun ist: wofür die Blätter sind, ob man am Handy weiterklickt, was es mit den Gegenständen auf sich hat. Je Geschichte eigen, dazu je eins für die ganze Party mit Tablet. Zusammen acht Videos im Stil der Trailer.

**Stand:** Zwei Muster mit dem Ritter (`app/themen/ritter/erklaer-schnell.mp4`, `erklaer-party.mp4`), noch nicht in die App eingebaut. Nach dem Ja von Felix folgen die anderen sechs und der Einbau in `app/papier.html` und `app/party.html`.

## So ist es gebaut

- Bauen: `node stimmen/erklaer.cjs schnell/ritter party/ritter` (rund eine Minute je Video, kostet nichts). Ansehen ohne Rendern: `--probe <ordner> 0.5`.
- Drehbuch: `stimmen/erklaer/<weg>/<thema>.json` mit Sätzen, Aufnahme (`.mp3`) und Schnitt. Weg `schnell` = Schnellstart, `party` = ganze Party mit Tablet.
- Zahlen und Namen auf den Tafeln: `stimmen/erklaer-daten.cjs`, gelesen aus den Themen-Daten. Welches Teil an welcher Station liegt, steht in `papier.json` (`liegtWo`).
- Szenen: `stimmen/trailer-bau/szenen-erklaer.js`, auf den Bausteinen der Trailer. Gezeigt werden die echten Blätter und die echten Seiten der App in einer erfundenen Stadt (`aufnahme.cjs`).
- Stimme: eine durchgehende Aufnahme je Video, nicht beschleunigt (Tempo 1,0), Pausen wie gesprochen (Regel aus UNICORN-515).

**Randfälle:** keine, weil die App noch unverändert ist. Beim Einbau zu testen: Spielart drinnen (keine Wegkarten), ohne Netz, „Auf Papier“ in der ganzen Party, Ton aus.
