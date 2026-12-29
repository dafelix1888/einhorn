// Funkel spricht mit Emilia (UNICORN-389, Teil 6 von UNICORN-382): eleven_v4 mit Regie, nur bei Funkel.
// Namens-Sätze, Ortsansagen und die Hörprobe „namen-beispiel“ nehmen dieselbe Stimme und dasselbe Modell.
// Die Nebenfiguren bleiben, sonst würden 175 Sätze unnötig neu aufgenommen.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
let fehler = 0; const ok = (b, t) => { console.log((b ? 'ok   ' : 'FEHL ') + t); if (!b) fehler++; };
const wurzel = path.join(__dirname, '..');
const lies = (p) => JSON.parse(fs.readFileSync(path.join(wurzel, p), 'utf8'));
const EMILIA = 'ghgFyr7gmpr57xyTgX9q';
const rollen = lies('stimmen/rollen.json');
const f = rollen.figuren.funkel;
ok(f.voice_id === EMILIA && f.modell === 'eleven_v4' && f.regie === true, 'Funkel: Emilia, eleven_v4, Regie an');
const andere = Object.entries(rollen.figuren).filter(([k, x]) => k !== 'funkel' && (x.voice_id === EMILIA || x.modell || x.regie));
ok(!andere.length, 'Nebenfiguren unverändert' + (andere.length ? ': ' + andere.map((x) => x[0]).join(', ') : ''));
ok(rollen.modell === 'eleven_multilingual_v2', 'Grund-Modell bleibt für die Nebenfiguren');
const ns = lies('app/themen/einhorn/tour.json').namenSaetze;
ok(ns.stimme === f.voice_id && ns.modell === f.modell && JSON.stringify(ns.einstellungen) === JSON.stringify(f.einstellungen),
  'Namens-Sätze und Ortsansagen: gleiche Stimme, gleiches Modell, gleiche Einstellungen wie Funkel');
require(path.join(wurzel, 'app/namen-kern.js')); const K = globalThis.NamenKern;
const s = K.stimme(ns, { voice_id: ns.stimme, modell: 'eleven_multilingual_v2', einstellungen: {}, vorweg: '<break time="0.3s" /> ' });
ok(s && s.voice_id === EMILIA && s.modell === 'eleven_v4' && s.vorweg === '' && s.stille === 300, 'Namens-Sätze: ohne <break>, dafür Stille vorweg');
const b = fs.readFileSync(path.join(wurzel, 'stimmen/beispiel.mjs'), 'utf8');
ok(/text-to-speech\/\$\{ns\.stimme\}/.test(b) && /model_id: ns\.modell/.test(b) && /voice_settings: ns\.einstellungen/.test(b), 'Hörprobe nimmt Stimme, Modell und Einstellungen der Namens-Sätze (UNICORN-514)');
const neu = execFileSync('node', ['stimmen/erzeugen.mjs', '--neu'], { cwd: wurzel, encoding: 'utf8' });
const zeilen = neu.split('\n').filter((z) => /^neu:/.test(z));
const fremd = zeilen.filter((z) => !/^neu:\s+(\S+\s+funkel|e\.rudi\.s\S+\.digital\s+rudi)\s/.test(z));
ok(!fremd.length, 'Neu aufzunehmen sind nur Sätze von Funkel und Rudis sieben digitale (UNICORN-478) (' + zeilen.length + ')' + (fremd.length ? ': ' + fremd.join(' | ') : ''));
process.exit(fehler ? 1 : 0);
