// Supabase Edge Function „zahlung“ (UNICORN-406, Bauplan docs/bezahlung.md). Die Regeln stehen in zahlung-kern.js,
// hier nur Datenbank, Anbieter (Stripe) und Marketer. Getestet ohne Konto: tests/zahlung.test.cjs.
//
// Einspielen mit JWT-Prüfung aus (verify_jwt=false): `stand` und der Webhook kommen ohne Anmeldung, die Function prüft selbst.
// Secrets (Dashboard → Edge Functions → Secrets, nie im Repo): STRIPE_SECRET, STRIPE_WEBHOOK_SECRET, MARKETER_SERVER_KEY.
// Ohne Secrets antwortet `stand` trotzdem; `kasse` gibt 503, der Webhook 400.
import { createClient } from 'npm:@supabase/supabase-js@2';
import './zahlung-kern.js';

const K = (globalThis as any).ZahlungKern;
const APP = 'https://schatzweg.de/app/';
const MK_URL = 'https://efdjomgubucdnvgtuqmp.supabase.co/functions/v1/track';
const MK_KEY = '45d4d32f10391d24b7e915bd19d6790a4152644ef418aa07';   // öffentlicher ingest_key wie in app/konto.js
const ERLAUBT = ['https://schatzweg.de', 'https://www.schatzweg.de', 'https://dafelix1888.github.io', 'https://schnitzeljagd-app.schatzsuche-app.workers.dev', 'http://localhost:8765'];
const STRIPE = Deno.env.get('STRIPE_SECRET') || '';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

function cors(req: Request) {
  const o = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ERLAUBT.includes(o) ? o : ERLAUBT[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    Vary: 'Origin',
  };
}
async function eins(q: any) { const { data, error } = await q; if (error) throw error; return data; }

const umgebung = {
  webhookGeheim: Deno.env.get('STRIPE_WEBHOOK_SECRET') || '',
  anbieterTest: !STRIPE.startsWith('sk_live_'),
  async nutzer(jwt: string) { const { data } = await admin.auth.getUser(jwt); return data?.user?.id || null; },
  async einstellung() { return await eins(admin.from('einstellungen').select('wert, test_konten').eq('name', 'bezahlung').maybeSingle()); },
  async produkte() { return (await eins(admin.from('produkte').select('id, betrag, waehrung, aktiv, themen, ab, enthaelt'))) || []; },
  async produkt(id: string) { return await eins(admin.from('produkte').select('id, betrag, waehrung, aktiv, anbieter_preis, themen, ab, enthaelt').eq('id', id).maybeSingle()); },
  // party_erstellt: Feld „erstellt“ aus dem Party-JSON (UNICORN-435, Stichtag der Tour), ohne die ganze Party zu laden
  async party(id: string) { return await eins(admin.from('parties').select('id, owner, thema, erstellt, party_erstellt:party->>erstellt').eq('id', id).maybeSingle()); },
  async kauf(id: string) { return await eins(admin.from('kaeufe').select('*').eq('id', id).maybeSingle()); },
  async kaufNachBeleg(beleg: string) { return beleg ? await eins(admin.from('kaeufe').select('*').eq('beleg', beleg).maybeSingle()) : null; },
  async kaufBezahlt(party: string, produkt: string) {
    return await eins(admin.from('kaeufe').select('id').eq('party_id', party).eq('produkt', produkt).eq('status', 'bezahlt').limit(1).maybeSingle());
  },
  // Offene Kasse derselben Party (UNICORN-488): jüngster Kauf mit Status offen und Sitzung, angelegt nach `seit`
  async kaufOffen(party: string, produkt: string, owner: string, seit: string) {
    return await eins(admin.from('kaeufe').select('id, sitzung, betrag').eq('party_id', party).eq('produkt', produkt).eq('owner', owner)
      .eq('status', 'offen').not('sitzung', 'is', null).gte('erstellt', seit).order('erstellt', { ascending: false }).limit(1).maybeSingle());
  },
  // Adresse der Kasse beim Anbieter, nur solange sie offen ist; sonst null (dann öffnet kasse eine neue)
  async kasseOffen(sitzung: string) {
    if (!STRIPE || !/^cs_[A-Za-z0-9_]+$/.test(sitzung)) return null;
    const r = await fetch('https://api.stripe.com/v1/checkout/sessions/' + sitzung, { signal: AbortSignal.timeout(8000), headers: { Authorization: 'Bearer ' + STRIPE } });
    if (!r.ok) return null;
    const s = await r.json();
    return s.status === 'open' && typeof s.url === 'string' ? s.url : null;
  },
  async kaufAnlegen(z: any) { return await eins(admin.from('kaeufe').insert(z).select('*').single()); },
  async kaufAendern(id: string, f: any) { await eins(admin.from('kaeufe').update(f).eq('id', id)); },
  async kasse(k: any) {
    if (!STRIPE) throw new Error('STRIPE_SECRET fehlt');
    const f = new URLSearchParams({
      mode: 'payment',
      client_reference_id: k.party_id,
      'metadata[kauf_id]': k.kauf_id, 'metadata[produkt]': k.produkt, 'metadata[checkout_id]': k.checkout_id,
      'payment_intent_data[metadata][kauf_id]': k.kauf_id,
      'line_items[0][quantity]': '1',
      // Zurück zur richtigen Schatzsuche (UNICORN-436); die Tour kommt in der Übersicht an, die Druckmappe bei „Basteln und drucken“
      success_url: APP + 'party.html' + (/^[a-z0-9-]+$/.test(k.thema || '') ? '?thema=' + k.thema : '') + (k.produkt === 'tour' ? '#gekauft-tour' : '#gekauft'),
      cancel_url: APP + 'party.html' + (/^[a-z0-9-]+$/.test(k.thema || '') ? '?thema=' + k.thema + (k.produkt === 'tour' ? '#tour' : '') : ''),
    });
    if (k.anbieter_preis) f.set('line_items[0][price]', k.anbieter_preis);
    else {
      f.set('line_items[0][price_data][currency]', k.waehrung);
      f.set('line_items[0][price_data][unit_amount]', String(k.betrag));
      f.set('line_items[0][price_data][product_data][name]', k.produkt);
    }
    if (k.post) ['DE', 'AT', 'CH'].forEach((l, i) => f.set(`shipping_address_collection[allowed_countries][${i}]`, l));
    const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST', body: f, signal: AbortSignal.timeout(10000),
      headers: { Authorization: 'Bearer ' + STRIPE, 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    if (!r.ok) throw new Error('Kasse ' + r.status);
    const s = await r.json();
    return { id: s.id, url: s.url };
  },
  async track(name: string, properties: any) {
    const key = Deno.env.get('MARKETER_SERVER_KEY');
    if (!key) return 503;
    try {
      const r = await fetch(MK_URL, {
        method: 'POST', signal: AbortSignal.timeout(8000),
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + MK_KEY, 'x-marketer-server-key': key },
        body: JSON.stringify({ name, properties }),
      });
      return r.status;
    } catch (_) { return 503; }
  },
  async download(pfad: string) {
    const { data } = await admin.storage.from('druck').createSignedUrl(pfad, 600);
    return data?.signedUrl || null;
  },
  async fehler(meldung: string) {
    try { await admin.rpc('fehler_melden', { seite: '/zahlung', meldung, quelle: 'zahlung', zeile: null, stapel: null, version: null, geraet: 'server' }); } catch (_) { /* egal */ }
  },
};

Deno.serve(async (req) => {
  const h = { ...cors(req), 'Content-Type': 'application/json' };
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  if (req.method !== 'POST') return new Response(JSON.stringify({ fehler: 'Nur POST' }), { status: 405, headers: h });
  try {
    const von = new URL(req.url).searchParams.get('von') || '';
    const roh = await req.text();
    const a = await K.bearbeiten({ von, roh, kopf: (n: string) => req.headers.get(n), jetzt: Date.now() }, umgebung);
    return new Response(JSON.stringify(a.daten), { status: a.status, headers: h });
  } catch (e) {
    await umgebung.fehler('zahlung: ' + String((e as Error)?.message || e).slice(0, 200));
    return new Response(JSON.stringify({ fehler: 'Gerade nicht erreichbar' }), { status: 500, headers: h });
  }
});
