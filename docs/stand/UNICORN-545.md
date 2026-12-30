# UNICORN-545: Mehrere Entwürfe unterscheiden

Stand 30.12.2026, gebaut nach dem Neuling-Durchgang mit Felix. Ändert Wörter aus UNICORN-432, UNICORN-495 und UNICORN-530.

- **Ein Wort je Stand:** `Stand.route(plan, id)` (`app/weitermachen.js`) rechnet Text, nächste Stelle, Ziel, Straße und Länge einer Route ohne Party. Menü der Startseite, Start, „Meine Abenteuer“ und „Alle Abenteuer“ zeigen denselben Text: „Route geplant · als Nächstes: Ausdrucken“, drinnen „Drinnen · als Nächstes: …“. „Schnellstart, 881 m“ und „Entwurf, 881 m“ gibt es nicht mehr. Beim Löschen heißen sie weiter „Schnellstart“ und „Entwurf“.
- **Woran man sie erkennt:** Darunter stehen auf jeder Karte Straße und Länge („Musterweg 1, 412 m bis zum Ziel“, `woHtml` in `app/ueb-karte.js`), immer ohne Ort. Eine lange Straße endet mit „…“, die Länge bleibt ganz. Ohne Adresse („Mein Standort“, alter Plan) nur die Länge.
- **Ein Knopf je Ziel:** Ist „Papier oder Tablet“ noch offen, fehlt „Ausdrucken“ auf der Karte: Gedruckt wird erst nach dieser Frage. „Party öffnen“ und „Plan und Material ansehen“ fehlen, wenn der Hauptknopf schon dorthin führt.
- **Sichern:** Ins Konto kommen nur Partys (mit ihrer Route) und Wichtel. Das sagen jetzt der Hinweis „Nur auf diesem Gerät“ und das Anmelde-Fenster. Liegt nur eine Route ohne Party da, gibt es keinen Knopf, sondern den Weg: mit einer Party ins Konto, am Handy „Link schicken“ zum Drucken am Rechner. Bei nur einer fremden Party steht kein Hinweis mehr da.
- **Mehrere Partys:** Das Anmelde-Fenster sicherte nur die erste. „Anmelden und sichern“ schickt jetzt alle eigenen Partys ins Konto (`allesSichern` in `app/index.html`).
- **Wichtel:** Begonnen ist er erst, wenn die Eltern etwas wählen oder weitertippen. Vorher schreibt `wichtel.html` nichts aufs Gerät. Danach steht `begonnen:1` in `sj.wichtel`. Eine Stelle entscheidet: `Stand.wichtelBegonnen`.
- **Alter Stand:** Schritt 1 mit unveränderter Vorauswahl (alle Geschichten, „Gemischt“, 1. bis 22. Dezember) galt bisher als begonnen und zählt nicht mehr. Jede echte Wahl und jeder spätere Schritt zählt weiter. Ändern sich die Tage in `material.json` („standard“), auch `vorauswahl` in `weitermachen.js` ändern.
- **Falle:** Die Adresse ist Text aus einem Eingabefeld. Wer `strasse` aus `Stand.route` zeigt, muss sie maskieren (`esc`).
- **Falle:** Landingpages und Marketer lesen den Text aus `Weitermachen.liste()` („als Nächstes: Ausdrucken“). Straße und Länge stehen darum nicht im Text.
- **Bewusst nicht gebaut:** Routen ohne Party im Konto (Datenbank). Eine Party heißt im Menü der Startseite weiter „Party geplant“, auf den Karten „Schritt n von m“: Die Startseite kennt die Schritte nicht.

**Randfälle:** Adresse mit HTML, sehr lange Straße, ohne Adresse, Ort oder Name vor der Straße, kaputte Adresse, drinnen, vier Begonnene zugleich, 390 × 664, nur Route, nur fremde Party, zwei Partys, Wichtel nur geöffnet, neu geladen, einen Schritt zurück, Stand von früher (tests/neuling.test.cjs, tests/meine-abenteuer.test.cjs)
