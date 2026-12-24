# UNICORN-413: Wächter außerhalb von Claude

**24. Dezember, Lauf 07:15-a95bae.** Neuer Cloudflare Worker `schatzweg-waechter` (`worker/waechter.js`, `worker/waechter.toml`),
veröffentlicht von `.github/workflows/cloudflare.yml`. Läuft ohne Claude, kostenlos im bestehenden Konto.

- **Zeitplan (UTC):** `:07` jede Stunde alles prüfen, `:12` nur die Seiten noch einmal, wenn um `:07` etwas nicht antwortete (PBIM-65).
- **Fälle:** `seiten` (schatzweg.de und `/app/`), `laeufe` (14 Stunden ohne Lauf, außer bei Pause), `posts` (`fehlgeschlagen`
  in `betrieb.kampagnen_stand`, ohne `probe-111`, jeder Post für sich), `deckel` (Tagesverbrauch ab `deckel_ab` über
  `deckel_tag_mio`), dazu `datenbank` (Wächter bekommt keine Antwort).
- **Mail:** eine je Störung, eine bei „wieder gut“, höchstens 12 am Tag. Über Brevo, Absender `code@schatzweg.de` wie die
  Feedback-Mails. Schlüssel und Empfänger nur als GitHub-Secrets `BREVO_API_KEY` und `WAECHTER_MAIL_AN`, die die Veröffentlichung
  an den Worker gibt. Fehlen sie, steht die Meldung nur im Worker-Log; die Mail kommt nach, sobald sie da sind.
- **Datenbank:** nur lesend über `public.waechter_stand()` im Projekt marketer (`server/waechter.sql`, eingespielt am 24.12.),
  mit dem öffentlichen Schlüssel. Gibt nur diese Zahlen heraus.
- **Zustand:** KV-Speicher `schatzweg-waechter` (Bindung `WAECHTER`, Schlüssel `stand`).
- **Test:** `tests/waechter.test.cjs` (jeder Fall einmal rot, genau eine Mail, keine zweite, eine bei „wieder gut“).

**24. Dezember, nachmittags (Felix-Chat).** Kein neuer Schlüssel nötig: Den vorhandenen Brevo-Schlüssel gibt der Ablauf
„Schlüssel weitergeben“ im Repo Marketer an den Worker (MAR-167). Empfänger ist die Adresse aus dem Impressum
(`IMPRESSUM_EMAIL`), solange es kein eigenes Secret `WAECHTER_MAIL_AN` gibt.
