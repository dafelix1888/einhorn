# UNICORN-451: Zweitblick für Bezahlung und Datenbank

- „Mergen“ (`.github/workflows/mergen.yml`) mergt Pull Requests mit `supabase/migrations/`, `supabase/functions/`,
  `server/**.sql`, `app/kauf.js`, `mergen.yml` oder `.github/scripts/zweitblick.cjs` erst nach Zustimmung eines
  anderen Laufs (Kommentar vom Besitzer-Konto: `Zweitblick: ok · Stand <SHA> · Lauf <Kennung>`).
- Entscheidung in `.github/scripts/zweitblick.cjs`, immer aus main geholt. Prüfliste: `docs/zweitblick.md`.
- Der Pull Request nennt den bauenden Lauf: `Gebaut von Lauf: <Kennung>`. Fehlt die Zeile, wartet er.
- Ein Zustimmungs-Kommentar stößt „Mergen“ neu an (`issue_comment`); gemergt wird nur, wenn der letzte Lauf von
  „Tests“ für genau diesen Stand grün ist. Ohne Zustimmung: ein Hinweis je Stand im Pull Request, kein Label `felix`.
- Test: `tests/mergen.test.cjs` (Abschnitt Zweitblick).
- Falle: Die Kennung schreibt der Lauf selbst; die Sperre trennt Läufe, nicht Konten (alle schreiben über Felix' Konto).
