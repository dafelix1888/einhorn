# UNICORN-493: Schatzweg-Ring als Icon auf Startseite, Themenseiten und /wichtel/

Übernommen aus [MAR-195](https://fepu.atlassian.net/browse/MAR-195) (Marketer PR #187), Folge von UNICORN-465.

- `ideen/*.html` (alle zwölf) und `wichtel/index.html`: Icon-Zeilen mit dem Skript von Marketer
  (`docs/research/mar-195/uebernehmen.py --schreiben`) auf den Ring `/app/symbol/schatzweg.svg` und `schatzweg-180.png`
  für den Home-Bildschirm gestellt. `/wichtel/` hatte vorher gar kein Icon.
- Startseite (`/` und `/start/`): nicht von Hand, sondern in `tools/startseite/vorlage.html` geändert und mit
  `node tools/startseite.cjs` neu gebaut (UNICORN-540).
- Landingpages (`einhorn/`, `piraten/`, `dino/`, `ritter/`, `app/landing.html`) behalten ihre Figur.

**Randfälle:** keine, weil nur die Icon-Zeilen im Kopf der Seiten getauscht sind; beide Dateien liegen schon in `app/symbol/`, `node tools/startseite.cjs --pruefen` zeigt, dass die Startseite zur Vorlage passt.
