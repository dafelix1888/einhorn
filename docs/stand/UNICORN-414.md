# UNICORN-414: Datenbank und Functions ohne Handgriff

**24. Dezember, Auftrag Felix im Chat.** Supabase liest das Repo selbst (GitHub-Verbindung im Projekt `zauberspiegel`,
„Deploy to production“). Kein Schlüssel im Repo oder in GitHub nötig.

- **Umzug:** `server/functions` → `supabase/functions`. Inhalt gleich, in `namen-kern.js` nur der Pfad im Kommentar.
- **`supabase/config.toml`:** nennt nur die drei Functions (ohne JWT-Prüfung, sie prüfen selbst). Anmeldung, API und Speicher
  stellt weiter das Dashboard ein; laut Supabase-Doku übernimmt die Verbindung diese Teile ohnehin nicht.
- **`supabase/migrations/`:** 15 Platzhalter für alles, was schon in der Datenbank ist (Stand der Liste
  `supabase_migrations.schema_migrations` am 24.12.). Fehlt eine davon, bricht Supabase das Einspielen ab.
- **Bremse:** `tests/datenbank.test.cjs` läuft bei jedem PR (Grundcheck). Regeln in `tests/sql-pruefen.cjs`, gleich wie MAR-167
  im Repo Marketer, dazu: neue Tabelle nur mit Zeilen-Schutz.
- **Probe nach dem Verbinden:** Die Function `namen` wird einmal neu eingespielt (Version 12), weil sich der Kommentar geändert hat.

**24. Dezember, 12:54 Uhr.** Felix hat das Projekt mit dem Repo verbunden. Probe: `supabase/migrations/*_unicorn_414_probe.sql`
setzt nur eine Beschreibung an der Tabelle `einstellungen`.
