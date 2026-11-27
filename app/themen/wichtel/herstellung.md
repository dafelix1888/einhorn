# Wichtel Bommi: So entsteht eine Geschichte

Festgelegt am Muster von Geschichte 1 (UNICORN-135, 21. November 2026). Die Serie (UNICORN-138) wiederholt genau diese Schritte. Ansehen: `app/themen/wichtel/muster/index.html`.

## Arbeitsbereich

Ein Ablauf je Geschichte bei ElevenLabs. Muster: Ablauf `Px4LWwY5Q6AWRMajXAtp` („Wichtel Muster G1“). Darin als erster Baustein das finale Bommi-Bild als Vorlage (Erzeugung `lQkvPIA5INTOIcs8oAHj`, über „Asset-Baustein aus Erzeugung“ in jeden neuen Ablauf holen). Alle Bild-Bausteine hängen an dieser Vorlage, alle Clip-Bausteine an ihrem Bild.

## Schritte

1. **Bilder (5 je Geschichte):** `gemini-3.1-flash-image`, Vorlage angehängt, 9:16, 1K, eine Fassung. Jede Beschreibung beginnt mit demselben Stil-Absatz (siehe Muster-Ablauf, Baustein „G1 Bild 1“), danach die Szene aus `geschichten.json` auf Englisch. Bommels an den Schuhen ausdrücklich nennen, und „auf beiden Füßen Schuhe“. Misslingt ein Bild (im Muster: ein Fuß ohne Schuh), dasselbe Bild einmal mit `gemini-3-pro-image` erzeugen (aus der Reserve).
2. **Sprache:** Stimme „Bommi (Wichtel)“ (`svptHMXByWlhGYcu3wTj`), Modell `eleven_v4`, eine Fassung. Ein Text fürs Video, ein Text je Bild. Sätze anderer Figuren einzeln mit deren Stimme (`stimmen.json`) und mit 0,35 Sekunden Pause zusammensetzen.
3. **Clips (3 je Geschichte):** `veo-3.1-lite-generate-001`, Startbild = Bild 1 bis 3, 9:16, 720p, 8 Sekunden, **ohne Ton** (`generate_audio: false`, spart 40 %). Den Ort festschreiben („keep the location fixed … nothing new appears, no snow indoors“) und die Stimmung festhalten („facial expression stays exactly as in the start image“, Veo zieht die Figur sonst gern ins Lächeln) und eine Liste im `negative_prompt` (Text, zweite Figur, weitere Türen, Weihnachtsmann, Stilwechsel).
4. **Sofort herunterladen** (Links laufen nach etwa 3 Stunden ab). Bilder als JPG (Qualität 4, etwa 150 bis 230 KB), Ton als MP3 mono 64 kbit/s.
5. **Video zusammensetzen** mit ffmpeg (`stimmen/wichtel-video.sh`): 3,5 Sekunden Bild 1 mit leichtem Zoom und Melodie, dann die 3 Clips, am Ende 7,5 Sekunden Standbild aus dem **Original-Bild 3** (nicht dem letzten Bild des Clips, damit die Stimmung zum Text passt) mit Zoom und Ausblende. Bommis Stimme setzt nach 3 Sekunden ein. 35 Sekunden, 720 × 1280, H.264 CRF 27, AAC 96 kbit/s mono, `+faststart`. Ergebnis im Muster: 5,6 MB. Ist Bommis Video-Text länger als 31 Sekunden, das Schlussbild per drittem Wert verlängern (Geschichte 5: `10.5`, Video 38 Sekunden), damit „Blättert weiter!“ nicht abgeschnitten wird. Springt ein Clip am Ende in eine andere Szene (Geschichte 6, Clip 2: Schnee draußen), nicht neu erzeugen: den guten Teil nehmen und auf 8 Sekunden strecken (`ffmpeg -t 4.6 -vf "setpts=PTS*8/4.6,framerate=fps=30"`), dann bleiben Länge und Ton gleich. Beginnt ein Clip mit einem Bild mit Papierrand (Geschichte 8, Clip 2: Tiri im Sturm), füllt Veo erst nach etwa 1,5 Sekunden das ganze Bild: dann ab 1,5 s nehmen und auf 8 s strecken (`-ss 1.5 -t 6.5`, `setpts=(PTS-STARTPTS)*8/6.5`).

**Rand wegschneiden (UNICORN-138, Abnahme UNICORN-158):** Hat ein Bild einen hellen Buchseiten-Rand, behält Veo ihn im Clip, und das Video wechselt zwischen randlos und Rand. Nach dem Zusammensetzen `python3 stimmen/wichtel-randlos.py <video.mp4>` (misst nur) und `python3 stimmen/wichtel-randlos.py <video.mp4> <neu.mp4>` (schneidet): Je Abschnitt (Bild 1, Clip 1 bis 3, Schlussbild) wird der Rand gemessen und der ganze Abschnitt gleich weit vergrößert, Ton bleibt. Klappt bei hartem Rand (G3, G8). Bei weichem, ausgefranstem Rand (G4 Bild 3, G5, G6 Bild 3) schneidet der Automat Köpfe ab: dort den Ausschnitt von Hand festlegen: dritter Wert, z. B. `auto,auto,auto,360:100:1180,360:100:1180` (je Abschnitt `auto`, `-` oder Mitte x:Oberkante:Höhe). So geschnitten: G4 `auto,auto,auto,360:100:1180,360:100:1180`, G5 `-,-,360:150:1130,410:140:1067,410:140:1067`, G6 `-,-,-,360:59:1102,360:59:1102`. Der gemalte Papier-Hintergrund bleibt dort sichtbar, das ist gewollt. Die Bildergeschichte behält den Rand. Test: `tests/wichtel-randlos.test.cjs` (Liste `RANDLOS`).
6. Dateien nach `app/themen/wichtel/<id>/` legen, Test `tests/wichtel-muster.test.cjs` sinngemäß erweitern.

## Kosten (gemessen am Muster)

| Schritt | Punkte |
| --- | --- |
| 5 Bilder günstig | 3.045 |
| Sprache Video und Bildergeschichte | 1.599 |
| 3 Clips ohne Ton | 4.362 |
| **Je Geschichte** | **rund 9.000** |
| Nur im Muster: Stimmen-Entwurf, Melodie, Vergleichsbild teures Modell | rund 2.180 |

Zeit: Bilder etwa 40 Sekunden, Sprache wenige Sekunden, Clips etwa 90 Sekunden (alle drei gleichzeitig), Zusammensetzen 30 Sekunden.

## Trailer (UNICORN-138)

Drehbuch in `geschichten.json`, Abschnitt `trailer`. Keine neuen Clips: Schnitt aus den fertigen Videos der Geschichten (`stimmen/wichtel-trailer.sh`), dazu **eine** Aufnahme von Bommi mit dem ganzen Trailer-Text (eleven_v4, Regie-Marken wie `[whispering]`, `[excited]`; 355 Punkte, 21 Sekunden) und eine Texttafel mit der Bommi-Vorlage. Ergebnis: `trailer.mp4`, 28,5 Sekunden, 720 × 1280, rund 3,8 MB.

**Nachgebessert am 23. November (UNICORN-167, Wunsch Strategist):** Szene 7 („Abends zwei Minuten aufbauen …“) zeigt statt Mehlschnee aus G6 das Aufbau-Bild vor der Wichteltür (Bild 5 aus G1: Tür, Schild, Wollschnur mit Bommel), langsam eingezoomt. Ein Bild mit einer Hand gibt es nicht, neu erzeugt wurde nichts. Schluss-Tafel: „schatzweg.de“ in eigener Zeile und groß (72 statt 38), Bommi größer und näher am Text. Kein Verbrauch.

1. Satzpausen in Bommis Aufnahme messen: `ffmpeg -i ton.mp3 -af silencedetect=n=-35dB:d=0.25 -f null -`. Die Szenenlängen im Skript folgen diesen Pausen (Ton setzt nach 0,6 s ein).
2. Szenen aus der Mitte eines Clips nehmen (Video-Sekunde 4 bis 27), nicht aus den Standbildern am Anfang und Ende. Hat ein Clip einen Papierrand (Geschichte 4, Clip 1), die Szene mit dem fünften Wert einzoomen (`1.32`).
3. Jede Szene einzeln schneiden, dann aneinanderhängen, Ton getrennt mischen (alles mono 44,1 kHz). In einem einzigen ffmpeg-Aufruf mit allen Quellen bleibt ffmpeg hängen.

## Aufbau-Bilder (UNICORN-219)

Je Geschichte ein Beispiel-Bild für die Eltern: der fertige Aufbau, wie die Kinder ihn morgens finden. **Ohne Bommi und ohne andere Figuren.**

- Modell: das billigste Bildmodell (`gemini-3.1-flash-image`), 9:16, 1K, eine Fassung. Als Stil-Vorlage Bild 1 derselben Geschichte anhängen (nur Stil, nicht die Figuren).
- Beschreibung: derselbe Stil-Absatz wie bei den Bildern (Baustein „G1 Bild 1“), danach die Szene auf Englisch. Immer dazu: „Morning light in a real family home, seen from a child's eye level. No elf, no mouse, no characters, no people, no hands. Only the small objects listed.“ Nur Dinge aus `aufbau` und `material.json` dieser Geschichte.
- Ablegen als `gN/gN-aufbau.jpg` (G1: `muster/g1-aufbau.jpg`), JPG 768 × 1376. In `geschichten.json` bei der Geschichte `"aufbauBild": true` setzen, dann `node stimmen/wichtel-dateien.cjs`. Test: `tests/wichtel-aufbau-bild.test.cjs`.
- G1 Bild 5 taugt nicht: Bommi steht groß vor der Tür.
- So hat es bei G1 und G2 geklappt (26.11., je 609 Punkte, keine Figur im Bild): Baustein im Muster-Ablauf, Vorlage „G1 Bild 1 Haustür“ angehängt, Beschreibung beginnt mit „Use the reference image ONLY for its painting style. Do not copy its scene, do not draw the elf or any character from it.“, dann der Stil-Absatz ohne die Elfen-Beschreibung, der Morgen-Satz oben und die Szene, am Ende „Nothing else on the floor.“ Für G3 bis G8 genauso (Bausteine „G1 Aufbau (UNICORN-219)“ kopieren).

Szenen:

- **G1:** A tiny red elf door standing at the bottom of a wall on a wooden floor, a small cardboard box in front of it. A light dusting of powdered sugar on the floor, a child's slipper tipped over next to it. In front of the door a folded letter, a red wool string and one small red pompom.
- **G2:** A small cookie tin standing open on the floor, a trail of cookie crumbs leading to a cupboard. One small white pompom lying next to the tin. Behind the cupboard edge half a cookie, a folded letter and a small light-brown pompom.
- **G3:** In a living room, a potted houseplant on the floor, a little dark soil spilled onto a small mat. A tiny wooden bench and a tiny broom. Five walnuts hidden around (slipper, teacup, near the pot). On the bench a folded letter and a small green pompom.
- **G4:** In a child's room, a wool thread as tiny washing line between a chair leg and a toy box, doll-sized socks on paper clips. A small bottle tipped over, cotton wool as soap foam. Socks jumbled on the floor, a folded letter and a small light-blue pompom.
- **G5:** On a wooden floor, a tiny construction site: red and white barrier tape, two tiny blank paper signs, toy blocks as half a cave, a folded paper builder's hat, moss inside. In front a folded letter and a small yellow pompom.
- **G6:** In a kitchen, a tray with a tiny toy bakery (oven, rolling pin, bowls), dusted with flour. A checkered tea towel; half hidden UNDER it three flat pieces of red construction paper with torn edges (matte, no shine, no glass, no metal cap, no hanger). A tiny half-packed suitcase, a folded closed letter with no visible writing and a small white pompom. (Neu erzeugt am 27.11., Wunsch Strategist: die erste Fassung zeigte eine zerbrochene Glaskugel neben dem Tuch.)
- **G7:** On a low shelf, a tiny painting corner (easel, paint pots, brush), two tiny pictures, one neat, one crooked. A small box with a silver glitter pompom halfway out. A folded letter and a small violet pompom.
- **G8:** A windowsill, pompom garland and tiny fairy lights across the window. A tiny red elf door slightly open, mini skis leaning against it. In front a big white pompom, a gold pompom and a folded letter.

G3 bis G8 am 26.11. abends (Lauf 21:14-idti) in einem Rutsch erzeugt, je 609 Punkte, eine Fassung, keine Figur im Bild. Kleine Schrift auf Brief und Flasche (G4 „Suds“) blieb, ist am Handy kaum zu lesen.
