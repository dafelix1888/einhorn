# UNICORN-523: Nebenfiguren erscheinen, wenn sie sprechen

Felix (29.12.2026, Bild von „Station 1 testen“, Ritter): „kann es sein, dass hier eigentlich die krähe eine sprechende rolle hätte haben müssen sie aber nicht erschienen ist?“ Ja. Danach alle Geschichten geprüft.

## Ursache

Sprechen zwei Figuren in einem Satz (`teile` in `stimmen/rollen-<thema>.json`), liegt der Satz als eine Aufnahme mit einer Rolle vor. Das Spiel wusste nicht, wann die zweite Stimme dran ist: Die Hauptfigur stand groß da und bewegte den Mund zu fremden Worten. Einen Auftritt für Nebenfiguren gab es nicht, auch nicht, wenn ihnen der ganze Satz gehört (Schnuffels „Wuff!“).

| Geschichte | Stellen | Jetzt |
|---|---|---|
| Ritter | `s0.b`, `s2.weg` | Rabe Rupert kommt neben Dodo, sein Schnabel bewegt sich, Dodo hört zu |
| Ritter | `s6.f2` | Rupert steht schon auf dem Bild: Dort bewegt sich sein Schnabel, er kommt nicht doppelt |
| Dino | `s5.weg` | Pieps bleibt unsichtbar (die Kinder sollen rätseln), Knochenfeld lauscht mit geschlossenem Mund |
| Dino | `s5.b`, `s6.f2` | Das Ei wackelt; geschlüpft spricht Pieps auf dem Bild selbst |
| Detektiv (noch nicht frei) | `s0.b`, `s3.antwort`, `s6.weg`, `s6.f2` | Schnuffel kommt neben Krümel, nickt beim Sprechen |
| Piraten | keine | Kringel macht Kniffel selbst nach („Und sie sagt: …“), eine Stimme |
| Einhorn | keine | Vorleser kommen seit jeher ins Bild, Fridolin spricht nicht |

Derselbe Fehler steckte in der Party-Karte „Dodo kennt …“ („Mit Geschichte“, `app/namen.js`), auch behoben. Auf Papier und beim Vorlesen steht der Name der Figur schon dabei (`wer` in `papier.json`).

## Wie es geht

- Neben jeder Aufnahme mit zwei Stimmen steht, wer ab welcher Sekunde spricht: `"teile": [["rupert", 0], ["dodo", 6.33]]`. `erzeugen.mjs` schreibt das beim Aufnehmen mit. Für die neun vorhandenen Aufnahmen sind die Zeiten an der Pause zwischen den Stimmen gemessen, nichts wurde neu aufgenommen (`--neu`: 0 Sätze).
- Die Fassung dieser Sätze endet auf `-t`. Geräte mit der älteren Aufnahme holen das Paket dadurch einmal neu, von selbst.
- `tour.json` → `figuren[].auftritt` sagt, wie eine Nebenfigur zu sehen ist (`docs/neues-abenteuer.md`).
- Schnabel, Lider und Mund: `tools/figur-mund/neben.py`, gerechnet aus dem vorhandenen Bild, keine neuen Bilder. Im Streifen steht nur, was sich ändert, darum passt er auch auf das Stationsbild.
- Ohne Aufnahme (Computerstimme) und bei selbst eingesprochenen Sätzen spricht weiter nur die Hauptfigur: eine Stimme, eine Figur.

## Offen

- Krümel und Schnuffel haben noch keine Mundstufen, sie nicken nur. Gehört zum Freischalten des Detektivs (UNICORN-336).

## Tests

`tests/nebenfiguren.test.cjs` (neu, auf dem alten Stand rot): alle Stellen mit den echten Aufnahmen im Browser. Er prüft außerdem für jede Geschichte, auch für neue, dass jede Figur mit eigener Stimme auftreten kann. `tests/stimmen-thema.test.cjs`: Zeiten beim Aufnehmen. Damit die Testreihe unter ihrer Grenze bleibt, zählt `tests/sprecher-ablauf.test.cjs` die zwei stillen Sekunden jetzt ab dem letzten Satz statt in festen Schritten (98 statt 132 Sekunden, gleiche Prüfungen). `tests/spiel-anzeige.test.cjs` wurde ab und zu rot, auch auf main: Beim Einblenden misst der Browser den 60 px hohen Hauptknopf mit 59,99997 px. Gemessen wird jetzt auf Zehntel gerundet.

**Randfälle:** Stopp mitten im Satz, ältere Aufnahme auf dem Gerät, keine Aufnahme (Computerstimme), „weniger Bewegung“, Handy 390 × 664, Figur steht schon auf dem Bild, Figur soll geheim bleiben, Piraten bleiben wie sie waren (tests/nebenfiguren.test.cjs)
