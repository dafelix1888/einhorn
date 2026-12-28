# Reel 1 und Reel 4 neu bauen (UNICORN-393)

Alles in einen leeren Ordner kopieren (dazu `app/schrift/baloo2.woff` und ein leerer Ordner `bild/`), im Repo `python3 -m http.server 8765` starten, dann im Ordner:

1. `node messen.cjs`: spielt die Planung im Tempo eines Menschen durch und misst die Zeit (kostet nichts).
2. `node nimm.cjs`: nimmt die Bildschirme der echten App auf. Ort und Karte sind erfunden (`stadt.cjs`).
3. `node bau.cjs`: zeichnet beide Anfänge (`h1.mp4`, `h2.mp4`) und den gemeinsamen Teil ab Sekunde 3 (`ra.mp4`, `rb.mp4`).
4. `python3 ton.py`: schneidet die Sprecherstimme (`stimme.mp3`) auf die Takte und legt leise Töne dazu (`t1.wav`, `t2.wav`).
5. Mit ffmpeg zusammensetzen: `h1`/`h2` + `ra` + `rb`, Ton dazu, `loudnorm=I=-15:TP=-1.5`, H.264, 1080 × 1920, 24,4 s.

Andere Zeit auf der Stoppuhr: in `reel.html` die Liste `UHR` und die Zahl 85.5 (Sekunden) ändern.

UNICORN-482 (28.12.2026): neu aufgenommen mit der gemalten Funkel. Seit UNICORN-478 plant der Planer nach der Adresswahl selbst (kein „Route planen“), nach „Route übernehmen“ kommen erst die Karten, dann die Party; dort „Mit Tablet“ und ein Tipp auf „Plan erstellen“. Gemessen 1:25 statt 2:16.

UNICORN-494 (28.12.2026): neu aufgenommen im hellen Look (UNICORN-491), Rahmen mit Himmel und Wiese statt Nachtviolett. `nimm.cjs` hellt die Karte nicht mehr mit einem Filter auf. Nachgemessen: 85,0 statt 85,5 Sekunden, die Stoppuhr zeigt weiter 1:25. Titelbilder: Sekunde 2,4 (Reel 1) und 2,8 (Reel 4), `ffmpeg -ss 2.4 -i reel-1.mp4 -frames:v 1 -q:v 2 reel-1.jpg`.
