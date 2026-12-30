# UNICORN-550: Trailer: Schilder ohne springende Stationsnummern

Stand 30.12.2026, gebaut im Chat mit Felix (Neuling-Durchgang, Fund 28).

- **Vorher:** Die Schilder im Bild sprangen, beim Einhorn „Station 2“, „Station 3“, „Station 6“, „Station 5“. Das wirkte wie ein Fehler.
- **Jetzt:** Das Schild nennt nur den Titel („Die blaue Erdbeere“), er kommt weiter aus `tour.json` (`schild` in `stimmen/trailer-daten.cjs`). Alle vier Trailer sind neu gebaut (`node stimmen/trailer.cjs`), Ton, Schnitt und Länge sind gleich, ohne ElevenLabs-Guthaben.
- **Nicht geändert:** der gleiche Aufbau aller vier Trailer (mit Felix so festgelegt, UNICORN-528).

**Randfälle:** Titel einer Station ändert sich, Stelle des gemalten Knopfs am Ende, Datei älter als die Daten (tests/trailer.test.cjs, tests/film-ende.test.cjs)
