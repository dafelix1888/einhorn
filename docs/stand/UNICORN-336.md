# UNICORN-336: Detektiv, Schluss vor dem Freischalten (Teil 4 von UNICORN-325)

28. Dezember 2026, Lauf 17:13-252d7d

- **Gemalte Abendlandschaft** `app/themen/detektiv/landschaft.webp` (Gasse mit Laternen und Bäckerei, ohne Schrift), in `tour.json` `landschaft` mit `x: 58%`. Himmel des Themas in `app/spiel.html` (`--himmel-a/-b/-c`) jetzt Nachtblau wie im Bild statt Braun. Die Datei ist in `THEMA_BILDER.DATEIEN` und wird mit „Ohne Internet“ geladen.
- **Schloss an Station 5 „digital“ gemalt:** `bilder/schloss-zu.webp` und `bilder/schloss-auf.webp`, darüber klein das gemalte `code`. Die drei Punkte für die Tipps bleiben gezeichnet. Unbenutzte Zeichen-Helfer `hand` und `ganz` sind weg.
- Erzeugt mit ElevenLabs, Modell `gemini-3.1-flash-image`, Ablauf `tvrGhpC6GHGR9PhUexki`: zwei Bilder neu, zwei als Änderung (Schrift und Rand weg, Schloss offen). Verbrauch 2.030 Punkte.
- Test: `tests/detektiv.test.cjs` prüft Landschaft und gemaltes Schloss.
- **Noch offen bis zum Freischalten:** Landingpage und Hörprobe von Marketer (MAR-200), Test durch Felix, dann `index.json` auf frei, Eintrag in `tests/abenteuer-regeln.test.cjs` (ABENTEUER) und in der Generalprobe.
