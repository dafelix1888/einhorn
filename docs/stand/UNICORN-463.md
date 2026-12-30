# UNICORN-463: Links gleich nach „Speichern und teilen“

Stand 30.12.2026, Lauf Unicorn 13:13-7372da. Punkt 2 („Auf Papier“) und 3 (Name umbrechen) kamen mit UNICORN-478, hier nur Punkt 1.

- **Vorher:** Nach „Speichern und teilen“ und dem Code stand nur „Gespeichert. Jetzt könnt ihr die Links teilen.“, ohne Links. Die drei Links lagen verteilt in den Schritten „Einladen“, „Tablet“ und „Partytag“.
- **Jetzt:** Ist die Party geschützt gespeichert, steht auf der Party-Seite über „Party sichern“ der Block „Links teilen“ mit „Einladung teilen“ (gefüllt), „Link fürs Tablet teilen“ und „Link für den Vorausgeher teilen“. Direkt nach dem Speichern springt die Seite dorthin, der erste Knopf hat den Fokus (auch nachdem das Anmelde-Fenster zugeht). Teilen selbst braucht weiter einen Tipp: Browser erlauben das Teilen-Blatt nur direkt nach einem Tipp.
- **Knöpfe** rufen dieselben Wege wie die Kacheln in den Schritten (`gastLink`, `linkFuersTablet`, `Party.vorausgeherLink`). Nur `app/party.html` (`teilLinks`, `linksZeigen`).
- **Meldung** nach der Anmeldung ohne gespeicherte Party jetzt „Angemeldet.“ statt „Gespeichert …“.

**Randfälle:** ohne Vorausgeher nur zwei Knöpfe, Speichern schlägt fehl (keine Knöpfe, „Nicht gespeichert“ in der Karte), fremde Party (keine Knöpfe), Neuladen (Knöpfe bleiben), 390 × 664 nichts ragt heraus (tests/teilen-nach-speichern.test.cjs)
