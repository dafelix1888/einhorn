# UNICORN-460: Planer, Adressfeld sofort und „drinnen“ per Adresse

Stand 29.12.2026.

- **Punkt 1, 2 und 4** kamen mit UNICORN-478 (PR #626): „Draußen“ vorgewählt, Adressfeld gleich da, „Lieber drinnen“ in derselben Zeile. Es bleiben 8 Tipps, so gewollt (Felix, 27.12.).
- **Punkt 3, neu:** `planer.html?thema=<x>&ort=drinnen` wählt „Drinnen“ vor, der Knopf heißt dann „Weiter zur Party“. Für die Regen-Seite von Marketer (MAR-190). `&ort=draussen` geht auch und behält „Hinweise am Weg“.
- **Wo:** `app/planer.js`, gleich nach der Vorwahl „Draußen“ (Suche: `UNICORN-460`).
- **Vorrang:** Die Adresse gewinnt gegen die letzte Wahl auf dem Gerät. Eine angelegte Party gibt die Spielart vor, dann zählt `?ort` nicht. Mit `?ziel=wege` bleibt es draußen (Wegkarten gibt es nur draußen).
- **Randfälle:** letzte Wahl draußen, Party liegt vor, `?ziel=wege`, Unsinn in `?ort`, alle vier Schatzsuchen (tests/planer-ort.test.cjs)
