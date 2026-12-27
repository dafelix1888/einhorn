# UNICORN-464: Wegkarten nennen Orte beim Namen (27. Dezember 2026)

- `app/wegkarte-kern.js`: Hat ein Merkpunkt an der Ecke einen Namen in den Kartendaten, steht er dabei („bis zum Gasthaus Zur Linde“). Steckt die Art schon im Namen („Gasthaus Krone“), steht sie nicht doppelt. Lange Namen werden auf rund 24 Zeichen gekürzt (`ortName`, `zielMitName`).
- Auf einer Karte kommt dieselbe Art Merkpunkt ohne Namen nur einmal vor (`genannt`). Sonst nimmt die Karte den nächsten Merkpunkt, die Straße oder die Meter.
- Tests: `tests/wegkarte.test.cjs`, Block „UNICORN-464“ (zwei Gasthäuser hintereinander, mit und ohne Namen, lange Namen, HTML bleibt Text).
