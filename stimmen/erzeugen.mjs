// Erzeugt funkel-stimme.json mit ElevenLabs-Stimmen.
// Liest die Sätze aus app/themen/einhorn/tour.json und ermittelt sie mit denselben Funktionen wie das Spiel
// (texte, kakaTexte, erzTexte aus app/spiel.html), verteilt sie nach stimmen/rollen.json auf die Figuren
// und erzeugt nur geänderte Sätze neu (UNICORN-48; vorher kamen die Sätze aus der verschlüsselten original.html).
//
//   ELEVENLABS_API_KEY=… node stimmen/erzeugen.mjs
//   node stimmen/erzeugen.mjs --liste      (nur Sätze und Rollen zeigen, kostet nichts)
//   node stimmen/erzeugen.mjs --neu        (nur zeigen, welche Sätze neu erzeugt würden, kostet nichts)
//   node stimmen/erzeugen.mjs --thema piraten --liste   (UNICORN-246: Sätze eines anderen Themas, Rollen aus stimmen/rollen-<thema>.json)
//   node stimmen/erzeugen.mjs --thema piraten --neu     (Zeichen zählen für die Schätzung, mit den Fassungen „digital“ und „kauf“)
//   ELEVENLABS_API_KEY=… node stimmen/erzeugen.mjs --thema piraten   (UNICORN-266: erzeugt, sobald jede Figur in stimmen/rollen-piraten.json eine voice_id hat;
//                                                                     schreibt stimmen/pakete/piraten-basis.json und piraten-index.json)
// Zwei Stimmen in einem Satz (UNICORN-283): „teile“ in stimmen/rollen-<thema>.json teilt einen Satz auf mehrere Figuren auf:
//   "s6.f2": [ { "rolle": "a", "text": "…" }, { "rolle": "b", "text": "…" }, { "rolle": "b", "text": "Pieps!", "laut": true } ]
// Die Teile ergeben zusammen genau den Satz; nur „laut“ kommt dazu (zu hören, steht aber nicht im Text). Jeder Teil ist eine eigene Aufnahme, abgelegt wird eine Datei.
// Neben der Aufnahme steht dann, wer ab welcher Sekunde dran ist: "teile": [["a", 0], ["b", 6.5]]. Das Spiel zeigt danach die richtige Figur (UNICORN-523).
// Spricht eine Figur neu mit, braucht sie in tour.json unter „figuren“ den Eintrag „auftritt“ (tests/nebenfiguren.test.cjs).
// Gleicher Text mit gleicher Stimme (z. B. „s0.b.digital“ und „s0.b.kauf“) wird nur einmal aufgenommen und unter beiden Schlüsseln abgelegt.
// Regie (UNICORN-384): stimmen/regie-<thema>.json mit Regieanweisungen in [eckigen Klammern] je Satz; gesprochen nur bei Figuren mit
//   "regie": true, Modell je Figur mit "modell" (z. B. "eleven_v4") in stimmen/rollen*.json. Ohne beides bleibt jeder Fingerabdruck gleich.
//   node stimmen/erzeugen.mjs --digital --digital-alle   (Sätze der Fassung „digital“ für Funkel und Kakapups zeigen, kostet nichts)

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { startPaket } from './start-paket.mjs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';

const WURZEL = new URL('..', import.meta.url).pathname;
const nurListe = process.argv.includes('--liste');
const nurNeu = process.argv.includes('--neu');
const apiKey = process.env.ELEVENLABS_API_KEY;
const themaArg = process.argv.indexOf('--thema');
const THEMA = themaArg > 0 ? String(process.argv[themaArg + 1] || '') : 'einhorn';
const EINHORN = THEMA === 'einhorn';
const nurDigital = process.argv.includes('--digital');
if (!nurListe && !nurNeu && !nurDigital && !apiKey) fehler('ELEVENLABS_API_KEY fehlt (GitHub: Settings → Secrets and variables → Actions).');

if (!/^[a-z0-9-]+$/.test(THEMA)) { console.error('Fehler: --thema braucht einen Namen, z. B. --thema piraten'); process.exit(1); }
// Erst beenden, wenn die Ausgabe ganz geschrieben ist: Über eine Pipe (Tests, Actions) schnitt process.exit() die Liste manchmal ab.
const ende = async () => { await new Promise((r) => process.stdout.write('', r)); process.exit(0); };
function fehler(t) { console.error('Fehler: ' + t); if (process.env.GITHUB_ACTIONS) console.log('::error title=Stimmen::' + String(t).replace(/\r?\n/g, ' ')); process.exit(1); }
const b = (s) => Buffer.from(s, 'base64');

// 1) Tour und Satz-Funktionen des Spiels laden
if (!existsSync(WURZEL + 'app/themen/' + THEMA + '/tour.json')) fehler('Thema „' + THEMA + '“ gibt es nicht (app/themen/' + THEMA + '/tour.json fehlt).');
const TOUR = JSON.parse(readFileSync(WURZEL + 'app/themen/' + THEMA + '/tour.json', 'utf8'));
const app = readFileSync(WURZEL + 'app/spiel.html', 'utf8');

// 2) Sätze genau so ermitteln wie das Spiel selbst (texte(), kakaTexte(), erzTexte())
function stueck(von, bis) {
  const a = app.indexOf(von), e = app.indexOf(bis, a);
  if (a < 0 || e < 0) fehler('Textstelle „' + von + '“ in app/spiel.html nicht gefunden.');
  return app.slice(a, e);
}
const code = 'var STATIONS=TOUR.stationen; var N=STATIONS.length;\n'
  + stueck('var T_START=', 'var TEXTE=texte();') + '\nTEXTE=texte();'
  + '\n' + stueck('/* ---------- Kakapups ----------', '/* ---------- Kakapups Ende') + '\nKAKATEXTE=kakaTexte();'
  + '\n' + stueck('/* ---------- Erzähler ----------', '/* ---------- Erzähler Ende') + '\nERZTEXTE=erzTexte();';
const sandbox = { TOUR, TEXTE: null, KAKATEXTE: [], ERZTEXTE: [] };
vm.runInNewContext(code, sandbox, { timeout: 2000 });
const saetze = sandbox.TEXTE.concat(sandbox.KAKATEXTE || [], sandbox.ERZTEXTE || []).map((t) => ({ key: t.key, label: t.label, text: t.text }));

// 2b) Fassung „digital“ (UNICORN-270): Sätze, die dort anders lauten, bekommen eine eigene Aufnahme mit Schlüssel „….digital“.
// Erzeugt wird nur für die Figuren aus „digital“ in stimmen/rollen.json (leer = nichts, kostet nichts).
// Funkel: dieselbe Regel wie im Spiel (akt()): gleicher Satz behält seine Aufnahme, anderer Text bekommt den neuen Schlüssel.
// Sätze der Hauptfigur in einer Fassung („digital“ oder „kauf“), für jedes Thema (UNICORN-246): nur was anders lautet als die Grundfassung.
function fassungSaetze(m) {
  const l = [];
  const box = { localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, location: { href: 'http://x/app/' }, console };
  vm.runInNewContext(readFileSync(WURZEL + 'app/party.js', 'utf8'), box, { timeout: 2000 });
  const an = JSON.parse(JSON.stringify(TOUR)); an.material.an = true;
  const P = { thema: TOUR.id || 'einhorn', material: m };
  const D = JSON.parse(JSON.stringify(TOUR));
  D.stationen = TOUR.stationen.map((s, i) => box.Party.fassung(P, an, i, 'a', true));
  D.texte = Object.assign({}, TOUR.texte, (TOUR.material[m] || {}).texte || {});
  const sb = { TOUR: D, TEXTE: null };
  vm.runInNewContext('var STATIONS=TOUR.stationen; var N=STATIONS.length;\n' + stueck('var T_START=', 'var TEXTE=texte();') + '\nTEXTE=texte();', sb, { timeout: 2000 });
  const alt = {}; for (const t of sandbox.TEXTE) alt[t.key] = t.text;
  for (const t of sb.TEXTE) if (t.key in alt && alt[t.key] !== t.text) l.push({ key: t.key + '.' + m, label: (t.label || '') + ' (' + m + ')', text: t.text });
  return l;
}
function digitalSaetze(figuren) {
  const l = [];
  if (figuren.includes('funkel')) l.push(...fassungSaetze('digital'));
  const erz = figuren.filter((f) => f !== 'funkel');
  if (erz.length) {
    const sb = { TOUR, L: [] };
    vm.runInNewContext(stueck('/* ---------- Erzähler ----------', '/* ---------- Erzähler Ende') + '\nL=erzDigitalTexte(' + JSON.stringify(erz) + ');', sb, { timeout: 2000 });
    for (const t of sb.L) l.push({ key: t.key, text: t.text });
  }
  return l;
}
const digitalFiguren = !EINHORN ? [] : process.argv.includes('--digital-alle') ? ['funkel', 'kakapups'] : (JSON.parse(readFileSync(WURZEL + 'stimmen/rollen.json', 'utf8')).digital || []);
const digital = digitalSaetze(digitalFiguren);
if (nurDigital) {       // nur zeigen, was die Fassung „digital“ an Aufnahmen braucht, kostet nichts
  for (const s of digital) console.log(`${s.key.padEnd(22)} ${s.text}`);
  console.log(`\n${digital.length} Sätze digital, ${digital.reduce((n, s) => n + s.text.length, 0)} Zeichen.`);
  await ende();
}
saetze.push(...digital);
// Andere Themen (bisher nur Liste und Trockenlauf): Die Sätze der Fassungen „digital“ und „kauf“ zählen mit, damit die Schätzung stimmt (UNICORN-246).
if (!EINHORN) for (const m of ['digital', 'kauf']) if ((TOUR.material || {})[m]) saetze.push(...fassungSaetze(m));
// Stufe „Knifflig“ (UNICORN-420): Sätze, die im Block „knifflig“ anders lauten, bekommen den Schlüssel „….knifflig“ (wie im Spiel, aktStufe()).
function stufeSaetze() {
  if (!(TOUR.stationen || []).some((s) => s.knifflig)) return [];
  const box = { localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, location: { href: 'http://x/app/', search: '' }, console };
  vm.runInNewContext(readFileSync(WURZEL + 'app/party.js', 'utf8'), box, { timeout: 2000 });
  const P = { thema: TOUR.id, stufe: 'knifflig' }, D = JSON.parse(JSON.stringify(TOUR));
  D.stationen = TOUR.stationen.map((s, i) => box.Party.fassung(P, TOUR, i, 'a', true));
  const sb = { TOUR: D, TEXTE: null };
  vm.runInNewContext('var STATIONS=TOUR.stationen; var N=STATIONS.length;\n' + stueck('var T_START=', 'var TEXTE=texte();') + '\nTEXTE=texte();', sb, { timeout: 2000 });
  const alt = {}; for (const t of sandbox.TEXTE) alt[t.key] = t.text;
  return sb.TEXTE.filter((t) => t.key in alt && alt[t.key] !== t.text).map((t) => ({ key: t.key + '.knifflig', label: (t.label || '') + ' (knifflig)', text: t.text }));
}
saetze.push(...stufeSaetze());
// Themen ohne Erzähler: „Nein“ und „erst alle antippen“ spricht die Hauptfigur selbst (heldSagt() im Spiel), also auch aufnehmen.
if (!EINHORN && !((TOUR.erzaehler || {}).reihe || []).length) TOUR.stationen.forEach((st, i) => {
  if (st.alleZuerst) saetze.push({ key: 's' + i + '.zuerst', text: st.alleZuerst });
  for (const o of st.optionen || []) if (o.nein) saetze.push({ key: 's' + i + '.nein.' + o.id, text: o.nein });
});
const doppelt = saetze.map((s) => s.key).filter((k, i, l) => l.indexOf(k) !== i);
if (doppelt.length) fehler('Doppelte Schlüssel: ' + doppelt.join(', '));

// 3) Rollen zuordnen
const rollenDatei = EINHORN ? 'stimmen/rollen.json' : 'stimmen/rollen-' + THEMA + '.json';
if (!existsSync(WURZEL + rollenDatei)) fehler(rollenDatei + ' fehlt: Dort steht, welche Figur welchen Satz spricht.');
const rollen = JSON.parse(readFileSync(WURZEL + rollenDatei, 'utf8'));
function rolleFuer(k) {
  for (const [r, keys] of Object.entries(rollen.zuordnung || {})) if (keys.includes(k)) return r;
  for (const [p, r] of Object.entries(rollen.praefix || {})) if (k.startsWith(p)) return r;
  return rollen.standard;
}
for (const s of saetze) {
  s.rolle = rolleFuer(s.key);
  if (!rollen.figuren[s.rolle]) fehler('Rolle „' + s.rolle + '“ für ' + s.key + ' fehlt unter „figuren“.');
}
// Sätze mit mehreren Stimmen: Teile prüfen. Ändert sich der Text im Spiel, ohne dass die Teile nachgezogen sind, bricht der Lauf ab, bevor etwas erzeugt wird.
for (const [k, teile] of Object.entries(rollen.teile || {})) {
  const s = saetze.find((x) => x.key === k);
  if (!s) fehler('„teile“ nennt ' + k + ', diesen Satz gibt es nicht.');
  for (const t of teile) if (!rollen.figuren[t.rolle]) fehler('Rolle „' + t.rolle + '“ in „teile“ für ' + k + ' fehlt unter „figuren“.');
  if (teile.filter((t) => !t.laut).map((t) => t.text).join(' ') !== s.text) fehler('„teile“ für ' + k + ' ergeben zusammen nicht den Satz im Spiel: ' + s.text);
  s.teile = teile;
}
// Regie (UNICORN-384): stimmen/regie-<thema>.json, { "<Satz-Schlüssel>": "<Text mit [Anweisungen]>" }, bei „teile“ eine Liste (ein Text je Teil).
// Gesprochen wird der Regie-Text nur bei Figuren mit „regie“: true. Ohne die Anweisungen in eckigen Klammern muss er genau dem Satz im Spiel
// entsprechen, sonst bricht der Lauf ab, bevor etwas aufgenommen wird. Schalter je Figur: „modell“ (z. B. eleven_v4) und „regie“ in rollen*.json.
const regieDatei = 'stimmen/regie-' + THEMA + '.json';
const regie = existsSync(WURZEL + regieDatei) ? JSON.parse(readFileSync(WURZEL + regieDatei, 'utf8')) : {};
const glatt = (t) => String(t).replace(/\s+/g, ' ').trim().replace(/ ([,.!?;:…])/g, '$1');   // Leerzeichen vor Satzzeichen zählt nicht
const ohneRegie = (t) => glatt(String(t).replace(/\[[^\[\]]*\]/g, ' '));
for (const [k, r] of Object.entries(regie)) {
  if (k.startsWith('_')) continue;          // „_hinweis“ o. Ä.
  const s = saetze.find((x) => x.key === k);
  if (!s) fehler(regieDatei + ' nennt ' + k + ', diesen Satz gibt es nicht.');
  const soll = (s.teile || [{ text: s.text }]).map((t) => t.text);
  const ist = Array.isArray(r) ? r : [r];
  if (ist.length !== soll.length || ist.some((x) => typeof x !== 'string')) fehler(regieDatei + ': ' + k + ' braucht ' + (soll.length > 1 ? 'eine Liste mit ' + soll.length + ' Texten (einer je Teil)' : 'einen Text') + '.');
  ist.forEach((x, i) => { if (ohneRegie(x) !== glatt(soll[i])) fehler(regieDatei + ': ' + k + ' weicht ohne die Anweisungen vom Satz im Spiel ab. Im Spiel: „' + soll[i] + '“, Regie ohne Anweisungen: „' + ohneRegie(x) + '“'); });
  s.regie = ist;
}
for (const [r, f] of Object.entries(rollen.figuren)) {
  if (f.modell != null && !/^eleven_[a-z0-9_]{1,40}$/.test(f.modell)) fehler('„modell“ bei ' + r + ' in ' + rollenDatei + ' ist kein ElevenLabs-Modell: ' + f.modell);
  if (f.regie != null && typeof f.regie !== 'boolean') fehler('„regie“ bei ' + r + ' in ' + rollenDatei + ' muss true oder false sein.');
}
const teileVon = (s) => (s.teile || [{ rolle: s.rolle, text: s.text }]).map((t, i) => {
  const f = rollen.figuren[t.rolle];
  return f.regie && s.regie ? Object.assign({}, t, { sprich: s.regie[i] }) : t;
});
const zeichenVon = (s) => teileVon(s).reduce((n, t) => n + (t.sprich || t.text).length, 0);
// Erzeugen nur mit gewählter Stimme: Fehlt bei einer Figur, die spricht, die voice_id, wird nichts erzeugt (UNICORN-266).
const ohneStimme = [...new Set(saetze.flatMap((s) => teileVon(s).map((t) => t.rolle)))].filter((r) => !rollen.figuren[r].voice_id);
if (ohneStimme.length && !nurListe && !nurNeu) fehler('Für „' + THEMA + '“ geht bisher nur --liste und --neu: Die Stimme fehlt für ' + ohneStimme.join(', ') + ' (voice_id in ' + rollenDatei + ').');

if (nurListe) {
  for (const s of saetze) console.log(`${s.key.padEnd(18)} ${s.rolle.padEnd(10)} ${s.text}`);
  for (const [k, g] of Object.entries(rollen.geraeusche || {})) console.log(`${k.padEnd(18)} ${'geräusch'.padEnd(10)} ${g.text}`);
  console.log(`\n${saetze.length} Sätze, ${Object.keys(rollen.geraeusche || {}).length} Geräusche.`);
  await ende();
}

// 4) Erzeugen – nur, was sich an Text oder Stimme geändert hat
// Einhorn: eine große Datei, die stimmen/aufteilen.mjs in Pakete teilt. Andere Themen: gleich das Paket „basis“ und sein Index.
const ziel = EINHORN ? WURZEL + 'funkel-stimme.json' : WURZEL + 'stimmen/pakete/' + THEMA + '-basis.json';
const alt = existsSync(ziel) ? JSON.parse(readFileSync(ziel, 'utf8')) : { clips: {} };
const MODELL = rollen.modell || 'eleven_multilingual_v2';
const FORMAT = 'mp3_44100_64';
const aus = { version: 2, rate: 1, clips: {} };
const VORLAUF = 250;   // ms Stille vor jedem Satz, sonst verschluckt das iPad (v. a. mit Bluetooth) die erste Silbe
// Gleicher Text, gleiche Stimme, gleiche Einstellungen = gleiche Fassung: eine Aufnahme reicht, auch unter zwei Schlüsseln (UNICORN-266).
const fertig = new Map();
for (const c of Object.values(alt.clips || {})) if (c && c.h && c.rolle !== 'geraeusch' && c.vorlauf === VORLAUF && !fertig.has(c.h)) fertig.set(c.h, c);

// Fassung eines Satzes. Mit einer Stimme unverändert wie bisher, sonst würden alle alten Aufnahmen neu erzeugt.
// Figuren mit eigenem Modell oder Regie (UNICORN-384) bekommen eine eigene Fassung; alle anderen behalten ihren Fingerabdruck.
const stimmeVon = (t) => {
  const f = rollen.figuren[t.rolle];
  const grund = [t.text, f.voice_id, f.einstellungen || {}];
  return f.modell || f.regie ? [...grund, { modell: f.modell || MODELL, regie: t.sprich || '' }] : grund;
};
const PAUSE = 300;     // ms zwischen zwei Teilen mit verschiedenen Stimmen
// Sätze mit mehreren Stimmen enden auf „-t“: Fassung mit Zeiten (UNICORN-523). So holen Geräte mit einer älteren Aufnahme die neue von selbst.
const fassungVon = (s) => createHash('sha256').update(JSON.stringify(s.teile ? ['teile', PAUSE, teileVon(s).map(stimmeVon), MODELL, FORMAT] : [...stimmeVon(teileVon(s)[0]), MODELL, FORMAT])).digest('hex').slice(0, 16) + (s.teile ? '-t' : '');
// Wer ab welcher Sekunde der fertigen Aufnahme spricht: Die Teile haben feste 128 kbit/s, ihre Länge steckt also in der Größe. Gewechselt wird mit Beginn der Pause.
const zeitenVon = (s, stuecke) => { let t = VORLAUF / 1000; return s.teile.map((x, i) => { const ab = i ? Math.round((t - PAUSE / 1000) * 100) / 100 : 0; t += stuecke[i].length * 8 / 128000; return [x.rolle, ab]; }); };

function mitPause(mp3) {       // Stille hinter einen Teil hängen; ohne Xing-Kopf, damit sich die Teile aneinanderreihen lassen
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', 'pipe:0', '-af', `apad=pad_dur=${PAUSE / 1000}`, '-c:a', 'libmp3lame', '-b:a', '128k', '-ar', '44100', '-ac', '1', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', 'pipe:1'], { input: mp3, maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0 || !r.stdout || r.stdout.length < 1000) fehler('ffmpeg fehlt oder scheitert, kein Zusammensetzen möglich: ' + String(r.error || r.stderr || '').slice(0, 300));
  return r.stdout;
}
function mitVorlauf(mp3) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', 'pipe:0', '-af', `adelay=${VORLAUF}:all=1`, '-c:a', 'libmp3lame', '-b:a', '64k', '-ar', '44100', '-f', 'mp3', 'pipe:1'], { input: mp3, maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0 || !r.stdout || r.stdout.length < 1000) { fehler('ffmpeg fehlt oder scheitert, kein Vorlauf möglich: ' + String(r.error || r.stderr || '').slice(0, 300)); }
  return r.stdout;
}
if (nurNeu) {                                   // Trockenlauf: welche Sätze kosten Credits?
  let zeichen = 0, n = 0;
  const geteilt = [];
  for (const s of saetze) {
    const fassung = fassungVon(s);
    const vorher = alt.clips && alt.clips[s.key];
    if (vorher && vorher.h === fassung) continue;
    if (fertig.has(fassung)) { geteilt.push(s); continue; }      // dieselbe Aufnahme gibt es schon unter einem anderen Schlüssel
    fertig.set(fassung, true);
    n++; zeichen += zeichenVon(s); console.log(`neu: ${s.key.padEnd(20)} ${[...new Set(teileVon(s).map((t) => t.rolle))].join('+').padEnd(10)} ${s.text}`);
  }
  const weg = Object.keys(alt.clips || {}).filter((k) => !saetze.some((s) => s.key === k) && !(rollen.geraeusche || {})[k]);
  console.log(`\n${n} Sätze neu, ${zeichen} Zeichen. Nicht mehr gebraucht: ${weg.length ? weg.join(', ') : 'keine'}.`);
  if (geteilt.length) console.log(`Gleicher Text, nur einmal aufgenommen: ${geteilt.length} Sätze, ${geteilt.reduce((z, x) => z + x.text.length, 0)} Zeichen gespart (${geteilt.map((x) => x.key).join(', ')}).`);
  if (ohneStimme.length) console.log(`Noch keine Stimme gewählt für: ${ohneStimme.join(', ')}. Erzeugt wird erst mit voice_id in ${rollenDatei}.`);
  await ende();
}
// Aus dem ElevenLabs-Verlauf (PBIM-74): VERLAUF_STUNDEN=24 holt Aufnahmen der letzten 24 Stunden mit gleichem Text, gleicher Stimme
// und gleichem Modell, statt sie neu zu bezahlen (z. B. wenn ein Lauf nach dem Erzeugen beim Einchecken scheiterte). Kostet keine Punkte.
const VERLAUF_STUNDEN = Number(process.env.VERLAUF_STUNDEN || 0);
const verlauf = new Map();
const verlaufKey = (voice, modell, text) => voice + '|' + modell + '|' + text;
if (VERLAUF_STUNDEN > 0) {
  const ab = Date.now() / 1000 - VERLAUF_STUNDEN * 3600;
  for (const voice of new Set(Object.values(rollen.figuren).map((g) => g.voice_id).filter(Boolean))) {
    let nach = '', seiten = 0;
    while (seiten++ < 20) {
      const r = await fetch(`https://api.elevenlabs.io/v1/history?page_size=1000&voice_id=${voice}${nach ? '&start_after_history_item_id=' + nach : ''}`, { headers: { 'xi-api-key': apiKey } });
      if (!r.ok) { console.log(`Verlauf für ${voice} nicht lesbar: HTTP ${r.status}`); break; }
      const d = await r.json();
      let zuAlt = false;
      for (const h of d.history || []) {
        if (h.date_unix < ab) { zuAlt = true; continue; }
        const k = verlaufKey(h.voice_id, h.model_id, h.text);
        if (!verlauf.has(k)) verlauf.set(k, h.history_item_id);   // neueste zuerst
      }
      if (zuAlt || !d.has_more || !d.last_history_item_id) break;
      nach = d.last_history_item_id;
    }
  }
  console.log(`Verlauf: ${verlauf.size} Aufnahmen der letzten ${VERLAUF_STUNDEN} Stunden gefunden.`);
}
let ausVerlauf = 0;

let neu = 0, behalten = 0, geteilt = 0;
const fehlerListe = [];   // Fehler bei einzelnen Sätzen brechen nicht ab: Erzeugtes wird trotzdem gespeichert

for (const s of saetze) {
  const f = rollen.figuren[s.rolle];
  const fassung = fassungVon(s);
  const vorher = alt.clips && alt.clips[s.key];
  if (vorher && vorher.h === fassung) {
    if (vorher.vorlauf !== VORLAUF) {          // ältere Fassung ohne Vorlauf: nachrüsten, kostet keine Credits
      const p = mitVorlauf(b(vorher.b64));
      if (p) { vorher.b64 = p.toString('base64'); vorher.vorlauf = VORLAUF; vorher.h = fassung; }
    }
    aus.clips[s.key] = vorher; behalten++; continue;
  }
  const gleich = fertig.get(fassung);
  if (gleich) {            // dieselbe Aufnahme unter einem zweiten Schlüssel ablegen, kostet keine Credits
    aus.clips[s.key] = Object.assign({}, gleich, { rate: f.tempo || 1, rolle: s.rolle }); geteilt++;
    console.log(`geteilt: ${s.key} (${s.rolle})`); continue;
  }

  const stuecke = [];
  let abgelehnt = '';
  for (const t of teileVon(s)) {
    const g = rollen.figuren[t.rolle];
    const id = verlauf.get(verlaufKey(g.voice_id, g.modell || MODELL, t.sprich || t.text));
    if (id) {
      const v = await fetch(`https://api.elevenlabs.io/v1/history/${id}/audio`, { headers: { 'xi-api-key': apiKey } });
      if (v.ok) { stuecke.push(Buffer.from(await v.arrayBuffer())); ausVerlauf++; continue; }
    }
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${g.voice_id}?output_format=${FORMAT}`, {
      method: 'POST',
      headers: { 'xi-api-key': apiKey, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({ text: t.sprich || t.text, model_id: g.modell || MODELL, voice_settings: g.einstellungen || undefined }),
    });
    if (!r.ok) { abgelehnt = `ElevenLabs lehnt ${s.key} (${t.rolle}) ab: HTTP ${r.status} ${(await r.text()).slice(0, 300)}`; break; }
    stuecke.push(Buffer.from(await r.arrayBuffer()));
  }
  if (abgelehnt) { fehlerListe.push(abgelehnt); if (vorher) aus.clips[s.key] = vorher; continue; }
  const mitStille = s.teile ? stuecke.map(mitPause) : stuecke;
  let mp3 = s.teile ? Buffer.concat(mitStille) : stuecke[0];
  const gepolstert = mitVorlauf(mp3);
  if (gepolstert) mp3 = gepolstert;
  aus.clips[s.key] = { type: 'audio/mpeg', b64: mp3.toString('base64'), rate: f.tempo || 1, h: fassung, rolle: s.rolle, vorlauf: gepolstert ? VORLAUF : 0 };
  if (s.teile) aus.clips[s.key].teile = zeitenVon(s, mitStille);
  if (gepolstert) fertig.set(fassung, aus.clips[s.key]);
  neu++;
  console.log(`neu: ${s.key} (${s.rolle}, ${Math.round(mp3.length / 1024)} KB)`);
}

// 5) Geräusche (z. B. Kakapups' Pupse) über ElevenLabs Sound Effects
for (const [k, g] of Object.entries(rollen.geraeusche || {})) {
  const fassung = createHash('sha256').update(JSON.stringify(['geraeusch', g.text, g.dauer, FORMAT])).digest('hex').slice(0, 16);
  const vorher = alt.clips && alt.clips[k];
  if (vorher && vorher.h === fassung) { aus.clips[k] = vorher; behalten++; continue; }
  const r = await fetch(`https://api.elevenlabs.io/v1/sound-generation?output_format=${FORMAT}`, {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({ text: g.text, duration_seconds: g.dauer, prompt_influence: 0.6 }),
  });
  if (!r.ok) { fehlerListe.push(`ElevenLabs lehnt Geräusch ${k} ab: HTTP ${r.status} ${(await r.text()).slice(0, 300)}`); if (vorher) aus.clips[k] = vorher; continue; }
  const mp3 = Buffer.from(await r.arrayBuffer());
  aus.clips[k] = { type: 'audio/mpeg', b64: mp3.toString('base64'), rate: 1, h: fassung, rolle: 'geraeusch', vorlauf: VORLAUF };
  neu++;
  console.log(`neu: ${k} (Geräusch, ${Math.round(mp3.length / 1024)} KB)`);
}

writeFileSync(ziel, JSON.stringify(aus));
if (!EINHORN) {          // Index wie stimmen/aufteilen.mjs: Spiel und Bereit-Check laden nur, was fehlt oder neu ist
  const index = { basis: Object.fromEntries(Object.keys(aus.clips).sort().map((k) => [k, aus.clips[k].h || ''])) };
  writeFileSync(WURZEL + 'stimmen/pakete/' + THEMA + '-index.json', JSON.stringify(index, null, 1) + '\n');
  startPaket(THEMA);     // für „Station 1 testen“ (UNICORN-512)
}
console.log(`\nFertig: ${neu} neu erzeugt (davon ${ausVerlauf} Teile aus dem Verlauf, ohne Punkte), ${geteilt} geteilt, ${behalten} unverändert, ${saetze.length} Sätze insgesamt.`);
if (fehlerListe.length) fehler(fehlerListe.length + ' Sätze fehlen (das Übrige ist gespeichert): ' + fehlerListe.join(' | '));
