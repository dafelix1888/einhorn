# UNICORN-567: Party drinnen: Der Vorausgeher „geht“ nicht mehr „los“

Stand 31.12.2026, gebaut im Chat mit Felix.

- **Vorher:** Der Plan für den Partytag sagte auch drinnen: „20 Minuten vor dem Tourstart geht der Vorausgeher los und baut unterwegs auf. Der Vorsprung reicht, weil ihr an jeder Station spielt.“ In einer Wohnung geht niemand los, und einen Vorsprung gibt es nicht.
- **Jetzt (`aufgaben` in `app/party.js`):** „20 Minuten vor dem Tourstart, um 15:00 Uhr, geht der Vorausgeher mit der Tasche durch die Räume und baut die Stationen 2 bis 7 auf. Türen zu, damit kein Kind vorher hineinschaut.“ Welche Stationen, kommt aus `aufbau` wie in der Zeile darunter. So steht es auch auf der Seite für den Vorausgeher.
- **Uhrzeit in der Liste:** „Vorausgeher startet“ bleibt 20 Minuten vor dem Tourstart. Das ist drinnen richtig: Er baut auf, während die Gäste ankommen. Der Satz darüber nennt jetzt dieselbe Uhrzeit.
- **Unverändert:** draußen, ohne Vorausgeher, „Ganz digital“ und „Auf Papier“ (dort gibt es keinen Vorausgeher).

**Randfälle:** alle vier Schatzsuchen drinnen und draußen, ohne Vorausgeher (tests/neuling-drei.test.cjs)
