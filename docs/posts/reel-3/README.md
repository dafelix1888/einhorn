# Reel 3 „Nichts basteln“ (UNICORN-396, neu UNICORN-483)

Seit UNICORN-483 wirbt das Reel für die Schatzkarte: Statt von Hand zu malen, zeichnet der Planer die Karte aus der eigenen Straße. Nur gemalte Figuren (Funkel aus der App).

Stimme: Emilia (`ghgFyr7gmpr57xyTgX9q`), `eleven_v4`, eine Aufnahme (`stimme.mp3`, 244 Punkte, 28.12.2026). Aufnahme-Text mit Regie-Marken (Text freigegeben von Felix, 27.12.):

> [dryly] Dreiundzwanzig Uhr. Ihr malt Schatzkarten von Hand. [firmly] Hört auf. [pause] [cheerfully] Die Karte zeichnet unser Planer, aus eurer eigenen Straße. [pause] Bei uns erzählt Funkel die Geschichte. [mysteriously] Ein Einhorn, direkt aus dem Tablet. [pause] [friendly, calm] Sieben Stationen, etwa fünfzig Minuten. Material? Null Euro, wenn ihr wollt. [warmly] Und ihr trinkt euren Kaffee mal warm. [pause] [cheerfully] Schickt das weiter an alle, die um dreiundzwanzig Uhr basteln.

Nach „Geschichte“ (11,56 s in der Aufnahme) spricht Funkel 2,6 s im Original: „Hallo, ich bin Funkel, das Einhorn!“ aus `stimmen/trailer/einhorn.mp3` (0,05 bis 2,66 s). Die Zeiten der Wörter kamen von ElevenLabs mit der Aufnahme; sie stehen als `v(…)` in `reel.html` und `ton.py`.

Szenen: Uhr 23:00 und ein Stift, der eine Karte malt („23 Uhr. Noch am Malen?“) · gedruckte Schatzkarte und Wegkarten aus `docs/muster/karten/` („Die Karte zeichnet der Planer“) · Spiegel mit Funkel · Tablet in Kinderhänden · Planer-Karte mit 7 Stationen · Material-Wege „Mit Tablet“ (Einhorn-Seite) · Kaffee · der Stift wird weggelegt · Uhr 23:00 mit schatzweg.de.

Alles in einen leeren Ordner kopieren, dazu `app/schrift/baloo2.woff`, `stimmen/trailer/einhorn.mp3` als `funkel-trailer.mp3` und einen Ordner `bild/` mit `docs/muster/karten/einhorn-karte.webp` und `einhorn-wegkarten-1-2.webp`. Im Repo `python3 -m http.server 8765` starten, dann:

1. `node nimm.cjs <Ordner>`: nimmt die Bildschirme der echten App auf (Spiegel mit Funkel, Karte mit 7 Stationen, Material-Wege). Ort und Karte sind erfunden (`../reel-1-4/stadt.cjs`).
2. Im Ordner `node bau.cjs probe` zeigt Standbilder, `node bau.cjs` zeichnet `b0.mp4` bis `b3.mp4`.
3. `python3 ton.py`: Stimme (Tempo 1,1), Funkel im Original, leise Geräusche → `ton.wav`.
4. `b0` bis `b3` aneinander, Ton dazu, `loudnorm=I=-15:TP=-1.5`, H.264 (CRF 25), 1080 × 1920, 27,5 s. Titelbild: Bild bei 11,8 s (Funkel im Spiegel).
