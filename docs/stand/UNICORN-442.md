# UNICORN-442: Wegkarten passen ganz aufs Blatt

- Fund Felix (iPhone, Edge): Die Wegkarte war genau 297 mm hoch. Lässt der Browser beim Drucken einen eigenen Rand, schiebt WebKit den unteren Rahmen auf eine zweite, fast leere Seite; Chrome schneidet ihn ab.
- `app/papier-kern.js` `wegkarten()`: Blätter der Wegkarten tragen die Klasse `wk` (A4 „Eine je Blatt“ und A5 „Zwei je Blatt“, dort `quer wk`).
- `app/papier.html`, Druck: `.pp-blatt.wk` füllt die bedruckbare Fläche (`width:100%`, `aspect-ratio:210/297`, `max-height:100vh`) und wird mit Rand kleiner statt abgeschnitten. Das Querformat dreht sich über Container-Einheiten (`container-type:size`, `100cqh`/`100cqw`) mit.
- Andere Blätter (Stationskarten, Schatzkarte) unverändert.
- Test: `tests/wegkarten-druck.test.cjs` (PDF mit Rand 0 und erzwungenem Rand 10 mm, Seitenzahl gleich Blätter, jedes Blatt in der bedruckbaren Fläche).
