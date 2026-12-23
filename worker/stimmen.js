// Cloudflare Worker: POST /sprechen {thema, rolle, text} → audio/mpeg von ElevenLabs.
// Schutz gegen Missbrauch der Credits: nur bekannte Themen und Rollen, nur kurze Sätze,
// nur Sätze, die zu einer Ansage-Vorlage des Themas passen, und alles wird zwischengespeichert,
// damit derselbe Satz nur einmal etwas kostet.
//
// Stimme, Modell und Einstellungen je Thema kommen aus den Daten (UNICORN-384): aus der veröffentlichten tour.json,
// namenSaetze.stimme, .modell, .einstellungen (wie bei den Namens-Sätzen), die Vorlagen aus stationen[].ansage,
// die Rolle aus stimmen.live.rolle. Ohne Angaben bleibt das Einhorn bei Funkel wie bisher (gleicher Speicher-Schlüssel).
const SEITE = 'https://schatzweg.de/app/themen/';
const FUNKEL = {
  modell: 'eleven_multilingual_v2',
  voice_id: 'cgSgspJ2msm6clMCkdW9',
  einstellungen: { stability: 0.6, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
};
// Fest nur noch, was alte Geräte brauchen: Einhorn-Rolle „spiegel“ (vor UNICORN-122) und alte Ansagen (vor UNICORN-64).
const EINHORN = {
  rollen: {
    funkel: { voice_id: FUNKEL.voice_id, einstellungen: FUNKEL.einstellungen },
    spiegel: { voice_id: 'JBFqnCBsd6RMkjVDRZzb', einstellungen: { stability: 0.5, similarity_boost: 0.75, style: 0.4, use_speaker_boost: true } },
  },
  vorlagen: [
    'Die Hufspuren führen {zu}.', 'Die Regenbogenbrücke wartet {an}.', 'Der Zaun beginnt {an}.',
    'Die Kreuzung ist {an}.', 'Der Wolkenberg ist {an}.', 'Die Parkbank steht {an}.',
    'Die Bilder warten {an}.', 'Das nächste Rätsel wartet {an}.', 'Die Regenwolke schläft {an}.', 'Der letzte Ort ist {an}.',
  ],
};
const ORT = "(?:am|an der|im|in den|zum|zur|bei) [\\p{L}\\p{N} .'\\-]{2,60}";
const MODELL = /^eleven_[a-z0-9_]{1,40}$/, ZAHLEN = ['stability', 'similarity_boost', 'style', 'speed'];

// Einstellungen prüfen wie die Namens-Sätze (app/namen-kern.js, stimme()): kaputt = null
function einstellungenOk(e) {
  if (!e || typeof e !== 'object' || Array.isArray(e) || !Object.keys(e).length) return false;
  return Object.keys(e).every((k) => k === 'use_speaker_boost' ? typeof e[k] === 'boolean' : ZAHLEN.includes(k) && typeof e[k] === 'number' && e[k] >= 0 && e[k] <= 2);
}
// Aus einer tour.json die Stimme des Themas bauen. Gibt null, wenn etwas fehlt oder kaputt ist (dann keine Ansage, keine Credits).
function themaAus(id, tour) {
  const v = (tour && tour.namenSaetze) || {};
  const live = (tour && tour.stimmen && tour.stimmen.live) || {};
  const rolle = typeof live.rolle === 'string' && /^[a-z0-9-]{2,30}$/.test(live.rolle) ? live.rolle : (id === 'einhorn' ? 'funkel' : '');
  const voice = typeof v.stimme === 'string' ? v.stimme : (id === 'einhorn' ? FUNKEL.voice_id : '');
  if (!rolle || !/^[A-Za-z0-9]{10,40}$/.test(voice)) return null;
  if (v.modell != null && (typeof v.modell !== 'string' || !MODELL.test(v.modell))) return null;
  if (v.einstellungen != null && !einstellungenOk(v.einstellungen)) return null;
  const modell = v.modell || FUNKEL.modell;
  const einstellungen = v.einstellungen || FUNKEL.einstellungen;
  const vorlagen = (tour.stationen || []).map((s) => s && s.ansage).filter((a) => typeof a === 'string' && a.length <= 120 && /\{(an|zu)\}/.test(a));
  const t = { modell, stille: /^eleven_v[3-9]/.test(modell) ? 300 : 0, rollen: { [rolle]: { voice_id: voice, einstellungen } }, vorlagen };
  if (id === 'einhorn') {
    t.rollen = { ...EINHORN.rollen, ...t.rollen };
    // „spiegel“ bleibt bei Modell und Stimme von früher, auch wenn Funkel umzieht
    t.rollen.spiegel = { ...EINHORN.rollen.spiegel, modell: FUNKEL.modell };
    t.vorlagen = [...new Set([...t.vorlagen, ...EINHORN.vorlagen])];
  }
  return t.vorlagen.length ? t : null;
}
const merk = {};
async function thema(id) {
  if (typeof id !== 'string' || !/^[a-z0-9-]{2,30}$/.test(id)) return null;
  const m = merk[id];
  if (m && m.bis > Date.now()) return m.t;
  try {
    const r = await fetch(SEITE + id + '/tour.json', { cf: { cacheTtl: 600 } });
    if (r.ok) { const t = themaAus(id, await r.json()); merk[id] = { t, bis: Date.now() + 6e5 }; return t; }
  } catch (_) { /* unten: alter Stand */ }
  if (m) return m.t;
  return id === 'einhorn' ? themaAus('einhorn', { stationen: [] }) : null;   // Einhorn läuft auch, wenn die Seite gerade nicht antwortet
}

function passt(t, text) {
  return t.vorlagen.some((v) => {
    const muster = v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{(an|zu)\\\}/g, ORT);
    return new RegExp('^' + muster + '$', 'u').test(text);
  });
}
// Stille als MP3 (wie stilleMp3 in app/namen-kern.js): ersetzt bei neueren Modellen die Pause vorweg
function stilleMp3(ms) {
  const n = Math.max(1, Math.ceil(ms / (1152 / 44.1))), r = new Uint8Array(208 * n);
  for (let i = 0; i < n; i++) r.set([0xFF, 0xFB, 0x50, 0xC0], i * 208);
  return r;
}
function cors(req, env) {
  const o = req.headers.get('Origin') || '';
  const ok = (env.ERLAUBTE_URSPRUENGE || '').split(',').map((s) => s.trim()).includes(o);
  return { 'Access-Control-Allow-Origin': ok ? o : 'null', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
}
async function hash(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

export default {
  async fetch(req, env, ctx) {
    const h = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { headers: h });
    const url = new URL(req.url);
    if (req.method !== 'POST' || url.pathname !== '/sprechen') return new Response('Nicht gefunden', { status: 404, headers: h });
    if (h['Access-Control-Allow-Origin'] === 'null') return new Response('Herkunft nicht erlaubt', { status: 403, headers: h });
    let b;
    try { b = await req.json(); } catch { return new Response('JSON erwartet', { status: 400, headers: h }); }
    const t = await thema(b.thema), rolle = t && Object.prototype.hasOwnProperty.call(t.rollen, b.rolle) ? t.rollen[b.rolle] : null, text = String(b.text || '').trim();
    if (!t || !rolle) return new Response('Thema oder Rolle unbekannt', { status: 400, headers: h });
    if (text.length > 140 || !passt(t, text)) return new Response('Satz nicht erlaubt', { status: 400, headers: h });
    const modell = rolle.modell || t.modell, stille = rolle.modell ? 0 : t.stille;

    // Schlüssel wie bisher; nur neuere Modelle mit Stille vorweg bekommen sie dazu (alte Einträge bleiben gültig)
    const teile = [b.thema, b.rolle, text, rolle.voice_id, rolle.einstellungen, modell];
    if (stille) teile.push(stille);
    const schluessel = await hash(JSON.stringify(teile));
    const cacheUrl = new URL('https://cache.schnitzeljagd/' + schluessel + '.mp3');
    const cache = caches.default;
    const alt = await cache.match(cacheUrl);
    if (alt) return new Response(alt.body, { headers: { ...h, 'Content-Type': 'audio/mpeg', 'X-Cache': 'hit' } });

    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${rolle.voice_id}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: modell, voice_settings: rolle.einstellungen }),
    });
    if (!r.ok) return new Response('ElevenLabs: HTTP ' + r.status, { status: 502, headers: h });
    let mp3 = new Uint8Array(await r.arrayBuffer());
    if (stille) { const v = stilleMp3(stille), a = new Uint8Array(v.length + mp3.length); a.set(v); a.set(mp3, v.length); mp3 = a; }
    ctx.waitUntil(cache.put(cacheUrl, new Response(mp3, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=31536000' } })));
    return new Response(mp3, { headers: { ...h, 'Content-Type': 'audio/mpeg', 'X-Cache': 'miss' } });
  },
};
