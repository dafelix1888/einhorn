# UNICORN-449 und LEG-17: Trailer Fassung A, Quellenangaben der Karten (26. Dezember 2026)

- **Trailer (UNICORN-449, aus MAR-181):** Der Knopf „Trailer ansehen“ auf `app/landing.html` und `einhorn/index.html` spielt `themen/einhorn/trailer-3a.mp4` (Fassung A, 72 Sekunden), das `aria-label` nennt „72 Sekunden“. Übernommen ist nur der Knopf: Die Vorlagen im Repo Marketer sind beim übrigen Text älter als die App (Material-Texte mit Preis je Kind, „Station 1 jetzt testen“ aus UNICORN-447). Die alte `trailer.mp4` bleibt liegen, bis Marketer beide Seiten live geprüft hat.
- **Datenschutz (LEG-17):** Abschnitt 3 „Kartendienste“ sagt jetzt genau, was direkt geladen wird: die OpenStreetMap-Kacheln für die Karte auf dem Bildschirm (mit IP-Adresse); die Kartenpakete für die Schatzkarte holt nur unser Kartendienst (`umgebung.js` fragt `/kachel/…` beim Worker).
- **Quellenangabe auf der Schatzkarte (LEG-17):** „Kartendaten © OpenStreetMap-Mitwirkende, ODbL, openstreetmap.org/copyright · © OpenMapTiles · OpenFreeMap“ in `schatzkarte-kern.js` (Schatzkarte und Wegkarte).
- **Impressum (LEG-17):** Kartendaten mit ODbL-Hinweis, OpenMapTiles und OpenFreeMap mit Links.

Tests: `landing.test.cjs`, `trailer.test.cjs`, `schatzkarte.test.cjs`, `wegkarten-druck.test.cjs`.
