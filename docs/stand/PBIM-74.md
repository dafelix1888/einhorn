# PBIM-74: „Stimmen erzeugen“ auf einem Branch

- Problem: Auf einem Branch scheiterte das Einchecken (flacher Checkout, `git pull --rebase origin main`), bezahlte Aufnahmen gingen verloren.
- Jetzt: `.github/workflows/stimmen.yml` checkt die ganze Geschichte aus, sichert `stimmen/pakete` als Artefakt (7 Tage) und pusht auf denselben Branch. Veröffentlicht wird nur von main.
- Neu: Feld `verlauf_stunden` beim Start per Hand. `stimmen/erzeugen.mjs` holt dann Aufnahmen mit gleichem Text, gleicher Stimme und gleichem Modell aus dem ElevenLabs-Verlauf, ohne Punkte.
- Falle: Ein Push des Ablaufs mit dem GitHub-Token startet keine Tests am Pull Request. Danach main in den Branch holen und selbst pushen.
- Test: `tests/stimmen-thema.test.cjs`, Abschnitt 6.
