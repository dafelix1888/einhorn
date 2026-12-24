# Amazon-Partnerlinks: Texte zum Einschalten (UNICORN-11, LEG-8)

Die Partner-ID ist aus (`TAG` in `app/partner.js` ist leer). Diese Texte kommen erst mit der ID in die App,
im selben PR. Vorher wären sie falsch. Wortlaut von Legal (LEG-8), nicht umschreiben.

## Einschalten, in dieser Reihenfolge

1. Felix hat in LEG-8 entschieden, wo Partnerlinks stehen (A, B oder C), und die Partner-ID geschickt.
2. Strategist hat entschieden, was mit den Preisen bei Amazon-Artikeln passiert (LEG-8, Punkt 3), und es ist gebaut.
   Solange das fehlt, lässt `tests/partner.test.cjs` keine ID durch.
3. Absatz unten ans Ende von `app/impressum.html`.
4. Text unten in `app/datenschutz.html`, Abschnitt 5: ersetzt die Sätze zu den Händler-Links.
5. ID bei `TAG` in `app/partner.js` eintragen. Die Service-Worker-Version entsteht beim Veröffentlichen.
6. Nach dem Merge: Ticket „Nachprüfung“ in LEG (ADR-31).

## Hinweis unter jeder Liste (steht schon in `app/partner.js`, erscheint mit der ID)

```
* Partnerlink: Kauft ihr darüber bei Amazon, bekommen wir eine kleine Provision. Für euch ändert sich der Preis nicht. Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.
```

## Impressum (neuer Absatz am Ende)

```
Amazon-Partnerprogramm: Schatzweg nimmt am Partnerprogramm von Amazon Europe Core S.à r.l. teil. Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.
```

## Datenschutz (Abschnitt 5, ersetzt den Teil zu Händler-Links)

```
Einige Links zu Amazon sind Partnerlinks (Amazon-Partnerprogramm der Amazon Europe Core S.à r.l., Luxemburg). Ihr erkennt sie am Sternchen. Solange ihr nicht tippt, erfährt Amazon nichts. Tippt ihr auf einen Partnerlink, öffnet sich die Seite von Amazon; Amazon erfährt dabei, dass ihr von Schatzweg kommt, und kann Cookies setzen, um einen Kauf uns zuzuordnen. Wir selbst setzen dafür keine Cookies und erfahren nicht, wer etwas gekauft hat; wir sehen nur Summen ohne Namen. Was Amazon verarbeitet, steht in der Datenschutzerklärung von Amazon: https://www.amazon.de/gp/help/customer/display.html?nodeId=201909010. Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.
```

## Wo keine Partnerlinks stehen dürfen

Kinder-Ansichten (`spiel.html`, `wichtel-kind.html`), Druck (`druck.html`, Druckvorlagen, PDFs) und Mails (`supabase/functions`).
Diese Seiten laden `partner.js` nicht, ihre Amazon-Links bleiben ohne ID. Der Test prüft das.
