# UNICORN-531: Planer: Länge und Dauer eindeutig

Stand 29.12.2026, gebaut im Chat mit Felix, zusammen mit UNICORN-529.

- **Länge:** Die eingestellte Zahl ist der Weg bis zum Ziel. Das steht jetzt überall dabei („500 m bis zum Ziel“), beim Rundkurs „ganze Runde“. Das gilt auch für „Route gespeichert“ beim Anlegen, den Schritt Generalprobe und die Meldungen beim Verschieben. Im Kopf der Karte steht der Heimweg mit Minuten ohne Ausklappen (`#k-heimweg`).
- **Rat zur Länge (`laengenRat`):** rechnet aus Alter und Voreinstellung der Schatzsuche. Vorher stand „Kleine Kinder schaffen gut 500 m“ neben voreingestellten 800 m.
- **Verschieben:** ein Satz, „gedrückt halten und ziehen“.
- **Legende:** „Durchgezogen: Hinweg, gepunktet: Heimweg“. „Lila“ stimmte nur beim Einhorn.
- **Straßennamen (`praeposition` in `app/planer-kern.js`):** Namen mit eigenem Verhältniswort bleiben ganz („Bei der Alten Mühle“), Eigenschaftswörter werden gebeugt („am Alten Markt“, „an der Langen Reihe“). Die Liste ist fest, damit „Hamburger Straße“ bleibt. Schon gespeicherte Routen behalten ihren Namen, bis sie neu geplant werden.

**Randfälle:** Rundkurs, Luftlinie im Kopf, Stadtnamen auf „-er“, Namen mit Verhältniswort (tests/neuling.test.cjs, tests/sheet-strecke.test.cjs)
