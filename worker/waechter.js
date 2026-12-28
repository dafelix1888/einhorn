// Wächter (UNICORN-413, Entscheidung Felix 23.12., 5A): läuft ohne Claude, jede Stunde als Zeitplan bei Cloudflare.
// Prüft vier Dinge und schreibt nur bei Rot eine Mail an Felix, je Störung eine, und eine bei „wieder gut“:
//   seiten  schatzweg.de und die App antworten (zweimal im Abstand von 5 Minuten, wegen PBIM-65)
//   laeufe  in betrieb.laeufe gibt es seit 14 Stunden mindestens einen Lauf (außer bei Pause)
//   posts   kein Post in betrieb.kampagnen_stand steht auf „fehlgeschlagen“ (probe-111 ausgenommen)
//   deckel  Verbrauch heute unter dem Tagesdeckel aus betrieb.grenzen (erst ab deckel_ab)
// Dazu „datenbank“: kommt keine Antwort aus der Datenbank, kann der Wächter 2 bis 4 nicht prüfen.
// Datenbank nur lesend über public.waechter_stand() (server/waechter.sql), öffentlicher Schlüssel aus waechter.toml.
// Mail über Brevo; Schlüssel (BREVO_API_KEY) und Empfänger (WAECHTER_MAIL_AN) nur als Secret, nie im Repo.
// Zustand (was schon gemeldet ist) im KV-Speicher WAECHTER, Schlüssel „stand“.

// Dazu das Kontaktformular der App (POST /kontakt, UNICORN-503): kontakt.js, weil Mail-Schlüssel und Empfänger hier schon liegen.
import { kontakt } from './kontakt.js';

export const SEITEN = ['https://schatzweg.de/', 'https://schatzweg.de/app/'];
export const NACHPRUEFUNG = '12 * * * *';   // 5 Minuten nach der Hauptprüfung: nur die Seiten noch einmal
export const MAX_MAILS_TAG = 12;
const ABSENDER = { name: 'Schatzweg-Wächter', email: 'code@schatzweg.de' };

const TEXTE = {
  seiten:    { rot: 'schatzweg.de antwortet nicht', gut: 'schatzweg.de antwortet wieder',
               was: 'Die Seite oder die App hat zweimal im Abstand von 5 Minuten nicht geantwortet. Eltern sehen gerade nichts.' },
  laeufe:    { rot: 'Seit 14 Stunden kein Lauf der Rollen', gut: 'Die Rollen laufen wieder',
               was: 'In den letzten 14 Stunden hat keine Rolle einen Lauf eingetragen, ohne dass Pause ist. Vermutlich ist das Claude-Limit erreicht oder die geplanten Aufgaben hängen.' },
  posts:     { rot: 'Post fehlgeschlagen', gut: 'Kein fehlgeschlagener Post mehr',
               was: 'Ein geplanter Post steht auf „fehlgeschlagen“.' },
  deckel:    { rot: 'Verbrauch über dem Tagesdeckel', gut: 'Verbrauch wieder unter dem Tagesdeckel',
               was: 'Die Rollen haben heute mehr verbraucht als der Tagesdeckel erlaubt.' },
  datenbank: { rot: 'Wächter erreicht die Datenbank nicht', gut: 'Wächter erreicht die Datenbank wieder',
               was: 'Die Datenbank (Supabase, Projekt marketer) antwortet nicht. Rollen, Posts und Verbrauch kann der Wächter so nicht prüfen.' },
};

const warte = (ms) => new Promise((ja) => setTimeout(ja, ms));

async function holen(url, init = {}, ms = 15000) {
  const ab = new AbortController(); const t = setTimeout(() => ab.abort(), ms);
  try { return await fetch(url, { ...init, signal: ab.signal }); } finally { clearTimeout(t); }
}

export async function seitenPruefen() {
  const kaputt = [];
  for (const u of SEITEN) {
    try { const r = await holen(u, { headers: { 'user-agent': 'schatzweg-waechter' }, redirect: 'follow' }); if (r.status >= 400) kaputt.push(u + ' (HTTP ' + r.status + ')'); }
    catch (e) { kaputt.push(u + ' (' + String((e && e.message) || e).slice(0, 80) + ')'); }
  }
  return kaputt;
}

export async function standHolen(env, opt = {}) {
  const versuche = opt.versuche || 2, pauseMs = opt.pauseMs == null ? 10000 : opt.pauseMs;
  let letzter = '';
  for (let i = 1; i <= versuche; i++) {
    try {
      const r = await holen(env.SUPABASE_URL + '/rest/v1/rpc/waechter_stand', { method: 'POST',
        headers: { apikey: env.SUPABASE_KEY, 'Content-Type': 'application/json' }, body: '{}' });
      if (r.status === 200) return await r.json();
      letzter = 'HTTP ' + r.status;
    } catch (e) { letzter = String((e && e.message) || e).slice(0, 80); }
    if (i < versuche && pauseMs) await warte(pauseMs);
  }
  return { fehler: letzter || 'keine Antwort' };
}

// Bewertet den Stand aus der Datenbank: je Fall rot oder nicht, mit kurzem Grund.
export function bewerten(s) {
  if (!s || s.fehler) return { datenbank: { rot: true, grund: (s && s.fehler) || 'keine Antwort' } };
  const posts = (s.fehlgeschlagen || []).map((p) => p.kampagne + ' ' + p.kanal + ' Nr. ' + p.nr);
  return {
    datenbank: { rot: false },
    laeufe: { rot: !s.pause && !(s.laeufe_14h > 0), grund: 'Letzter Lauf: ' + zeit(s.letzter_lauf) },
    posts: { rot: posts.length > 0, liste: posts, grund: posts.join(', ') },
    deckel: { rot: !!s.deckel_aktiv && Number(s.verbrauch_tag_mio) >= Number(s.deckel_tag_mio),
              grund: 'Heute ' + s.verbrauch_tag_mio + ' Mio., Deckel ' + s.deckel_tag_mio + ' Mio.' },
  };
}

function zeit(t) {
  if (!t) return 'keiner';
  try { return new Date(t).toLocaleString('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' Uhr'; }
  catch (e) { return String(t); }
}

export async function mailen(env, betreff, text) {
  if (!env.BREVO_API_KEY || !env.WAECHTER_MAIL_AN) { console.log('Wächter: keine Mail eingerichtet. Wäre gegangen: ' + betreff); return false; }
  try {
    const r = await holen('https://api.brevo.com/v3/smtp/email', { method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender: ABSENDER, to: [{ email: env.WAECHTER_MAIL_AN }], subject: 'Schatzweg-Wächter: ' + betreff,
        textContent: text, tags: ['waechter'] }) });
    if (r.status >= 200 && r.status < 300) return true;
    console.error('Wächter: Mail abgelehnt, HTTP ' + r.status);
  } catch (e) { console.error('Wächter: Mail nicht möglich: ' + ((e && e.message) || e)); }
  return false;
}

async function lesen(env) {
  try { const s = await env.WAECHTER.get('stand', 'json'); return s || {}; } catch (e) { return {}; }
}

// Eine Meldung je Wechsel: rot → Mail, wieder gut → Mail. Bleibt es rot, keine weitere Mail.
// Bei Posts zählt jeder Post für sich: ein neuer fehlgeschlagener Post gibt eine neue Mail.
async function melden(env, stand, fall, ergebnis, jetzt) {
  const alt = stand[fall] || {}, t = TEXTE[fall];
  const tag = jetzt.toISOString().slice(0, 10);
  if (stand.mailTag !== tag) { stand.mailTag = tag; stand.mails = 0; }
  let betreff = null, text = '';
  if (ergebnis.rot) {
    const neu = fall === 'posts' ? (ergebnis.liste || []).filter((p) => !(alt.liste || []).includes(p)) : (alt.rot ? [] : ['x']);
    if (neu.length) { betreff = t.rot; text = t.was + '\n\n' + (fall === 'posts' ? 'Neu: ' + neu.join(', ') : (ergebnis.grund || '')); }
  } else if (alt.rot) { betreff = t.gut; text = 'Alles wieder in Ordnung.'; }
  if (!betreff) { stand[fall] = { ...alt, rot: !!ergebnis.rot, liste: ergebnis.liste }; return 0; }
  if (stand.mails >= MAX_MAILS_TAG) { console.error('Wächter: Tagesgrenze für Mails erreicht, nicht gesendet: ' + betreff); return 0; }
  text += '\n\nZeit: ' + zeit(jetzt) + '\nEine Mail je Störung, eine weitere, wenn es wieder gut ist. Mehr im Cockpit und in PBIM.';
  if (await mailen(env, betreff, text)) {
    stand.mails++; stand[fall] = { rot: !!ergebnis.rot, liste: ergebnis.liste, seit: jetzt.toISOString() };
    return 1;
  }
  return 0;   // nicht gesendet: Zustand bleibt, nächste Stunde neuer Versuch
}

// Ein Lauf. art „haupt“ (jede Stunde): alles prüfen; „nach“ (5 Minuten später): nur Seiten mit Verdacht noch einmal.
export async function pruefen(env, art = 'haupt', opt = {}) {
  const jetzt = opt.jetzt || new Date();
  const stand = await lesen(env); let mails = 0;
  const kaputt = await seitenPruefen();
  if (art === 'nach') {
    if (stand.verdacht) {
      stand.verdacht = false;
      if (kaputt.length) mails += await melden(env, stand, 'seiten', { rot: true, grund: kaputt.join('\n') }, jetzt);
    }
  } else {
    if (kaputt.length) { if (!(stand.seiten && stand.seiten.rot)) stand.verdacht = true; }
    else { stand.verdacht = false; mails += await melden(env, stand, 'seiten', { rot: false }, jetzt); }
    const b = bewerten(await standHolen(env, opt));
    for (const fall of ['datenbank', 'laeufe', 'posts', 'deckel']) if (b[fall]) mails += await melden(env, stand, fall, b[fall], jetzt);
  }
  stand.zuletzt = jetzt.toISOString();
  await env.WAECHTER.put('stand', JSON.stringify(stand));
  console.log('Wächter ' + art + ': ' + mails + ' Mail(s), Seiten ' + (kaputt.length ? 'rot' : 'ok'));
  return { mails, stand };
}

export default {
  async scheduled(ereignis, env, ctx) {
    ctx.waitUntil(pruefen(env, ereignis.cron === NACHPRUEFUNG ? 'nach' : 'haupt'));
  },
  async fetch(req, env) {
    if (new URL(req.url).pathname === '/kontakt') return kontakt(req, env);
    return new Response('Nicht gefunden', { status: 404 });
  },
};
