# Karussell 1 neu bauen (UNICORN-395)

„So funktioniert die Schatzsuche in eurer Straße“, 8 Bilder 1080 × 1350 für Instagram. Texte unverändert aus dem Dokument von Marketer (MAR-151, Tab „Posts Woche 1 und 2“). Fertige Bilder: `app/themen/einhorn/posts/karussell-1/bild-1.jpg` bis `bild-8.jpg`.

1. Im Repo `python3 -m http.server 8765` starten.
2. `node nimm.cjs`: nimmt die Bildschirme der echten App für Bild 3 bis 6 auf (Ordner `bild/`, wird nicht eingecheckt). Ort, Karte und Adresse sind erfunden (`../reel-1-4/stadt.cjs`), Beispiel „Emma“, „Sonnenweg 5, 12345 Musterort“.
3. `node bau.cjs`: zeichnet die 8 Bilder aus `karussell.html` (Aufruf mit `?n=1` bis `?n=8`).

Wichtiges liegt in der Mitte (links und rechts je 110 px Rand), damit die Bilder auch in einem Reel passen.
