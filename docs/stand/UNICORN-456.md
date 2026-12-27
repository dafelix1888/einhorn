# UNICORN-456: Einhorn gemalt, Abendlandschaft in allen Schatzsuchen

27.12.2026, Auftrag Felix im Chat („diesen Stil bei allen Touren anwenden und alles noch viel lieblicher gestalten“). Vorgabe dazu: Funkel muss beim Sprechen den Mund bewegen.

## Im Spiel (`app/spiel.html`)

- **Landschaft:** `tour.json` „landschaft“ (`bild`, `x`), Datei `themen/<id>/landschaft.webp`. Das Spiel setzt `#himmel.gemalt`: Abendhimmel (`--himmel-c`), Landschaft unten, warme Lichtpunkte statt bunter Sternchen. Ohne den Eintrag bleibt der alte Himmel (Detektiv, Probe). Text liegt mit Schatten darüber, „Für Erwachsene“, leise Knöpfe und der Schluss auf eigenen Feldern (`--grund-rgb`).
- **Bilder füllen das Gerät**, jetzt auch den runden Zauberspiegel. Antwortkarten sind größer und haben warmen Papierton.
- **Funkel gemalt und sprechend:** `modell` in `tour.json` zeigt auf `themen/einhorn/figuren/funkel.js`, Baukasten `app/figur-gemalt.js`. Gleiche Steuerung wie `funkel3d.js` (`window.Funkel3D`): sieben Mundstufen nach der Lautstärke, Blinzeln, Nicken, Hüpfen, Meldung „sparsam“ auf langsamen Geräten. `funkel3d.js` liegt noch da: `modell` zurück auf `../funkel3d.js`, dann ist die 3D-Figur wieder im Spiel.
- **Sechs Erzähler gemalt** (`#kaka`): Grundbild, ein Streifen mit sieben Mundstufen, einer mit zwei Lidstufen. Geladen wird erst, wenn die Figur dran ist (`data-href`, `kkLaden`). Kopie für die Party: `node tests/erzaehler-figuren.test.cjs --schreiben`.
- **Foto-Rahmen behoben:** Bei Piraten, Dino und Ritter fehlte die Figur im fertigen Foto (nur in der Vorschau zu sehen), weil ein SVG-Bild nichts nachladen darf. `fotoEinbetten` legt die Bilder jetzt hinein. Zuruf je Schatzsuche: `spiel.fotoHinweis`.
- Piraten: Schatzkiste zu und offen (`truhe-zu`, `truhe-offen`). Ritter: Flamme und Holz getrennt, die Flamme wächst. Dino und Ritter: Hut und Helm fürs Team-Foto. „Keiner von denen“: Fragezeichen mit Gesicht.

## Andere Stellen

- `funkel.svg`, `fridolin.svg` und die sechs Erzähler-SVG heißen wie vorher und enthalten jetzt das gemalte Bild. So passen Startseite, Landingpage und Ideen-Seiten ohne Änderung an diesen Seiten. Große Fassungen liegen daneben als `.webp`.
- Papier: Bildkarten, Druckvorlagen, Horn zum Ausschneiden (`PIC.hornfrei`), Ausmalbild vom Bau als Linien (`PIC.bauausmalen`), „Schwarz-Weiß“ zeigt gemalte Bilder blass.
- Katalogbild `cover.webp` statt `cover.svg`. Trailer aller vier Schatzsuchen neu gebaut (gleicher Ton, gleiche Tafeln, neues Aussehen).

- Vorschaubilder beim Teilen: `app/landing/teilen.jpg` (Vorlage `tools/teilen-bild-einhorn.html`), in `start/teilen.jpg` nur Funkel im ersten Haus getauscht. Neues Bild aus der App auf der Einhorn-Seite: `app/landing/3-spiegel.webp`. `2-party.webp` gehört Marketer (Test mit Prüfsumme) und zeigt noch die alte kleine Funkel, dafür gibt es ein Ticket in MAR.
- **Tablet behoben:** Das Glas von Lupe, Fernrohr und Buch füllt den Rahmen jetzt auf jedem Gerät. Vorher rechnete der Rand mit der Breite der Zeile statt mit der des Geräts (`--ecke`), auf dem Tablet war das Glas zu klein und saß schief.

## Bilder

ElevenLabs, Ablauf `44mfQPKwKWhkyKs8ByAZ`, Modell `gemini-3.1-flash-image`, 406 Punkte je Bild: 2 Proben, 16 Bilder, dann 11 Bilder, zusammen 11.774 Punkte. Stil und Figuren: `app/themen/einhorn/figurenblatt.md`. Umgefärbt statt neu gemalt: blaue Erdbeere, grüne Sonne, lila Frosch, grauer Bau. Mund und Lider sind gerechnet, nicht gemalt (`tools/figur-mund/`, braucht numpy, Pillow, opencv).

## Offen

Kringel, Knochenfeld und Dodo bewegen beim Sprechen den Mund noch nicht (war vorher auch so). Mit `tools/figur-mund/` und `app/figur-gemalt.js` ginge es ohne neue Bilder.
