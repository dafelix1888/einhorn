# Reel 3 „Nichts basteln“ neu bauen (UNICORN-396)

Stimme: Emilia (`ghgFyr7gmpr57xyTgX9q`), `eleven_v4`, eine Aufnahme (`stimme.mp3`, 258 Punkte). Aufnahme-Text mit Regie-Marken:

> [dryly] Dreiundzwanzig Uhr. Ihr laminiert Schatzkarten. [firmly] Hört auf. [pause] [excited] Kinder wollen suchen, rennen, finden. [warmly] Die Karte ist ihnen doch egal. [pause] [cheerfully] Bei uns erzählt Funkel die Geschichte. [mysteriously] Ein Einhorn, direkt aus dem Tablet. [pause] [friendly, calm] Sieben Stationen, etwa fünfzig Minuten. Material? Null Euro, wenn ihr wollt. [warmly] Und ihr trinkt euren Kaffee mal warm. [pause] [cheerfully] Schickt das weiter an alle, die um dreiundzwanzig Uhr laminieren.

Nach „Geschichte“ spricht Funkel 2,6 s im Original: „Hallo, ich bin Funkel, das Einhorn!“ aus `stimmen/trailer/einhorn.mp3` (0,05 bis 2,66 s).

Alles in einen leeren Ordner kopieren, dazu `app/schrift/baloo2.woff`, `stimmen/trailer/einhorn.mp3` als `funkel-trailer.mp3` und einen leeren Ordner `bild/`. Im Repo `python3 -m http.server 8765` starten, dann im Ordner (in `nimm.cjs` den Pfad zu `stadt.cjs` anpassen, liegt in `docs/posts/reel-1-4/`):

1. `node nimm.cjs`: nimmt drei Bildschirme der echten App auf (Spiegel mit Funkel, Karte mit 7 Stationen, Material-Weg). Ort und Karte sind erfunden.
2. `node bau.cjs probe` zeigt Standbilder, `node bau.cjs` zeichnet `b0.mp4` bis `b3.mp4` (gezeichnete Szenen: Uhr und Laminiergerät, Füße, Schatzkarte, Tablet, Tasse, Stecker).
3. `python3 ton.py`: Stimme (Tempo 1,1), Funkel im Original, leise Geräusche → `ton.wav`.
4. `b0` bis `b3` aneinander, Ton dazu, `loudnorm=I=-15:TP=-1.5`, H.264, 1080 × 1920, 28,5 s.

Kein KI-Clip, kein Dreh. Echte Clips (Laminiergerät, Füße) können die gezeichneten Szenen 1 und 2 später ersetzen.
