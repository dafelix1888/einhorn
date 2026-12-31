# UNICORN-558: Blatt „Mehr“ und Fenster „Anmelden“ schließen sich, wenn die Seite dahinter wechselt

Stand 31.12.2026, gebaut im Chat mit Felix.

- **Vorher:** Liste „Alle Abenteuer“, unten „Mehr“ getippt, dann im Browser zurück: Dahinter wechselte die Seite zum Start, das Blatt blieb offen darüber liegen. Dasselbe mit „Anmelden“ aus der Kopfzeile. Android schließt solche Fenster mit der Zurück-Taste selbst, betroffen waren die Wischgeste am iPhone, Firefox und der Zurück-Knopf am Rechner.
- **Jetzt (`fensterZu` in `app/index.html`):** Wechselt in der Übersicht die Adresse nach dem `#`, schließen sich `dialog.mn-blatt` und `dialog.konto-dlg`, bevor die neue Seite gezeichnet wird.
- **Unverändert:** Ein Tipp auf einen Eintrag im Blatt „Mehr“. Trailer, Steckbrief und die Frage im Planer haben ihre eigene Regel (UNICORN-512, UNICORN-543).

**Randfälle:** Zurück im Browser bei offenem Blatt und bei offenem Fenster, Tipp auf „Einstellungen“ im Blatt (tests/neuling-drei.test.cjs)
