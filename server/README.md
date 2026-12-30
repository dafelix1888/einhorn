# Server: Supabase einrichten

> **Seit UNICORN-414:** Datenbank-Änderungen und Functions spielt Supabase nach dem Merge selbst ein, aus `supabase/migrations/` und `supabase/functions/`. Die Schritte unten braucht nur, wer ein neues, leeres Projekt anlegt. Regeln: gleich unter „Ändern“.

## Ändern (UNICORN-414)

- Datenbank-Änderung: neue Datei `supabase/migrations/<JJJJMMTTHHMMSS>_<name>.sql` (Zeit in UTC, neuer als die letzte). Dieselben Zeilen auch in `server/supabase.sql` nachtragen: Das ist der Gesamtstand, Tests lesen ihn. Vorhandene Dateien in `supabase/migrations` nie ändern oder löschen.
- Function: Ordner in `supabase/functions/` und Abschnitt in `supabase/config.toml`.
- Nach dem Merge spielt Supabase beides selbst ein, sobald Felix das Projekt `zauberspiegel` einmal mit dem Repo verbunden hat (UNICORN-414). Danach kein Handgriff mehr. Nachsehen: `select version, name from supabase_migrations.schema_migrations order by 1 desc limit 3`. Fehlt die Datei, fehlt die Verbindung noch oder das Einspielen ist gescheitert; der Haken von Supabase am Commit auf main zeigt es.
- Vorher prüfen: `node tests/sql-pruefen.cjs <datei>`. „hält an“ (löscht Daten, schaltet Schutz ab, Tabelle ohne Zeilen-Schutz): erst anders lösen. Geht das nicht, Felix im Ticket fragen. Die Zeile `-- Ja von Felix: UNICORN-<n>` kommt erst in die Datei, wenn sein Ja im Ticket steht.
- Schlüssel nur bei einem neuen Dienst erbitten, sonst den vorhandenen weitergeben (MAR-167).

## Neu einrichten

Stand: Projekt `zauberspiegel` (Frankfurt, `fsqnzmwuojngopffcxso`) ist angelegt, Schritte 1, 2 und 5 sind erledigt. Offen sind nur die Schritte 3 und 4 im Dashboard.

Damit Eltern ihre Party geschützt speichern und teilen können. Ohne diese Schritte läuft die App wie bisher (Daten stecken im Link).

## Was der Server macht

- Planen geht ohne Konto, alles bleibt im Gerät.
- Wer teilen will, meldet sich mit einem Code aus der E-Mail an. Kein Passwort.
- Jede Rolle bekommt einen eigenen Link mit langem Zufallsschlüssel. Der Link zeigt nur, was die Rolle braucht:
  - **Einladung** (`einladung.html?k=…`): Termin, Treffpunkt, Abholen, Hinweis. Keine Route.
  - **Vorausgeher** (`vorausgeher.html?k=…`): Route und Stationen.
  - **Tablet** (`spiel.html?k=…`): die ganze Tour. Danach läuft das Spiel offline.
- Gäste, Vorausgeher und Tablet brauchen kein Konto. In der Party-Übersicht unter „Link sperren“ ersetzt „Neuer Link“ einen Link. Der alte geht dann nicht mehr.
- 30 Tage nach der Party sind die Links tot, und die Daten werden gelöscht.

## Schritte

1. **Projekt anlegen** auf supabase.com: „New project“, Region **Central EU (Frankfurt)**. Das Datenbank-Passwort sicher ablegen; die App braucht es nicht.
2. **Datenbank:** Database → Extensions → `pg_cron` einschalten (für das Löschen nach 30 Tagen). Dann SQL Editor → Inhalt von `server/supabase.sql` einfügen → Run.
3. **Anmeldung per Code:** Authentication → Emails → Templates. In „Magic Link“ und „Confirm signup“ den Code einfügen, zum Beispiel:
   `<h2>Dein Code für Funkels Regenbogen</h2><p style="font-size:28px;letter-spacing:4px"><b>{{ .Token }}</b></p><p>Oder hier tippen: <a href="{{ .ConfirmationURL }}">Anmelden</a></p>`
   Der Code ist wichtig: Der Link aus der Mail öffnet sich auf dem iPhone oft in einem anderen Browser, dort fehlt die Party.
4. **Adressen erlauben:** Authentication → URL Configuration. Site URL `https://schatzweg.de/app/`, bei Redirect URLs `https://schatzweg.de/app/**`, `https://www.schatzweg.de/app/**`, `https://schnitzeljagd-app.schatzsuche-app.workers.dev/app/**` und `https://dafelix1888.github.io/einhorn/app/**` eintragen.
5. **Schlüssel eintragen:** Project Settings → API. „Project URL“ und den öffentlichen Schlüssel („anon“ bzw. „publishable“) oben in `app/konto.js` bei `SUPABASE_URL` und `SUPABASE_KEY` eintragen. Beide sind nicht geheim, geschützt wird über die Regeln in `supabase.sql`. **Nie** den `service_role`- oder `secret`-Schlüssel eintragen.

## Wach halten (UNICORN-301, ADR-11)

Das kostenlose Projekt pausiert nach etwa einer Woche ohne Abfrage. Dann gehen Anmeldung und geteilte Links nicht mehr. Zwei Wege halten es wach, jeder fragt einmal am Tag (`link_lesen` mit einem Schlüssel, den es nicht gibt):

- **GitHub Action** „Supabase wach halten“ (`.github/workflows/supabase-wach.yml`), 4:23 Uhr UTC. Fällt aus, wenn das Actions-Budget gestoppt ist (ADR-30).
- **Zeitplan im Cloudflare Worker** „Karte“ (`worker/wach.js`, Zeitplan in `worker/karte.toml`), 16:17 Uhr UTC. Kostet nichts. Antwortet Supabase nach drei Versuchen nicht, steht es im Worker-Log (Cloudflare → Workers → `schnitzeljagd-karte` → Logs) und, wenn noch erreichbar, in der Tabelle `fehler` (Seite `/wach-abfrage`).

Adresse und Schlüssel im Worker sind die öffentlichen aus `app/konto.js`; `tests/wach-worker.test.cjs` hält beide gleich. Ist das Projekt doch pausiert: im Supabase-Dashboard „Resume project“.

## Vor dem Start für fremde Eltern

- **Eigener Mailversand:** Der eingebaute Versand von Supabase schickt nur an Mitglieder des eigenen Supabase-Teams und nur wenige Mails pro Stunde. Für echte Nutzer unter Authentication → Emails → SMTP einen Anbieter eintragen (zum Beispiel Brevo, Resend, Postmark; mit Server in der EU). Bis dahin bietet die App bei gesperrtem Versand einen Notweg an („Ohne Anmeldung weiter“, Daten im Link wie früher, einen Tag lang) und meldet die Störung in der Tabelle `fehler`.
- **Anmelde-Mail ohne Zählen (UNICORN-255, LEG-4):** Über Brevo-SMTP zählt Brevo Öffnen und Klicks. Deshalb schickt die Datenbank-Funktion `public.anmelde_mail` den Code selbst über die Brevo-API, nur als Text und ohne Link. Einschalten: SQL-Abschnitt „Anmelde-Mail ohne Zählen“ aus `supabase.sql` im SQL Editor ausführen, dann Authentication → Hooks → „Send Email hook“ → Postgres → Schema `public`, Funktion `anmelde_mail` → Speichern. Zurück: Hook ausschalten, dann gilt wieder SMTP.
- **Datenschutz:** Hinweis zur Speicherung (E-Mail, Party-Daten, Löschung nach 30 Tagen) in die Datenschutzerklärung; Supabase als Auftragsverarbeiter (DPA im Dashboard).

## Testen

`tests/t-konto.cjs` (außerhalb des Repos) spielt alles gegen ein nachgebautes Supabase durch: Anmelden, Links je Rolle, Gast ohne Route, Sperren, zweites Gerät, fremdes Konto, Löschen. `supabase.sql` ist gegen PostgreSQL 16 mit nachgebauten Supabase-Rollen geprüft.

## Edge Function `pruef-anmeldung` (UNICORN-151)

Gibt dem Workflow „Generalprobe“ einen Anmelde-Code für das feste Testkonto `generalprobe@schatzweg.de`, ohne Postfach und ohne Schlüssel: Der Lauf zeigt einen Ausweis von GitHub (OIDC, nur `generalprobe.yml` auf `main`), die Funktion prüft ihn und erzeugt den Code mit dem eingebauten Service-Schlüssel. Es geht keine Mail raus. Einspielen mit JWT-Prüfung aus (`verify_jwt=false`), die Funktion prüft selbst.

## Edge Function `konto` (UNICORN-539)

Eltern löschen ihr Konto selbst: „Einstellungen“ → „Konto“ → „Konto löschen“. Die Function löscht nur das Konto, dem die mitgeschickte Anmeldung gehört, nie eine Kennung aus der Anfrage. Partys, Links, Antworten, Rückmeldungen, Namens-Sätze und der Wichtel-Plan hängen in der Datenbank am Konto und gehen mit; Belege in `kaeufe` bleiben ohne Konto stehen. Neue Tabelle mit Daten eines Kontos: immer `references auth.users(id) on delete cascade`, sonst scheitert das Löschen oder es bleibt etwas liegen (`tests/konto-loeschen.test.cjs` prüft jede Tabelle mit Spalte `owner`).

- Einspielen mit JWT-Prüfung aus (`verify_jwt=false`), die Function prüft selbst. Keine eigenen Secrets.
- Regeln in `konto-kern.js`.

## Edge Function `zahlung` (UNICORN-406)

Bezahlung nach dem Bauplan `docs/bezahlung.md`. Aufrufe `stand`, `kasse`, `download` und der Webhook des Anbieters (`?von=stripe`). Die Regeln stehen in `zahlung-kern.js`, `tests/zahlung.test.cjs` prüft sie mit nachgestellten Meldungen des Anbieters, ohne Konto.

- Einspielen mit JWT-Prüfung aus (`verify_jwt=false`), die Funktion prüft selbst.
- Tabellen `produkte`, `einstellungen`, `kaeufe` und der private Speicher `druck` stehen im Abschnitt „Bezahlung“ von `supabase.sql`.
- Der Schalter `einstellungen.bezahlung` steht auf `aus`. Beträge in `produkte` trägt Felix erst nach STRAT-8 ein. Auf `an` schaltet nur Felix.
- Secrets (nie im Repo): `STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET`, `MARKETER_SERVER_KEY`. Ohne sie antwortet `stand` trotzdem; `kasse` gibt 503, der Webhook 400.
