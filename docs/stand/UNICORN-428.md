# UNICORN-428: Übersicht in fünf Bausteine geteilt

Nichts Sichtbares geändert. Bilder vorher und nachher (390 × 664, 1440 × 900, mit und ohne Party, Start, Seite des Abenteuers, Figurenseite) sind gleich.

| Datei | Inhalt |
|---|---|
| `app/ueb-menue.js` | Zeile mit Suche, linke Spalte (`bibZeichnen`) |
| `app/ueb-start.js` | Startseite am Rechner und am Handy (`startZeigen`, `handyHtml`, Saison, „Geschafft“, Feedback-Karte) |
| `app/ueb-karte.js` | Weitermachen-Karten (`wmSchatzsuche`, `wmWichtel`), Produkt-Karte, Fahrplan |
| `app/ueb-kachel.js` | Kachel und Raster (`kachel`, `passt`) |
| `app/ueb-spalte.js` | rechte Spalte (`jetztHtml`) |

So hängt es zusammen:
- Jede Datei trägt ihre Stile selbst. Sie füllt die leeren `<style data-teil="…">` im Kopf von `app/index.html`; die Plätze stehen in der alten Reihenfolge, damit die Kaskade gleich bleibt. Neue Stile eines Bausteins in seinen eigenen Block schreiben.
- Code: Jede Datei legt eine Fabrik in `window.UebTeile`. `app/index.html` ruft sie vor `katalogLaden()` mit `U` auf: Helfer (`esc`, `party`, `standVon` …) und Zustand als Lesezugriff (`U.THEMEN`, `U.TOUR`, `U.SAISON`, `U.suche`, `U.filter`, `U.bibFilter`). Reihenfolge: kachel, karte, spalte, menue, start (start nutzt die anderen).
- In `app/index.html` bleiben Rahmen, Laden, Adressen (`#/…`), Klick-Weiche, Suche-Eingabe, Seite des Abenteuers, Figurenseite, Trailer.
- `app/sw.js`: die fünf Dateien in `DATEIEN`.
