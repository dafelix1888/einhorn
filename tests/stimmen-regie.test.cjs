// Stimmen-Technik (UNICORN-384, Teil 1 von UNICORN-382). Läuft ohne Netz und ohne Schlüssel, erzeugt nie etwas.
// 1. Regie-Datei je Thema (stimmen/regie-<thema>.json) und Schalter je Figur („modell“, „regie“ in rollen*.json):
//    Ohne Schalter bleibt jeder Fingerabdruck gleich, mit Schalter werden nur die Sätze dieser Figur neu.
//    Weicht ein Regie-Text ohne [Anweisungen] vom Satz im Spiel ab, bricht der Lauf vor der Aufnahme ab.
// 2. Namens-Sätze: Stimme, Modell und Einstellungen aus namenSaetze (K.stimme), Stille statt <break …> bei neueren Modellen.
// 3. Ortsansagen (worker/stimmen.js): Stimme, Rolle und Vorlagen je Thema aus tour.json, Einhorn unverändert.
const { spawnSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const R = path.join(__dirname, '..');
let fehler = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FEHLER ') + t); if (!c) fehler++; };
const lies = (f) => fs.readFileSync(path.join(R, f), 'utf8');

// Arbeitskopie: erzeugen.mjs liest relativ zu sich selbst, die App kommt per Verweis dazu.
// Rollen und Fingerabdrücke der Dino-Aufnahmen sind auf dem Stand vor UNICORN-391 eingefroren (tests/daten/regie-dino-*.json),
// damit der Test nicht vom Umschalten der echten Stimmen abhängt.
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'regie-'));
fs.mkdirSync(path.join(T, 'stimmen'));
fs.copyFileSync(path.join(R, 'stimmen/erzeugen.mjs'), path.join(T, 'stimmen/erzeugen.mjs'));
fs.copyFileSync(path.join(R, 'stimmen/start-paket.mjs'), path.join(T, 'stimmen/start-paket.mjs'));
fs.symlinkSync(path.join(R, 'app'), path.join(T, 'app'));
fs.mkdirSync(path.join(T, 'stimmen/pakete'));
fs.copyFileSync(path.join(R, 'tests/daten/regie-dino-basis.json'), path.join(T, 'stimmen/pakete/dino-basis.json'));
const rollenEcht = JSON.parse(lies('tests/daten/regie-dino-rollen.json'));
const setze = (rollen, regie) => {
  fs.writeFileSync(path.join(T, 'stimmen/rollen-dino.json'), JSON.stringify(rollen));
  const rd = path.join(T, 'stimmen/regie-dino.json');
  if (regie) fs.writeFileSync(rd, JSON.stringify(regie)); else if (fs.existsSync(rd)) fs.unlinkSync(rd);
};
const lauf = (args) => spawnSync('node', ['stimmen/erzeugen.mjs', '--thema', 'dino', ...args], { cwd: T, encoding: 'utf8', env: Object.assign({}, process.env, { ELEVENLABS_API_KEY: '', GITHUB_ACTIONS: '' }) });
const neu = (r) => +((/(\d+) Sätze neu/.exec(r.stdout) || [])[1] ?? -1);
const neuKeys = (r) => r.stdout.split('\n').filter((z) => z.startsWith('neu: ')).map((z) => z.split(/\s+/)[1]);

try {
  setze(rollenEcht, null);
  const liste = lauf(['--liste']).stdout.split('\n').filter((z) => /^\S+\s+\S+\s+\S/.test(z) && !/Sätze/.test(z));
  const satz = (k) => liste.find((z) => z.split(/\s+/)[0] === k).replace(/^\S+\s+\S+\s+/, '');
  const s0a = satz('s0.a'), teilKey = Object.keys(rollenEcht.teile)[0], teile = rollenEcht.teile[teilKey];
  const kSaetze = liste.filter((z) => z.split(/\s+/)[1] === 'knochenfeld').length;
  const mitRegie = s0a.replace('Hallo, Forscher-Team!', '[aufgeregt] Hallo, Forscher-Team! [kichert]');
  const regie = { _hinweis: 'Test', 's0.a': mitRegie, [teilKey]: teile.map((t, i) => (i === 0 ? '[flüsternd] ' : '') + t.text) };

  // 1a. Regie-Datei ohne Schalter: nichts neu, Fingerabdrücke bleiben
  // Die Texte kommen aus der heutigen tour.json, die Fingerabdrücke sind eingefroren: Seither geänderte Sätze zählen hier als neu (UNICORN-455).
  setze(rollenEcht, null);
  const seither = lauf(['--neu']), anders = neuKeys(seither);
  ok(seither.status === 0 && neu(seither) === anders.length && anders.length < liste.length / 4 && !anders.includes('s0.a'), 'Ohne Regie und Schalter: neu nur die seither geänderten Sätze (' + (anders.join(', ') || 'keine') + ')');
  setze(rollenEcht, regie);
  ok(neuKeys(lauf(['--neu'])).join() === anders.join(), 'Regie-Datei allein ändert nichts: kein Satz kommt dazu');

  // 1b. Schalter je Figur: nur die Sätze dieser Figur werden neu, Pieps bleibt
  const mit = JSON.parse(JSON.stringify(rollenEcht));
  mit.figuren.knochenfeld.modell = 'eleven_v4'; mit.figuren.knochenfeld.regie = true;
  setze(mit, regie);
  const r = lauf(['--neu']), keys = neuKeys(r);
  ok(r.status === 0 && neu(r) > 0 && neu(r) <= kSaetze + Object.keys(rollenEcht.teile).length, 'Knochenfeld mit eleven_v4 und Regie: ' + neu(r) + ' Sätze neu (höchstens ihre eigenen)');
  ok(keys.includes('s0.a') && keys.includes(teilKey), 'Neu sind ihre Sätze, auch der mit zwei Stimmen');
  const nurPieps = Object.entries(rollenEcht.teile).filter(([, t]) => t.every((x) => x.rolle !== 'knochenfeld')).map(([k]) => k);
  ok(nurPieps.every((k) => !keys.includes(k)), 'Sätze ohne Knochenfeld bleiben unverändert');
  const s0aZeile = r.stdout.split('\n').find((z) => z.startsWith('neu: s0.a '));
  ok(/(\d+) Zeichen/.test(r.stdout) && s0aZeile, 'Trockenlauf zählt die Zeichen mit Regie');
  setze(rollenEcht, regie);

  // 1c. Abbruch bei abweichendem Text, vor jeder Aufnahme
  setze(mit, { 's0.a': mitRegie.replace('Dino-Ei', 'Drachen-Ei') });
  const a = lauf(['--neu']);
  ok(a.status === 1 && /weicht ohne die Anweisungen vom Satz im Spiel ab/.test(a.stderr) && !/Sätze neu/.test(a.stdout), 'Abweichender Text: Lauf bricht vor der Aufnahme ab');
  setze(mit, { [teilKey]: teile.map((t) => t.text).join(' ') });
  ok(lauf(['--neu']).status === 1, 'Satz mit zwei Stimmen braucht eine Liste, ein Text je Teil');
  setze(mit, { 'gibtsnicht.x': 'Hallo.' });
  ok(lauf(['--neu']).status === 1, 'Unbekannter Schlüssel in der Regie-Datei: Abbruch');
  const kaputt = JSON.parse(JSON.stringify(rollenEcht)); kaputt.figuren.knochenfeld.modell = 'v4; rm';
  setze(kaputt, null);
  ok(lauf(['--neu']).status === 1, 'Kaputtes „modell“: Abbruch');
  // Ohne Schlüssel wird nie etwas erzeugt
  setze(mit, regie);
  const echt = lauf([]);
  ok(echt.status === 1 && /ELEVENLABS_API_KEY fehlt/.test(echt.stderr), 'Ohne Schlüssel kein Erzeugen');
} finally { fs.rmSync(T, { recursive: true, force: true }); }

// 1d. Im Repo: alle Regie-Dateien passen. Neu aufzunehmen sind höchstens Sätze der Figuren, die schon umgeschaltet sind
// („regie“ in rollen*.json: Funkel UNICORN-389, Kringel UNICORN-390, Knochenfeld UNICORN-391, die anderen folgen in ihren Teilen von UNICORN-382).
const ROLLEN = { einhorn: 'rollen.json', piraten: 'rollen-piraten.json', dino: 'rollen-dino.json', ritter: 'rollen-ritter.json' };
for (const t of ['einhorn', 'piraten', 'dino', 'ritter']) {
  const um = Object.entries(JSON.parse(lies('stimmen/' + ROLLEN[t])).figuren).filter(([, f]) => f.regie).map(([k]) => k);
  const r = spawnSync('node', ['stimmen/erzeugen.mjs', '--thema', t, '--neu'], { cwd: R, encoding: 'utf8', env: Object.assign({}, process.env, { ELEVENLABS_API_KEY: '', GITHUB_ACTIONS: '' }) });
  const fremd = r.stdout.split('\n').filter((z) => /^neu:/.test(z) && !(z.split(/\s+/)[2] || '').split('+').some((r) => um.includes(r)) && !/^neu:\s+e\.rudi\.s\S+\.digital\s/.test(z));   // Rudi liest seit UNICORN-478 von Anfang an vor: seine sieben Sätze für „Ganz digital“
  ok(r.status === 0 && !fremd.length && (um.length || /\n0 Sätze neu/.test(r.stdout)), t + ': neu höchstens Sätze von ' + (um.join(', ') || 'niemandem'));
}

// 2. Namens-Sätze
require(path.join(R, 'app/namen-kern.js'));
const K = globalThis.NamenKern;
const G = { voice_id: 'cgSgspJ2msm6clMCkdW9', modell: 'eleven_multilingual_v2', einstellungen: { stability: 0.6 }, vorweg: '<break time="0.3s" /> ' };
(async () => {
  const s1 = K.stimme({}, G);
  ok(JSON.stringify(s1) === JSON.stringify(G) && await K.schluessel(s1, 'Hallo Emma') === await K.schluessel(G, 'Hallo Emma'), 'Namen: ohne Angaben gleiche Stimme, gleicher Speicher-Schlüssel');
  const s4 = K.stimme({ modell: 'eleven_v4', einstellungen: { stability: 0.5, use_speaker_boost: true } }, G);
  ok(s4.modell === 'eleven_v4' && s4.vorweg === '' && s4.stille === 300 && s4.einstellungen.stability === 0.5, 'Namen: Modell und Einstellungen aus den Daten, bei eleven_v4 Stille statt <break>');
  ok(await K.schluessel(s4, 'Hallo Emma') !== await K.schluessel(G, 'Hallo Emma'), 'Namen: anderes Modell = anderer Schlüssel');
  ok(K.stimme({ modell: 'kaputt!' }, G) === null && K.stimme({ einstellungen: { stability: 9 } }, G) === null && K.stimme({}, { ...G, voice_id: 'x' }) === null, 'Namen: kaputte Angaben = keine Stimme (keine Credits)');
  const st = K.stilleMp3(300);
  ok(st.length === 208 * 12 && st[0] === 0xFF && st[1] === 0xFB && st[208] === 0xFF, 'Namen: Stille als MP3-Rahmen (12 × 26 ms)');
  const srv = lies('supabase/functions/namen/index.ts');
  ok(/K\.stimme\(v, grund\)/.test(srv) && /K\.stilleMp3\(stimme\.stille\)/.test(srv), 'Function: Stimme aus den Daten, Stille vorweg');
  ok(lies('app/namen-kern.js') === lies('supabase/functions/namen/namen-kern.js'), 'Kern für App und Function gleich');
  for (const t of ['einhorn', 'piraten', 'dino', 'ritter']) {
    const v = JSON.parse(lies('app/themen/' + t + '/tour.json')).namenSaetze;
    const s = K.stimme(v, v.stimme ? { ...G, voice_id: v.stimme } : G);
    if (t === 'einhorn') ok(s && s.voice_id === 'ghgFyr7gmpr57xyTgX9q' && s.modell === 'eleven_v4' && s.stille === 300, t + ': Namens-Sätze mit Emilia und eleven_v4 (UNICORN-389)');
    else if (t === 'piraten') ok(s && s.voice_id === '6H3bSMYtaOIq4PGDaXum' && s.modell === 'eleven_v4' && s.stille === 300, t + ': Namens-Sätze mit Rufus und eleven_v4 (UNICORN-390)');
    else if (t === 'dino') ok(s && s.voice_id === 'p2Wol3C7j3rHbfOrbL18' && s.modell === 'eleven_v4' && s.stille === 300, t + ': Namens-Sätze mit Lisa und eleven_v4 (UNICORN-391)');
    else ok(s && s.voice_id === 'oxnbzdXqVokeUrUyaExS' && s.modell === 'eleven_v4' && s.stille === 300, t + ': Namens-Sätze mit Mortimer und eleven_v4 (UNICORN-392)');
  }

  // 3. Ortsansagen-Worker, ohne Netz
  const speicher = new Map(); let rufe = [];
  globalThis.caches = { default: { match: async (k) => { const v = speicher.get(String(k.href || k.url)); return v && v.clone(); }, put: async (k, r) => { speicher.set(String(k.href || k.url), new Response(await r.arrayBuffer())); } } };
  const touren = {}; for (const t of ['einhorn', 'piraten', 'dino']) touren[t] = JSON.parse(lies('app/themen/' + t + '/tour.json'));
  globalThis.fetch = async (u, o) => {
    u = String(u); rufe.push({ u, o });
    const m = /\/themen\/([a-z-]+)\/tour\.json$/.exec(u);
    if (m) return touren[m[1]] ? new Response(JSON.stringify(touren[m[1]])) : new Response('weg', { status: 404 });
    if (u.startsWith('https://api.elevenlabs.io/')) return new Response(new Uint8Array(2000).fill(7));
    return new Response('?', { status: 500 });
  };
  const W = (await import(path.join(R, 'worker', 'stimmen.js'))).default;
  const env = { ERLAUBTE_URSPRUENGE: 'https://schatzweg.de', ELEVENLABS_API_KEY: 'x' };
  const frag = (b) => W.fetch(new Request('https://w/sprechen', { method: 'POST', headers: { Origin: 'https://schatzweg.de', 'Content-Type': 'application/json' }, body: JSON.stringify(b) }), env, { waitUntil: () => {} });
  const tts = () => rufe.filter((x) => x.u.startsWith('https://api.elevenlabs.io/')).map((x) => ({ voice: x.u.split('/').pop().split('?')[0], ...JSON.parse(x.o.body) }));

  rufe = [];
  const e = await frag({ thema: 'einhorn', rolle: 'funkel', text: 'Die Bilder warten am Gartentor.' });
  const e1 = tts()[0] || {};
  ok(e.status === 200 && e1.voice === 'ghgFyr7gmpr57xyTgX9q' && e1.model_id === 'eleven_v4' && e1.voice_settings.stability === 0.5, 'Worker: Einhorn spricht mit Funkels neuer Stimme (Emilia, UNICORN-389)');
  ok((await frag({ thema: 'einhorn', rolle: 'spiegel', text: 'Der Zaun beginnt am Gartentor.' })).status === 200, 'Worker: alte Geräte (Rolle „spiegel“, alte Ansage) gehen weiter');
  rufe = [];
  const p = await frag({ thema: 'piraten', rolle: touren.piraten.stimmen.live.rolle, text: touren.piraten.stationen.find((s) => s.ansage).ansage.replace(/\{(an|zu)\}/, 'am Gartentor') });
  ok(p.status === 200 && (tts()[0] || {}).voice === touren.piraten.namenSaetze.stimme, 'Worker: Piraten mit Stimme und Rolle aus tour.json');
  ok((await frag({ thema: 'piraten', rolle: 'funkel', text: 'Die Bilder warten am Gartentor.' })).status === 400, 'Worker: fremde Rolle oder Vorlage abgelehnt');
  ok((await frag({ thema: 'gibtsnicht', rolle: 'funkel', text: 'Die Bilder warten am Gartentor.' })).status === 400, 'Worker: unbekanntes Thema abgelehnt');
  // eleven_v4 aus den Daten: Modell geht an ElevenLabs, Stille vorweg
  touren.dino.namenSaetze = { ...touren.dino.namenSaetze, modell: 'eleven_v4', einstellungen: { stability: 0.5 } };
  rufe = [];
  const d = await frag({ thema: 'dino', rolle: touren.dino.stimmen.live.rolle, text: 'Es piepst am Gartentor.' });
  const dt = tts()[0] || {}, buf = new Uint8Array(await d.arrayBuffer());
  ok(d.status === 200 && dt.model_id === 'eleven_v4' && dt.voice_settings.stability === 0.5 && buf.length === 2000 + 208 * 12 && buf[0] === 0xFF, 'Worker: Modell und Einstellungen aus den Daten, Stille vor der Ansage');
  rufe = [];
  await frag({ thema: 'einhorn', rolle: 'funkel', text: 'Die Bilder warten am Gartentor.' });
  ok(tts().length === 0, 'Worker: gleicher Satz kommt aus dem Speicher');

  console.log(fehler ? '\n' + fehler + ' Fehler' : '\nAlles gut');
  process.exit(fehler ? 1 : 0);
})();
