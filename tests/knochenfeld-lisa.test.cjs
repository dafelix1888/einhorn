// Knochenfeld spricht mit Lisa (UNICORN-391, Teil 8 von UNICORN-382): eleven_v4 mit Regie. Pieps behält seine Stimme (Wahl in UNICORN-388).
// Namens-Sätze und Ortsansagen der Dino-Schatzsuche nehmen dieselbe Stimme und dasselbe Modell.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
let fehler = 0; const ok = (b, t) => { console.log((b ? 'ok   ' : 'FEHL ') + t); if (!b) fehler++; };
const wurzel = path.join(__dirname, '..');
const lies = (p) => JSON.parse(fs.readFileSync(path.join(wurzel, p), 'utf8'));
const LISA = 'p2Wol3C7j3rHbfOrbL18';
const rollen = lies('stimmen/rollen-dino.json');
const f = rollen.figuren.knochenfeld;
ok(f.voice_id === LISA && f.modell === 'eleven_v4' && f.regie === true, 'Knochenfeld: Lisa, eleven_v4, Regie an');
ok(rollen.figuren.pieps.voice_id === 'eRExbYUuATnn9e2um0J1' && !rollen.figuren.pieps.regie, 'Pieps: heutige Stimme bleibt');
const ns = lies('app/themen/dino/tour.json').namenSaetze;
ok(ns.stimme === f.voice_id && ns.modell === f.modell && JSON.stringify(ns.einstellungen) === JSON.stringify(f.einstellungen),
  'Namens-Sätze und Ortsansagen: gleiche Stimme, gleiches Modell, gleiche Einstellungen wie Knochenfeld');
const neu = execFileSync('node', ['stimmen/erzeugen.mjs', '--thema', 'dino', '--neu'], { cwd: wurzel, encoding: 'utf8', env: Object.assign({}, process.env, { ELEVENLABS_API_KEY: '', GITHUB_ACTIONS: '' }) });
const zeilen = neu.split('\n').filter((z) => /^neu:/.test(z));
const fremd = zeilen.filter((z) => !/^neu:\s+\S+\s+(\S+\+)?knochenfeld(\+\S+)?\s/.test(z));
ok(!fremd.length, 'Neu aufzunehmen sind nur Sätze mit Knochenfeld (' + zeilen.length + ')' + (fremd.length ? ': ' + fremd.join(' | ') : ''));
process.exit(fehler ? 1 : 0);
