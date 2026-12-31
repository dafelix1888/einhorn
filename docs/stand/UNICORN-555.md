# UNICORN-555: Party auf Papier mit Plan B: drinnen gelten andere Blätter

Stand 31.12.2026, gebaut im Chat mit Felix.

- **Vorher:** Eine Party „Auf Papier“ mit Plan B druckte nur die Blätter für draußen. Am Partytag hieß es „Regen? Ein Tipp, und das Spiel läuft drinnen.“ Auf Papier gibt es kein Spiel, und drinnen sind das Blatt für Erwachsene, die Schatzkarte und alle Stationskarten anders, die Wegkarten entfallen.
- **Schritt „Alles ausdrucken“ (`planbBlaetter` in `app/party.html`):** Bei Papier, draußen und Plan B steht ein Kasten „Plan B bei Regen“: welche Blätter drinnen anders sind, mit Link `papier.html?thema=…&ort=drinnen`.
- **Partytag:** Die Karte sagt auf Papier „Regen? Dann spielt ihr drinnen, mit den Blättern für drinnen.“ Nach „Drinnen spielen“ steht derselbe Kasten mit dem Link direkt dabei, die Meldung heißt „Ihr spielt jetzt drinnen. Dafür gelten die Blätter für drinnen.“
- **Druckseite folgt der Party (`app/papier.html`):** Reihenfolge für den Ort: Adresse (`?ort=`), dann die Party, dann das, was sich das Gerät gemerkt hat, dann die Route. Vorher gewann das Gemerkte: Wer einmal „Schwarz-Weiß“ gewählt hatte, bekam nach „Drinnen spielen“ weiter die Blätter für draußen.
- **Unverändert:** Mit Tablet „Ein Tipp, und das Spiel läuft drinnen.“ Ohne Plan B steht nichts von Blättern für drinnen da.

**Randfälle:** Party auf Papier mit und ohne Plan B, Party mit Tablet, gemerkter Ort auf dem Gerät gegen den Ort der Party, Ort in der Adresse (tests/neuling-drei.test.cjs)
