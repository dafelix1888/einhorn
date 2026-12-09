// Stimmen-Generator je Thema (UNICORN-246, Vorarbeit für UNICORN-266): `--thema <id>` listet die Sätze eines anderen
// Themas und zählt die Zeichen für die Schätzung. Erzeugt wird für andere Themen noch nichts, auch nicht mit Schlüssel.
// Das Einhorn läuft ohne `--thema` wie bisher (siehe saetze.test.cjs).
const { spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
let fehler = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FEHLER ') + t); if (!c) fehler++; };
// Kein echter Schlüssel und kein Netz: Der Test darf nie etwas erzeugen.
const lauf = (args, env) => spawnSync('node', ['stimmen/erzeugen.mjs', ...args], { cwd: R, encoding: 'utf8', env: Object.assign({}, process.env, { ELEVENLABS_API_KEY: '', GITHUB_ACTIONS: '' }, env || {}) });
const zeilen = (aus) => aus.split('\n').filter((z) => /^\S+\s+\S+\s+\S/.test(z) && !/Sätze/.test(z));

// 1. Einhorn ohne --thema und mit --thema einhorn: dieselbe Liste
const e1 = lauf(['--liste']), e2 = lauf(['--thema', 'einhorn', '--liste']);
ok(e1.status === 0 && e1.stdout === e2.stdout && zeilen(e1.stdout).length > 100, 'Einhorn: Liste wie bisher, mit und ohne --thema gleich (' + zeilen(e1.stdout).length + ' Zeilen)');
ok(zeilen(e1.stdout).some((z) => /\sfunkel\s/.test(z)) && !/kringel/i.test(e1.stdout), 'Einhorn: Funkel spricht, kein Kringel');

// 2. Piraten: Liste aus der eigenen tour.json, Rollen aus stimmen/rollen-piraten.json
const tour = JSON.parse(fs.readFileSync(path.join(R, 'app/themen/piraten/tour.json'), 'utf8'));
const rollen = JSON.parse(fs.readFileSync(path.join(R, 'stimmen/rollen-piraten.json'), 'utf8'));
const p = lauf(['--thema', 'piraten', '--liste']), pz = zeilen(p.stdout);
ok(p.status === 0 && pz.length >= 20, 'Piraten: Liste kommt (' + pz.length + ' Sätze)');
ok(pz.every((z) => Object.keys(rollen.figuren).includes(z.split(/\s+/)[1])), 'Piraten: jede Zeile hat eine Rolle aus rollen-piraten.json');
ok(rollen.standard === tour.stimmen.live.rolle && tour.figuren.every((f) => rollen.figuren[f.id]), 'Piraten: Rollen passen zu den Figuren im Thema (Standard „' + rollen.standard + '“)');
ok(p.stdout.includes(tour.stationen[0].say) && p.stdout.includes(tour.texte.ende) && p.stdout.includes(tour.texte.heim2), 'Piraten: erster Satz, Schluss und „zu Hause“ stehen in der Liste');
ok(!/Funkel|Einhorn|Spiegel|Regenbogen/.test(p.stdout), 'Piraten: kein Satz vom Einhorn in der Liste');

// 3. Trockenlauf zählt Zeichen, ohne alte Aufnahmen des Einhorns zu vergleichen
const n = lauf(['--thema', 'piraten', '--neu']);
const m = /(\d+) Sätze neu, (\d+) Zeichen\. Nicht mehr gebraucht: keine\./.exec(n.stdout) || [];
const summe = pz.reduce((s, z) => s + z.replace(/^\S+\s+\S+\s+/, '').length, 0);
ok(n.status === 0 && +m[1] === pz.length && +m[2] === summe && summe > 1000, 'Piraten: Trockenlauf zählt alle Sätze als neu (' + m[1] + ' Sätze, ' + m[2] + ' Zeichen)');

// 3b. Fassungen „digital“ und „kauf“ und die „Nein“-Sätze stehen mit in der Liste, mit den Schlüsseln des Spiels (UNICORN-246)
const schl = pz.map((z) => z.split(/\s+/)[0]);
const dig = schl.filter((k) => /\.digital$/.test(k)), kauf = schl.filter((k) => /\.kauf$/.test(k));
ok(dig.length >= 5 && kauf.length >= 2 && dig.concat(kauf).every((k) => schl.includes(k.replace(/\.(digital|kauf)$/, ''))), 'Piraten: Sätze der Fassungen in der Liste (' + dig.length + ' digital, ' + kauf.length + ' kauf), jeder gehört zu einem Satz der Grundfassung');
ok(p.stdout.includes(tour.material.digital.texte.ende) && schl.includes('ende.a.digital'), 'Piraten: eigener Schluss der Fassung „digital“ steht in der Liste');
const neinSoll = []; tour.stationen.forEach((st, i) => { if (st.alleZuerst) neinSoll.push(['s' + i + '.zuerst', st.alleZuerst]); (st.optionen || []).forEach((o) => { if (o.nein) neinSoll.push(['s' + i + '.nein.' + o.id, o.nein]); }); });
ok(neinSoll.length >= 5 && neinSoll.every(([k, t]) => schl.includes(k) && p.stdout.includes(t)), 'Piraten: „Nein“-Sätze und „erst alle antippen“ stehen in der Liste (' + neinSoll.length + ' Sätze), Kringel spricht sie selbst');
ok(/Davon gleicher Text in zwei Fassungen: \d+ Sätze, \d+ Zeichen/.test(n.stdout), 'Piraten: Trockenlauf nennt Sätze, die in zwei Fassungen gleich lauten');
const spiel = fs.readFileSync(path.join(R, 'app/spiel.html'), 'utf8');
ok(/function heldSagt\(key, text\)\{ if\(!text \|\| ERZ_REIHE\.length\) return;/.test(spiel) && /nein\\\.\[a-z0-9-\]\+\|zuerst/.test(spiel), 'Spiel: Hauptfigur spricht „Nein“ nur in Themen ohne Erzähler; Pakete nehmen die Schlüssel an');

// 4. Erzeugen ist für andere Themen gesperrt, auch mit Schlüssel; klare Meldungen bei Tippfehlern
const g = lauf(['--thema', 'piraten'], { ELEVENLABS_API_KEY: 'kein-echter-schluessel' });
ok(g.status === 1 && /bisher nur --liste und --neu/.test(g.stderr), 'Piraten: ohne --liste/--neu bricht der Generator ab, bevor er etwas erzeugt');
ok(Object.values(rollen.figuren).every((f) => f.voice_id === ''), 'Piraten: noch keine Stimme gewählt (voice_id leer). Mit der Stimme kommt das Erzeugen dazu (UNICORN-266), dann diese Zeile und Abschnitt 4 anpassen');
const u = lauf(['--thema', 'gibtsnicht', '--liste']);
ok(u.status === 1 && /gibt es nicht/.test(u.stderr), 'Unbekanntes Thema: klare Meldung');
const o = lauf(['--liste', '--thema']);
ok(o.status === 1 && /--thema braucht einen Namen/.test(o.stderr), '--thema ohne Namen: klare Meldung');
const w = lauf(['--thema', '../x', '--liste']);
ok(w.status === 1, '--thema nimmt nur einfache Namen');

if (fehler) { console.log(fehler + ' Fehler'); process.exit(1); } else console.log('alles ok');
