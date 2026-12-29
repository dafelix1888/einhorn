// Erinnerung am Morgen nach der Party (UNICORN-80): eine Mail je Party, Text in Datenschutz und Anmeldefenster.
const fs=require('fs'), path=require('path');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const lies=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const sql=lies('server/supabase.sql');
const teil=sql.slice(sql.indexOf('Erinnerung am Morgen nach der Party (UNICORN-80)'));
ok(teil.length>200, 'SQL-Block für die Erinnerung ist da');
ok(/add column if not exists erinnert_am timestamptz/.test(teil), 'Spalte erinnert_am');
ok(/p\.datum = gestern and p\.erinnert_am is null/.test(teil), 'Nur Partys von gestern, die noch keine Mail hatten');
ok(/\(now\(\) at time zone 'Europe\/Berlin'\)::date - 1/.test(teil), '„Gestern“ nach deutscher Zeit');
ok(/update public\.parties set erinnert_am = now\(\) where id = r\.id and erinnert_am is null;\s*if not found then continue; end if;\s*link :=/.test(teil), 'Erst merken, dann schicken: höchstens eine Mail je Party');
ok(teil.indexOf('update public.parties set erinnert_am')<teil.indexOf('net.http_post'), 'Merken steht vor dem Versand');
ok(/if coalesce\(btrim\(schluessel\), ''\) = '' then return 0;/.test(teil), 'Ohne Brevo-Schlüssel passiert nichts');
ok(/'subject', 'Wie war eure Schatzsuche\?'/.test(teil), 'Betreff „Wie war eure Schatzsuche?“');
ok(/#nach-der-party/.test(teil) && lies('app/party.html').includes('id="nach-der-party"'), 'Link führt zur Karte „Nach der Party“');
ok(/revoke all on function public\.erinnerung_nach_party\(uuid\) from public, anon, authenticated/.test(teil), 'Funktion nicht von außen aufrufbar');
ok(/cron\.schedule\('erinnerung-nach-party', '7 8 \* \* \*'/.test(teil), 'Täglich um 9:07 Uhr (Winterzeit)');
ok(/limit 100/.test(teil), 'Höchstens 100 Mails am Tag');
ok(/<h3 id="nach-der-party">Mail am Morgen nach der Party<\/h3>/.test(lies('app/datenschutz.html')), 'Datenschutz Abschnitt 2 hat einen eigenen Teil zur Mail');
ok(/Ohne Häkchen kommt diese Mail nicht[\s\S]*nie vorausgewählt[\s\S]*Art\. 6 Abs\. 1 lit\. a DSGVO/.test(lies('app/datenschutz.html').split('id="nach-der-party"')[1].split('id="bommi"')[0]), 'Datenschutz: Einwilligung, nie vorausgewählt (LEG-3)');
ok(lies('app/datenschutz.html').includes('die Mail am Morgen nach der Party (siehe 2.)'), 'Datenschutz Abschnitt 3 (Brevo) nennt die Mail');
// Eigenes Häkchen (UNICORN-254, LEG-3)
const konto=lies('app/konto.js'), einst=lies('app/einstellungen.html');   // die Schalter stehen seit UNICORN-520 dort unter „Mails“
ok(/p\.nachher_mail_seit is not null and p\.nachher_abbestellt is null/.test(teil), 'Mail nur an Partys mit Häkchen, nicht nach dem Abbestellen');
ok(/abbestellen\.html\?p=' \|\| r\.abmelde/.test(teil) && /Keine Mails mehr/.test(teil), 'Link „Keine Mails mehr“ in der Mail');
ok(/grant execute on function public\.party_abbestellen\(uuid\) to anon, authenticated/.test(sql), 'Abbestellen geht ohne Anmeldung');
ok(/schalter\(id, extra, name, unter, an\)[^\n]*id="'\+id\+'"'\+extra\+\(an \? ' checked' : ''\)/.test(einst) && /schalter\('mb-nachher-'\+t, ' data-es-nachher',[^\n]*, p\.nachherMail\)/.test(einst), 'Häkchen in „Einstellungen“ (UNICORN-433), nur gesetzt, wenn Eltern es gesetzt haben');
ok(/nachher_mail_seit:p\.nachherMail\|\|null/.test(konto), 'Ob und seit wann gesetzt, geht mit der Party auf den Server');
ok(/p\[feld\]=an \? new Date\(\)\.toISOString\(\) : null/.test(konto) && /'data-es-nachher'\) \? 'nachherMail'/.test(einst) && /Konto\.mailSetzen\(th, feld, cb\.checked\)/.test(einst), 'Seit wann: Zeitpunkt beim Setzen');
ok(!/Nach der Party kommt einmal eine Erinnerung/.test(konto), 'Anmeldefenster verspricht keine Mail ohne Häkchen');
ok(/partyMailAbbestellen\(pm\[1\]\)/.test(lies('app/abbestellen.html')), 'Abbestell-Seite kennt den Link aus der Party-Mail');
if(f){ console.log(f+' Fehler'); process.exit(1); } console.log('alles ok');
