// Recht vor dem Start (UNICORN-162, LEG-1/LEG-2): Häkchen-Text deckt Erinnerung und Feedback-Mails mit Beitrag ab, gezählt wird nur anonym (UNICORN-339)
// Feedback-Mails nur mit Häkchen; Datenschutz mit Löschfrist, Bommi-Mails und PayPal;
// Impressum und Datenschutz auf der Startadresse und auf allen Bommi-Seiten; Kinder-Ansicht ohne Kauf- oder Beitragsaufruf.
const fs=require('fs'), path=require('path');
const lies=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };

// 1) Häkchen-Text (beide Stellen gleich)
const haken=['app/wichtel.html','app/wichtel-kind.html'];
for(const d of haken){
  const s=lies(d);
  ok(s.includes('Bommi darf mich per Mail erinnern'), d+': Häkchen „Bommi darf mich per Mail erinnern“');
  ok(s.includes('mit der Bitte um einen freiwilligen Beitrag'), d+': nennt die Bitte um einen freiwilligen Beitrag');
  ok(!s.includes('Wir sehen, ob eine Mail geöffnet'), d+': verspricht kein Zählen je Person mehr (UNICORN-339)');
  ok(s.includes('Abbestellen geht jederzeit'), d+': nennt das Abbestellen');
}
ok(!/id="erinnern"[^>]*checked/.test(lies('app/wichtel-kind.html')), 'Häkchen nicht vorausgewählt');

// 2) Feedback- und Erinnerungs-Mails nur mit Häkchen
const sql=lies('server/supabase.sql');
for(const fn of ['wichtel_erinnerung','wichtel_feedback']){
  const t=sql.slice(sql.indexOf('create or replace function public.'+fn+'('));
  ok(/where w\.erinnern and w\.abbestellt is null/.test(t.slice(0,3000)), fn+': nur Konten mit Häkchen und ohne Abbestellung');
}

// 3) Bommi-Mails und Mail nach der Party: Brevo zählt nur ohne Bezug zur Person (UNICORN-339, LEG-14)
for(const fn of ['wichtel_erinnerung','wichtel_feedback','erinnerung_nach_party']){
  const t=sql.slice(sql.indexOf('create or replace function public.'+fn+'(')).split('end $$;')[0];
  ok(/'to', jsonb_build_array\(jsonb_build_object\('email', r\.email, 'contactPixelTrackingConsent', false\)\)/.test(t), fn+': Empfänger ohne Einwilligung ins Zählen');
}
ok(!/^(<{7}|={7}|>{7})/m.test(sql), 'supabase.sql ohne Reste vom Zusammenführen');

// 4) Datenschutzerklärung
const ds=lies('app/datenschutz.html');
ok(!ds.includes('legen wir noch fest'), 'Datenschutz: keine offene Löschfrist mehr');
ok(ds.includes('Ein täglicher Lösch-Job entfernt sie nach 5 Jahren'), 'Datenschutz: Löschfrist der Messung');
ok(ds.includes('höchstens zwei E-Mails mit der Frage nach eurer Meinung und der Bitte um einen freiwilligen Beitrag'), 'Datenschutz: Feedback-Mails mit Beitrag');
ok(ds.includes('Keine Mails mehr') && ds.includes('(Widerruf)'), 'Datenschutz: Abbestellen und Widerruf');
ok((ds.match(/Brevo zählt, wie oft diese Mails geöffnet und Links darin angetippt werden\. Die Links laufen dafür über Brevo\. Wir bekommen nur Gesamtzahlen und sehen nicht, wer es war\./g)||[]).length===3, 'Datenschutz: Zählen nur als Gesamtzahl, bei Party-, Bommi- und Bescheid-Mails (UNICORN-339)');
ok(!ds.includes('auch das deckt euer Häkchen ab'), 'Datenschutz: Häkchen umfasst das Zählen nicht mehr (UNICORN-339)');
ok(ds.includes('welches Abenteuer ihr gewählt habt') && ds.includes('„Tour gestartet“, „Probe gestartet“ und „Tour beendet“'), 'Datenschutz: Messung nennt Abenteuer, Probe und Ende der Tour (UNICORN-337)');
const bescheid=ds.split('id="bescheid"')[1].split('<h3>')[0];
ok(bescheid.includes('Eure bestätigte Adresse speichern wir, bis ihr euch abmeldet oder wir diese Mails einstellen.') && bescheid.includes('Wir bekommen nur Gesamtzahlen und sehen nicht, wer es war.'), 'Datenschutz: „Sagt mir Bescheid“ mit Speicherdauer und Zählen');
ok(ds.includes('<b>Freiwilliger Beitrag:</b>') && ds.includes('Datenschutzerklärung von PayPal') && ds.includes('euren Namen, den Betrag'), 'Datenschutz: PayPal, Name und Betrag');

// 5) Impressum- und Datenschutz-Link
const start=lies('index.html');
ok(start.includes('href="app/impressum.html"') && start.includes('href="app/datenschutz.html"'), 'Startadresse: Impressum und Datenschutz (auch ohne JavaScript)');
const w=lies('wichtel/index.html');
ok(w.includes('href="/app/impressum.html"') && w.includes('href="/app/datenschutz.html"'), '/wichtel/: Impressum und Datenschutz');
ok(lies('app/wichtel.html').includes('src="recht.js"'), 'wichtel.html: Fußzeile mit Impressum und Datenschutz');
for(const d of ['app/wichtel-kind.html','app/wichtel-feedback.html','app/wichtel-beitrag.html']){
  const s=lies(d);
  ok(s.includes('href="impressum.html"') && /href="datenschutz\.html(#bommi)?"/.test(s), d+': Impressum und Datenschutz');
}

// 6) Kinder-Ansicht: kein Amazon-Link, kein Kaufaufruf, kein Beitrag außerhalb des Häkchen-Texts der Eltern-Anmeldung
const kind=lies('app/wichtel-kind.html').replace(/<label class="haken">[\s\S]*?<\/label>/,'');
ok(!/amazon|paypal|wichtel-beitrag|kaufen|bestellen|beitrag/i.test(kind), 'Kinder-Ansicht ohne Amazon, Kauf- oder Beitragsaufruf');

if(f){ console.log(f+' Fehler'); process.exit(1); } else console.log('alles ok');
