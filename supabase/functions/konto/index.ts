// Supabase Edge Function „konto“ (UNICORN-539): Eltern löschen ihr Konto selbst. Die Regeln stehen in konto-kern.js.
//
// Einspielen mit JWT-Prüfung aus (verify_jwt=false): Die Function prüft die Anmeldung selbst, damit auch „Konto gibt es nicht mehr“
// eine klare Antwort bekommt. Keine eigenen Secrets, nur die eingebauten von Supabase.
import { createClient } from 'npm:@supabase/supabase-js@2';
import './konto-kern.js';

const K = (globalThis as any).KontoKern;
const ERLAUBT = ['https://schatzweg.de', 'https://www.schatzweg.de', 'https://dafelix1888.github.io', 'https://schnitzeljagd-app.schatzsuche-app.workers.dev', 'http://localhost:8765'];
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

const umgebung = {
  // „user_not_found“ kommt nur, wenn die Unterschrift der Anmeldung stimmt und das Konto dazu fehlt
  async nutzer(jwt: string) {
    const { data, error } = await admin.auth.getUser(jwt);
    if (data?.user?.id) return { id: data.user.id };
    if (error?.code === 'user_not_found') return { weg: true };
    if (error && (!error.status || error.status >= 500 || error.status === 429)) throw error;   // Störung ist keine falsche Anmeldung
    return null;
  },
  async loeschen(id: string) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error && error.code !== 'user_not_found') throw error;
    return true;
  },
  // Nur, dass es klemmt, nie wessen Konto
  async fehler(meldung: string) {
    try { await admin.rpc('fehler_melden', { seite: '/konto', meldung, quelle: 'konto', zeile: null, stapel: null, version: null, geraet: 'server' }); } catch (_) { /* egal */ }
  },
};

Deno.serve(async (req) => {
  const h = { ...cors(req), 'Content-Type': 'application/json' };
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  if (req.method !== 'POST') return new Response(JSON.stringify({ fehler: 'Nur POST' }), { status: 405, headers: h });
  try {
    const a = await K.bearbeiten({ roh: await req.text(), kopf: (n: string) => req.headers.get(n) }, umgebung);
    return new Response(JSON.stringify(a.daten), { status: a.status, headers: h });
  } catch (e) {
    await umgebung.fehler('konto löschen: ' + String((e as any)?.code || (e as Error)?.name || 'Fehler').slice(0, 80));
    return new Response(JSON.stringify({ fehler: 'Gerade nicht erreichbar' }), { status: 500, headers: h });
  }
});
