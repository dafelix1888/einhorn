// Anmelde-Mail ohne Zählen (UNICORN-255, LEG-4 Fund 2): Der Anmelde-Code geht über den „Send Email Hook“
// (server/supabase.sql, anmelde_mail) als reine Text-Mail ohne Link an Brevo. Ohne HTML kein Zähl-Pixel,
// ohne Link nichts zu klicken.
const fs=require('fs'), path=require('path');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };

const sql=fs.readFileSync(path.join(__dirname,'../server/supabase.sql'),'utf8');
const start=sql.indexOf('Anmelde-Mail ohne Zählen (UNICORN-255');
ok(start>0, 'Abschnitt UNICORN-255 steht in server/supabase.sql');
const teil=sql.slice(start);
const inhalt=teil.slice(teil.indexOf('function public.anmelde_mail_inhalt'), teil.indexOf('function public.anmelde_mail(event'));

ok(/'textContent'/.test(inhalt), 'Mail hat Text');
ok(!/htmlContent|templateId/.test(inhalt), 'Mail hat kein HTML und keine Brevo-Vorlage (sonst Zähl-Pixel)');
ok(!/https?:\/\/|ConfirmationURL|token_hash|redirect_to|site_url/i.test(inhalt), 'Mail enthält keinen Link');
ok(/'contactPixelTrackingConsent', false/.test(inhalt), 'Empfänger ausdrücklich ohne Einwilligung ins Zählen');
ok(/event->'email_data'->>'token'/.test(inhalt), 'Code aus dem Hook steht in der Mail');
ok(/'tags', jsonb_build_array\('anmeldung'\)/.test(inhalt), 'Tag „anmeldung“');

const haupt=teil.slice(teil.indexOf('function public.anmelde_mail(event'));
ok(/security definer set search_path = ''/.test(haupt), 'Hook-Funktion: security definer, leerer search_path');
ok(/net\.http_post\(\s*url := 'https:\/\/api\.brevo\.com\/v3\/smtp\/email',\s*body := public\.anmelde_mail_inhalt\(event\)/.test(haupt), 'Versand über die Brevo-API mit genau diesem Inhalt');
ok(/return '\{\}'::jsonb;/.test(haupt) && /'error', jsonb_build_object\('http_code', 500/.test(haupt), 'Antwort im Format des Hooks (leer = gut, sonst error)');
ok(/grant execute on function public\.anmelde_mail\(jsonb\) to supabase_auth_admin;/.test(teil), 'Nur Supabase-Auth darf den Hook aufrufen');
ok(/revoke all on function public\.anmelde_mail\(jsonb\) from public, anon, authenticated;/.test(teil), 'App-Nutzer dürfen den Hook nicht aufrufen');
ok(!/brevo_api_key'\s*,\s*'[^']{20,}/.test(teil), 'Kein Schlüssel im Repo');

console.log(f?`\n${f} Fehler`:'\nalles ok'); process.exit(f?1:0);
