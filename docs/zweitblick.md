# Zweitblick: Prüfliste für Bezahlung und Datenbank (UNICORN-451, COO-82)

Gilt für jeden Pull Request, der `supabase/migrations/`, `supabase/functions/`, `server/**.sql`, `app/kauf.js`,
`.github/workflows/mergen.yml` oder `.github/scripts/zweitblick.cjs` ändert. „Mergen“ mergt ihn erst, wenn ein
**anderer Lauf** als der, der gebaut hat, zugestimmt hat (Entscheidung: `.github/scripts/zweitblick.cjs`).

## So läuft es

1. Der bauende Lauf schreibt in den Text des Pull Requests eine Zeile `Gebaut von Lauf: <Kennung>` und ins Ticket
   „Zweitblick offen: PR #<n> · Stand <SHA> · gebaut von Lauf <Kennung>“, setzt `zuerst` und nimmt `laeuft` ab.
   Beim Nachrücken überspringt er das Ticket.
2. Ein anderer Lauf liest **Code, Ticket-Auftrag und Testausgabe**, nicht die Einschätzung des ersten Laufs.
   Er beantwortet jede Frage unten mit einem Beleg (Datei und Zeile, Test, Ausgabe).
3. Passt alles: Kommentar am Pull Request, eine Zeile genau so (eigene Kennung, voller SHA des geprüften Stands):

   `Zweitblick: ok · Stand <SHA> · Lauf <Kennung>`

   Darunter die Belege. Dasselbe ins Ticket als „Zweitblick: ok“. „Mergen“ mergt dann von selbst, wenn „Tests“ für
   diesen Stand grün ist. Ist der Pull Request noch Entwurf, stellt der zweite Lauf ihn auf bereit.
4. Passt etwas nicht: höchstens fünf Korrekturen, Kommentar `Zweitblick: Korrektur · Stand <SHA> · <was>`, im Ticket
   dasselbe und das Label der bauenden Rolle. Nach jedem neuen Push braucht es eine neue Zustimmung.

Es zählt nur ein Kommentar vom Konto des Besitzers (das Repo ist öffentlich). Zustimmung desselben Laufs zählt nicht.

## Die Fragen

1. Stimmt der Betrag, auch bei 0 €, doppeltem Tipp und Abbruch?
2. Was passiert bei doppelter Meldung des Zahlungsdienstes und bei Erstattung?
3. Wer darf lesen und schreiben, was kommt ohne Anmeldung heraus?
4. Wie kommt man zurück, und geht dabei etwas verloren?
5. Verträgt es die Änderung, zweimal eingespielt zu werden?
6. War der neue Test auf dem alten Stand rot? (Ausgabe ansehen, nicht glauben)
7. Ändert der Pull Request nur, was im Ticket unter „Berührt“ steht?
8. Bleibt aus, was aus sein soll, vor allem `bezahlung`?
9. Löst die Änderung Mails an Familien aus? Dann nur nach STRAT-44, sonst Felix fragen.
10. Bei einer Änderung am Merge-Ablauf: Mergt ein betroffener Pull Request danach immer noch nur mit Zustimmung?
    (`node tests/mergen.test.cjs`)

Passt eine Frage nicht zur Änderung, steht „trifft nicht zu“ mit einem Satz, warum.
