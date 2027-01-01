# UNICORN-572: Ortsansagen aus

Felix, 1.1.2027, Antwort A: Die Ortsansagen („Die Planke wartet an der …“) wurden je neuer Route beim Stimmen-Dienst erzeugt (rund 200 Zeichen Guthaben), aber im Spiel nie gesprochen. Jetzt fragt das Spiel sie nicht mehr an.

- `app/config.json`: `liveUrl` ausgetragen. Wieder an: die Zeile zurück, dann müsste aber auch das Sprechen gebaut werden (siehe Ticket, Punkt 2 und 4).
- `app/tour-laden.js`: Ein Plan oder geteilter Link kann `liveUrl` nicht mehr setzen (vorher ging das, auch mit fremder Adresse).
- `app/spiel.html`: `liveVorbereiten` liest nur noch `TPLAN.liveUrl`, nicht mehr `tour.json` → `stimmen.live.url` (stand nirgends).
- Namens-Sätze unverändert (kommen über `Konto.namenHolen`). Schon erzeugte Ansagen auf Geräten bleiben liegen und stören nicht.
- Der Worker `schnitzeljagd-stimmen` läuft weiter, bekommt aus dem Spiel aber keine Anfragen mehr.

Test: `tests/aufgabe-einmal.test.cjs`, Punkt 6 (ohne Browser, weil die Testreihe je Teil bei 610 Sekunden voll ist, `tests/auswahl.test.cjs`). Im Browser einmal nachgestellt, mit Attrappe statt Stimmen-Dienst: vorher 6 (Piraten, ohne Party) bzw. 7 (Einhorn, mit Party) Anfragen, danach 0.

**Randfälle:** alter Plan und geteilter Link mit `liveUrl` (Frage 5), alle Abenteuer ohne eigene Adresse (Frage 12), mit und ohne Party im Browser nachgestellt; Prüfung auf dem alten Stand rot (`tests/aufgabe-einmal.test.cjs`)
