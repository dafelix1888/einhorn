# UNICORN-552: Packliste: Freiwilliges zählt nicht mehr als nötig

Stand 31.12.2026, gebaut im Chat mit Felix (dritter Neuling-Durchgang).

- **Vorher:** Sobald ein Material-Weg gewählt war (jede neue Party: „Gemischt“), standen „Powerbank fürs Tablet“, beim Einhorn der „Regenbogen-Snack“ und bei „Ganz digital“ „Wer mag: ein Schatz von zu Hause“ ohne „Extra“ in der Packliste und zählten bei „n von m nötigen gepackt“ mit. Ohne Powerbank blieb „Taschen packen“ offen.
- **Ursache:** Die Listen der Material-Wege nennen bei „Mitnehmen“ kein `ding`, und `materialListenWahl` leert `vorbereitung.extras`. `vorbereitungsListe` erkannte darum kein Extra mehr.
- **Jetzt (`frei` in `vorbereitungsListe`, `app/party.js`):** Gefragt wird die Grundfassung (`tour.__grund.vorbereitung.extras`): Was dort ein Extra ist, bleibt in jedem Weg ein Extra. Zeilen, die mit „Wer mag“ beginnen, sind immer freiwillig (`WER_MAG`). Steht ein `ding` da und ist es nötig, bleibt die Zeile nötig. An `tour.json` ändert sich nichts.
- **„Wasser und Becher“** (Einhorn drinnen) fällt wie „Wasser, Becher, Decke“ aus der Liste (`NEBENBEI`): Was jeder im Haus hat, ist seit UNICORN-478 keine Zeile zum Abhaken. Diese Schreibweise war dort durchgerutscht.
- **Spiel und Party-Seite zählen gleich:** `app/tour-laden.js` schrieb in Zeilen ohne `ding` den Text „undefined“. Damit zählte das Spiel unter „Einrichten“ 19 nötige Dinge, die Party-Seite 17. Der Text wird nicht mehr geschrieben, und `frei` kommt auch mit ihm zurecht.
- **Haken bleiben:** Die Schlüssel der Zeilen sind dieselben. Wer vorher alles abgehakt hatte, ist weiter fertig.

**Randfälle:** alle vier Schatzsuchen, alle Material-Wege und ohne Wahl, draußen und drinnen; alte Haken; Liste, wie das Spiel sie nach dem Laden sieht; Einhorn „Ganz digital“ mit genau einem nötigen Ding (tests/neuling.test.cjs)
