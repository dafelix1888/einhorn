# UNICORN-548: Startseite: alles Begonnene im Menü, „Alle Abenteuer“ zur Liste, Papier und Tablet als Beispiele

Stand 30.12.2026, gebaut im Chat mit Felix (Neuling-Durchgang, Funde 9, 11, 17).

- **Menü oben rechts (`start/start.js`):** zeigt alle Begonnenen. Bisher war bei drei Schluss, das vierte fehlte ohne Hinweis. Ab vier rückt das Menü enger zusammen (Klasse `viele`), auf ganz kleinen Bildschirmen lässt es sich rollen.
- **„Alle Abenteuer“** in Kopf- und Fußzeile öffnet die Liste (`/app/#/alle`), wie die Links darunter. Vorher führte es auf den Start der App, dort steht zuerst die eigene Party.
- **Schalter „Beispiel Papier“ und „Beispiel Tablet“:** hieß „Auf Papier“ und „Mit Tablet“ und sah aus wie eine Wahl, die gemerkt wird. Der Satz darüber sagt, wann man wirklich wählt.

**Randfälle:** vier Schatzsuchen und Wichtel zugleich begonnen, 390 × 664 und 1440 × 900, nichts begonnen (tests/startseite.test.cjs)
