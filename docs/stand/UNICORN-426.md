# UNICORN-426: Warum keiner „Abgeschlossen“ erreicht

Befund (25.12.2026, Marketer `trichter_basis`, nur echte Ereignisse, Schatzsuche):

- 23 Familien haben eine Party angelegt („Genutzt“), 6 haben eine Tour gestartet (`activated`), 0 beendet (`tour_beendet`).
- Das Ende-Ereignis gibt es erst seit 22.12. (UNICORN-350). Seitdem gab es nur 2 echte Tour-Starts (23.12. ohne Route, 25.12. 18:30 Uhr, lief gerade). 4 der 6 Starts sind von Mitte November und konnten noch kein Ende melden.
- Die meisten Partys sind für spätere Geburtstage geplant. Die größte Lücke liegt zwischen „Party angelegt“ und „Tour gestartet“, nicht am Ende der Tour.
- Messfehler: `tour_beendet` wird an der letzten Station gesendet, meist draußen. Ein Tablet ohne Mobilfunk hat dort kein Netz, die Meldung ging verloren. Es gab kein Nachreichen.

Änderung:

- `app/konto.js`: Kommt eine direkte Meldung (`mkMelden` ohne m.js, also im Spiel) nicht an, wartet sie im Speicher der offenen Seite (nie im Gerät, Datenschutz Abschnitt 6 bleibt richtig) und geht bei `online`, beim Zurückkommen auf die Seite oder spätestens nach einer Minute raus. Dazu kommen `nachgereicht: true` und `erlebt` (der echte Zeitpunkt). Höchstens 20 Meldungen.
- Test: `tests/nachreichen.test.cjs` (kein Netz, Funkloch, nichts doppelt, nichts im Gerät).

Offen: Wird die Seite ohne Netz geschlossen, ist die Meldung weg. Speichern im Gerät bräuchte eine Änderung der Datenschutzerklärung (LEG).
