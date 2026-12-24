# UNICORN-411: Knopf „Trailer ansehen“ auf den Landingpages

- Seiten unverändert aus Marketer main (MAR-164, PR #161) übernommen: `app/landing.html`, `piraten/`, `dino/`, `ritter/`.
- Einhorn, Piraten, Dino zeigen an der Figur „▶ Trailer ansehen“; Ritter behält die Hörprobe und tauscht von selbst, sobald `app/themen/index.json` einen `trailer` nennt.
- Messen: `trailer_started`, `trailer_progress` (25/50/75), `trailer_completed` mit `thema` und `ort: 'landing'`.
- `tests/marketer.test.cjs`: erwartet auf der Einhorn-Landingpage `trailer_started` und schließt das Fenster mit einem Tipp.
