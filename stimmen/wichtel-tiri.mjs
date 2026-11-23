// Neue Stimme für Tiri (UNICORN-188). Läuft im Workflow „Wichtel-Stimme“ (Schlüssel aus den GitHub-Secrets).
//   node stimmen/wichtel-tiri.mjs proben            → 3 Proben per Stimmen-Entwurf (ein Aufruf), nach aus/
//   node stimmen/wichtel-tiri.mjs saetze <id>       → gewählte Probe als Stimme speichern, Tiris Sätze einmal erzeugen
// Regeln aus STRAT-46, Abschnitt 6: vorher Guthaben zeigen, nur eine Fassung, nie wiederholen.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
const KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY) { console.error('ELEVENLABS_API_KEY fehlt'); process.exit(1); }
const API = 'https://api.elevenlabs.io';
const AUS = new URL('../aus/', import.meta.url).pathname; mkdirSync(AUS, { recursive: true });
const G = JSON.parse(readFileSync(new URL('../app/themen/wichtel/geschichten.json', import.meta.url), 'utf8'));
const SAETZE = [];
for (const g of G.geschichten) g.bilder.forEach((b, i) => (b.stimmen || []).forEach(s => { if (s.figur === 'tiri') SAETZE.push({ nr: g.nr, bild: i + 1, satz: s.satz }); }));
const BESCHREIBUNG = 'Small cheerful female robin bird character, the postwoman of the elves, in a German children\'s audiobook. ' +
  'Bright, clear and quick voice with a lively, slightly chirpy bird-like quality, very expressive animated cartoon character performance, ' +
  'direct and honest but warm and kind, a little cheeky. Theatrical and playful, never flat, never neutral, not like a voice assistant or a news reader. Native German.';

async function api(pfad, opt = {}) {
  const r = await fetch(API + pfad, { ...opt, headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
  if (!r.ok) throw new Error(pfad + ' → ' + r.status + ' ' + (await r.text()).slice(0, 400));
  return r;
}
async function guthaben(wann) {
  try { const s = await (await api('/v1/user/subscription')).json(); const frei = s.character_limit - s.character_count;
    console.log(`Guthaben ${wann}: ${frei} frei (${s.character_count} von ${s.character_limit} verbraucht)`); return frei; }
  catch (e) { console.log('Guthaben nicht lesbar: ' + e.message); return null; }
}

const modus = process.argv[2];
const vorher = await guthaben('vorher');
if (modus === 'proben') {
  const text = SAETZE.map(s => s.satz).join(' ');
  console.log('Text (' + text.length + ' Zeichen): ' + text);
  let j = null, fehler = [];
  for (const [pfad, body] of [
    ['/v1/text-to-voice/design', { voice_description: BESCHREIBUNG, model_id: 'eleven_ttv_v3', text }],
    ['/v1/text-to-voice/create-previews', { voice_description: BESCHREIBUNG, text }],
  ]) {
    try { j = await (await api(pfad, { method: 'POST', body: JSON.stringify(body) })).json(); console.log('Entwurf über ' + pfad); break; }
    catch (e) { fehler.push(e.message); if (!/40[04]|422/.test(e.message)) break; }
  }
  if (!j) { console.error(fehler.join('\n')); process.exit(1); }
  const liste = [];
  (j.previews || []).forEach((p, i) => {
    const datei = `tiri-probe-${i + 1}.mp3`;
    writeFileSync(AUS + datei, Buffer.from(p.audio_base_64, 'base64'));
    liste.push({ name: 'Probe ' + (i + 1), datei, generated_voice_id: p.generated_voice_id, sekunden: p.duration_secs });
  });
  writeFileSync(AUS + 'tiri-proben.json', JSON.stringify({ beschreibung: BESCHREIBUNG, text, proben: liste }, null, 1));
  console.log(JSON.stringify(liste, null, 1));
} else if (modus === 'saetze') {
  const gid = process.argv[3]; if (!gid) { console.error('generated_voice_id fehlt'); process.exit(1); }
  let voiceId = null;
  for (const pfad of ['/v1/text-to-voice', '/v1/text-to-voice/create-voice-from-preview']) {
    try { const v = await (await api(pfad, { method: 'POST', body: JSON.stringify({ voice_name: 'Tiri (Wichtel)', voice_description: BESCHREIBUNG, generated_voice_id: gid }) })).json(); voiceId = v.voice_id; break; }
    catch (e) { console.log(e.message); }
  }
  if (!voiceId) { console.error('Stimme nicht gespeichert'); process.exit(1); }
  console.log('voice_id ' + voiceId);
  const einst = { stability: 0.45, similarity_boost: 0.8, style: 0.4, use_speaker_boost: true, speed: 1.05 };
  const ergebnis = { voice_id: voiceId, generated_voice_id: gid, einstellungen: einst, saetze: [] };
  for (const s of SAETZE) {
    let buf = null, modell = null;
    for (const m of ['eleven_v4', 'eleven_v3']) {
      try { buf = Buffer.from(await (await api(`/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, { method: 'POST', body: JSON.stringify({ text: s.satz, model_id: m, voice_settings: einst, language_code: 'de' }) })).arrayBuffer()); modell = m; break; }
      catch (e) { console.log(m + ': ' + e.message); if (!/40[04]|422/.test(e.message)) break; }
    }
    if (!buf) { console.error('Satz nicht erzeugt: ' + s.satz); process.exit(1); }
    const datei = `tiri-g${s.nr}-bild${s.bild}.mp3`; writeFileSync(AUS + datei, buf);
    ergebnis.saetze.push({ ...s, datei, modell });
  }
  writeFileSync(AUS + 'tiri-saetze.json', JSON.stringify(ergebnis, null, 1));
} else { console.error('Modus: proben | saetze <generated_voice_id>'); process.exit(1); }
const nachher = await guthaben('nachher');
if (vorher != null && nachher != null) console.log('Verbrauch: ' + (vorher - nachher) + ' Punkte');
