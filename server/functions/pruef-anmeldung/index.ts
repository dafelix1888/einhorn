// Supabase Edge Function „pruef-anmeldung“ (UNICORN-151): Anmelde-Code für das feste Testkonto der Generalprobe.
//
//   POST {ausweis}   ausweis = OIDC-Token von GitHub Actions (Workflow „Generalprobe“, Branch main)
//   → {email, code}  sechsstelliger Code wie aus der Mail, gilt einmal und nur kurz
//
// Warum: Der Prüflauf hat kein Postfach. Statt eines geheimen Schlüssels (müsste Felix anlegen) zeigt GitHub
// selbst einen unterschriebenen Ausweis vor. Wir prüfen Unterschrift, Repo, Workflow und Branch.
// Nur das eine Testkonto: Fremde Konten sind so nie erreichbar. Es wird keine Mail verschickt.
// Kein Secret nötig: SUPABASE_URL und SUPABASE_SERVICE_ROLE_KEY stellt Supabase selbst bereit.
// Deploy ohne JWT-Prüfung (verify_jwt=false), die Prüfung macht die Funktion selbst.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@5';

const TESTKONTO = 'generalprobe@schatzweg.de';
const AUSSTELLER = 'https://token.actions.githubusercontent.com';
const PUBLIKUM = 'schatzweg-generalprobe';
const REPO = 'dafelix1888/einhorn';
const WORKFLOW = REPO + '/.github/workflows/generalprobe.yml@refs/heads/main';

const schluessel = createRemoteJWKSet(new URL(AUSSTELLER + '/.well-known/jwks'));
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const antwort = (s: number, o: unknown) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return antwort(405, { fehler: 'nur POST' });
  let ausweis = '';
  try { ausweis = String((await req.json()).ausweis || ''); } catch (_) { /* leer */ }
  if (!ausweis) return antwort(400, { fehler: 'ausweis fehlt' });
  try {
    const { payload: p } = await jwtVerify(ausweis, schluessel, { issuer: AUSSTELLER, audience: PUBLIKUM });
    if (p.repository !== REPO || p.ref !== 'refs/heads/main' || p.job_workflow_ref !== WORKFLOW) return antwort(403, { fehler: 'falscher Ausweis' });
  } catch (_) {
    return antwort(403, { fehler: 'Ausweis ungültig' });
  }
  // Konto anlegen, falls es fehlt (Fehler „gibt es schon“ ist egal), dann Code erzeugen, ohne Mail.
  await admin.auth.admin.createUser({ email: TESTKONTO, email_confirm: true }).catch(() => null);
  const { data, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email: TESTKONTO });
  if (error || !data?.properties?.email_otp) return antwort(500, { fehler: 'kein Code: ' + (error?.message || '?') });
  return antwort(200, { email: TESTKONTO, code: data.properties.email_otp });
});
