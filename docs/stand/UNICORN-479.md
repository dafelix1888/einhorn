# UNICORN-479: Kringel, Knochenfeld und Dodo sprechen mit bewegtem Mund

Felix (27.12.2026): Auch die anderen drei Hauptfiguren sollen beim Sprechen den Mund bewegen.

## Was sich ändert

- **Mund und Blinzeln** wie bei Funkel: `app/themen/<thema>/figuren/<figur>.js` mit `app/figur-gemalt.js`, eingebunden über `modell` in `tour.json`. Keine neuen Bilder, alles aus dem Grundbild gerechnet (`tools/figur-mund/offen.py`).
- **Kringel und Knochenfeld** lachen auf ihrem Bild mit offenem Mund. Darum läuft es andersherum: Der Streifen macht den Mund stufenweise zu, das Grundbild ist die weiteste Stufe (`mund.lacht`). Schweigt Kringel, lächelt er mit Zähnen (`mund.ruhe: 2`), Knochenfeld lächelt mit geschlossenem Mund. Bei Freude lachen beide.
- **Dodo** spitzt in Ruhe den Mund, beim Sprechen geht er rund auf.
- **Größer:** Die drei Figuren sind 72 % so breit wie das Gerät (vorher 58 %, Funkel 78 %), sonst sieht man den Mund auf dem Handy nicht.
- Auch auf der Karte „… kennt <Name>“ (Party) sprechen die drei jetzt mit bewegtem Mund, weil `namen.js` dasselbe `modell` lädt.
- Lädt das Skript der Figur nicht, steht wie früher das Bild da (`nurBild` in `spiel.html`).

## „Alles herunterladen“ (dabei gefunden)

War das Spiel auf dem Tablet noch nie offen, stand bei Piraten, Dino und Ritter „Alles ist auf diesem Gerät“, ohne Netz startete die Schatzsuche aber nicht: Der Service Worker legt beim Einrichten nur das Einhorn ab. `bereit.html` holt jetzt auch Daten, Bilder und Figur der gewählten Schatzsuche (`spielHolen`) und sagt erst „fertig“, wenn sie da sind (`spielDa`).

## Neu rechnen

`python3 tools/figur-mund/offen.py` schreibt die Streifen und die Kästen in `figuren/<figur>.js`. Mit `probe` nur ein Probebild. Maße der Münder und Augen stehen oben in der Datei.

## Tests

`figur-thema` (alle vier Hauptfiguren: Streifen da, Mund folgt der Lautstärke, Figur groß und im Bild), `ohne-netz` (Piraten nach dem Herunterladen wirklich ohne Netz), `piraten`, `dino`, `ritter`.
