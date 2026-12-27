// Detektiv-Stimmen (UNICORN-398, Teil 2 von UNICORN-336): Kommissarin Krümel spricht mit Maria, Dackel Schnuffel mit Nikolaus,
// beide eleven_v4 mit Regie (Wahl Felix in UNICORN-388). „Schnuffel sagt:“ fällt weg, Schnuffel spricht selbst.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
let fehler = 0; const ok = (b, t) => { console.log((b ? 'ok   ' : 'FEHL ') + t); if (!b) fehler++; };
const wurzel = path.join(__dirname, '..');
const lies = (p) => JSON.parse(fs.readFileSync(path.join(wurzel, p), 'utf8'));
const rollen = lies('stimmen/rollen-detektiv.json'), tour = lies('app/themen/detektiv/tour.json');
const k = rollen.figuren.kruemel, s = rollen.figuren.schnuffel;
ok(k.voice_id === 'BzlFz2ECxs3AuwflSpSK' && k.modell === 'eleven_v4' && k.regie === true, 'Krümel: Maria, eleven_v4, Regie an');
ok(s.voice_id === 'uYBtrwzOqK8qaectN0V2' && s.modell === 'eleven_v4' && s.regie === true, 'Schnuffel: Nikolaus, eleven_v4, Regie an');
ok(!/Schnuffel sagt/.test(JSON.stringify(tour)), 'Kein „Schnuffel sagt:“ mehr im Text, Schnuffel spricht selbst');
ok(rollen.zuordnung.schnuffel.join() === 's0.b' && ['s3.antwort', 's6.weg', 's6.f2'].every((x) => rollen.teile[x].some((t) => t.rolle === 'schnuffel')), 'Schnuffel spricht an Station 1, 4, 6 und 7');
ok(tour.stimmen.rollen === 'stimmen/rollen-detektiv.json' && tour.stimmen.live.rolle === 'kruemel', 'tour.json nennt die Rollen, Ortsansagen spricht Krümel');
const ns = tour.namenSaetze;
ok(ns && ns.stimme === k.voice_id && ns.modell === k.modell && JSON.stringify(ns.einstellungen) === JSON.stringify(k.einstellungen) && ns.pronomen === 'sie',
  'Namens-Sätze: gleiche Stimme, gleiches Modell wie Krümel, „sie“');
const liste = execFileSync('node', ['stimmen/erzeugen.mjs', '--thema', 'detektiv', '--liste'], { cwd: wurzel, encoding: 'utf8', env: Object.assign({}, process.env, { ELEVENLABS_API_KEY: '', GITHUB_ACTIONS: '' }) });
const n = (liste.match(/(\d+) Sätze/) || [])[1];
const regie = lies('stimmen/regie-detektiv.json');
ok(n && Object.keys(regie).length === Number(n), 'Regie für jeden der ' + n + ' Sätze');
// Aufnahmen: sobald das Paket da ist, hat jeder Satz einen Clip
const basis = path.join(wurzel, 'stimmen/pakete/detektiv-basis.json');
if (fs.existsSync(basis)) {
  const clips = Object.keys(JSON.parse(fs.readFileSync(basis, 'utf8')).clips || {});
  const fehlt = Object.keys(regie).filter((x) => !clips.includes(x));
  ok(!fehlt.length, 'Jeder Satz ist aufgenommen' + (fehlt.length ? ' (fehlt: ' + fehlt.join(', ') + ')' : ''));
} else ok(false, 'Aufnahmen fehlen: Ablauf „Stimmen erzeugen“ mit thema=detektiv starten');
process.exit(fehler ? 1 : 0);
