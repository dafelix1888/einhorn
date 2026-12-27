// Kringel spricht mit Rufus (UNICORN-390, Teil 7 von UNICORN-382): eleven_v4 mit Regie, Übergangsstimme (PBIM-69) entfernt.
// Namens-Sätze und Ortsansagen der Piraten nehmen dieselbe Stimme und dasselbe Modell.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
let fehler = 0; const ok = (b, t) => { console.log((b ? 'ok   ' : 'FEHL ') + t); if (!b) fehler++; };
const wurzel = path.join(__dirname, '..');
const lies = (p) => JSON.parse(fs.readFileSync(path.join(wurzel, p), 'utf8'));
const RUFUS = '6H3bSMYtaOIq4PGDaXum';
const rollen = lies('stimmen/rollen-piraten.json');
const f = rollen.figuren.kringel;
ok(f.voice_id === RUFUS && f.modell === 'eleven_v4' && f.regie === true, 'Kringel: Rufus, eleven_v4, Regie an');
ok(!f.ersatz, 'Kringel: Übergangsstimme (PBIM-69) entfernt');
const ns = lies('app/themen/piraten/tour.json').namenSaetze;
ok(ns.stimme === f.voice_id && ns.modell === f.modell && JSON.stringify(ns.einstellungen) === JSON.stringify(f.einstellungen),
  'Namens-Sätze und Ortsansagen: gleiche Stimme, gleiches Modell, gleiche Einstellungen wie Kringel');
const neu = execFileSync('node', ['stimmen/erzeugen.mjs', '--thema', 'piraten', '--neu'], { cwd: wurzel, encoding: 'utf8', env: Object.assign({}, process.env, { ELEVENLABS_API_KEY: '', GITHUB_ACTIONS: '' }) });
const zeilen = neu.split('\n').filter((z) => /^neu:/.test(z));
const fremd = zeilen.filter((z) => !/^neu:\s+\S+\s+kringel\s/.test(z));
ok(!fremd.length, 'Neu aufzunehmen sind nur Sätze von Kringel (' + zeilen.length + ')' + (fremd.length ? ': ' + fremd.join(' | ') : ''));
process.exit(fehler ? 1 : 0);
