# UNICORN-519: Trailer auf der Startseite ohne Scrollen, Platz für den Start-Trailer

Stand 29.12.2026, gebaut im Chat mit Felix („auf der startseite muss ich zu weit nach unten scrollen um die trailer der einzelnen geschichten zu sehen“, dazu: „noch einen initialen starttrailer für die gesamte plattform“, dafür einen zentralen Platz vorsehen).

- **Vorher:** Der Trailer-Knopf stand ganz unten im Schild des Hauses. Bei 1440 × 800 begann er 246 px unter dem Rand, am Handy (390 × 664) 386 px.
- **Knopf am Haus:** Er hängt jetzt oben an der Fassade (`.trailer` in `.haus-flaeche`, `start/index.html`), in allen vier Häusern auf einer Höhe. Rundes Fenster (Einhorn), mittleres Bullauge (Piraten) und Blatt-Wappen (Dino) saßen genau dort und sind dafür weg. Das Preis-Wort bleibt unten im Schild.
- **Kopf knapper:** weniger Luft über und unter Überschrift und Wegen, am Rechner 38 px, am Handy 24 px. Sätze und Knöpfe sind dieselben, der Satz unter der Überschrift ist am Handy 16 statt 17 px groß.
- **Film im Vollbild:** Der Trailer spielt über dem ganzen Bildschirm wie auf den Landingpages. Im Haus wäre er sonst zur Hälfte unter dem Rand gewesen. Das ist Teil 2 aus UNICORN-487, für die Startseite. Offen bleibt dort der Knopf zum Planer am Ende des Trailers.
- **Seit UNICORN-522 gibt es den Film**, der Platz ist sichtbar. Der nächste Punkt beschreibt den Stand davor.
- **Platz für den Start-Trailer:** `.start-film` im Kopf, am Rechner rechts neben Überschrift und Wegen, am Handy klein neben dem Satz. Er trägt `hidden`: Niemand sieht ihn, nichts wird geladen, nichts verschiebt sich.
- **Einschalten, sobald es das Video gibt:** hochkant wie die anderen (720 × 1280, HPM-2 C8)
  1. `start/trailer.mp4` und `start/trailer.jpg` ablegen
  2. in `start/index.html` und `index.html` am Knopf `class="start-film"` das Wort `hidden` streichen und die Länge in `<small>` eintragen
  3. `tests/startseite.test.cjs` prüft beides zusammen: Video da und Platz versteckt ist rot, umgekehrt auch
- **Messen:** `trailer_started` und die übrigen wie bisher, mit `ort: 'start'`. Beim Start-Trailer ist `thema` leer, daran ist er zu erkennen.
- **Falle:** Im Haus gilt das `--bg` des Abenteuers (dunkel bei Piraten, Dino, Ritter). Das Weiß der Knöpfe kommt deshalb als `--grund` von der Straße.
- **Falle:** Marketer liefert `start/index.html` aus einer eigenen Kopie (MAR-198, MAR-201). Knopf, Vollbild und `.start-film` dort nachziehen.

**Randfälle:** kurzer Bildschirm (1280 × 640, 390 × 664, 320 × 700), Start-Trailer noch nicht da und schon da, Escape und Zurück-Taste, zweiter Film bei offenem ersten (tests/startseite.test.cjs, tests/trailer-zurueck.test.cjs)
