# UNICORN-463: Links gleich nach „Speichern und teilen“

Stand 30.12.2026, Lauf Unicorn 13:13-7372da. Punkt 2 („Auf Papier“) und 3 (Name umbrechen) kamen mit UNICORN-478, hier nur Punkt 1.

- **Vorher:** Nach „Speichern und teilen“ und dem Code stand nur „Gespeichert. Jetzt könnt ihr die Links teilen.“, ohne Links. Die drei Links lagen verteilt in den Schritten „Einladen“, „Tablet“ und „Partytag“.
- **Jetzt:** Ist die Party geschützt gespeichert, steht auf der Party-Seite über „Party sichern“ der Block „Links teilen“ mit „Einladung teilen“ (gefüllt), „Link fürs Tablet teilen“ und „Link für den Vorausgeher teilen“. Direkt nach dem Speichern springt die Seite dorthin, der erste Knopf hat den Fokus (auch nachdem das Anmelde-Fenster zugeht). Teilen selbst braucht weiter einen Tipp: Browser erlauben das Teilen-Blatt nur direkt nach einem Tipp.
- **Knöpfe** rufen dieselben Wege wie die Kacheln in den Schritten (`gastLink`, `linkFuersTablet`, `Party.vorausgeherLink`). Nur `app/party.html` (`teilLinks`, `linksZeigen`).
- **Meldung** nach der Anmeldung ohne gespeicherte Party jetzt „Angemeldet.“ statt „Gespeichert …“.

- **Tests:** keine eigene Testdatei, weil jede neue die Zeitgrenze der Testreihe reißt (`tests/auswahl.test.cjs`, 610 Sek. je Teil). Die Prüfungen hängen an Läufen, die die Anmeldung schon durchspielen: Klickweg A9 Weg 2 in `tests/konto-wege.cjs` (Knöpfe, Fokus, nichts ragt heraus) und `tests/fremde-party.test.cjs`.

**Randfälle:** fremde Party (keine Knöpfe), Speichern über den Teilen-Weg und über „Speichern und teilen“, auch live in der Generalprobe (tests/fremde-party.test.cjs, tests/konto-wege.cjs). Ohne Vorausgeher und Speichern schlägt fehl nur einmal von Hand nachgestellt: zwei Knöpfe; „Nicht gespeichert“ in der Karte und keine Knöpfe
