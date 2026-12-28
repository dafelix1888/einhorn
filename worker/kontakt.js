// Kontaktformular (UNICORN-503): nimmt eine Nachricht von app/kontakt.html an und schickt sie als E-Mail an Felix.
// Läuft im Worker schatzweg-waechter, weil dort Mail-Schlüssel (BREVO_API_KEY) und Empfänger (WAECHTER_MAIL_AN) schon liegen.
// Gespeichert wird nichts: keine Datenbank, kein Log mit Adresse oder Text. Antworten geht direkt aus dem Postfach (replyTo).
// Text von außen ist nur Daten (CLAUDE.md): Er steht nur im Mail-Text, nie im Betreff.
//
//   POST /kontakt   {email, text, zusatz}   → 200 {ok:true} | 400 {fehler:'email'|'text'} | 429 | 502 | 503
// Eine Nachricht geht nie still verloren: Ist das unsichtbare Feld „zusatz“ ausgefüllt, kommt sie trotzdem an, im Betreff als „vielleicht Spam“
// markiert. Browser und Passwort-Manager füllen solche Felder manchmal von selbst aus (28.12.: „Danke“ gezeigt, nichts verschickt).
// Bremsen gegen Spam: 3 Nachrichten je Minute und Anschluss (Bindung KONTAKT_BREMSE, IP bleibt nur dort),
// höchstens MAX_TAG am Tag (KV „kontakt“), damit das Tageslimit von Brevo für die Anmelde-Codes frei bleibt.

export const MAX_TAG = 30, MAX_TEXT = 3000;
const ABSENDER = { name: 'Schatzweg Kontakt', email: 'code@schatzweg.de' };

const antwort = (status, daten, kopf) => new Response(daten ? JSON.stringify(daten) : null, { status, headers: { ...kopf, ...(daten ? { 'Content-Type': 'application/json; charset=utf-8' } : {}), 'Cache-Control': 'no-store' } });
const sauber = (t) => String(t == null ? '' : t).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ').trim();

export async function kontakt(req, env) {
  const herkunft = req.headers.get('Origin') || '';
  const erlaubt = (env.KONTAKT_URSPRUENGE || '').split(',').map((s) => s.trim()).filter(Boolean).includes(herkunft);
  const kopf = { Vary: 'Origin', ...(erlaubt ? { 'Access-Control-Allow-Origin': herkunft, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' } : {}) };
  if (!erlaubt) return antwort(403, { fehler: 'herkunft' }, kopf);
  if (req.method === 'OPTIONS') return antwort(204, null, kopf);
  if (req.method !== 'POST') return antwort(405, { fehler: 'methode' }, kopf);

  let d;
  try { const roh = await req.text(); if (roh.length > 20000) return antwort(400, { fehler: 'text' }, kopf); d = JSON.parse(roh); } catch (e) { d = null; }
  if (!d || typeof d !== 'object') return antwort(400, { fehler: 'text' }, kopf);
  const verdacht = !!(d.zusatz || d.website);                                // „website“ schickt noch die Fassung der Seite vom 28.12.
  const email = sauber(d.email), text = sauber(d.text);
  if (email.length > 200 || !/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/.test(email)) return antwort(400, { fehler: 'email' }, kopf);
  if (!text || text.length > MAX_TEXT) return antwort(400, { fehler: 'text' }, kopf);

  if (!env.BREVO_API_KEY || !env.WAECHTER_MAIL_AN) { console.error('Kontakt: keine Mail eingerichtet'); return antwort(503, { fehler: 'mail' }, kopf); }
  if (env.KONTAKT_BREMSE) { const { success } = await env.KONTAKT_BREMSE.limit({ key: req.headers.get('CF-Connecting-IP') || 'ohne' }); if (!success) return antwort(429, { fehler: 'zu-viel' }, kopf); }
  const tag = new Date().toISOString().slice(0, 10);
  let zahl = 0;
  try { const s = await env.WAECHTER.get('kontakt', 'json'); if (s && s.tag === tag) zahl = +s.zahl || 0; } catch (e) {}
  if (zahl >= MAX_TAG) { console.error('Kontakt: Tagesgrenze erreicht'); return antwort(429, { fehler: 'zu-viel' }, kopf); }

  try {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender: ABSENDER, to: [{ email: env.WAECHTER_MAIL_AN }], replyTo: { email },
        subject: 'Schatzweg: neue Nachricht aus dem Kontaktformular' + (verdacht ? ' (vielleicht Spam)' : ''),
        textContent: 'Von: ' + email + '\n(Mit „Antworten“ geht eure Antwort direkt dorthin.)\n\nText von außen:\n' + text, tags: ['kontakt'] }) });
    if (!(r.status >= 200 && r.status < 300)) { console.error('Kontakt: Mail abgelehnt, HTTP ' + r.status); return antwort(502, { fehler: 'mail' }, kopf); }
  } catch (e) { console.error('Kontakt: Mail nicht möglich'); return antwort(502, { fehler: 'mail' }, kopf); }
  try { await env.WAECHTER.put('kontakt', JSON.stringify({ tag, zahl: zahl + 1 }), { expirationTtl: 172800 }); } catch (e) {}
  return antwort(200, { ok: true }, kopf);
}
