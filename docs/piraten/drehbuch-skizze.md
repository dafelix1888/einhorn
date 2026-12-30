# Piraten-Schatzsuche: Drehbuch-Skizze

Stand: 4. Dezember 2026, Fassung 1 (UNICORN-246). Zur Abnahme an Strategist. Nur Text: keine Bilder, keine Stimmen (keine Erzeugung bei ElevenLabs vor dem neuen Guthaben).

Aufbau wie die Einhorn-Schatzsuche (`app/themen/einhorn/tour.json`): Tour mit 7 Stationen, Generalprobe, Material, Basteln, Packliste. Aufbau der Figuren und Ton wie bei Bommi (STRAT-42): frech, lustig, nie gruselig, niemand wird ausgelacht, immer ein gutes Ende. Kein Datum, keine Zahl im Spieltext außer „sieben“, keine Marke, keine Figur aus Film oder Buch.

## Auf einen Blick

| | |
| --- | --- |
| Titel | Käpt’n Kringels Schatz (wie der Teaser in `app/themen/index.json`) |
| Untertitel | Eine Piraten-Schatzsuche mit Flaschenpost |
| Für | Kinder von 3 bis 6 (Felix, 30.12.2026, UNICORN-538; vorher 4 bis 8), spielbar ohne Lesen |
| Dauer | etwa 60 Minuten, draußen oder drinnen |
| Das Tablet in der Geschichte | Kringels Fernrohr (Vorschlag, siehe offene Punkte) |
| Kurz | Käpt’n Kringel hat vergessen, wo sein Schatz liegt. Und seine Schatzkarte ist in sieben Fetzen zerschnippelt! Die Kinder suchen die Fetzen, finden heraus, wer geschnippelt hat, und heben zusammen den Schatz. |

## Figuren

### Käpt’n Kringel (Hauptfigur)

- **Aussehen:** klein und rund, ein riesiger roter Kringel-Bart, gestreiftes Hemd, ein Hut, der ihm immer über die Augen rutscht, und ein Holz-Fernrohr. Kein Holzbein, keine Hakenhand, kein Totenkopf: ein gemütlicher Pirat.
- **Wesen:** der vergesslichste Pirat der sieben Meere. Gutmütig, laut, ein bisschen angeberisch („der berühmteste Pirat der Welt!“) und schnell gerührt. Isst am liebsten Kringel-Kekse. Vergisst mitten im Satz, was er sagen wollte, und die Kinder helfen ihm.
- **Spricht die Kinder an** als „ihr Landratten“ am Anfang und ab der Piraten-Prüfung als „meine Matrosen“.
- **Stimme:** tief, warm, etwas kratzig, lacht gern („Harr harr!“).

**Drei feste Sätze**

1. Begrüßung, immer am Anfang: „Ahoi, ihr Landratten! Hier spricht Käpt’n Kringel!“
2. Wenn er etwas vergisst (an fast jeder Station einmal): „Potz Kringel, wo war ich? Ach ja!“
3. Zum Weitergehen: „Anker hoch, Segel setzen, weiter geht’s!“

Schlusssatz der ganzen Schatzsuche: „Wer zusammenhält, findet jeden Schatz.“

### Kniffel, die Krabbe (der Streich)

- **Aussehen:** kleine orange Krabbe mit zwei großen Scheren, die klappern wie eine Schere aus Papier. Läuft nur seitwärts.
- **Wesen:** flink, neugierig, ein bisschen einsam. Will mitspielen, traut sich aber nicht zu fragen.
- **Satz (eigene Stimme, hoch und schnell):** „Schnipp, schnapp, ich war’s gar nicht!“ (Station 6) und am Ende „Darf ich mitspielen?“
- Sie ist die einzige zweite Figur mit Stimme. Mehr Figuren nicht, damit Bilder und Stimmen klein bleiben.

### Die Verdächtigen (nur Bilder, keine Stimme)

Möwe Mampf (klaut Pommes, nicht Karten), Papagei Plapper (redet nur, schneidet nicht), Fisch Flossi (kann nicht an Land). Sie kommen nur in Station 4 vor.

## Der Streich

Kringel hat seinen Schatz vor langer Zeit vergraben und sofort vergessen, wo. Zum Glück hatte er eine Schatzkarte, in seinem Hut. Heute Nacht ist die Karte weg. Am Morgen treibt eine Flaschenpost an: darin ein Kartenfetzen und Schnipsel mit Zacken-Rand. Jemand hat die Karte in sieben Fetzen geschnippelt und überall versteckt.

- **Rätsel für die Kinder:** Wer war das? Hinweise unterwegs: Zacken-Schnitt, seitliche Spuren, Klappern.
- **Haken:** Kniffel hat das nicht aus Bosheit getan. Kringel spielt immer nur allein Schatzsuche. Kniffel wollte, dass er endlich mal mit anderen sucht, und mit ihr.
- **Gutes Ende:** Kniffel sagt sorry, Kringel lädt sie in die Mannschaft ein, alle teilen den Schatz. Kringel merkt: Allein hätte er nie alle Fetzen gefunden.

## Die 7 Stationen

Jede Station hat eine Aufgabe, die ohne Lesen geht: Kringel sagt sie an, das Fernrohr zeigt ein Bild. An jeder Station liegt ein Kartenfetzen (Druckvorlage, nur Bild, kein Text). Alle Stationen sind zuerst `plain`; wo eine andere Art passt, steht sie dabei (später, wenn die Bilder dazu da sind).

| Nr. | Name | Wo (Vorschlag) | Art |
| --- | --- | --- | --- |
| 1 | Die Flaschenpost | Haustür, Start | `plain` |
| 2 | Die Planke | Am Ende einer Kreide-Linie | `plain` |
| 3 | Das Zeichen im Nebel | An einem Baum oder Zaun | `wahl` mit Merken (UNICORN-264) |
| 4 | Wer war das? | Wegkreuzung | `wahl`, erst alle drei antippen (UNICORN-264) |
| 5 | Kanonenkugeln | Freie Wiese oder Platz | `plain` |
| 6 | Die schlafende Krabbe | Ruhige Ecke, Hecke | `plain` |
| 7 | Der Schatz | Letzter Ort, Bank oder Baum | `finale` |

### 1 Die Flaschenpost (Start)

- **Kringel sagt:** „Ahoi, ihr Landratten! Hier spricht Käpt’n Kringel! Ich bin der berühmteste Pirat der Welt. Und der vergesslichste. Ich weiß nicht mehr, wo mein Schatz liegt! Und meine Schatzkarte ist weg. Schaut mal: Da liegt eine Flaschenpost!“
- **Aufgabe:** Piraten-Prüfung. Alle rufen „Arrr!“, kneifen ein Auge zu und schwanken wie auf einem Schiff. Wer besteht, bekommt Kopftuch oder Augenklappe. Dann die Flasche öffnen: Fetzen 1 und Schnipsel mit Zacken.
- **Kringel danach:** „Ihr seid jetzt meine Matrosen! Da sind Schnipsel mit Zacken. Merkt euch das. Anker hoch, Segel setzen, weiter geht’s!“
- **Knopf:** „Prüfung bestanden, los!“

### 2 Die Planke

- **Unterwegs (seek):** „Folgt der Kreide-Linie! Das ist meine Planke. Links und rechts ist Wasser, da schwimmen Haie. Kleine, freundliche Haie, aber trotzdem!“
- **Kringel sagt:** „Jeder Matrose muss einmal über die Planke. Ganz langsam, Arme zur Seite. Wer runterfällt, schwimmt einmal im Kreis und probiert es noch mal.“
- **Aufgabe:** Alle balancieren über die Kreide-Linie. Am Ende liegt Fetzen 2.
- **Knopf:** „Alle sind drüben“

### 3 Das Zeichen im Nebel

- **Unterwegs:** „Potz Kringel, wo war ich? Ach ja! Lauft weiter, gleich zieht Nebel auf.“
- **Kringel sagt:** „Mein Fernrohr zeigt euch ein Zeichen, aber nur ganz kurz. Dann kommt der Nebel! Schaut genau hin. Wo ihr das Zeichen findet, liegt der nächste Fetzen.“
- **Bild:** ein Zeichen (Anker, Fisch oder Krone), dann Nebel.
- **Aufgabe:** Der Vorausgeher hat drei Zeichen-Schilder aufgehängt. Die Kinder suchen das richtige. Dahinter liegt Fetzen 3.
- **Knopf:** „Gefunden!“

### 4 Wer war das?

- **Unterwegs:** „Schaut auf den Boden! Diese Spuren gehen nicht geradeaus. Die gehen seitwärts!“
- **Kringel sagt:** „Drei Verdächtige! Die Möwe, der Papagei, der Fisch. Wer hat Scheren, die schnipp-schnapp machen? Wer läuft seitwärts? Keiner von denen! Hmm. Ruft mal: Wer könnte es sonst sein?“
- **Aufgabe:** Die Kinder schauen die drei Bilder an und rufen, warum es keiner war. Dann seitwärts laufen wie eine Krabbe bis zur nächsten Ecke. Dort liegt Fetzen 4.
- **Knopf:** „Wir laufen wie Krabben!“

### 5 Kanonenkugeln

- **Unterwegs:** „Achtung, Matrosen! Vor uns liegt ein Felsen im Weg. Wir brauchen Kanonenkugeln.“
- **Kringel sagt:** „Ladet die Kanone! Werft die Kugeln in den Eimer. Wenn ihr zusammen sieben Treffer habt, ist der Felsen weg. Ich zähle mit: Bumm!“
- **Aufgabe:** Socken-Kugeln in einen Eimer werfen, bis sieben drin sind. Unter dem Eimer liegt Fetzen 5.
- **Knopf:** „Sieben Treffer!“

### 6 Die schlafende Krabbe

- **Unterwegs:** „Psst! Hört ihr das Klappern? Ganz leise jetzt. Schleicht wie Piraten in der Nacht.“
- **Kringel sagt (flüstert):** „Da schläft jemand. Mit Scheren! Und neben ihr liegt ein Fetzen. Nehmt ihn ganz leise.“
- **Kniffel (wacht auf):** „Schnipp, schnapp, ich war’s gar nicht!“
- **Kringel:** „Harr harr! Ich glaube, sie war’s doch. Aber sie läuft weg. Hinterher, zum letzten Ort!“
- **Aufgabe:** Auf Zehenspitzen zur Krabbe (Kuscheltier oder gedruckte Krabbe), Fetzen 6 nehmen, ohne sie zu wecken. Danach dürfen alle laut sein.
- **Knopf:** „Fetzen geholt!“

### 7 Der Schatz (Finale)

- Schritt 1: Kniffel sitzt auf der Kiste und hält Fetzen 7. **Kniffel:** „Darf ich mitspielen? Ihr habt immer nur allein gesucht. Da wollte ich auch mal.“
- Schritt 2: **Kringel:** „Potz Kringel! Das wusste ich nicht. Matrosen, was meint ihr: Darf Kniffel in unsere Mannschaft?“ Die Kinder rufen Ja.
- Schritt 3: Die Kinder legen alle sieben Fetzen zusammen. Auf der Karte ist ein großes X. Das X zeigt auf den Ort, an dem sie stehen.
- Schritt 4: Suchen und ausgraben (unter einer Decke, im Laub, im Sandkasten). Die Kiste ist voll mit Goldtalern.
- **Kringel (Ende):** „Mein Schatz! Allein hätte ich den nie gefunden. Wer zusammenhält, findet jeden Schatz. Für jeden Matrosen ein Goldtaler, und einer für Kniffel!“

### Heimweg und zu Hause

- **Heimweg:** „Jetzt segeln wir nach Hause. Schaukelt wie ein Schiff in den Wellen! Ich zähle die Wellen bis zur Haustür.“
- **Zu Hause:** „Ihr seid die besten Matrosen der sieben Meere. Danke! Anker hoch, bis zum nächsten Abenteuer!“
- **Foto:** „Käpt’n Kringels Mannschaft“

## Drinnen-Variante

Gleiche Geschichte. Die Planke ist ein Streifen Malerband auf dem Boden, die Zeichen hängen an Türen, die Kanonenkugeln fliegen in einen Wäschekorb, die Krabbe schläft unter dem Tisch, der Schatz liegt unter einer Decke.

## Material-Ideen

| Was | Wofür | Weg |
| --- | --- | --- |
| Plastikflasche mit Deckel | Flaschenpost | von zu Hause |
| Kopftücher oder Augenklappen | Piraten-Prüfung, je Kind eins | Material besorgen |
| Straßenkreide (drinnen Malerband) | Planke | Material besorgen |
| 7 Kartenfetzen | eine Karte mit X, in sieben Teile geschnitten | Basteln (Druckvorlage) |
| 3 Zeichen-Schilder | Anker, Fisch, Krone | Basteln (Druckvorlage) |
| Socken, zu Kugeln gerollt, und ein Eimer | Kanonenkugeln | von zu Hause |
| Krabbe | Kuscheltier oder Druckvorlage | von zu Hause oder Basteln |
| Schuhkarton | Schatzkiste, braun anmalen | Basteln |
| Schoko-Goldtaler | Schatz, je Kind ein paar | Material besorgen |
| Zackenschere oder Papierschnipsel | Spuren von Kniffel | von zu Hause |

## Für den Bau später (nicht jetzt)

- Bilder: Kringel, Kniffel, drei Verdächtige, Flaschenpost, Planke mit Haien, drei Zeichen, Nebel, Kanone, Schatzkarte in sieben Fetzen, Schatzkiste. Erst ein Figurenblatt (Kringel, Kniffel), dann die Stationen.
- Stimmen: Kringel spricht alles, Kniffel zwei Sätze. Erst der fertige Text, dann eine Aufnahme je Satz. Kosten vorher schätzen (Guthaben ab etwa 15. Dezember).
- Stationsarten: erst alles `plain`, damit es mit der vorhandenen Technik läuft (`docs/neues-abenteuer.md`).

## Offene Punkte für Strategist

1. **Wort für das Tablet in der Geschichte:** Einhorn hat den „Spiegel“. Vorschlag hier: „Kringels Fernrohr“. Die Wortliste in `CLAUDE.md` bekäme dann eine Zeile „Tablet (in der Geschichte: Spiegel, bei den Piraten: Fernrohr)“.
2. **Alter:** Das Ticket sagt 4 bis 8, der Teaser in `app/themen/index.json` sagt „5 bis 8 Jahre“. Vorschlag: auf 4 bis 8 angleichen, wenn das Abenteuer gebaut wird. Seit 30.12.2026: 3 bis 6 (Felix, UNICORN-538).
3. **„Landratten“:** ist frech, aber nicht gemein gemeint und wird nach der Prüfung zu „Matrosen“. Bitte bestätigen oder ein anderes Wort nennen.
