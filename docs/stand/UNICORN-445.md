# UNICORN-445: Seite „Einstellungen“ mit Menü

- Das Menü (Start, Alle Abenteuer, Meine Abenteuer, Einstellungen) steht nur noch in `app/ueb-menue.js` (`UebMenue.html()`,
  `UebMenue.fuellen()`). `app/index.html` und `app/einstellungen.html` haben je ein leeres `<nav class="menue" data-menue>`.
- „Einstellungen“ ist jetzt ein Link (`data-m="einstellungen"`), auf der eigenen Seite markiert.
- Stil: `menue-2` ist nur das Menü; was nur die Übersicht braucht (Filter, Zeilen, `.leer`), steht in `menue-4`
  (sonst würde `.leer` die Knöpfe `.knopf.leer` der Einstellungen verstellen).
- Einstellungen: am Rechner Menü links (Impressum und Datenschutz unten im Menü), am Handy Leiste unten.
  16 px Abstand unter „Anmelden“. Der Hinweis „nur auf diesem Gerät“ steht nur noch in der Karte der Party.
- Test: `tests/einstellungen-menue.test.cjs` (390 und 1440 px).
- Live-Prüfung: schatzweg.de liefert `/app/einstellungen` ohne `.html` aus. Die Erkennung der Seite prüft daher
  `/einstellungen(\.html)?$` (`ueb-menue.js`, `konto.js` `bereich()`); der Test spielt die Adresse ohne Endung nach.
