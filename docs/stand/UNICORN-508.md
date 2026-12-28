# UNICORN-508: Randfälle rund ums Datum der Party

Stand 28.12.2026, gebaut im Chat mit Felix (nach UNICORN-505: „überlege dir noch weitere Negativ-Fälle“). Alle Fälle stehen in `tests/party-datum.test.cjs`.

- **Vergangener Tag:** Der Kalender sperrt ihn (`min`), eintippen ging trotzdem, und die neue Party stand sofort unter „Nach der Party“. `felderFehler()` in `app/party.html` lehnt ihn jetzt ab, auch „heute“ mit vergangener Uhrzeit und ein Jahr wie 0026. Geprüft wird nur ein neuer Tag (`neuerTag`): Den Namen an einer gefeierten Party ändern geht weiter.
- **„Neues Datum wählen“:** Das Feld ist leer. Nach der Feier sind Einladung, Tablet und Partytag wieder offen; Material, Route und Gebasteltes bleiben abgehakt. `party.antwortenAb` merkt den Zeitpunkt, `Konto.gaeste` zählt ältere Antworten nicht mehr mit (gelöscht wird nichts). Wer eine laufende Party verschiebt, behält alle Haken.
- **Wann vorbei:** `Stand.party` in `app/weitermachen.js` ist weiter die eine Quelle. Neu: Die zwei Stunden zählen ab „Tour startet“, wenn das später ist. `tourEnde` zählt ab dem Partytag, vom Vortag nur bis zum Partytag, früher gar nicht.
- **Kaputte Daten:** Ohne lesbares Datum fragt die Party-Seite danach, statt „Die Party lässt sich gerade nicht öffnen“. Eine fremde Party öffnet auch über `#einladung` nie zum Bearbeiten.
- **Zwei Tabs, alte Seite:** `storage` übernimmt Änderungen aus dem anderen Tab (nicht, während jemand tippt; `server` und `geaendert` zählen nicht). Beim Zurückkommen auf eine Seite, die über Nacht offen lag, wird neu gezeichnet.
- **Einladung (`app/einladung.html`):** Die Antwort merkt sich den Tag (`tag`). Bei neuem Termin fragt sie noch einmal, nach dem Tag gibt es keine Knöpfe mehr. Antworten von vor diesem Stand haben keinen Tag und bleiben stehen.
- **Offen:** Die Mail am Morgen nach der Party kommt nach einem neuen Datum kein zweites Mal ([UNICORN-509](https://fepu.atlassian.net/browse/UNICORN-509), Datenbank).
