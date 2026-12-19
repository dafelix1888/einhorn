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
| `cover.svg`, `hoerprobe.mp3` | nur öffentlich | Kachel und Hörprobe im Katalog. Die Einladung für Gäste zeigt `heldBild` (sonst `cover`) aus `index.json` und den Knopf „Gruß anhören“ nur mit `hoerprobe` (UNICORN-246) |
| `erzaehler/` | nur mit Erzählern | Hörproben und `figuren.html` der Erzähler |

Öffentlich wird das Abenteuer erst mit einem Eintrag in `app/themen/index.json` (`themen[]`). Ohne Eintrag ist es nur über den Link erreichbar.

## Farbwelt (Pflicht, HPM-2 C1, UNICORN-291)

Jede Schatzsuche bringt ihre eigene Farbwelt mit, sonst sieht sie aus wie Einhorn. Drei Stellen, überall dieselben Werte:

1. `app/basis.css`: Block `[data-thema="<id>"]` mit allen Farb-Namen (Vorlage: Piraten, Dino, Ritter), dazu die Zeile `html[data-thema="<id>"]{background:var(--bg)}`.
2. `app/basis.css`: `[data-thema="plattform"] [data-welt="<id>"]` mit `--akzent`, `--akzent-tief`, `--auf-akzent` für Kachel und Fahrplan auf der Übersicht.
3. `app/spiel.html`: Zeile `html[data-thema="<id>"]{…}` für die Bühne (`--ground`, `--magic`, `--magic-rgb` und die übrigen).

Grund und Akzent gibt es in keinem anderen Abenteuer, Kontrast mindestens 4,5 : 1. `tests/basis.test.cjs` prüft das für jeden Ordner mit `tour.json` (außer Einhorn und `probe`). Den Schalter setzt `app/welt.js` aus `?thema=<id>`, dort ist nichts zu tun.

## tour.json: die wichtigsten Felder

Vorlage: `app/themen/probe/tour.json` (klein) oder `app/themen/einhorn/tour.json` (voll).

- `id`, `titel`, `untertitel`, `kurz`, `alter`, `appName` (Name des Spiegels), `partyName` (z. B. „Einhorn-Party“, sonst „Party“)
- `speicher`: eigener Schlüssel, z. B. `sj.<id>`
- `kinder` (`min`, `max`, `standard`), `dauer` (`minuten`, `text`, `stationenMinuten`, `meterProMinute`), `strecke` (`standard`, `min`, `max`, `text`)
- `stationenAnzahl` und `stationen[]`: je Station `name`, `wo`, `kind` (`plain` geht immer), `pic` (Name aus `PIC`), `arc`, `title`, `say`, `task`, `go`, `ort` (erste: `{"typ":"start"}`, letzte mit `"ende":true`), `planer` (`was`, `ort`), ab Station 2 `seek` und `ansage`
- `figuren[]`: genau eine mit `"rolle":"Hauptfigur"` und `bild`; `modell` nur für eine 3D-Figur
- `stimmen`: `pakete` (Aufnahmen) oder nichts außer `live.rolle`, dann spricht die Computerstimme
- `varianten`: `a` (Draußen) und `c` (Drinnen), `b` nur mit `extra`
- `material` (UNICORN-272, optional): Material-Variante als zweite Achse neben der Spielart. `an: true` schaltet sie für das Thema ein (Standard aus, solange das Thema Entwurf ist oder die Texte fehlen). Darunter `digital`, `kauf`, `gemischt` mit festen Texten (`spiel`, `texte`, liegen über den gleichnamigen Abschnitten) und `woerter` (`utensil`, `basteln`, `nichtKauf`) für den Test je Variante. Je Station optional die Blöcke `digital` und `kauf`: Sie überschreiben Texte der Station (`say`, `say2`, `seek`, `after`, `task`, `dann`, `go`, `frage`, `vorOrt`, `steps`, `merken`, `wo`), darin `a`/`c` je Spielart. Reihenfolge: Station, Spielart, Block, darin die Spielart. Die Party speichert `material` (`digital`, `kauf`, `gemischt`) und bei `gemischt` `materialJe` (`{"1":"digital","2":"echt"}`). Die geltende Fassung liefert `Party.fassung(party, tour, i, spielart)`. Ein Satz mit eigenem Text bekommt den Schlüssel der Aufnahme plus `.digital` oder `.kauf` (z. B. `s3.frage.digital`); fehlt die Aufnahme, wird er nur gezeigt. `erzaehler.nenntUtensil` (Liste wie `leise`, z. B. `["2.0"]`): Diese Erzähler-Sätze fallen an digitalen Stationen weg. Test: `tests/material-variante.test.cjs`. Dazu (UNICORN-273): `material.digital.info` hat dieselben Schlüssel wie `info` und ersetzt an digitalen Stationen die Stichpunkte für Erwachsene; `material.digital.spiel.endeTitel` und `endeTun` ersetzen am Schluss Überschrift und den Satz zur Schatzkiste; `material.digital.erzaehler` ist der Entwurf der Erzähler-Sätze für die Aufnahmen (liest die App noch nicht). An digitalen Stationen nimmt der Erzähler immer die Sätze der Grundfassung (`a`). Beispiel und Test: Einhorn, `tests/einhorn-digital.test.cjs`. Dazu (UNICORN-275): `material.kauf.neu` sind Artikel, die es nur in Komplett-Kauf gibt (Entwurf: `preis` mit `geschaetzt`, `suche` statt Link; sie stehen in der Preis-Prüfliste), `material.kauf.statt` sagt, welche Artikel von heute sie ersetzen, `material.kauf.dinge` ist die ganze Liste der Dinge (jedes mit `u` = Artikel oder `haus: true` = von zu Hause, ohne Basteln), `material.kauf.info` ersetzt Stichpunkte für Erwachsene je Spielart (was dort nicht steht, bleibt). `woerter.bastelnKauf` ist die Bastel-Wortliste für „kauf“, wenn Kinder dort malen oder kleben. Test: `tests/einhorn-kauf.test.cjs`. Je Variante außerdem (UNICORN-277, Beispiel Piraten): `packen` (`gemeinsam`, `variante` je Spielart), `liste` (Packliste je Station; `ding` zeigt bei „kauf“ auf `dinge`), `gaben`, `braucht` je Spielart. Diese Listen liest die App erst mit UNICORN-276. Test: `tests/piraten.test.cjs`, Abschnitt 1c Bei „gemischt“ gelten von den festen Texten nur die zum Schluss (`spiel.ende`, `bunt`, `endeTitel`, `endeTun`, `foto`, `texte.ende`, `ende2`), und zwar in der Fassung der letzten Station (UNICORN-270).
  - „Packen“ je Wahl (UNICORN-276): Zeilen in `material.kauf.packen` und `material.kauf.liste.<art>.vorher`, die zu einer Station gehören, tragen die Station im Text („(Station 2)“, „(Stationen 2 bis 6)“) oder als Objekt `{"x": "Malerband (Flur)", "s": [2]}`. Bei „Gemischt“ bleiben nur Zeilen gekaufter Stationen. `"alle": true`: nur wenn alle genannten Stationen gekauft sind. `{stationen}` im Text wird zu „die Station 5“ oder „die Stationen 5 und 7“. Zeilen ohne Station (Tablet, Wasser) bleiben immer. `"ohne": [6]` (UNICORN-281): Die Zeile steht nur da, wenn eine der genannten Stationen ohne Kauf läuft, also nie bei „Alles kaufen“; gilt auch für die Zeilen einer Station in `material.kauf.liste.<art>.stationen[].d` (Dino: „Kleine Dinos ins Ei, das Ei ins Nest legen“ an Station 7, wenn Station 6 digital ist).
  - Eine Zeile für mehrere Stationen (UNICORN-276, dritter Teil): `{"x": "Zutaten {nummern}: {teile} (Stationen {nummern})", "eins": "Zutat {nummern}: {teile} (Station {nummern})", "s": [2, 3, 4], "teile": {"2": "blau", "3": "lila", "4": "rot"}}`. `{nummern}` und `{teile}` nennen nur die gekauften Stationen; `eins` steht da, wenn genau eine gekauft ist.
- `spiel`: feste Texte im Spiel (Skala, Kompass, Foto, Probe-Satz). `skalaForm` (UNICORN-305, optional): Form der Skala neben dem Gerät. Ohne Angabe das Horn mit Regenbogen (Einhorn), `taler` = sechs Goldtaler, die sich mit Gold füllen (Piraten). Neue Formen stehen in `SKALA_FORMEN` in `app/spiel.html`. `endeBild` (UNICORN-286, optional): Bild aus `bilder.js` für den Schluss („Der Schatz erscheint!“), solange es einen echten Schatz gibt (Drache: `schatz`); sonst steht dort die Hauptfigur
- `texte`: `start`, `ende`, `heim`, `heim2`, `foto`
- `partytag` (UNICORN-246): Sätze für den Schritt „Partytag“ in Party und Startklar. `kreidespur`: `false` = keine Kreidespur von der Haustür bis Station 2 (Kreide an einer Station steht in der Packliste), sonst das Motiv als Text („Hufe, dann kleine Pfoten“). `start`: der Satz zum Tourstart („Alle da? Dann das Fernrohr aufwecken.“). Ohne Angabe gelten die Sätze vom Einhorn (Kreidespur, Tattoos), deshalb trägt jedes neue Abenteuer beides ein. Test: `tests/piraten.test.cjs`, Abschnitt 12.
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
- Aufgaben im Spiegel (UNICORN-274), nur in den Blöcken der Material-Variante, meist `digital`: `fangen: {farbe, go, warten}` an einer Station mit Farbrätsel (`recolor`, `wahl`): Nach dem Rätsel suchen die Kinder etwas in der Farbe (`rot`, `orange`, `gelb`, `gruen`, `blau`, `lila`) und halten das Gerät davor; mit Kamera füllt sich der Zauberkreis, ohne Kamera oder ohne Treffer (nach `warten` Sekunden, Standard 5) gibt es den Knopf `go`. Der Fund zählt erst danach. `finden: {pic, nach}` an einem Schritt des Finales: `PIC[pic]` taucht auf, wenn sich die Kinder mit dem Gerät umsehen, spätestens nach `nach` Sekunden (Standard 6). `zeichen: true`: Das Bild der Station leuchtet. `merken` ohne `malen`: Spur zeigen, Nebel, gleich tippen. Am Schluss `spiel.bunt: {pic, teile, titel, go}` (unter `material.<variante>.spiel`): `PIC[pic](n, teile)` zeichnet das Bild mit n bunten Teilen, jeder Tipp auf den Spiegel oder den Knopf `go` macht ein Teil bunt, erst danach kommt „Heimweg starten“.
- Aufgaben im Spiegel, Teil 2 (UNICORN-274), ebenfalls nur in den Blöcken der Material-Variante: `spuren: ["hufe", "pfote"]` an einer Station: Auf dem Weg dorthin zeigt das Gerät diese Bilder aus `PIC` als Spur (das erste groß, das zweite klein daneben). `fliegen: true` an einer Station mit Farbrätsel (`recolor`, `wahl`): Nach der Lösung fliegen die neuen Teile des Fortschritts sichtbar ins Bild. `tippen: {farben, go}` an einem Schritt des Finales: Je Farbe (Name aus dem Fortschritt oder CSS-Farbe ohne `--`) liegt ein Teil im Bild; jeder Tipp auf das Gerät oder den Knopf `go` lässt eines losfliegen, nach dem letzten gilt das Teil der Station (`arc`) als gefunden und der Knopf des Schritts erscheint.
- Schluss bei den Piraten (UNICORN-288): dieselben Bausteine, `bunt: {pic: "truhe", teile: 5}` (Schatzkiste auftippen, je Tipp ein Goldtaler, `PIC.truhe(n, teile)` in `app/themen/piraten/bilder.js`) und danach `urkunde`. Ein neues Thema braucht nur ein eigenes Bild `PIC[pic](n, teile)`. Fehlt `texte.ende2`, spricht und zeigt das Spiel nur `texte.ende`.
- Schluss bei Dino und Drache (UNICORN-274): dieselben Bausteine. Dino `bunt: {pic: "winken", teile: 5}` (Pieps zuwinken, je Tipp ein Herz, `PIC.winken(n, teile)`), Drache `bunt: {pic: "lagerfeuer", teile: 5}` (Dodos Feuer wird je Tipp größer, `PIC.lagerfeuer(n, teile)`), danach `urkunde`. Das Bild bekommt eine eigene Klasse und zeigt mit `aria-label`, wie viele Tipps getan sind. Eine Station darf bis zu 8 Schritte haben; nach Neuladen steht das Spiel wieder im selben Schritt.
- Aufgaben im Spiegel, Teil 4 (UNICORN-282, Dino): `finden: {pic, nach}` geht auch an einer Station mit einem Knopf (`plain`) im Block der Material-Variante: Erst steht das Bild `pic` der Variante im Gerät (Dino: `hecke`), dann taucht `PIC[finden.pic]` auf; der Knopf der Station ist von Anfang an da. `tippen: {pic, teile, go}` an einem Schritt des Finales: statt der Farb-Teile zeichnet `PIC[pic](n, teile)` das Bild nach n Tipps (Dino: `nest`, je Tipp ein Farnblatt, höchstens 9 Teile); nach dem letzten Tipp gilt das Teil der Station als gefunden und der Knopf des Schritts erscheint. `merken` an einer `wahl`: Hat das Thema `PIC.sand`, liegt dieses Bild statt des Nebels über dem gemerkten Bild.
- Aufgaben im Spiegel, Teil 5 (UNICORN-285, Drache): `fangen: {farbe, go}` geht auch an einer Station mit einem Knopf (`plain`) im Block der Material-Variante: Mit Kamera steht gleich der Zauberkreis im Gerät, ohne Kamera das Bild der Station; der Knopf der Station ist von Anfang an da und geht immer. `tippen: {pic, teile, go, teil: false}`: Mit `teil: false` zählt der Schritt nicht als Teil der Station (Drache: Trank bunt tippen und Seifenblasen wegtippen, die siebte Zutat ist erst das Lachen); so können zwei Schritte eines Finales je ein eigenes Bild `PIC[pic](n, teile)` haben. `merken.decke` an einer `wahl`: Name eines Bildes aus `PIC`, das statt Nebel oder `PIC.sand` über dem gemerkten Bild liegt (Drache: `buchzu`, das zugeklappte Rezeptbuch).
- Aufgaben im Spiegel, Teil 6 (UNICORN-335, Detektiv): `antippen: {pic, teile, ton}` an einer Station mit einem Knopf (`plain`): Tippt ein Kind auf das Gerät, zeichnet `PIC[pic](n, teile)` das Bild nach n Tipps. Ohne `ton` bleibt der letzte Stand stehen (Detektiv: `schloss`, nach drei Tipps offen). Mit `ton: "wuff"` bellt es bei jedem Tipp, danach ist das Bild wieder wie vorher (Detektiv: `spur`). Ein Extra: Der Knopf der Station ist von Anfang an da und geht immer.
- Aufgaben im Spiegel, Teil 3 (UNICORN-274): `spiel.urkunde: {titel, fuer, text}` unter `material.<variante>.spiel`: Schluss ohne gedruckte Urkunde. Nach dem Bunt-Tippen (ohne `bunt` sofort) steht die Urkunde im Gerät: Bild der Hauptfigur (`PIC.figur`), das Wort „Urkunde“ und die Zeile `fuer` (höchstens 17 Zeichen, sonst „Für euch alle“); `titel` ist die Überschrift darunter. Auf der Schluss-Seite steht sie groß mit dem ganzen Fortschritt, dem Satz `text` (an alle Kinder, „ihr“), dem Namen der Hauptfigur und dem Datum; in der Liste steht dann „Urkunde gemeinsam ansehen“ statt „Urkunden verteilen“ und „Schatz nach dem Essen verteilen“. Eine Urkunde für alle, ohne Namen; die Urkunde je Kind kommt weiter mit dem Danke-Link. Bei „gemischt“ gilt sie, wenn die letzte Station digital ist.
- Farben für Gedrucktes (UNICORN-246): `druck: {titel, rand: [..]}` ganz oben in `tour.json`, nur Hex-Farben (`#RRGGBB`), `rand` mit 1 bis 6 Farben. Gilt für die gedruckte Einladung und Urkunde (`app/druck.html`) und die Urkunde als Bild für Gäste (`app/danke.html`). `titel` steht auf Weiß und braucht mindestens 4,5 : 1 (HPM-2 C2). Ohne Angabe: Lila und Regenbogenrand wie beim Einhorn. Piraten: Meerblau und Gold. Stelle: `Party.druckFarben` in `app/party.js`.
- Team-Foto (UNICORN-294), nur im Block der Material-Variante, meist `digital`: `teamfoto: {pic, go, hinweis, zahl}` an einer Station mit einem Knopf (`plain`), gedacht für Station 1. Hat das Gerät eine Kamera, heißt der Knopf erst `go` („Team-Foto machen“) und öffnet die Kamera; über den Köpfen steht eine Reihe aus `PIC[pic]()` (Dino: `hut`, Drache: `helm`; `zahl` 2 bis 6, Standard 4), oben der Satz `hinweis`. Das Bild braucht keinen Grund und lässt das Gesicht frei. „Foto nehmen“ legt das Foto klein auf dem Gerät ab (höchstens 720 px, nie im Netz), danach kommt der Knopf der Station. Ohne Kamera, ohne Erlaubnis oder nach „Schließen“ geht die Station ohne Foto weiter. Am Schluss steht das Foto in der Urkunde (`spiel.urkunde`), im Gerät und auf der Schluss-Seite; ohne Foto bleibt die Urkunde, wie sie ist. Gelöscht wird es, wenn die Tour von vorn beginnt, spätestens nach einem Tag. Test: `tests/team-foto.test.cjs`.
- `finale`: mehrere Schritte (`steps`), je Schritt ein Bild `pic`; `pic: "bogen"` zeigt den Fortschritt.
- Neue Abenteuer fangen mit `plain` an. Die anderen Arten gehen, wenn das Thema die Bilder dazu liefert.

## Grenzen

- Namens-Sätze (`namenSaetze`) und Erzähler brauchen Aufnahmen (ElevenLabs).
- Aufnahme-Liste und Schätzung vor dem Aufnehmen (UNICORN-246): `stimmen/rollen-<id>.json` anlegen (Vorlage: `stimmen/rollen-piraten.json`, `voice_id` darf noch leer sein), dann `node stimmen/erzeugen.mjs --thema <id> --liste` (alle Sätze mit Rolle: Grundfassung, eigene Sätze der Fassungen `digital` und `kauf` mit Schlüssel „….digital“ und „….kauf“, dazu „Nein“-Sätze und „erst alle antippen“, wenn das Thema keinen Erzähler hat) und `--neu` (Anzahl und Zeichen; ein Zeichen kostet etwa einen Guthaben-Punkt). Beides kostet nichts. Erzeugt wird für andere Themen als das Einhorn noch nicht (Stimme, Zieldatei und Pakete fehlen, UNICORN-266). `--neu` nennt auch Sätze, die in zwei Fassungen gleich lauten (eine Aufnahme reicht, sobald der Generator sie teilt). In Themen ohne Erzähler spricht die Hauptfigur „Nein“ und „erst alle antippen“ selbst (`heldSagt()` in `app/spiel.html`, Schlüssel `s<i>.nein.<id>` und `s<i>.zuerst`). Test: `tests/stimmen-thema.test.cjs`.

## Prüfen

1. `python3 -m http.server 8765` im Repo, dann `node tests/pruef-abenteuer.test.cjs`.
2. Für ein echtes neues Abenteuer den Test kopieren und `probe` durch die neue `id` ersetzen.
3. Regeln für sichtbare Änderungen: `docs/abenteuer-regeln.md`.
