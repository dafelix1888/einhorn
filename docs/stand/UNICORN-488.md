# UNICORN-488: Dieselbe Tour oder Druckmappe wird für eine Party nicht zweimal bezahlt

Stand 30.12.2026, Lauf Unicorn 20:51-2a54f6 (Fund 1 aus dem Zweitblick UNICORN-452). Schalter `bezahlung` bleibt `aus`.

- **Zweiter Tipp auf „Kaufen“:** `kasse` gibt eine offene Kasse derselben Party, desselben Produkts und desselben Kontos wieder aus (Antwort `{url, wieder:true}`), wenn sie jünger als 30 Minuten ist, denselben Betrag hat und der Anbieter sie noch als offen kennt. Sonst öffnet sie wie bisher eine neue. Dafür hat `index.ts` zwei Helfer: `kaufOffen` (Tabelle `kaeufe`) und `kasseOffen` (Stripe, nur lesen).
- **Trotzdem zweimal bezahlt** (zwei Fenster, alte Kasse): Der Webhook merkt den zweiten Kauf als bezahlt, Geld ist ja da, und schickt über `fehler_melden` eine Meldung „Doppelt bezahlt, bitte erstatten“ mit beiden Kauf-Kennungen. Erstattet wird nie von selbst.
- **Betrag:** Neue Tests prüfen, dass 0, −1, 298 und 2,5 Cent nie verkauft werden und 299 geht (Gegenprobe mit `p.betrag<0` ist jetzt rot).

**Randfälle:** doppelter Tipp, zwei Kassen bezahlt, dieselbe Meldung zweimal, Kasse beim Anbieter schon zu, älter als 30 Minuten, andere Party, Betrag seitdem geändert, Betrag 0 und unter 299 Cent (tests/zahlung.test.cjs)
