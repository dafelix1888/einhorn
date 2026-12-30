# UNICORN-539: Konto selbst löschen

Stand 30.12.2026, gebaut im Chat mit Felix (Folge aus UNICORN-520). Vorher ging das nur per Mail an uns.

- **Weg:** „Einstellungen“ → „Konto“ → „Konto löschen“, nur angemeldet zu sehen. Die Rückfrage nennt Adresse, Partys und was auf dem Gerät bleibt. Der rote Knopf geht erst mit dem Häkchen „Ja, unser Konto soll weg.“
- **Server:** Function `supabase/functions/konto` (Regeln in `konto-kern.js`). Sie löscht nur das Konto, dem die mitgeschickte Anmeldung gehört, nie eine Kennung aus der Anfrage. Partys, Links, Antworten, Rückmeldungen, Namens-Sätze, Aufbau, Wichtel-Plan und Mail-Liste hängen in der Datenbank am Konto und gehen mit. Zweimal tippen oder schon auf einem anderen Gerät gelöscht: „schon gelöscht“, kein Fehler.
- **Belege für Käufe bleiben** 10 Jahre (§ 147 AO), ohne Verbindung zum Konto: `kaeufe.owner` wird leer statt die Zeile mitzulöschen (Migration `unicorn_539`). Bisher gibt es keine Käufe. Mit bezahltem Kauf sagt die Rückfrage, dass der Download danach weg ist.
- **Auf diesem Gerät** verschwindet, was im Konto lag, auch die gemerkte Adresse und eine beiseitegelegte eigene Party (`sj.eigen`, PBIM-24). Entwürfe, Partys ohne Konto, fremde Partys und das Aussehen bleiben.
- **Andere Geräte** behalten ihre Kopie, bis man sie dort löscht; der Satz danach sagt es. Sie von selbst zu löschen wäre falsch: Eine abgelaufene Anmeldung sieht dort genauso aus.
- **Nebenbei:** „Alles von diesem Gerät löschen“ nennt jetzt auch eine beiseitegelegte eigene Party.
- **Regel für neue Tabellen:** Daten eines Kontos immer mit `references auth.users(id) on delete cascade`. `tests/konto-loeschen.test.cjs` prüft jede Tabelle mit Spalte `owner` in einem frischen Postgres.
- **Nicht dabei:** ruhende Konten nach 24 Monaten löschen (Vorschlag aus LEG-4 Nr. 7).
- **Testzeit:** `konto.test.cjs` wartet auf Ergebnisse statt auf feste Zeiten, 30 statt 42 Sekunden, dieselben 73 Prüfungen.
- **Randfälle:** ohne, mit falscher und mit abgelaufener Anmeldung, zweiter Tipp, kein Netz, Server gestört, Antwort ohne „ok“, fremde Party auf dem Gerät, Entwurf, im anderen Tab an- und abgemeldet, altes Gerät schreibt nach dem Löschen, 390 × 664 (`tests/konto-loeschen.test.cjs`)
