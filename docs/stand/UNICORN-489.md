# UNICORN-489: Teil-Erstattung sperrt die Tour nicht mehr

Fund aus dem Zweitblick [UNICORN-452](https://fepu.atlassian.net/browse/UNICORN-452).

- `supabase/functions/zahlung/zahlung-kern.js`, Zweig `charge.refunded`: Der Kauf wird nur `erstattet`, wenn alles zurück ist
  (`refunded===true` oder Summe ≥ Betrag). Bei einem Teil bleibt er `bezahlt`, Tour und Download bleiben frei.
- Neue Spalte `kaeufe.erstattet_betrag` (Cent, Summe aller Erstattungen), Migration
  `supabase/migrations/20261231121800_unicorn_489_teil_erstattung.sql`, auch in `server/supabase.sql`.
- An Marketer geht je Erstattung genau ein `refund` mit dem Betrag dieser Erstattung (neue Summe minus alte) und dem
  Beleg `re_…`; fehlt die Liste der Erstattungen in der Meldung, ist der Beleg `<ch_…>:<Summe>`.
- Käufe, die vor dieser Änderung schon erstattet waren (Spalte 0), gelten als ganz erstattet: keine neue Meldung.
- Schalter `bezahlung` unverändert `aus`.

**Randfälle:** Teil-Erstattung, zwei Teil-Erstattungen, Rest erstattet, dieselbe Meldung doppelt, alter Stand vor der Spalte, Meldung ohne Liste der Erstattungen, nie bezahlter Kauf, Marketer nicht erreichbar (tests/zahlung.test.cjs)
