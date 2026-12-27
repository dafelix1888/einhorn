# UNICORN-477: Keine Schatzsuche leiht sich etwas vom Einhorn, Bild und Text widersprechen sich nicht

Stand 27.12.2026, gebaut im Chat mit Felix. Auslöser: Bei der Detektivin (Status „bald“, über `?thema=detektiv` spielbar) stand rechts das Horn.

**Ursache:** Fehlte in `tour.json` ein Baustein, nahm `spiel.html` still den vom Einhorn. Die Tests zu H4 prüften nur freigeschaltete Themen.

- **Ersatz ist neutral:** `skalaForm` → `balken`, `geraetForm` → `rahmen`, `feier` → `punkte`, `bewegung` → ruhig, Farben → Akzentfarbe des Themas (`html[data-thema]`). Horn, Spiegel, Sterne und Funkeln nur bei `TOUR.id==='einhorn'` (`EINHORN`).
- **Detektiv:** `ermittlerlupe` (Stahl, schwarzer Griff; Maße der Dino-Lupe über `art:'lupe'`), Skala `kekse`, Feier `kruemel`, Bewegung `suchen`, Heimweg „Schleicht nach Hause!“, drei gerechnete Töne (`stimmen/toene.py`, Klangfarbe `zupfbass`), `schmuck.svg`, Farben `--feier-*`. Keksdose als Zeichen: dieselbe rote Dose wie auf den Bildern, von oben.
- **Kompass:** Alle außer Einhorn haben eine Plakette mit Pfeil (`kompassBild`), passend zum Satz „bis der Pfeil nach oben zeigt“. Ohne Richtung kein Pfeil (`.ohne-richtung`).
- **Skala** ist weg, wenn sie nichts misst (ohne Route oder GPS, `body.ohne-skala`).
- **Zeichen:** Dino-Ei erst im Nest, wenn alle Blätter liegen. Zutaten liegen im Kessel statt darüber. `fortschritt.erstes` („Der erste Keks!“), `Party.zeichenStand` (eins „ist“, zwei „sind“).
- **Startzeile:** „7 Stationen, Route steht“ statt „6 von 6 Punkten gesetzt“.
- **Seiten:** „Auf Papier“ nennt alle vier Schatzsuchen, die Vorschau kommender Abenteuer keinen Zauberspiegel mehr. `Weg.landing()` führt unbekannte Themen zur Startseite statt zum Einhorn.
- **Tests:** `tests/eigene-handschrift.test.cjs` (neu, alle Themen im Ordner), `abenteuer-regeln` prüft Gerät, Skala, Feier und Bewegung auch bei „bald“. `dauer.json`: klickwege, material-weg, abenteuer-regeln und landing-karte auf die Zeiten aus dem CI-Lauf 52161800966 gesetzt.
- **Offen (UNICORN-336):** Detektiv hat noch keine gemalte Landschaft (`landschaft`), und Station 5 „Der Geheimcode“ ist gezeichnet statt gemalt.
- **Neues Thema im Bau:** Fehlen Bausteine noch, in `tour.json` `"handschrift": "offen, UNICORN-<n>"` setzen. Dann gilt der neutrale Ersatz. Vor dem Freischalten muss die Zeile weg sein.
