# UNICORN-447: Kürzerer Weg, Teil 2 (26. Dezember 2026)

Auftrag Felix, nach UNICORN-446 („ja alles umsetzen“). In allen Schatzsuchen gleich. Startseite bis Tourstart: 8 Tipps (vor UNICORN-446: 17), ohne Konto und ohne Warten auf eine Mail.

- **Station 1 jetzt testen:** Knopf unter dem Hauptknopf jeder Landingpage und auf der Abenteuer-Seite, solange es auf dem Gerät keine Party und keine Route gibt. Ziel `spiel.html?thema=…&test=1`: Fassung „Ganz digital“ ohne Plan und Party, kein GPS, keine Kamera, kein Kompass, nichts wird gespeichert (`TEST` in `spiel.html`, `testVorbereiten()` in `tour-laden.js`). Wartet bis 9 s auf die echten Stimmen. Danach Karte mit „Route für eure Straße planen“. Messpunkt `station_getestet` mit `teil` `start`/`ende`.
- **Zweiter Dienst für Adressvorschläge:** Antwortet Photon nicht (Fehler oder 2,5 s Stille), fragt der Worker das Straßenverzeichnis der OpenPLZ API (`strassen()` in `worker/karte.js`). Ohne Koordinaten: Der Planer sucht die gewählte Adresse mit `/adresse`. Fällt beides aus, steht unter dem Feld, was man stattdessen tut.
- **Anmelden freiwillig:** „… aufwecken“ startet immer sofort. Die Zeile „Party gesichert“ in „Startklar“ ist weg, die Antworten auf „Brauche ich ein Konto?“ sind angepasst. Ein Konto braucht nur, wer Einladung oder Links teilt (HPM-2 A4, ADR-12).
- **Startklar:** Was das Tablet selbst prüft, steht oben. Alles andere (Ton, Bildschirm, Nicht stören, Akku auf Geräten ohne Anzeige) steht in einem Block mit einem Knopf „Alles erledigt“.
- **Mail am Tag vor der Party:** eigenes Häkchen (Schritt „Tablet startklar machen“ und „Einstellungen“), nie vorausgewählt, nur mit gesicherter Party. Funktion `erinnerung_vor_party`, täglich 15:07 UTC, Spalten `vortag_*` an `parties`, Migration `20261226061500_unicorn_447_mail_am_vortag.sql`. „Keine Mails mehr“ gilt für beide Party-Mails. Verschobene Party: am neuen Vortag noch einmal. `bereit.html` auf einem Gerät ohne Party bietet „Anmelden und Party holen“ an.
- **„Drinnen“** im Planer geht gleich zur Party; eine geplante Route bleibt für draußen liegen.
- **Kleinigkeiten:** Landingpages zeigen oben „Anmelden“, mit Party auf dem Gerät „Meine Party“. Die Einführung wird nur einmal angeboten, egal ob in „Startklar“ oder im Spiel. Schritt „Tablet startklar machen“ ohne doppelte Punkte.

Tests: `kurzer-weg.test.cjs`, `klickzahl.test.cjs` (höchstens 8), `erinnerung-vor-party.test.cjs`, `karte-worker.test.cjs`.
