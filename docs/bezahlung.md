# Bezahlung: Bauplan (UNICORN-399, Teil 1 von UNICORN-12)

Stand 23. Dezember 2026. Grundlage: Konzept vom 9. November und Entscheidungen vom 23. Dezember, beide in
[UNICORN-12](https://fepu.atlassian.net/browse/UNICORN-12); Preise und Anbieter in
[STRAT-8](https://fepu.atlassian.net/browse/STRAT-8), Messung in
[MAR-61](https://fepu.atlassian.net/browse/MAR-61) und `docs/integration.md` im Repo Marketer, Abschnitt „Käufe“.

Ziel: gebaut bis **31.1.2027**, mit Probe-Käufen geprüft bis **15.2.2027**, Verkauf ab **1.3.2027** (Felix, 25.12., STRAT-8,
UNICORN-435). Bis dahin ist der Schalter aus,
Familien sehen nichts.

## 1. Was verkauft wird

| Produkt-ID | Was | Schaltet frei | Gilt für | Versand |
|---|---|---|---|---|
| `druck_pdf` | fertig gesetztes Druckpaket als PDF (Bilder, Rätsel, Schilder, Urkunde, Skizze der eigenen Route) | Download der PDF-Datei | eine Party | sofort, digital |
| `paket_post` | dasselbe gedruckt und als Paket per Post | Bestellung an die Druckerei (HPM-10) | eine Party | Post, Lieferadresse beim Anbieter |
| `tour` | die Tour einer Schatzsuche (UNICORN-435) | die Party in der App (Sperre in der App, UNICORN-436) | eine Party, nur Schatzsuchen in `produkte.themen` (Piraten, Dino, Ritter), nur Partys ab dem Stichtag `produkte.ab` (1.3.2027) | sofort, digital |

- **Kostenlos bleibt:** die ganze Tour beim Einhorn (und Wichtel), bei allen Schatzsuchen die Partys, die vor dem
  Stichtag auf dem Server gesichert wurden (nur die Spalte `parties.erstellt`, UNICORN-490), „Funkel kennt …“ (Name des Kindes), „Schatzsuche auf Papier“ und
  „Basteln und drucken“ zum Selbstdrucken (`app/papier.html`, `app/druck.html`). Das Druckpaket ist nur der bequeme Weg
  daneben, nichts wird hinter die Schranke gezogen.
- **Einhorn und Wichtel** bleiben „Kostenlos“ (Felix, 23.12.). Piraten, Dino und Ritter kosten ab dem Stichtag für die
  Tour etwas (Felix, 24. und 25.12., STRAT-8). Betrag, Schatzsuchen und Stichtag stehen nur in `produkte` (`betrag`,
  `themen`, `ab`), nie im Code. Für eine Party, die nicht dazugehört, antwortet `kasse` mit `{kostenlos:true}` und
  eröffnet keine Zahlung. `stand` nennt bei `test` und `an` Betrag, `themen` und `ab` der Tour.
- **Was Eltern nicht ändern können (UNICORN-490):** `parties.erstellt` setzt der Server beim ersten Sichern, `thema` bleibt
  danach fest (Regel `parties_fest`). Das Feld `erstellt` im Party-JSON kommt vom Gerät und zählt für den Stichtag nicht.
  Eine Party, die nur im Gerät vor dem Stichtag angelegt und erst danach gesichert wurde, zählt ab dem Tag des Sicherns.
- **Bekannte Grenze, bewusst in Kauf genommen:** Die Sperre ab Station 2 prüft nur, was im Gerät liegt
  (`party.tourFrei`, `app/kauf.js`, `tourGesperrt()`), damit die Tour ohne Internet läuft. Wer die Daten im Gerät
  selbst ändert, kommt daran vorbei. Geld fließt dabei nicht falsch: Kauf, Erstattung und Druckmappe prüft der Server.
- **Druckmappe in der Tour?** Entscheidet Felix bis 15.2. in STRAT-8. Beides geht ohne Code: `produkte.enthaelt` der
  Tour leer = Druckmappe einzeln; `{druck_pdf}` = mit der Tour freigeschaltet (Download geht, einzeln kaufen nicht).
- **An Marketer** geht die Tour als `produkt = abenteuer:<thema>` (z. B. `abenteuer:piraten`), die Druckmappe als
  `druck_pdf`. Nach einer Erstattung ist die Tour wieder gesperrt.
- **Wort auf der Seite:** „Druckpaket“ steht in der Wortliste heute in der Spalte „Nicht“ (für die kostenlose Seite
  „Schatzsuche auf Papier“). Vor dem Sichtbarmachen braucht das Kaufprodukt ein eigenes Wort in der Wortliste und in
  HPM-2; bis dahin heißt es nur im Code `druck_pdf`.
- **Später** (eigene Tickets, gleicher Weg): Extras ab 2,99 € (eigener Gruß, eigene Stimme), Anpassungs-Paket
  (UNICORN-13).

## 2. Preise nur als Einstellung

Kein Preis steht im Code oder auf einer Seite. Eine Tabelle `produkte` hält je Produkt Betrag in Cent und ob es
verkauft wird. Die Kaufseite liest den Betrag von dort, die Function `zahlung` rechnet nur damit (nie mit einem Betrag
aus dem Browser).

```sql
create table if not exists public.produkte (
  id        text primary key check (id ~ '^[a-z0-9_]{1,40}$'),
  betrag    integer check (betrag is null or betrag >= 299),  -- Cent, Mindestpreis 2,99 € (STRAT-8)
  waehrung  text not null default 'eur',
  aktiv     boolean not null default false,                   -- Schalter je Produkt
  anbieter_preis text                                         -- Preis-Kennung beim Anbieter (price_…), kein Geheimnis
);
-- Vorschlag STRAT-8, nicht endgültig: druck_pdf 990, paket_post 2490 oder 1999. Eingetragen wird erst nach STRAT-8.
insert into public.produkte (id) values ('druck_pdf'), ('paket_post') on conflict do nothing;
```

Lesen dürfen alle (`select` für `anon`), schreiben nur der Server (`service_role`).

## 3. Schalter „aus“ als Vorgabe

Zwei Stufen, beide stehen am Anfang auf aus:

1. **Ganz:** Zeile `bezahlung` in einer kleinen Tabelle `einstellungen` (`wert = 'aus' | 'test' | 'an'`).
   `aus`: Function `zahlung` antwortet auf `kasse` mit 403 „Kauf ist noch nicht offen“, die App zeigt keinen
   Kaufknopf. `test`: nur Konten in `einstellungen.test_konten` (Felix) sehen den Knopf, der Anbieter läuft im
   Testmodus. `an`: alle.
2. **Je Produkt:** `produkte.aktiv`.

Die App fragt den Schalter über `zahlung` (`stand`) ab, nie über eine Zahl im Code. Felix schaltet in Supabase um;
Unicorn schaltet nie selbst auf `an` (Echtes Geld bleibt bei Felix, Spielregel 8).

## 4. Tabelle `kaeufe`

```sql
create table if not exists public.kaeufe (
  id          uuid primary key default gen_random_uuid(),
  party_id    uuid references public.parties(id) on delete set null,
  owner       uuid references auth.users(id) on delete set null,   -- leer, wenn das Konto gelöscht ist (UNICORN-539)
  produkt     text not null references public.produkte(id),
  betrag      integer not null,          -- Cent, vom Server aus produkte übernommen
  waehrung    text not null default 'eur',
  anbieter    text not null default 'stripe',
  checkout_id uuid not null,             -- vom Browser (MAR-61), auch an den Anbieter
  sitzung     text unique,               -- Kennung der Kasse beim Anbieter (cs_…)
  beleg       text unique,               -- Kennung der Zahlung beim Anbieter (pi_…), Schutz gegen doppelte Webhooks
  status      text not null default 'offen' check (status in ('offen','bezahlt','erstattet','abgebrochen')),
  testmodus   boolean not null default true,
  erstellt    timestamptz not null default now(),
  bezahlt     timestamptz,
  erstattet   timestamptz
);
create index if not exists kaeufe_owner on public.kaeufe(owner);
alter table public.kaeufe enable row level security;
create policy kaeufe_lesen on public.kaeufe for select using (owner = auth.uid());
-- Kein insert/update für Nutzer: nur die Function zahlung (service_role) schreibt.
```

- **Keine Kindernamen, keine Adressen, keine Mail** in `kaeufe`. Die Lieferadresse für `paket_post` sammelt der
  Anbieter in seiner Kasse; die Function holt sie nur für die Bestellung an die Druckerei und speichert sie nicht.
- Löschen: `kaeufe` hängt nicht am 30-Tage-Löschen der Party (`party_id` wird leer), denn Belege müssen 10 Jahre
  bleiben (§ 147 AO). Prüfen in LEG-16. Auch ein gelöschtes Konto nimmt sie nicht mit: `owner` wird leer (UNICORN-539).

## 5. Function `zahlung` (Supabase Edge Function)

Ein Endpunkt `…/functions/v1/zahlung`, drei Aufrufe. Secrets nur im Supabase-Vault bzw. als Function-Secret:
`STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET`, `MARKETER_SERVER_KEY` (nie im Repo, nie im Ticket).

### a) `stand` (Browser, ohne Anmeldung)

```
POST /zahlung  {"aktion":"stand"}
→ 200 {"bezahlung":"aus"}                                   // Schalter aus: App zeigt nichts
→ 200 {"bezahlung":"an","produkte":[{"id":"druck_pdf","betrag":990,"waehrung":"eur"}]}
```

### b) `kasse` (Browser, angemeldet: `Authorization: Bearer <Sitzung des Nutzers>`)

```
POST /zahlung  {"aktion":"kasse","produkt":"druck_pdf","party_id":"<uuid>","checkout_id":"<uuid>"}
→ 200 {"url":"https://checkout.stripe.com/…"}               // Browser springt dorthin
→ 401 nicht angemeldet · 403 Schalter aus oder Produkt nicht aktiv · 404 Party gehört nicht dem Nutzer
→ 409 schon gekauft (gleiche Party, gleiches Produkt, status bezahlt) → App zeigt direkt den Download
```

Die Function prüft Konto und Party, nimmt Betrag und `anbieter_preis` aus `produkte`, legt eine Zeile `kaeufe`
(`offen`) an und eröffnet die Kasse beim Anbieter mit `client_reference_id = party_id`,
`metadata = {kauf_id, produkt, checkout_id}`, `success_url = …/app/party.html#gekauft`, `cancel_url = …/app/party.html`.
Nur bei `druck_pdf`: Häkchen zum Widerruf (§ 356 Abs. 5 BGB) muss in der Kasse gesetzt sein (`consent_collection`
bzw. eigenes Häkchen auf der Kaufseite, mitgeschickt als `widerruf_ok: true`; ohne → 400).

### c) `webhook` (Anbieter, ohne Anmeldung, Signatur in `Stripe-Signature`)

```
POST /zahlung?von=stripe   (rohe Nachricht des Anbieters)
→ 400 Signatur falsch (Anbieter wiederholt nicht)
→ 200 verarbeitet oder schon verarbeitet (gleicher beleg)
→ 500 Marketer oder Datenbank nicht erreichbar (Anbieter wiederholt)
```

| Meldung des Anbieters | Was passiert |
|---|---|
| `checkout.session.completed` mit `payment_status = paid` | `kaeufe.status = bezahlt`, `beleg`, `bezahlt`; bei `druck_pdf` Download frei; bei `paket_post` Bestellung an die Druckerei (eigenes Ticket, nach HPM-10); `purchase` an Marketer |
| `checkout.session.expired` | `status = abgebrochen` |
| `charge.refunded` | `status = erstattet`, Download wieder gesperrt, `refund` an Marketer |
| alles andere | 200, nichts tun |

Doppelte Meldungen: `beleg` ist eindeutig; eine zweite Meldung mit demselben `beleg` ändert nichts und gibt 200.

### d) Download

`druck_pdf` liegt im privaten Bucket `druck`. Die App fragt `{"aktion":"download","kauf_id":…}`; die Function prüft
`owner` und `status = bezahlt` und gibt einen Link zurück, der 10 Minuten gilt. Das PDF wird je Party erzeugt
(Route-Skizze, siehe UNICORN-349); bis es diesen Bau gibt, ein festes PDF je Schatzsuche.

## 6. Messung nach MAR-61

| Ereignis | Wo | Wann | Eigenschaften |
|---|---|---|---|
| `checkout_started` | Browser (`marketer.track`) | Klick auf „Kaufen“, vor dem Sprung zur Kasse | `produkt`, `betrag`, `waehrung`, `checkout_id` |
| `purchase` | Function `zahlung`, Webhook | Zahlung bestätigt | `produkt`, `betrag`, `waehrung`, `anbieter`, `checkout_id`, `beleg` |
| `refund` | Function `zahlung`, Webhook | Erstattung bestätigt | wie `purchase`, `beleg` der Erstattung |

Aufruf vom Server: `POST …/track` mit `Authorization: Bearer <ingest_key>`, ohne `Origin`, Kopfzeile
`x-marketer-server-key`. Antwortet `track` nicht mit 200, gibt `zahlung` dem Anbieter 500 (er wiederholt), außer bei
400 „Kauf ungültig“: dann PBIM-Incident, dem Anbieter 200. Im Testmodus (`testmodus = true`) geht kein `purchase` an
Marketer, damit Probe-Käufe den Umsatz nicht verfälschen. Keine Mail, keine Namen, keine Party-Daten an Marketer.
Den `server_key` vergibt Marketer über ein UNICORN-Ticket mit Label `marketer`, Felix trägt ihn als Secret ein.

## 7. Kaufseite (hinter dem Schalter)

- Ort: Party-Übersicht, Schritt „Material besorgen“ bzw. „Basteln und drucken“, neben „Schatzsuche auf Papier“.
  Grundsatz wie beim Konto: ausprobieren frei, bezahlen beim Losgehen. Anmeldung kommt vor dem Kauf.
- Bei `bezahlung = aus` gibt es keinen Knopf, keinen Preis und keinen Hinweis (Test prüft das).
- Knopf als Pille, Preis direkt am Knopf (Marketer, HPM-13), Regeln aus `docs/abenteuer-regeln.md` (B1, C1 bis C4,
  C7, D1).
- Nach dem Kauf: zurück zur Party, „Danke, ist freigeschaltet“ und der Download. Die App liest nur `kaeufe`, vertraut
  nie dem Browser oder dem `#gekauft` in der Adresse.
- Neue Seiten in `tests/abenteuer-regeln.test.cjs` eintragen.
- **Tour (UNICORN-436):** Preis vor dem Planen auf der Seite des Abenteuers und am Anfang des Planers, Kauf in der
  Party-Übersicht (Karte „Tour freischalten“), im Spiel ab Station 2 gesperrt. Stand: `docs/stand/UNICORN-436.md`.

## 8. Recht und Seiten (vor dem Schalter „an“)

AGB mit Widerrufsbelehrung, Preisangaben (mit MwSt. oder Hinweis Kleinunternehmer § 19 UStG), Datenschutz um den
Bezahl-Anbieter und die Druckerei ergänzen, Impressum prüfen. Alles aus LEG-16; Änderungen an
`app/datenschutz.html` und `app/impressum.html` lösen das LEG-Ticket „Nachprüfung“ aus (ADR-31).

## 9. Schnitt in Tickets

| Ticket | Inhalt | Wartet auf |
|---|---|---|
| Server | Tabellen `produkte`, `einstellungen`, `kaeufe` in `server/supabase.sql`; Function `zahlung` (stand, kasse, webhook, download) mit nachgestellten Meldungen des Anbieters getestet (Signatur richtig/falsch, doppelt, Erstattung, Schalter aus); `purchase`/`refund` an Marketer | nichts, läuft ohne Konto (Test mit eigenem Prüfschlüssel) |
| Kaufseite | Knopf, Kaufseite und Download in der Party-Übersicht, nur sichtbar bei `test`/`an`; Wort für das Produkt in Wortliste und HPM-2; `checkout_started` | nichts, läuft ohne Konto (Server wird im Test nachgestellt) |
| Probe-Käufe | echtes Testkonto beim Anbieter, Schalter `test`, Kauf, Download, Erstattung, Zahlen bei Marketer | Felix: Startpaket A bis E (STRAT-8), bis 28.2. |

Server und Kaufseite berühren verschiedene Dateien (`server/` gegen `app/`) und können gleichzeitig laufen; die
Schnittstelle ist Abschnitt 5.
