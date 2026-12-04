# Neues Abenteuer anlegen

Stand: 3. Dezember 2026 (UNICORN-251, Teil 5 von UNICORN-16). Gilt für Schatzsuchen mit Tour (wie Einhorn), nicht für Geschichten (wie Wichtel).

Ein neues Abenteuer braucht keinen Code, nur einen Ordner mit Inhalten. Beweis: das Prüf-Abenteuer `app/themen/probe/` (2 Stationen, Platzhalter, Computerstimme). `tests/pruef-abenteuer.test.cjs` spielt es in Planer, Party, Startklar, Generalprobe und Tour (draußen und drinnen) bis „zu Hause“ durch.

Ausprobieren: `/app/planer.html?thema=probe`, `/app/spiel.html?thema=probe&probe=1`.

## Dateien

Alles liegt in `app/themen/<id>/` (`<id>`: nur Kleinbuchstaben, Ziffern, Bindestrich).

| Datei | Pflicht | Inhalt |
| --- | --- | --- |
| `tour.json` | ja | Geschichte, Stationen, Texte, Packliste (Felder unten) |
| `bilder.js` | ja | Bilder im Spiegel: `window.THEMA_BILDER = {PIC, SPUR, FORTSCHRITT}` |
| `figuren/<figur>.svg` | ja | Bild der Hauptfigur (steht im Spiegel, wenn es kein 3D-Modell gibt) |
| `spielart/draussen.svg`, `spielart/drinnen.svg` | ja | Bilder für „Wo spielt ihr?“ |
| `spielart/hinweise.svg` | nur mit Extra | Bild für das Extra |
| `cover.svg`, `hoerprobe.mp3` | nur öffentlich | Kachel und Hörprobe im Katalog |
| `erzaehler/` | nur mit Erzählern | Hörproben und `figuren.html` der Erzähler |

Öffentlich wird das Abenteuer erst mit einem Eintrag in `app/themen/index.json` (`themen[]`). Ohne Eintrag ist es nur über den Link erreichbar.

## tour.json: die wichtigsten Felder

Vorlage: `app/themen/probe/tour.json` (klein) oder `app/themen/einhorn/tour.json` (voll).

- `id`, `titel`, `untertitel`, `kurz`, `alter`, `appName` (Name des Spiegels), `partyName` (z. B. „Einhorn-Party“, sonst „Party“)
- `speicher`: eigener Schlüssel, z. B. `sj.<id>`
- `kinder` (`min`, `max`, `standard`), `dauer` (`minuten`, `text`, `stationenMinuten`, `meterProMinute`), `strecke` (`standard`, `min`, `max`, `text`)
- `stationenAnzahl` und `stationen[]`: je Station `name`, `wo`, `kind` (`plain` geht immer), `pic` (Name aus `PIC`), `arc`, `title`, `say`, `task`, `go`, `ort` (erste: `{"typ":"start"}`, letzte mit `"ende":true`), `planer` (`was`, `ort`), ab Station 2 `seek` und `ansage`
- `figuren[]`: genau eine mit `"rolle":"Hauptfigur"` und `bild`; `modell` nur für eine 3D-Figur
- `stimmen`: `pakete` (Aufnahmen) oder nichts außer `live.rolle`, dann spricht die Computerstimme
- `varianten`: `a` (Draußen) und `c` (Drinnen), `b` nur mit `extra`
- `spiel`: feste Texte im Spiel (Skala, Kompass, Foto, Probe-Satz)
- `texte`: `start`, `ende`, `heim`, `heim2`, `foto`
- `vorbereitung` (`noetig`, `extras`, `gemeinsam`, `variante`, `basteln`), `gaben`, `utensilien`, `zeitplan`, `info`
- `erzaehler`: leer lassen (`"reihe": []`), dann liest die Hauptfigur selbst vor und die Wahl fällt weg

## bilder.js

- `PIC[name](farbe)` gibt ein SVG zurück. Jede Station nennt ihr Bild in `pic`.
- `PIC.figur` (Kompass, Schatz) und `PIC.start` (schlafender Spiegel): freiwillig, sonst steht das Bild der Hauptfigur da.
- `SPUR`, `FORTSCHRITT`: freiwillig (Einhorn: Hufspuren und Regenbogen).
- `FOTO_OBEN(w, h, farbe)`: freiwillig, Schmuck oben im Foto-Rahmen als SVG-Teil (Einhorn: Regenbogen). Fehlt er, bleibt oben frei.

## Stationsarten

- `plain`: Bild `pic`, Satz, weiter. Für jedes Abenteuer.
- `recolor`: Bild `pic` erst in Farbe `falsch`, nach dem Tippen in `richtig`. Braucht ein Bild, das eine Farbe annimmt.
- `wahl`: Bild `pic`, ohne `pic` erst der Fortschritt (`FORTSCHRITT`), danach `PIC.sonne` oder die Hauptfigur. `merken` (Spur malen und vergleichen) braucht `SPUR`.
- `finale`: mehrere Schritte (`steps`), je Schritt ein Bild `pic`; `pic: "bogen"` zeigt den Fortschritt.
- Neue Abenteuer fangen mit `plain` an. Die anderen Arten gehen, wenn das Thema die Bilder dazu liefert.

## Grenzen

- Namens-Sätze (`namenSaetze`) und Erzähler brauchen Aufnahmen (ElevenLabs).

## Prüfen

1. `python3 -m http.server 8765` im Repo, dann `node tests/pruef-abenteuer.test.cjs`.
2. Für ein echtes neues Abenteuer den Test kopieren und `probe` durch die neue `id` ersetzen.
3. Regeln für sichtbare Änderungen: `docs/abenteuer-regeln.md`.
