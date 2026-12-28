# UNICORN-502: Google Tag Manager nur mit Einwilligung

Stand 28.12.2026, gebaut im Chat mit Felix. Ausnahme zu ADR-24 („Keine Cookies, kein Cookie-Banner“), von Felix beauftragt.

- **Baustein:** `app/einwilligung.js` zeigt den Banner („Ablehnen“, „Zustimmen“, gleich groß, gleiche Farbe) und lädt `GTM-KZDKHNZJ` (darin Google Analytics `G-PC0N05SWY6`; der zuerst genannte `GTM-MBQBGMMK` ist leer und nicht eingebaut) erst nach „Zustimmen“. Vorher geht nichts an Google, auch kein Consent-Signal. Freigegeben wird nur `analytics_storage`, die drei Werte für Werbung bleiben `denied`.
- **Wo:** Startseite, `/<abenteuer>/`, `/ideen/`. **Nie in der App**: Dort stehen Namen, Adressen und Links mit Schlüssel, die ein Tag im Container mitlesen könnte. `app/datenschutz.html` lädt die Datei mit `data-nur="einstellungen"` und zeigt nur den Knopf.
- **Nur auf schatzweg.de.** Lokal, in Tests und auf der GitHub-Kopie passiert nichts (Test-Schalter `window.EINWILLIGUNG_TEST`).
- **Widerruf:** „Cookie-Einstellungen“ in der Zeile „Rechtliches“ und im Datenschutz. „Ablehnen“ löscht alle Cookies der Seite (Schatzweg selbst setzt keine) und lädt neu. Danach wird noch einmal gelöscht, denn Google schreibt `_ga_…` beim Verlassen der Seite neu. Andere offene Tabs laden auch neu.
- **Speicher:** `sj.einwilligung` = `{v, ja, am}`, nach 12 Monaten fragt der Banner neu.
- **Falle:** Kommt in den Container ein neuer Anbieter oder Zweck (zum Beispiel Werbung), zuerst Banner-Text und Datenschutz Abschnitt 6 ändern und `FASSUNG` in `app/einwilligung.js` erhöhen. Ein Tag „Benutzerdefiniertes HTML“ beachtet die Einwilligungswerte nicht von selbst.
- **Falle:** Liefert Marketer eine Landingpage neu, muss die Zeile `<script src="/app/einwilligung.js" defer></script>` darin stehen. `tests/einwilligung.test.cjs` wird sonst rot.
- **HPM-2 A8, A11:** Beim ersten Besuch verdeckt der Banner am Handy den unteren Teil des ersten Bildschirms, bis man wählt. Überschrift und Hauptknopf der Startseite bleiben frei.
- **Karten:** `maps.mail.ru` (VK, Russland) ist als Ausweichserver für Wege raus, im Planer und im Worker. Die Abfrage enthält die Lage des Startpunkts, meist das Zuhause, und der Server stand nicht im Datenschutz. Es bleiben overpass-api.de, overpass.kumi.systems, Postpass und OpenFreeMap.
- **Datenschutz:** Abschnitt 6 „Google“, Kurzfassung ohne pauschales „Keine Cookies“, Server für Wege beim Namen, Profile bei Instagram und Pinterest, Widerruf, Widerspruch hervorgehoben (Art. 21 Abs. 4 DSGVO).
- **Generalprobe:** `tests/generalprobe/wichtel.cjs` startet mit „Ablehnen“, damit der Banner nicht im Weg steht und Prüfläufe nicht bei Google zählen.
- **Mit dem echten Container geprüft (28.12.):** vor dem Ja keine Anfrage, danach `gcs=G101` (Werbung aus, Statistik an), Google-Signale aus. Die automatische Erfassung von E-Mail, Telefon und Adresse ist im Google-Tag an, hat im Versuch mit ausgefülltem Formular aber nichts davon gesendet (`ad_user_data` ist abgelehnt). Kommt ein Formular mit E-Mail auf eine öffentliche Seite, das neu prüfen.
- **Aufsicht:** Hamburg steht als zuständige Behörde im Datenschutz.
- **Nachtrag:** Datenschutz Abschnitt 2 „Wenn ihr uns schreibt“ (E-Mails an uns), nach Vergleich mit einer anderen Seite aus Hamburg.
