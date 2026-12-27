# UNICORN-453: Startseite im Frühlings- und Sommer-Look (aus MAR-182)

27.12.2026, Lauf 17:13-13cc8b (Unicorn). Dateien vom Marketer unverändert übernommen (Repo Marketer, `docs/research/mar-176/`, PR #180).

- `start/index.html`, `start/teilen.jpg`, `tests/startseite.test.cjs`, `tests/startseite-saison.test.cjs` wie geliefert.
- `index.html` = `start/index.html` plus die Weiche (`#tour`/`#einrichten`, `p:domain_verify`) wie bisher.
- `app/basis.css`: Block „Nacht über der Straße“ (MAR-176) durch `farben.css` ersetzt, nur mit `data-seite="start"`. Die Akzente je Abenteuer (`[data-welt]`) und „Eure Party“ (UNICORN-328, UNICORN-455) bleiben, die Übersicht braucht sie.
- `start/nachts.webp` und `start/morgen.webp` bleiben liegen (nicht mehr genutzt, nichts gelöscht).
- Tests ohne Fehler: startseite, startseite-saison, start-fein, start-gross, start-kompakt, abenteuer-regeln, basis, text-regeln, landing, seiten.
