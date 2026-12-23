# UNICORN-402: Dino-Trailer mit Professorin Knochenfeld (Lisa)

23. Dezember 2026, Läufe 22:37-01c2bf (Aufnahme) und 23:26-08e629 (Video)

- Drehbuch `stimmen/trailer/dino.json` nach HPM-16 (Fassung 2), Aufnahme `stimmen/trailer/dino.mp3`: eine Aufnahme mit Lisa (`p2Wol3C7j3rHbfOrbL18`), `eleven_v4`, 385 Punkte, 43,2 s. Kürzere Pausen (0,2 / 0,25 / Schluss 1,5 s), damit der Trailer unter 45 s bleibt.
- Tafel 2 zeigt Spuren, Farnblatt, Dino-Ei und Pieps (`"bilder"` im Drehbuch, UNICORN-405).
- `node stimmen/trailer.cjs dino`: 44,65 s → `app/themen/dino/trailer.mp4`, `.jpg`, `.json`; Katalog-Zeilen in `app/themen/index.json` (`trailerSek` 45).
- Tafel-Schicht „vorn“ war bei allen Schatzsuchen außer dem Einhorn nicht durchsichtig (`app/basis.css` färbt `html[data-thema=…]`) und hat Titel, Figur, Bilder und Spielaufnahme verdeckt. Gleichzeitig in UNICORN-401 behoben; dieses Ticket bringt dazu einen Browser-Test in `tests/trailer.test.cjs` (je Thema mit Drehbuch: Hintergrund von html und body auf „vorn“ ist durchsichtig).
- `node stimmen/erzeugen.mjs --neu`: 0 Sätze neu.
