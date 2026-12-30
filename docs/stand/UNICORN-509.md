# UNICORN-509: Mail nach der Party auch nach einem neuen Datum

Stand 29.12.2026, gebaut im Chat mit Felix (Fund aus UNICORN-508).

- **Fehler:** Wer nach der Feier ein neues Datum wählt, bekam die Mail am Morgen nach der Party kein zweites Mal. `party_wieder_erinnern` setzte nur `vortag_erinnert_am` zurück, `erinnert_am` blieb stehen.
- **Jetzt:** Bei einem neuen Tag ab heute ist auch `erinnert_am` wieder leer (`supabase/migrations/20261229090402_unicorn_509_mail_neues_datum.sql`). Ein Datum in der Vergangenheit löst nichts aus. Häkchen und „Keine Mails mehr“ gelten unverändert.
- **Zusage an die Eltern:** Der Datenschutz versprach die Mail „einmal“, die Mail selbst „nur einmal“. Beides sagt jetzt, dass sie nach einem neuen Partytag noch einmal kommt, wie schon bei der Mail am Vortag (UNICORN-447). In beiden Mails steht „einmal je Partytag“. Am 29.12. hatte noch keine Party das Häkchen gesetzt, niemand hat also unter dem alten Text zugestimmt.
- **Kein Text in der Datenbank doppelt:** Die Datei tauscht in den zwei Mail-Funktionen nur diesen Satz (`pg_get_functiondef`), alles andere und die Rechte bleiben.
- **Randfälle:** ohne Häkchen, abbestellt, Datum rückwärts, Datum leer, heute, gespeichert ohne neues Datum, Lauf startet zweimal, Datei zweimal eingespielt (`tests/mail-neues-datum.test.cjs`, in einer echten Postgres-Datenbank mit Gegenprobe auf dem alten Stand)
