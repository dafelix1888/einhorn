# Reel 2 „5 Verstecke drinnen“ neu bauen (UNICORN-394)

Fassung ohne Dreh: fünf gezeichnete Karten (Gummistiefel, Kopfkissen, Brotdose, Duschvorhang, Gemüsefach), dazu zwei echte Bildschirme der App (Party-Plan für drinnen und der Schritt „Räume festlegen“). Skript aus UNICORN-383, Dokument Tab „Posts Woche 1 und 2“.

Alles in einen leeren Ordner kopieren (dazu `app/schrift/baloo2.woff`), im Repo `python3 -m http.server 8765` starten, dann im Ordner:

1. `node nimm.cjs`: nimmt die App-Bildschirme auf (`app0.png` Party-Plan, `app1.png` Schritt offen) und schreibt die Stelle des Tipps nach `mass.json`.
2. `python3 ton.py`: schneidet die Sprecherstimme (`stimme.mp3`) auf die Takte, legt leise Töne dazu (`ton.wav`) und schreibt die Takte nach `zeiten.json`.
3. `node bau.cjs`: zeichnet das Bild (`node bau.cjs probe 3.9 17.9` macht nur Standbilder).
4. Zusammensetzen:
   `ffmpeg -f concat -safe 0 -i teile.txt -i ton.wav -af loudnorm=I=-15:TP=-1.5 -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -c:a aac -b:a 160k -ar 48000 -shortest -movflags +faststart reel-2.mp4`

Sprecherstimme: „Pauli“ (`S87WJpstXs0Ge2ukRiXJ`), `eleven_v4`, eine Aufnahme, 189 Punkte. Die Pausen werden beim Schneiden gekürzt (Tempo 1,08). Gesprochener Text:

> Kein Garten? Fünf Schatzsuche-Verstecke für drinnen. Eins: im Gummistiefel im Flur. Zwei: unter dem Kopfkissen. Drei: in der Brotdose. Vier: hinter dem Duschvorhang. Fünf: im Gemüsefach. Da sucht ja kein Kind freiwillig. Bei uns liegen die Stationen in euren Räumen: Küche, Flur, Sofa. Speichert euch die fünf für den nächsten Geburtstag.

UNICORN-497 (28.12.2026): heller Look wie Reel 1 und Reel 4, Himmel und Wiese. Den Bildschirm „Wo spielt ihr?“ gibt es seit UNICORN-478 nicht mehr, deshalb zeigt das Reel jetzt „Räume festlegen“. Gleicher Ton. Titelbild: Sekunde 1,1 (Schatz über dem Stiefel).
