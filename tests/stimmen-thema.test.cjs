// Stimmen-Generator je Thema (UNICORN-246, Vorarbeit für UNICORN-266): `--thema <id>` listet die Sätze eines anderen
// Themas und zählt die Zeichen für die Schätzung. Erzeugt wird für ein anderes Thema erst, wenn seine Stimme gewählt ist
// (voice_id in stimmen/rollen-<thema>.json, UNICORN-266). Gleicher Text mit gleicher Stimme wird nur einmal aufgenommen.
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
const texte = pz.map((z) => z.replace(/^\S+\s+\S+\s+/, ''));
const einmal = texte.filter((t, i) => texte.indexOf(t) === i);      // gleicher Text, gleiche Stimme: nur einmal (UNICORN-266)
const summe = einmal.reduce((s, t) => s + t.length, 0);
ok(n.status === 0 && +m[1] === 0 && +m[2] === 0, 'Piraten: Aufnahmen passen zu den Texten, nichts neu zu erzeugen (' + m[1] + ' Sätze, ' + m[2] + ' Zeichen)');

// 3b. Fassungen „digital“ und „kauf“ und die „Nein“-Sätze stehen mit in der Liste, mit den Schlüsseln des Spiels (UNICORN-246)
const schl = pz.map((z) => z.split(/\s+/)[0]);
const dig = schl.filter((k) => /\.digital$/.test(k)), kauf = schl.filter((k) => /\.kauf$/.test(k));
ok(dig.length >= 5 && kauf.length >= 2 && dig.concat(kauf).every((k) => schl.includes(k.replace(/\.(digital|kauf)$/, ''))), 'Piraten: Sätze der Fassungen in der Liste (' + dig.length + ' digital, ' + kauf.length + ' kauf), jeder gehört zu einem Satz der Grundfassung');
ok(p.stdout.includes(tour.material.digital.texte.ende) && schl.includes('ende.a.digital'), 'Piraten: eigener Schluss der Fassung „digital“ steht in der Liste');
const neinSoll = []; tour.stationen.forEach((st, i) => { if (st.alleZuerst) neinSoll.push(['s' + i + '.zuerst', st.alleZuerst]); (st.optionen || []).forEach((o) => { if (o.nein) neinSoll.push(['s' + i + '.nein.' + o.id, o.nein]); }); });
ok(neinSoll.length >= 5 && neinSoll.every(([k, t]) => schl.includes(k) && p.stdout.includes(t)), 'Piraten: „Nein“-Sätze und „erst alle antippen“ stehen in der Liste (' + neinSoll.length + ' Sätze), Kringel spricht sie selbst');
const spiel = fs.readFileSync(path.join(R, 'app/spiel.html'), 'utf8');
ok(/function heldSagt\(key, text\)\{ if\(!text \|\| ERZ_REIHE\.length\) return;/.test(spiel) && /nein\\\.\[a-z0-9-\]\+\|zuerst/.test(spiel), 'Spiel: Hauptfigur spricht „Nein“ nur in Themen ohne Erzähler; Pakete nehmen die Schlüssel an');

// 4. Paket im Repo; klare Meldungen bei Tippfehlern (Sperre ohne Stimme: Abschnitt 5)
const stimmeDa = !!rollen.figuren[rollen.standard].voice_id;
const aktuell = () => { const ix = JSON.parse(fs.readFileSync(path.join(R, 'stimmen/pakete/piraten-index.json'), 'utf8')); return schl.every((k) => ix.basis[k]); };
ok(stimmeDa && (tour.stimmen.pakete || {}).basis === '../stimmen/pakete/piraten-basis.json' && aktuell(), 'Piraten: Stimme gewählt, Paket mit allen Sätzen liegt im Repo und steht in tour.json');
const u = lauf(['--thema', 'gibtsnicht', '--liste']);
ok(u.status === 1 && /gibt es nicht/.test(u.stderr), 'Unbekanntes Thema: klare Meldung');
const o = lauf(['--liste', '--thema']);
ok(o.status === 1 && /--thema braucht einen Namen/.test(o.stderr), '--thema ohne Namen: klare Meldung');
const w = lauf(['--thema', '../x', '--liste']);
ok(w.status === 1, '--thema nimmt nur einfache Namen');

// 5. Probelauf in einer Kopie, ohne Netz und ohne Guthaben (UNICORN-266): mit gewählter Stimme erzeugt der Generator jeden Satz
// genau einmal, legt geteilte Sätze unter beiden Schlüsseln ab, schreibt Paket und Index und erzeugt beim zweiten Lauf nichts neu.
{
  const os = require('os');
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'stimmen-'));
  for (const d of ['stimmen/pakete', 'app/themen/piraten', 'bin']) fs.mkdirSync(path.join(T, d), { recursive: true });
  for (const f of ['stimmen/erzeugen.mjs', 'stimmen/start-paket.mjs', 'app/spiel.html', 'app/party.js', 'app/themen/piraten/tour.json']) fs.copyFileSync(path.join(R, f), path.join(T, f));
  const r2 = JSON.parse(JSON.stringify(rollen)); for (const f of Object.values(r2.figuren)) f.voice_id = 'probe-stimme';
  fs.writeFileSync(path.join(T, 'stimmen/rollen-piraten.json'), JSON.stringify(r2));
  // ffmpeg-Attrappe (reicht die Aufnahme durch) und fetch-Attrappe (zählt die Aufrufe, liefert Probe-Daten): nichts geht ins Netz
  fs.writeFileSync(path.join(T, 'bin/ffmpeg'), '#!/bin/sh\ncat\n', { mode: 0o755 });
  fs.writeFileSync(path.join(T, 'attrappe.mjs'), `import { appendFileSync } from 'node:fs';
globalThis.fetch = async (url, o) => {
  if (!String(url).startsWith('https://api.elevenlabs.io/v1/text-to-speech/probe-stimme')) throw new Error('unerwarteter Abruf: ' + url);
  const text = JSON.parse(o.body).text; appendFileSync(${JSON.stringify(path.join(T, 'abrufe.txt'))}, text + '\\n');
  return { ok: true, arrayBuffer: async () => Buffer.concat([Buffer.from(text), Buffer.alloc(2000, 1)]) };
};
`);
  const probe = () => spawnSync('node', ['--import', path.join(T, 'attrappe.mjs'), 'stimmen/erzeugen.mjs', '--thema', 'piraten'], { cwd: T, encoding: 'utf8', env: Object.assign({}, process.env, { ELEVENLABS_API_KEY: 'kein-echter-schluessel', GITHUB_ACTIONS: '', PATH: path.join(T, 'bin') + path.delimiter + process.env.PATH }) });
  // Ohne Stimme bricht der Generator ab, bevor er etwas erzeugt
  const r0 = JSON.parse(JSON.stringify(r2)); r0.figuren.kringel.voice_id = '';
  fs.writeFileSync(path.join(T, 'stimmen/rollen-piraten.json'), JSON.stringify(r0));
  const l0 = probe();
  ok(l0.status === 1 && /bisher nur --liste und --neu: Die Stimme fehlt für kringel/.test(l0.stderr) && !fs.existsSync(path.join(T, 'abrufe.txt')) && !fs.existsSync(path.join(T, 'stimmen/pakete/piraten-basis.json')), 'Probelauf: ohne Stimme bricht der Generator ab, bevor er etwas erzeugt');
  const trocken = () => spawnSync('node', ['stimmen/erzeugen.mjs', '--thema', 'piraten', '--neu'], { cwd: T, encoding: 'utf8' }).stdout;
  ok(/Noch keine Stimme gewählt für: kringel/.test(trocken()), 'Trockenlauf: sagt, dass die Stimme noch fehlt');
  fs.writeFileSync(path.join(T, 'stimmen/rollen-piraten.json'), JSON.stringify(r2));
  const tn = trocken(), tm = /(\d+) Sätze neu, (\d+) Zeichen\./.exec(tn) || [], sp = /Gleicher Text, nur einmal aufgenommen: (\d+) Sätze, (\d+) Zeichen gespart/.exec(tn) || [];
  ok(+tm[1] === einmal.length && +tm[2] === summe && summe > 1000, 'Trockenlauf: zählt jeden Satz einmal als neu (' + tm[1] + ' Sätze, ' + tm[2] + ' Zeichen)');
  ok(+sp[1] === pz.length - einmal.length && +sp[1] >= 3 && +sp[2] === texte.reduce((z, t) => z + t.length, 0) - summe, 'Trockenlauf: nennt, was das Teilen spart (' + sp[1] + ' Sätze, ' + sp[2] + ' Zeichen)');
  const l1 = probe();
  const abrufe = () => fs.existsSync(path.join(T, 'abrufe.txt')) ? fs.readFileSync(path.join(T, 'abrufe.txt'), 'utf8').split('\n').filter(Boolean) : [];
  const a1 = abrufe();
  ok(l1.status === 0 && a1.length === einmal.length && new Set(a1).size === a1.length, 'Probelauf: jeder Satz genau einmal erzeugt (' + a1.length + ' Abrufe für ' + pz.length + ' Schlüssel)' + (l1.status ? ' ' + l1.stderr.slice(0, 300) : ''));
  const pfad = path.join(T, 'stimmen/pakete/piraten-basis.json');
  const paket = fs.existsSync(pfad) ? JSON.parse(fs.readFileSync(pfad, 'utf8')) : { clips: {} };
  const ix = fs.existsSync(path.join(T, 'stimmen/pakete/piraten-index.json')) ? JSON.parse(fs.readFileSync(path.join(T, 'stimmen/pakete/piraten-index.json'), 'utf8')) : {};
  ok(schl.every((k) => paket.clips[k] && paket.clips[k].b64 && paket.clips[k].h && paket.clips[k].rolle === 'kringel') && Object.keys(paket.clips).length === schl.length, 'Probelauf: Paket „basis“ enthält alle ' + schl.length + ' Schlüssel der Liste');
  const dk = schl.find((k) => /\.kauf$/.test(k) && schl.includes(k.replace(/kauf$/, 'digital')) && pz.find((z) => z.startsWith(k + ' ')).replace(/^\S+\s+\S+\s+/, '') === pz.find((z) => z.startsWith(k.replace(/kauf$/, 'digital') + ' ')).replace(/^\S+\s+\S+\s+/, ''));
  ok(dk && paket.clips[dk].b64 === paket.clips[dk.replace(/kauf$/, 'digital')].b64 && paket.clips[dk].h === paket.clips[dk.replace(/kauf$/, 'digital')].h, 'Probelauf: gleicher Satz in „digital“ und „kauf“ teilt sich eine Aufnahme (' + dk + ')');
  ok(Buffer.from(paket.clips[schl[0]].b64, 'base64').toString().startsWith(texte[0]), 'Probelauf: Aufnahme gehört zum Satz ihres Schlüssels');
  ok(ix.basis && schl.every((k) => ix.basis[k] === paket.clips[k].h), 'Probelauf: Index nennt jede Aufnahme mit ihrer Fassung, wie beim Einhorn');
  const sp0 = fs.existsSync(path.join(T, 'stimmen/pakete/piraten-start.json')) ? JSON.parse(fs.readFileSync(path.join(T, 'stimmen/pakete/piraten-start.json'), 'utf8')).clips : {};
  ok(Object.keys(sp0).join() === 'start,s0.a,s0.b.digital' && Object.keys(sp0).every((k) => sp0[k].h === paket.clips[k].h), 'Probelauf: das kleine Paket für „Station 1 testen“ entsteht gleich mit (UNICORN-512)');
  const l2 = probe();
  ok(l2.status === 0 && abrufe().length === a1.length && /0 neu erzeugt/.test(l2.stdout), 'Probelauf: zweiter Lauf erzeugt nichts neu');
  ok(!fs.existsSync(path.join(R, 'stimmen/pakete/piraten-basis.json')) || stimmeDa, 'Probelauf: im Repo selbst ist nichts entstanden');
  fs.rmSync(T, { recursive: true, force: true });
}

// 5a. Hörprobe mit „Emma“ (UNICORN-514): in einer Kopie, ohne Netz und ohne Guthaben. Eine Aufnahme je Thema, mit Stimme und Modell der Namens-Sätze,
// erst abgelegt, dann angeglichen (fehlt ffmpeg, geht die bezahlte Aufnahme nicht verloren). Zweiter Lauf und Themen ohne Eintrag kosten nichts.
{
  const os = require('os'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'hoerprobe-')), log = path.join(T, 'abrufe.txt'), da = (n) => path.join(T, 'app/themen/piraten/namen-beispiel.' + n);
  for (const d of ['stimmen', 'app/themen/piraten', 'app/themen/detektiv', 'bin']) fs.mkdirSync(path.join(T, d), { recursive: true });
  for (const f of ['stimmen/beispiel.mjs', 'app/themen/piraten/tour.json', 'app/themen/detektiv/tour.json']) fs.copyFileSync(path.join(R, f), path.join(T, f));
  fs.writeFileSync(path.join(T, 'bin/ffmpeg'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
  fs.writeFileSync(path.join(T, 'attrappe.mjs'), `import { appendFileSync } from 'node:fs';
globalThis.fetch = async (url, o) => { appendFileSync(${JSON.stringify(log)}, JSON.stringify([String(url), JSON.parse(o.body)]) + '\\n'); return { ok: true, arrayBuffer: async () => Buffer.alloc(3000, 7) }; };
`);
  const probe = (thema, schluessel) => spawnSync('node', ['--import', path.join(T, 'attrappe.mjs'), 'stimmen/beispiel.mjs', '--thema', thema], { cwd: T, encoding: 'utf8', env: Object.assign({}, process.env, { ELEVENLABS_API_KEY: schluessel, PATH: path.join(T, 'bin') + path.delimiter + process.env.PATH }) });
  const abrufe = () => fs.existsSync(log) ? fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z)) : [], ns = tour.namenSaetze;
  const ohne = probe('piraten', ''); ok(ohne.status === 1 && /ELEVENLABS_API_KEY fehlt/.test(ohne.stderr) && !abrufe().length, 'Hörprobe: ohne Schlüssel bricht sie ab, bevor sie etwas aufnimmt');
  const l1 = probe('piraten', 'kein-echter-schluessel'), a = abrufe();
  ok(l1.status === 0 && a.length === 1 && a[0][0].includes('/text-to-speech/' + ns.stimme + '?') && a[0][1].model_id === ns.modell && JSON.stringify(a[0][1].voice_settings) === JSON.stringify(ns.einstellungen) && a[0][1].text.split('Emma').length === 5, 'Hörprobe: eine Aufnahme, Stimme und Modell wie beim eigenen Namen');
  ok(/nicht angeglichen/.test(l1.stdout) && fs.statSync(da('mp3')).size === 3000 && JSON.parse(fs.readFileSync(da('json'), 'utf8')).name === 'Emma', 'Hörprobe: scheitert ffmpeg, bleibt die bezahlte Aufnahme liegen');
  const l2 = probe('piraten', 'kein-echter-schluessel'), l3 = probe('detektiv', 'kein-echter-schluessel');
  ok(/aktuell, nichts zu tun/.test(l2.stdout) && /keine Hörprobe eingetragen/.test(l3.stdout) && l3.status === 0 && abrufe().length === 1, 'Hörprobe: zweiter Lauf und ein Thema ohne Eintrag kosten nichts');
  fs.rmSync(T, { recursive: true, force: true });
}

// 5b. Zwei Stimmen in einem Satz (UNICORN-283): Pieps spricht mitten im Satz der Professorin. Ohne Netz und ohne Guthaben, in einer Kopie.
{
  const os = require('os');
  const rd = JSON.parse(fs.readFileSync(path.join(R, 'stimmen/rollen-dino.json'), 'utf8'));
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'stimmen-teile-'));
  for (const d of ['stimmen/pakete', 'app/themen/dino', 'bin']) fs.mkdirSync(path.join(T, d), { recursive: true });
  for (const f of ['stimmen/erzeugen.mjs', 'stimmen/start-paket.mjs', 'app/spiel.html', 'app/party.js', 'app/themen/dino/tour.json']) fs.copyFileSync(path.join(R, f), path.join(T, f));
  const schreib = (r) => fs.writeFileSync(path.join(T, 'stimmen/rollen-dino.json'), JSON.stringify(r));
  fs.writeFileSync(path.join(T, 'bin/ffmpeg'), '#!/bin/sh\ncat\n', { mode: 0o755 });
  const log = path.join(T, 'abrufe.txt');
  fs.writeFileSync(path.join(T, 'attrappe.mjs'), `import { appendFileSync } from 'node:fs';
globalThis.fetch = async (url, o) => {
  const v = /^https:[/][/]api[.]elevenlabs[.]io[/]v1[/]text-to-speech[/]([^?]+)/.exec(String(url)); if (!v) throw new Error('unerwarteter Abruf: ' + url);
  const text = JSON.parse(o.body).text; appendFileSync(${JSON.stringify(log)}, v[1] + '|' + text + '\\n');
  return { ok: true, arrayBuffer: async () => Buffer.concat([Buffer.from('<' + text + '>'), Buffer.alloc(2000, 1)]) };
};
`);
  const probe = () => spawnSync('node', ['--import', path.join(T, 'attrappe.mjs'), 'stimmen/erzeugen.mjs', '--thema', 'dino'], { cwd: T, encoding: 'utf8', env: Object.assign({}, process.env, { ELEVENLABS_API_KEY: 'kein-echter-schluessel', GITHUB_ACTIONS: '', PATH: path.join(T, 'bin') + ':' + process.env.PATH }) });
  const abrufe = () => fs.existsSync(log) ? fs.readFileSync(log, 'utf8').split('\n').filter(Boolean) : [];
  const falsch = JSON.parse(JSON.stringify(rd)); falsch.teile['s6.f2'][0].text += ' Hallo';
  schreib(falsch); const lf = probe();
  ok(lf.status === 1 && /„teile“ für s6\.f2 ergeben zusammen nicht den Satz/.test(lf.stderr) && !abrufe().length, 'Zwei Stimmen: Passen die Teile nicht zum Satz im Spiel, wird nichts erzeugt');
  const stumm = JSON.parse(JSON.stringify(rd)); stumm.figuren.pieps.voice_id = '';
  schreib(stumm); const ls = probe();
  ok(ls.status === 1 && /Die Stimme fehlt für pieps/.test(ls.stderr) && !abrufe().length, 'Zwei Stimmen: Fehlt Pieps’ Stimme, wird nichts erzeugt');
  schreib(rd); const l = probe(), a = abrufe();
  const anz = Object.values(rd.teile).reduce((z, t) => z + t.length, 0);
  ok(l.status === 0 && a.filter((x) => x.startsWith(rd.figuren.pieps.voice_id + '|')).length === 3 && Object.values(rd.teile).flat().every((t) => a.includes(rd.figuren[t.rolle].voice_id + '|' + t.text)), 'Zwei Stimmen: jeder Teil mit der Stimme seiner Figur (' + anz + ' Teile)' + (l.status ? ' ' + l.stderr.slice(0, 300) : ''));
  const clip = l.status === 0 ? Buffer.from(JSON.parse(fs.readFileSync(path.join(T, 'stimmen/pakete/dino-basis.json'), 'utf8')).clips['s6.f2'].b64, 'base64').toString() : '';
  ok((clip.match(/<[^>]+>/g) || []).join(' ') === rd.teile['s6.f2'].map((t) => '<' + t.text + '>').join(' '), 'Zwei Stimmen: eine Datei, Teile in der richtigen Reihenfolge');
  { // Wer ab welcher Sekunde spricht, steht neben der Aufnahme (UNICORN-523): 0,25 s Vorlauf, 128 kbit/s, Wechsel mit Beginn der 0,3 s Pause
    const p = l.status === 0 ? JSON.parse(fs.readFileSync(path.join(T, 'stimmen/pakete/dino-basis.json'), 'utf8')).clips : {}, sek = (t) => (Buffer.byteLength('<' + t.text + '>') + 2000) * 8 / 128000;
    const passt = Object.entries(rd.teile).every(([k, t]) => { let z = .25; return p[k] && /-t$/.test(p[k].h) && p[k].teile.length === t.length && t.every((x, i) => { const soll = i ? z - .3 : 0; z += sek(x); return p[k].teile[i][0] === x.rolle && Math.abs(p[k].teile[i][1] - soll) < .011; }); });
    ok(passt && !Object.keys(p).some((k) => !rd.teile[k] && (p[k].teile || /-t$/.test(p[k].h))), 'Zwei Stimmen: Zeiten stehen neben der Aufnahme, Sätze mit einer Stimme bleiben, wie sie waren'); }
  const l2 = probe();
  ok(l2.status === 0 && abrufe().length === a.length && /0 neu erzeugt/.test(l2.stdout), 'Zwei Stimmen: zweiter Lauf erzeugt nichts neu');
  fs.rmSync(T, { recursive: true, force: true });
}

// 6. Ablauf „Stimmen erzeugen“ (UNICORN-266): anderes Thema nur per Hand mit dem Feld „thema“, nie bei einem Push
{
  const y = fs.readFileSync(path.join(R, '.github/workflows/stimmen.yml'), 'utf8');
  const push = (/\n  push:\n([\s\S]*?)\n  workflow_dispatch:/.exec(y) || [])[1] || '';
  ok(/workflow_dispatch:\n    inputs:\n      thema:/.test(y) && /THEMA: \$\{\{ inputs\.thema \|\| 'einhorn' \}\}/.test(y), 'Ablauf: Feld „thema“ beim Start per Hand, ohne Angabe Einhorn');
  ok(push && !/piraten|dino|ritter|themen\/\*/.test(push) && /app\/themen\/einhorn\/tour\.json/.test(push), 'Ablauf: Ein Push startet nur das Einhorn, kein anderes Thema');
  const befehle = y.split('\n').filter((z) => /^\s+run: node stimmen\/erzeugen\.mjs/.test(z));
  ok(befehle.length === 2 && befehle.every((z) => z.includes('--thema "$THEMA"')), 'Ablauf: Schätzen und Erzeugen laufen für das gewählte Thema');
  ok(/run: node stimmen\/beispiel\.mjs --thema "\$THEMA"\n/.test(y) && /PROBE="app\/themen\/\$THEMA\/namen-beispiel"/.test(y) && /git add "\$PROBE\.mp3" "\$PROBE\.json"/.test(y) && !/app\/themen\/einhorn\/namen-beispiel/.test(y) && /app\/themen\/\*\/namen-beispiel\.\*/.test(y), 'Ablauf: Hörprobe mit „Emma“ für das gewählte Thema, gesichert und eingecheckt (UNICORN-514)');
  ok(!y.split('\n').some((z) => /^\s+(run:|[^#\s].*\|\|.*gh |\s*(node|git|gh) ).*\$\{\{\s*inputs\./.test(z)) && y.split('\n').filter((z) => /inputs\.thema/.test(z) && !/^\s+group: stimmen-\$\{\{ inputs\.thema \|\| 'einhorn' \}\}$/.test(z)).length === 1, 'Ablauf: Das Feld steht in keiner Befehlszeile, nur in der Umgebung (und im Namen der Warteschlange)');
  ok(/concurrency:\n  group: stimmen-\$\{\{ inputs\.thema \|\| 'einhorn' \}\}\n  cancel-in-progress: false/.test(y), 'Ablauf: je Thema eine Warteschlange, Aufnahmen verschiedener Themen laufen gleichzeitig (UNICORN-384)');
  ok(/git pull --rebase/.test(y.split('Neue Stimmen-Datei einchecken')[1] || ''), 'Ablauf: vor dem Einchecken neu aufsetzen (UNICORN-384)');
  const nurEinhorn = (name) => new RegExp('- name: ' + name + '[^\\n]*\\n\\s+if: \\(success\\(\\) \\|\\| failure\\(\\)\\) && env\\.THEMA == \'einhorn\'').test(y);
  ok(nurEinhorn('Stimmen in Pakete'), 'Ablauf: Aufteilen nur beim Einhorn');
  ok(/git add funkel-stimme\.json stimmen\/pakete/.test(y) && /git status --porcelain stimmen\/pakete/.test(y), 'Ablauf: Neue Pakete eines Themas werden eingecheckt');
  // PBIM-74: Auf einem Branch gingen bezahlte Aufnahmen verloren (flacher Checkout, Rebase auf main scheiterte)
  const einchecken = y.split('Neue Stimmen-Datei einchecken')[1] || '';
  ok(/actions\/checkout@v4\n\s+with:\n\s+fetch-depth: 0/.test(y), 'Ablauf: ganze Geschichte auschecken, sonst scheitert das Neu-Aufsetzen (PBIM-74)');
  ok(/actions\/upload-artifact@v4[\s\S]*stimmen\/pakete/.test(y.split('Neue Stimmen-Datei einchecken')[0]), 'Ablauf: Aufnahmen vor dem Einchecken als Artefakt sichern (PBIM-74)');
  ok(/ZWEIG="\$\{GITHUB_REF_NAME\}"/.test(einchecken) && /git pull --rebase -q origin "\$ZWEIG"/.test(einchecken) && /git push origin "HEAD:\$ZWEIG"/.test(einchecken) && !/origin main/.test(einchecken), 'Ablauf: auf denselben Branch einchecken, nicht auf main (PBIM-74)');
  ok(/if \[ "\$ZWEIG" != "main" \]; then[^\n]*exit 0; fi[\s\S]*gh workflow run cloudflare\.yml/.test(einchecken), 'Ablauf: auf einem Branch nichts veröffentlichen (PBIM-74)');
  const x = lauf(['--thema', 'piraten; echo x', '--neu']);
  ok(x.status !== 0 && !/Sätze neu/.test(x.stdout), 'Generator: lehnt ein Thema mit fremden Zeichen ab');
}

if (fehler) { console.log(fehler + ' Fehler'); process.exit(1); } else console.log('alles ok');
