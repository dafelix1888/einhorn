# UNICORN-441: Feinschliff App-Start

- Weg der großen Karte (`app/ueb-start.js`): `.weg .fp i` hat `flex:none`. Vorher wirkte `.fp i{flex-basis:24px}` aus `app/ueb-karte.js` in der Spalte als Höhe, die Kreise waren 36 × 24 statt rund.
- Knöpfe der großen Karte: `.sn-held .h-knoepfe .knopf` mit `margin:0` und `box-sizing:border-box`. `.m-weiter` brachte 14 px Abstand oben mit, dadurch war „Party öffnen“ höher und versetzt.
- „Meine Abenteuer“, „Entwürfe“ (`app/ueb-meine.js`): kleine Karte aus `Karte.klein` (UNICORN-432) mit „Entwurf, Route …“, „Party anlegen“ und Papierkorb mit „Rückgängig“.
- Test: `tests/start-fein.test.cjs` (1440 und 390 px). `tests/menue.test.cjs` sucht den Entwurf jetzt als `.klein-karte`.
