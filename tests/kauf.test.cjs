// Druckmappe kaufen (UNICORN-407, Bauplan docs/bezahlung.md Abschnitte 1, 6 und 7). Die Function `zahlung` ist nachgestellt
// (Antworten aus Abschnitt 5). Geprüft wird:
//  * Schalter „aus“, Function fehlt oder kein Netz: kein Knopf, kein Preis, kein Hinweis.
//  * Schalter „test“: Knopf als Pille mit Preis aus `stand`, Häkchen zum Widerruf, Anmeldung vor dem Kauf,
//    `checkout_started` mit derselben `checkout_id` wie an die Kasse (MAR-61), Sprung zur Kasse,
//    Rückkehr (#gekauft) zeigt erst nach „bezahlt“ beim Server „Danke, ist freigeschaltet“, dann Download.
//  * 409 „schon gekauft“ zeigt direkt den Download. Gilt für alle Schatzsuchen. 390 px ohne seitliches Scrollen.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const S='https://test.supabase.co', B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

// Ohne Browser: kein Preis im Code, Datei im Service Worker, Wort in der Wortliste
const kj=lies('app/kauf.js'), kc=kj.replace(/^\s*\/\/.*$/mg,'').replace(/\/\/[^'\n]*$/mg,'');
ok(!/\d+[,.]\d\d\s*€|\b(990|2490|1999)\b/.test(kc), 'kauf.js: kein Preis im Code (Betrag nur aus „stand“)');
ok(/'\.\/kauf\.js'/.test(lies('app/sw.js')), 'Service Worker hält kauf.js');
ok(/<script src="kauf\.js"><\/script>/.test(lies('app/party.html')), 'party.html lädt kauf.js');
ok(/\|[^|\n]*Druckmappe[^|\n]*\|/.test(lies('CLAUDE.md')) && !/Druckpaket/.test(kc), 'Wortliste: „Druckmappe“ steht drin, „Druckpaket“ nicht auf der Seite');

const db={parties:{}, links:{}, kaeufe:[]};
let schalter='aus', kassen=[], downloads=[], standAnfragen=0, track=[], kasseAntwort=null;
function nutzer(req){ const a=req.headers()['authorization']||''; return a.startsWith('Bearer AT-') ? 'U-'+a.slice(10) : null; }
async function mock(route){
  const req=route.request(), u=new URL(req.url()), m=req.method(), me=nutzer(req);
  let body=null; try{ body=req.postData()?JSON.parse(req.postData()):null; }catch(e){}
  const j=(s,o)=>route.fulfill({status:s, contentType:'application/json', body:o===undefined?'':JSON.stringify(o)});
  if(u.pathname==='/auth/v1/otp') return j(200,{});
  if(u.pathname==='/auth/v1/verify') return j(200,{access_token:'AT-'+body.email, refresh_token:'RT-'+body.email, expires_in:3600, user:{id:'U-'+body.email, email:body.email, created_at:'2026-12-01T00:00:00Z'}});
  if(u.pathname==='/functions/v1/zahlung'){
    if(schalter==='fehlt') return j(404,{});
    if(body.aktion==='stand') { standAnfragen++; return j(200, schalter==='aus' ? {bezahlung:'aus'} : {bezahlung:schalter, produkte:[{id:'druck_pdf', betrag:990, waehrung:'eur'}]}); }
    if(!me) return j(401,{fehler:'nicht angemeldet'});
    if(schalter==='aus') return j(403,{fehler:'Kauf ist noch nicht offen'});
    if(body.aktion==='kasse'){
      kassen.push({body, me});
      if(kasseAntwort) return j(kasseAntwort.s, kasseAntwort.o);
      const p=db.parties[body.party_id]; if(!p || p.owner!==me) return j(404,{});
      if(body.produkt==='druck_pdf' && body.widerruf_ok!==true) return j(400,{});
      db.kaeufe.push({id:'K-'+kassen.length, party_id:body.party_id, owner:me, produkt:body.produkt, status:'offen', checkout_id:body.checkout_id});
      return j(200,{url:'https://kasse.test/cs_1'});
    }
    if(body.aktion==='download'){ downloads.push(body); const k=db.kaeufe.find(x=>x.id===body.kauf_id && x.owner===me && x.status==='bezahlt'); return k ? j(200,{url:'https://datei.test/druckmappe.pdf'}) : j(403,{}); }
    return j(400,{});
  }
  if(/^\/rest\/v1\/rpc\//.test(u.pathname)) return j(200,null);
  if(u.pathname.startsWith('/functions/')) return j(200,{});
  if(!me) return j(401,{message:'permission denied'});
  if(u.pathname==='/rest/v1/parties'){
    if(m==='POST'){ for(const x of [].concat(body)) db.parties[x.id]={...x, owner:me}; return j(201); }
    if(m==='GET') return j(200, Object.values(db.parties).filter(p=>p.owner===me));
  }
  if(u.pathname==='/rest/v1/links'){ if(m==='POST'){ for(const l of [].concat(body)) db.links[l.token]={...l, owner:me}; return j(201); } return j(m==='GET'?200:204, m==='GET'?[]:undefined); }
  if(u.pathname==='/rest/v1/kaeufe'){ const pid=(u.searchParams.get('party_id')||'').replace(/^eq\./,''); return j(200, db.kaeufe.filter(k=>k.owner===me && k.party_id===pid).map(k=>({id:k.id, produkt:k.produkt, status:k.status, party_id:k.party_id}))); }
  return j(200, []);
}

(async()=>{
  const b=await chromium.launch(), errs=[];
  const c=await b.newContext({viewport:{width:390,height:844}});
  await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; window.MK_TEST=true; });
  await c.route(S+'/**', mock);
  await c.route('https://efdjomgubucdnvgtuqmp.supabase.co/**', r=>{ const u=new URL(r.request().url());
    if(u.pathname==='/functions/v1/track' && r.request().method()==='POST'){ try{ track.push(JSON.parse(r.request().postData())); }catch(e){} return r.fulfill({status:200, body:'{}'}); }
    return r.abort(); });
  await c.route('https://kasse.test/**', r=>r.fulfill({status:200, contentType:'text/html', body:'<p>Kasse</p>'}));
  await c.route('https://datei.test/**', r=>r.fulfill({status:200, contentType:'text/html', body:'<p>PDF</p>'}));
  const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message));
  const d=new Date(Date.now()+12*864e5).toISOString().slice(0,10);
  const mk=th=>({format:1,thema:th,kind:{name:'Emma',alter:5},datum:d,start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}});
  const plan=th=>({format:1,thema:th,variante:'a',kinder:8,strecke:900,stand:'x',stationen:[{lat:50,lng:8,name:'Start'},{lat:50.001,lng:8.001,name:'Ecke'}]});
  async function vorbereiten(th){ await p.goto(B); await p.evaluate(([th,pa,pl])=>{ localStorage.clear(); localStorage.setItem('sj.party.'+th,JSON.stringify(pa)); localStorage.setItem('sj.plan.'+th,JSON.stringify(pl)); }, [th, mk(th), plan(th)]); }
  async function basteln(th, hash){ await p.goto('about:blank'); await p.goto(B+'party.html?thema='+th+(hash||'#s-basteln')); await p.waitForTimeout(1500); }
  const sichtbar=async()=>{ const t=await p.locator('#seite').innerText(); return {karte:await p.locator('.kauf-karte').count(), druckmappe:/Druckmappe/.test(t), preis:/\d,\d\d\s*€/.test(t.replace(/Preise für[^\n]*/g,''))}; };

  // 1. Schalter aus: nichts
  await vorbereiten('einhorn'); await basteln('einhorn');
  ok(/Zum Ausdrucken/.test(await p.locator('#seite').innerText()), 'Schritt „Basteln und drucken“ offen');
  let v=await sichtbar();
  ok(standAnfragen>0 && v.karte===0 && !v.druckmappe && !v.preis, 'Schalter aus: kein Knopf, kein Preis, kein Hinweis');
  // 2. Function fehlt (heute live): nichts
  schalter='fehlt'; await basteln('einhorn'); v=await sichtbar();
  ok(v.karte===0 && !v.druckmappe, 'Function fehlt: nichts zu sehen');

  // 3. Schalter test: Knopf mit Preis aus „stand“
  schalter='test'; await basteln('einhorn');
  const knopf=p.locator('[data-kauf="druck_pdf"]');
  ok(await knopf.count()===1 && (await knopf.innerText()).trim()==='Druckmappe kaufen · 9,90 €', 'Schalter test: „Druckmappe kaufen · 9,90 €“, Preis aus stand');
  const form=await knopf.evaluate(e=>{ const s=getComputedStyle(e), r=e.getBoundingClientRect(); return {ecke:parseFloat(s.borderTopLeftRadius), h:r.height, rechts:r.right}; });
  ok(form.ecke>=20 && form.h>=44 && form.rechts<=390, 'Knopf als Pille, ≥ 44 px, ragt nicht heraus (HPM-2 C2, C4, C7)');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390), '390 px: kein seitliches Scrollen (C7)');
  ok(await p.locator('[data-kauf-widerruf="druck_pdf"]').count()===1 && /Ihr wollt/.test(await p.locator('.kauf-haken').innerText()), 'Häkchen zum Widerruf, Eltern mit „ihr“ (D1)');
  ok(/Selbst drucken bleibt kostenlos/.test(await p.locator('#seite').innerText()) && !/Gratis|iPad/.test(await p.locator('#seite').innerText()), 'Selbst drucken bleibt kostenlos, feste Wörter (B1)');

  // 4. Ohne Häkchen: Hinweis, keine Kasse
  await knopf.click(); await p.waitForTimeout(200);
  ok(kassen.length===0 && /Häkchen/.test(await p.locator('.kauf-fehler').innerText()), 'Ohne Häkchen: Hinweis, keine Kasse');
  // 5. Nicht angemeldet: Anmeldung vor dem Kauf
  await p.locator('[data-kauf-widerruf="druck_pdf"]').check(); await p.locator('[data-kauf="druck_pdf"]').click(); await p.waitForTimeout(300);
  ok(kassen.length===0 && await p.locator('dialog.konto-dlg[open]').count()===1, 'Nicht angemeldet: erst das Anmeldefenster, keine Kasse');
  await p.fill('#kd-mail','felix@test.de'); await p.click('#kd-los'); await p.waitForSelector('#kd-code'); await p.fill('#kd-code','123456');
  await p.waitForTimeout(2600);
  const sid=await p.evaluate(()=>(Party.lesen('einhorn').server||{}).id);
  ok(!!(sid && db.parties[sid]), 'Angemeldet, Party gesichert');

  // 6. Kaufen: checkout_started, Kasse, Sprung
  await basteln('einhorn');
  await p.locator('[data-kauf-widerruf="druck_pdf"]').check();
  await Promise.all([p.waitForURL(/kasse\.test/, {timeout:5000}).catch(()=>{}), p.locator('[data-kauf="druck_pdf"]').click()]);
  const k=kassen[kassen.length-1]||{body:{}}, cs=track.filter(t=>t.name==='checkout_started');
  ok(/kasse\.test/.test(p.url()), 'Sprung zur Kasse');
  ok(k.me==='U-felix@test.de' && k.body.produkt==='druck_pdf' && k.body.party_id===sid && k.body.widerruf_ok===true && /^[0-9a-f-]{36}$/.test(k.body.checkout_id||''), 'Kasse: angemeldet, Produkt, Party, Häkchen, checkout_id');
  ok(cs.length===1 && cs[0].properties.checkout_id===k.body.checkout_id && cs[0].properties.produkt==='druck_pdf' && cs[0].properties.betrag===990 && cs[0].properties.waehrung==='eur' && cs[0].properties.thema==='einhorn', 'checkout_started mit derselben checkout_id, Betrag aus stand (MAR-61)');

  // 7. Zurück mit #gekauft, Zahlung noch offen: kein „Danke“, die Adresse zählt nicht
  await basteln('einhorn', '#gekauft');
  ok(/Basteln/.test(await p.locator('h1').first().innerText()) && await p.locator('.kauf-danke').count()===0 && /wird bestätigt/.test(await p.locator('#seite').innerText()), '#gekauft ohne Zahlung: kein „Danke“, „wird bestätigt“');
  db.kaeufe[db.kaeufe.length-1].status='bezahlt';
  await p.waitForSelector('.kauf-danke', {timeout:6000}).catch(()=>{});
  ok(/Danke, ist freigeschaltet/.test(await p.locator('#seite').innerText()) && await p.locator('[data-kauf]').count()===0, 'Nach „bezahlt“: „Danke, ist freigeschaltet“, kein Kaufknopf mehr');
  // 8. Download
  const dl=p.locator('[data-kauf-download]');
  ok(await dl.count()===1 && (await dl.innerText()).trim()==='Druckmappe herunterladen', 'Knopf „Druckmappe herunterladen“');
  await Promise.all([p.waitForURL(/datei\.test/, {timeout:5000}).catch(()=>{}), dl.click()]);
  ok(downloads.length===1 && downloads[0].kauf_id===db.kaeufe[db.kaeufe.length-1].id && /datei\.test/.test(p.url()), 'Download über zahlung mit kauf_id');

  // 9. Schalter wieder aus: auch nach dem Kauf nichts zu sehen
  schalter='aus'; await basteln('einhorn'); v=await sichtbar();
  ok(v.karte===0 && !v.druckmappe, 'Schalter aus: auch Käufer sehen nichts');

  // 10. Andere Schatzsuche, 409 „schon gekauft“: direkt Download
  schalter='test'; await vorbereiten('piraten'); await p.evaluate(()=>localStorage.setItem('sj.konto', JSON.stringify({access_token:'AT-felix@test.de', refresh_token:'RT-felix@test.de', ablauf:Date.now()+36e5, email:'felix@test.de', id:'U-felix@test.de'})));
  await basteln('piraten'); await p.waitForTimeout(1500);
  ok(await p.locator('[data-kauf="druck_pdf"]').count()===1, 'Piraten: Knopf auch hier (alle Schatzsuchen)');
  const pid=await p.evaluate(()=>(Party.lesen('piraten').server||{}).id);
  if(pid){ db.kaeufe.push({id:'K-alt', party_id:pid, owner:'U-felix@test.de', produkt:'druck_pdf', status:'bezahlt'}); }
  kasseAntwort={s:409, o:{fehler:'schon gekauft'}};
  await p.locator('[data-kauf-widerruf="druck_pdf"]').check(); await p.locator('[data-kauf="druck_pdf"]').click(); await p.waitForTimeout(800);
  ok(!!pid && await p.locator('[data-kauf-download="K-alt"]').count()===1, '409 schon gekauft: direkt der Download');
  kasseAntwort=null;

  ok(!errs.length, 'keine Skriptfehler'+(errs.length?': '+errs.join(' | '):''));
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Kauf: alles grün'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
