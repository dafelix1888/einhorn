// Kontaktformular (UNICORN-503): zweiter Kontaktweg im Impressum. Der Worker schickt die Nachricht als E-Mail weiter und speichert nichts;
// die Seite zeigt bei jedem Fehler einen klaren Satz und verliert die Nachricht nicht. Ohne Netz, Brevo ist nachgestellt.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/', W=path.join(__dirname,'..'), lies=f=>fs.readFileSync(path.join(W,f),'utf8');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
(async()=>{
  // 1. Worker
  const M=await import(path.join(W,'worker','waechter.js')), K=await import(path.join(W,'worker','kontakt.js'));
  const echt=globalThis.fetch, L=console.error, log=[]; console.error=(...a)=>log.push(a.join(' '));
  let mails=[], brevo=201, frei=true, schluessel=[]; const kv={d:{}, async get(k){ return this.d[k]?JSON.parse(this.d[k]):null; }, async put(k,v){ this.d[k]=v; }};
  globalThis.fetch=async(u,i)=>{ if(String(u)!=='https://api.brevo.com/v3/smtp/email') throw new Error('unerwartet '+u); if(brevo==='weg') throw new Error('weg'); mails.push(JSON.parse(i.body)); return new Response('{}',{status:brevo}); };
  const env={BREVO_API_KEY:'k', WAECHTER_MAIL_AN:'wir@test', KONTAKT_URSPRUENGE:'https://schatzweg.de', WAECHTER:kv, KONTAKT_BREMSE:{limit:async o=>{ schluessel.push(o.key); return {success:frei}; }}};
  const ruf=async(d,{o='https://schatzweg.de', m='POST', p='/kontakt', e=env}={})=>{ mails=[]; const r=await M.default.fetch(new Request('https://w.test'+p,{method:m, headers:{...(o?{Origin:o}:{}),'CF-Connecting-IP':'1.2.3.4'}, body:m==='POST'?(typeof d==='string'?d:JSON.stringify(d)):undefined}), e); return {s:r.status, j:r.status===204?null:await r.clone().json().catch(()=>null), h:r.headers}; };
  const GUT={email:' erika@example.com ', text:'Hallo,\r\nwie geht das?\u0000', zusatz:''};
  let r=await ruf(GUT), m=mails[0]||{};
  ok(r.s===200 && r.j.ok && r.h.get('Access-Control-Allow-Origin')==='https://schatzweg.de' && mails.length===1, 'Worker: Nachricht angenommen, eine Mail');
  ok(m.to[0].email==='wir@test' && m.replyTo.email==='erika@example.com' && /Text von außen:\nHallo,\nwie geht das\?$/.test(m.textContent) && !m.htmlContent, 'Mail an uns, „Antworten“ geht an die Eltern, nur Text');
  await ruf({email:'a@b.de', text:'x', zusatz:''}); const s1=mails[0].subject; await ruf({email:'a@b.de', text:'BETREFF Gewinn', zusatz:''});
  ok(s1===mails[0].subject && !/BETREFF|a@b/.test(s1), 'Betreff ist fest, nie Text von außen');
  for(const feld of ['zusatz','website']){ r=await ruf({...GUT, [feld]:'http://spam'}); ok(r.s===200 && mails.length===1 && /\(vielleicht Spam\)$/.test(mails[0].subject) && /wie geht das/.test(mails[0].textContent), 'Unsichtbares Feld „'+feld+'“ ausgefüllt (auch vom Browser): Nachricht kommt trotzdem an, markiert'); }
  for(const [d,was] of [[{email:'keine',text:'x'},'email'],[{email:'a@b.de,c@d.de',text:'x'},'email'],[{email:'a@b.de\nBcc: c@d.de',text:'x'},'email'],[{email:'a@b.de',text:'  '},'text'],[{email:'a@b.de',text:'x'.repeat(K.MAX_TEXT+1)},'text'],['kein json','text'],['null','text']]){ r=await ruf(d); ok(r.s===400 && r.j.fehler===was && !mails.length, 'Abgelehnt ('+was+'): '+JSON.stringify(d).slice(0,45)); }
  r=await ruf(GUT,{o:'https://fremd.de'}); ok(r.s===403 && !r.h.get('Access-Control-Allow-Origin') && !mails.length, 'Fremde Seite: abgelehnt'); r=await ruf(GUT,{o:''}); ok(r.s===403 && !mails.length, 'Ohne Herkunft: abgelehnt');
  r=await ruf(null,{m:'OPTIONS'}); ok(r.s===204 && /POST/.test(r.h.get('Access-Control-Allow-Methods')), 'Vorabfrage des Browsers erlaubt'); r=await ruf(null,{m:'GET'}); ok(r.s===405, 'GET geht nicht');
  r=await M.default.fetch(new Request('https://w.test/'), env); ok(r.status===404, 'Alles andere am Wächter bleibt 404');
  frei=false; r=await ruf(GUT); ok(r.s===429 && !mails.length && schluessel.includes('1.2.3.4'), 'Zu viele je Minute: Bremse'); frei=true;
  const heute=new Date().toISOString().slice(0,10); kv.d.kontakt=JSON.stringify({tag:heute, zahl:K.MAX_TAG}); r=await ruf(GUT); ok(r.s===429 && !mails.length, 'Tagesgrenze '+K.MAX_TAG+' hält');
  kv.d.kontakt=JSON.stringify({tag:'2020-01-01', zahl:K.MAX_TAG}); r=await ruf(GUT); ok(r.s===200 && JSON.parse(kv.d.kontakt).zahl===1, 'Neuer Tag zählt neu'); ok(!/erika|Hallo/.test(JSON.stringify(kv.d)), 'Im Speicher steht nur eine Zahl');
  brevo=401; r=await ruf(GUT); ok(r.s===502, 'Brevo lehnt ab: ehrlicher Fehler, kein „angekommen“'); brevo='weg'; r=await ruf(GUT); ok(r.s===502, 'Brevo weg: Fehler'); brevo=201;
  r=await ruf(GUT,{e:{...env, BREVO_API_KEY:''}}); ok(r.s===503, 'Ohne Schlüssel: Fehler'); ok(log.length>0 && !/erika|Hallo|1\.2\.3\.4/.test(log.join()), 'Log ohne Adresse, Text und IP');
  globalThis.fetch=echt; console.error=L;
  const toml=lies('worker/waechter.toml'), konf=JSON.parse(lies('app/config.json'));
  ok(/^workers_dev = true/m.test(toml) && /name = "KONTAKT_BREMSE"/.test(toml) && konf.kontaktUrl.startsWith('https://'+/^name = "([^"]+)"/m.exec(toml)[1]+'.'), 'Adresse in config.json passt zum Worker');
  ok(/href="kontakt\.html">Kontaktformular/.test(lies('app/impressum.html')), 'Impressum verlinkt das Formular');
  const ds=lies('app/datenschutz.html').split('id="schreiben"')[1].split('<h2>')[0]; ok(/Kontaktformular/.test(ds) && /Brevo/.test(ds) && /IP-Adresse/.test(ds), 'Datenschutz nennt das Formular, Brevo und die Bremse');

  // 2. Seite
  const b=await chromium.launch(), errs=[]; let gesendet=[], antw=[200,{ok:true}];
  const c=await b.newContext({viewport:{width:390,height:844}}); await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
  await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>{ if(r.request().url()!==konf.kontaktUrl+'/kontakt') return r.abort(); const h={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}; if(r.request().method()==='OPTIONS') return r.fulfill({status:204,headers:h}); gesendet.push(JSON.parse(r.request().postData())); return antw==='weg' ? r.abort() : r.fulfill({status:antw[0], headers:h, contentType:'application/json', body:JSON.stringify(antw[1])}); });
  const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); await p.goto(B+'impressum.html'); await p.click('a[href="kontakt.html"]'); await p.waitForURL(/kontakt/);
  const meld=()=>p.locator('#meldung').innerText(), los=async()=>{ await p.click('#formular button[type=submit]'); await p.waitForFunction(()=>!document.querySelector('#formular button[type=submit]').disabled); };
  await los(); ok(/prüft eure E-Mail/.test(await meld()) && await p.evaluate(()=>document.activeElement.id)==='k-mail' && !gesendet.length, 'Leer: Satz zur E-Mail, Cursor steht dort, nichts gesendet');
  await p.fill('#k-mail','erika@example.com'); await los(); ok(/Nachricht/.test(await meld()) && await p.getAttribute('#k-text','aria-invalid')==='true' && !gesendet.length, 'Ohne Nachricht: Satz, nichts gesendet');
  await p.fill('#k-text','Wie druckt man die Karte?');
  for(const [a,re] of [['weg',/nicht geklappt[\s\S]*hallo@schatzweg\.de/],[[502,{fehler:'mail'}],/nicht geklappt/],[[429,{fehler:'zu-viel'}],/später/],[[400,{fehler:'email'}],/prüft eure E-Mail/]]){ antw=a; await los(); ok(re.test(await meld()) && await p.inputValue('#k-text')==='Wie druckt man die Karte?', 'Fehler '+(a[0]||a)+': klarer Satz, Nachricht bleibt stehen'); }
  antw=[200,{ok:true}]; gesendet=[]; await p.click('#formular button[type=submit]'); await p.waitForSelector('#danke:not([hidden])');
  ok(gesendet.length===1 && gesendet[0].email==='erika@example.com' && gesendet[0].zusatz==='' && Object.keys(gesendet[0]).sort().join()==='email,text,zusatz', 'Gesendet: nur E-Mail und Nachricht');
  ok(/erika@example\.com/.test(await p.locator('#danke').innerText()) && !(await p.locator('#formular').isVisible()), 'Danke-Seite nennt die Adresse');
  ok(!errs.length, 'keine Seitenfehler '+errs.join());
  if(process.env.BILD){ await p.goto(B+'kontakt.html'); await p.waitForTimeout(300); await p.screenshot({path:process.env.BILD+'-form.png'}); await p.goto(B+'impressum.html'); await p.waitForTimeout(300); await p.screenshot({path:process.env.BILD+'-impressum.png'}); }
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
