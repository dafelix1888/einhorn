# UNICORN-458: Angemeldet auf dem zweiten Gerät (27. Dezember 2026)

Auftrag Felix im Chat (Prüfung der Wege angemeldet und abgemeldet, danach „ja alles umsetzen“). Gebaut im Chat mit Felix (Lauf felix-chat-2712), im selben Pull Request wie UNICORN-457.

- **Party kommt von selbst:** `Konto.nachholen()` in `konto.js` holt einmal je Sitzung die Partys aus dem Konto, wenn jemand angemeldet ist (`sessionStorage` `sj.nachgeholt`). Aufgerufen von der Übersicht (`app/index.html`, alle Adressen `#/…`) und von „Einstellungen“. Kommt etwas, meldet das Ereignis `konto` mit `art: 'geholt'`, die Seite zeichnet neu, auch die Seite eines Abenteuers (außer dort läuft ein Trailer oder eine Hörprobe). Vorher lief `holen()` nur beim Anmelden, auf `party.html`, `bereit.html` und über den Mail-Link: Wer am Handy plante und am Rechner schon angemeldet war, sah dort „Noch nichts“.
- **Kein „Anmelden“ für Angemeldete:** `waehlen()` in `party.html` zeigt Angemeldeten ohne Party einen ruhigen Satz und den Hauptknopf „Party planen“. Vorher: „Meldet euch an …“, darunter in Warnfarbe „Unter dieser E-Mail-Adresse ist noch keine Party gespeichert“ und „Anmelden und Party holen“.
- Abgemeldet geht keine Anfrage an den Server. Ohne Netz versucht es die nächste geöffnete Seite noch einmal.

Offen bei Marketer: Der Konto-Kreis führt auf der Startseite zur Übersicht und auf den Landingpages zur Party-Seite, in der App zu „Einstellungen“ (ein Ziel überall, MAR-Ticket).

Tests: neu `zweites-geraet.test.cjs` (auf dem alten Stand 13 Fehler, jetzt grün).
