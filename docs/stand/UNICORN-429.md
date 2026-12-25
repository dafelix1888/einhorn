# UNICORN-429: Menü links, „Meine Abenteuer“, am Handy die Leiste unten

Felix, 25.12.: „links das menü beißt sich irgendwie mit der mitte“. Jede Spalte hat jetzt eine Aufgabe, eine offene Tour steht auf keinem Bildschirm zweimal.

| Was | Wo |
|---|---|
| Menü links: „Start“ (`#/`), „Alle Abenteuer“ (`#/alle`), „Meine Abenteuer“ (`#/meine`), unten „Einstellungen“ und Impressum, Datenschutz. Die Liste links mit ihren Filtern ist weg. | `app/index.html` (`nav.menue`, statisch), Stil und aktiver Punkt in `app/ueb-menue.js` |
| Am Handy dieselben vier Punkte als Leiste unten (je mindestens 44 px), die Seite endet über der Leiste | `app/ueb-menue.js` (`menue-2`) |
| Eine Kopfzeile: Schatzweg, Suche, „Alle Abenteuer“, Konto. Die zweite Zeile mit Haus und Suche ist weg. Am Handy steht die Suche oben auf „Alle Abenteuer“. Tippen in der Suche öffnet „Alle Abenteuer“. | `app/index.html`, `app/ueb-menue.js` (`alleZeigen`, `alleKacheln`) |
| Seite „Meine Abenteuer“: Läuft, Entwürfe, Gemerkt, Geschafft; leere Abschnitte fehlen, ohne alles ein Satz. „Läuft“ nimmt die Karten von „Weitermachen“ (Stand aus `Party.stand` und `WichtelKern.stand`, G1). | neu `app/ueb-meine.js` |
| Rechte Spalte („Eure nächste Party“) nur noch auf der Seite des Abenteuers und der Figurenseite; auf Start, Alle und Meine steht die Tour nur in der Mitte | `app/index.html` (`.raster.ohne-jetzt`) |
| „Einstellungen“ öffnet bis es die Seite gibt „Mein Bereich“ (`Kopf.oeffnen`) | `app/index.html` (Klick-Weiche) |

Abweichung vom Entwurf: Die Kopfzeile behält „Alle Abenteuer“ (HPM-2 A5 verlangt es auf jeder Eltern-Seite, `tests/kopf.test.cjs`). Er führt in der Übersicht auf `#/alle`.

Offen für UNICORN-430 (Startseite): Die Kacheln unter „Alle Abenteuer“ auf der Startseite zeigen bei einer begonnenen Tour noch einmal die Stand-Zeile.

Tests: `tests/menue.test.cjs` (neu), angepasst `tests/abmelden.test.cjs`, `tests/zustand.test.cjs`, `tests/stand.test.cjs` (rechte Spalte wird weiter gefüllt, ist auf Start nur ausgeblendet).
