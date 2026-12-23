# Reel 1 und Reel 4 neu bauen (UNICORN-393)

Alles in einen leeren Ordner kopieren (dazu `app/schrift/baloo2.woff` und ein leerer Ordner `bild/`), im Repo `python3 -m http.server 8765` starten, dann im Ordner:

1. `node messen.cjs`: spielt die Planung im Tempo eines Menschen durch und misst die Zeit (kostet nichts).
2. `node nimm.cjs`: nimmt die Bildschirme der echten App auf. Ort und Karte sind erfunden (`stadt.cjs`).
3. `node bau.cjs`: zeichnet beide Anfänge (`h1.mp4`, `h2.mp4`) und den gemeinsamen Teil ab Sekunde 3 (`ra.mp4`, `rb.mp4`).
4. `python3 ton.py`: schneidet die Sprecherstimme (`stimme.mp3`) auf die Takte und legt leise Töne dazu (`t1.wav`, `t2.wav`).
5. Mit ffmpeg zusammensetzen: `h1`/`h2` + `ra` + `rb`, Ton dazu, `loudnorm=I=-15:TP=-1.5`, H.264, 1080 × 1920, 24,4 s.

Andere Zeit auf der Stoppuhr: in `reel.html` die Liste `UHR` und die Zahl 136.1 (Sekunden) ändern.
