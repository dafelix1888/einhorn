// Tour verkaufen in der App (UNICORN-436, Server UNICORN-435, Bauplan docs/bezahlung.md Abschnitt 1).
// Die Function `zahlung` ist nachgestellt; der Stichtag `ab` liegt im Test in der Vergangenheit.
// Geprüft wird:
//  * Preis vor dem ersten Planungsschritt: Seite des Abenteuers und Anfang des Planers, Betrag aus `stand`.
//  * Party ab dem Stichtag: Hinweis und Kauf in der Party-Übersicht, im Spiel ab Station 2 gesperrt.
//  * Kauf, Rückkehr (#gekauft-tour), erst nach „bezahlt“ „Danke, ist freigeschaltet“, dann die ganze Tour.
//  * `checkout_started` mit produkt = abenteuer:<thema>.
//  * Party vor dem Stichtag: ohne Kasse bis zum Ende, kein Preis.
//  * Einhorn nie ein Preis, Schalter „aus“ nirgends etwas. 390 px ohne seitliches Scrollen.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const S='https://test.supabase.co', B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const bild=async(p,n)=>{ if(process.env.BILDER) await p.screenshot({path:path.join(process.env.BILDER, n+'.png')}); };   // Abnahme-Bilder, nur auf Wunsch
const lies=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

// Ohne Browser: kein Preis und kein Stichtag im Code
const kc=lies('app/kauf.js').replace(/^\s*\/\/.*$/mg,'').replace(/\/\/[^'\n]*$/mg,'');
ok(!/\d+[,.]\d\d\s*€|\b(1990|1490|2490)\b|2027-03/.test(kc), 'kauf.js: kein Betrag und kein Stichtag im Code');
ok(/<script src="kauf\.js"><\/script>/.test(lies('app/planer.html')) && /<script src="kauf\.js"><\/script>/.test(lies('app/spiel.html')) && /<script src="kauf\.js"><\/script>/.test(lies('app/index.html')), 'Planer, Spiel und Startseite laden kauf.js');

const db={parties:{}, kaeufe:[]};
let schalter='test', kassen=[], track=[], ohneNetz=false;
const STAND=()=>({bezahlung:schalter, produkte:[{id:'druck_pdf', betrag:990, waehrung:'eur'}, {id:'tour', betrag:1990, waehrung:'eur', themen:['piraten','dino','ritter'], ab:'2026-12-01'}]});
function nutzer(req){ const a=req.headers()['authorization']||''; return a.startsWith('Bearer AT-') ? 'U-'+a.slice(10) : null; }
async function mock(route){
  const req=route.request(), u=new URL(req.url()), m=req.method(), me=nutzer(req);
  let body=null; try{ body=req.postData()?JSON.parse(req.postData()):null; }catch(e){}
  const j=(s,o)=>route.fulfill({status:s, contentType:'application/json', body:o===undefined?'':JSON.stringify(o)});
  if(ohneNetz) return route.abort();
  if(u.pathname==='/functions/v1/zahlung'){
    if(body.aktion==='stand') return j(200, schalter==='aus' ? {bezahlung:'aus'} : STAND());
    if(!me) return j(401,{});
    if(body.aktion==='kasse'){
      kassen.push({body, me});
      const p=db.parties[body.party_id]; if(!p || p.owner!==me) return j(404,{});
      if(body.widerruf_ok!==true) return j(400,{});
      db.kaeufe.push({id:'K-'+kassen.length, party_id:body.party_id, owner:me, produkt:body.produkt, status:'offen'});
      return j(200,{url:'https://kasse.test/cs_1'});
    }
    return j(400,{});
  }
  if(/^\/rest\/v1\/rpc\//.test(u.pathname)) return j(200,null);
  if(u.pathname.startsWith('/functions/')) return j(200,{});
  if(!me) return j(401,{message:'permission denied'});
  if(u.pathname==='/rest/v1/parties'){
    if(m==='POST'){ for(const x of [].concat(body)) db.parties[x.id]={...x, owner:me}; return j(201); }
    if(m==='GET') return j(200, Object.values(db.parties).filter(p=>p.owner===me));
  }
  if(u.pathname==='/rest/v1/links') return j(m==='GET'?200:201, m==='GET'?[]:undefined);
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
  const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message));
  const d=new Date(Date.now()+12*864e5).toISOString().slice(0,10);
  const mk=(th, erstellt)=>({format:1,thema:th,kind:{name:'Emma',alter:5},datum:d,start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{},erstellt});
  const plan=th=>({format:1,thema:th,variante:'a',kinder:8,strecke:900,stand:'x',stationen:[{lat:50,lng:8,name:'Start'},{lat:50.001,lng:8.001,name:'Ecke'}]});
  const KONTO={access_token:'AT-felix@test.de', refresh_token:'RT-felix@test.de', ablauf:Date.now()+36e5, email:'felix@test.de', id:'U-felix@test.de'};
  async function vorbereiten(th, o={}){ await p.goto(B+'impressum.html'); await p.evaluate(([th,pa,pl,ko])=>{ localStorage.clear(); if(pa) localStorage.setItem('sj.party.'+th,JSON.stringify(pa)); if(pl) localStorage.setItem('sj.plan.'+th,JSON.stringify(pl)); if(ko) localStorage.setItem('sj.konto', JSON.stringify(ko)); }, [th, o.party||null, o.plan||null, o.konto||null]); }
  // Seite öffnen und warten, bis die Function `zahlung` geantwortet hat (statt fester Wartezeiten, Testdauer zählt: auswahl.test.cjs)
  async function oeffne(url){ const st=p.waitForResponse(r=>/\/functions\/v1\/zahlung/.test(r.url()), {timeout:4000}).catch(()=>{}); await p.goto(url); await st; await p.waitForTimeout(150); }
  const breit=async()=>p.evaluate(()=>document.documentElement.scrollWidth<=390);
  async function planer(th){ await oeffne(B+'planer.html?thema='+th); const el=p.locator('#tour-preis'); return {da:await el.isVisible(), text:await el.innerText().catch(()=>'')}; }
  async function detail(th){ await oeffne(B+'#/abenteuer/'+th); await p.waitForSelector('#haupt .aktion'); const el=p.locator('[data-tourpreis]');
    return {da:await el.count() ? await el.isVisible() : false, text:await el.count() ? await el.innerText() : '', wort:await p.locator('[data-preis]').count() ? await p.locator('[data-preis]').isVisible() : false,
    satz:await p.locator('[data-preissatz]').count() ? await p.locator('[data-preissatz]').isVisible() : false}; }
  async function uebersicht(th, hash){ await p.goto('about:blank'); await oeffne(B+'party.html?thema='+th+(hash||'')); await p.waitForSelector('.held'); await p.waitForTimeout(200); }
  async function spiel(th){ await p.goto('about:blank'); await oeffne(B+'spiel.html?thema='+th); await p.waitForFunction(()=>window.__zs && __zs.state); }
  async function station2(){ return p.evaluate(()=>{ const s=__zs.state(); s.idx=0; s.phase='scene'; s.step=0; __zs.weiter(); const o=!!document.querySelector('#tour-sperre[open]'); const r={idx:s.idx, sperre:o}; if(o) document.querySelector('#tour-sperre').close(); return r; }); }
  async function ganzeTour(){ return p.evaluate(()=>{ const s=__zs.state(); s.idx=0; s.phase='scene'; s.step=0; let n=0; while(s.phase!=='end' && n++<40){ s.phase='scene'; __zs.weiter(); if(document.querySelector('#tour-sperre[open]')) return {ende:false, sperre:true, idx:s.idx}; } return {ende:s.phase==='end', sperre:false, idx:s.idx}; }); }

  // 1. Preis vor dem Planen: noch keine Party, Piraten
  await vorbereiten('piraten');
  let v=await planer('piraten');
  ok(v.da && /^19,90 € je Party, für alle Kinder zusammen\./.test(v.text) && /Material kommt getrennt/.test(v.text), 'Planer Piraten: „19,90 € je Party, für alle Kinder zusammen“, Material getrennt');
  ok(await p.evaluate(()=>{ const a=document.getElementById('tour-preis'), b=document.getElementById('sek-variante'); return !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING); }), 'Preis steht vor dem ersten Planungsschritt („Wo spielt ihr?“)');
  ok(await breit(), 'Planer 390 px: kein seitliches Scrollen (C7)'); await bild(p, '1-planer');
  v=await detail('piraten');
  ok(v.da && /19,90 € je Party/.test(v.text) && !v.wort, 'Seite des Abenteuers Piraten: Preis vor „Party planen“, „Vorerst kostenlos“ ausgeblendet');
  ok(!v.satz, 'Seite des Abenteuers Piraten: mit echtem Preis kein „später mit Preis“ (UNICORN-500)');
  ok(await breit(), 'Seite des Abenteuers 390 px: kein seitliches Scrollen (C7)'); await bild(p, '2-abenteuer');

  // 2. Einhorn: nie ein Preis
  await vorbereiten('einhorn');
  v=await detail('einhorn'); ok(!v.da && v.wort, 'Seite des Abenteuers Einhorn: kein Preis, „Kostenlos“ bleibt');
  await vorbereiten('einhorn', {party:mk('einhorn', new Date().toISOString()), plan:plan('einhorn'), konto:KONTO});
  await uebersicht('einhorn');
  ok(await p.locator('#tour').count()===0 && !/19,90/.test(await p.locator('#seite').innerText()), 'Party-Übersicht Einhorn: kein Hinweis, kein Preis');
  await spiel('einhorn'); let t=await ganzeTour();
  ok(t.ende && !t.sperre, 'Spiel Einhorn: ganze Tour ohne Sperre');

  // 3. Party vor dem Stichtag: frei, ohne Kasse bis zum Ende
  kassen=[];
  await vorbereiten('piraten', {party:mk('piraten', '2026-11-20T10:00:00Z'), plan:plan('piraten')});
  v=await planer('piraten'); ok(!v.da, 'Party vor dem Stichtag: Planer ohne Preis');
  await uebersicht('piraten');
  ok(await p.locator('#tour').count()===0, 'Party vor dem Stichtag: kein Hinweis in der Übersicht');
  await spiel('piraten'); t=await ganzeTour();
  ok(t.ende && !t.sperre && kassen.length===0, 'Party vor dem Stichtag: ganze Tour ohne Kasse (auch ohne Konto)');
  await vorbereiten('piraten', {party:{...mk('piraten'), erstellt:undefined}, plan:plan('piraten')});
  await planer('piraten');
  ok(await p.evaluate(()=>!Kauf.tourGesperrt('piraten')), 'Alte Party ohne Datum: frei wie beim Server');

  // 4. Party ab dem Stichtag: Hinweis in der Übersicht, im Spiel ab Station 2 gesperrt
  await vorbereiten('piraten', {party:mk('piraten', new Date().toISOString()), plan:plan('piraten'), konto:KONTO});
  await uebersicht('piraten');
  const karte=p.locator('#tour');
  ok(await karte.count()===1 && /Ab Station 2 ist die Tour noch nicht freigeschaltet/.test(await karte.innerText()), 'Übersicht: „Ab Station 2 ist die Tour noch nicht freigeschaltet“ schon vor dem Partytag');
  const knopf=p.locator('[data-kauf="tour"]');
  ok(await knopf.count()===1 && (await knopf.innerText()).trim()==='Tour kaufen · 19,90 €', 'Knopf „Tour kaufen · 19,90 €“, Betrag aus stand');
  const form=await knopf.evaluate(e=>{ const s=getComputedStyle(e), r=e.getBoundingClientRect(); return {ecke:parseFloat(s.borderTopLeftRadius), h:r.height, rechts:r.right}; });
  ok(form.ecke>=20 && form.h>=44 && form.rechts<=390, 'Knopf als Pille, ≥ 44 px, ragt nicht heraus (C2, C4, C7)');
  ok(await breit(), 'Übersicht 390 px: kein seitliches Scrollen (C7)'); await karte.scrollIntoViewIfNeeded(); await bild(p, '3-uebersicht');
  const txt=await karte.innerText();
  ok(/Ihr wollt/.test(txt) && !/Gratis|iPad|Sie |Ihnen/.test(txt), 'Eltern mit „ihr“, feste Wörter (B1, D1)');
  await p.waitForFunction(()=>(Party.lesen('piraten').server||{}).id, null, {timeout:6000}).catch(()=>{});
  const sid=await p.evaluate(()=>(Party.lesen('piraten').server||{}).id);
  ok(!!(sid && db.parties[sid]), 'Party gesichert');
  await spiel('piraten');
  if(process.env.BILDER){ await p.evaluate(()=>{ const s=__zs.state(); s.idx=0; s.phase='scene'; __zs.weiter(); }); await p.waitForTimeout(300); await bild(p, '4-spiel-sperre'); await p.evaluate(()=>document.querySelector('#tour-sperre').close()); }
  let s2=await station2();
  ok(s2.sperre && s2.idx===0, 'Spiel: nach Station 1 Hinweis, Station 2 bleibt zu');
  ok(await p.evaluate(()=>{ const t=__zs.texte(); const n=t.findIndex(x=>x.i>=1); __zs.gehZu(n); const o=!!document.querySelector('#tour-sperre[open]'); if(o) document.querySelector('#tour-sperre').close(); return o && __zs.state().idx===0; }), 'Spiel: Sprung zu Station 2 über den Ablauf ebenso gesperrt');
  // ohne Netz: der zuletzt gelesene Stand gilt
  ohneNetz=true; await p.goto('about:blank'); await p.goto(B+'spiel.html?thema=piraten'); await p.waitForFunction(()=>window.__zs && __zs.state); await p.waitForTimeout(300);
  s2=await station2().catch(()=>({}));
  ohneNetz=false;
  ok(s2.sperre===true, 'Ohne Netz: Sperre gilt mit dem gemerkten Stand');

  // 5. Kaufen: Häkchen, Kasse, checkout_started mit abenteuer:piraten
  await uebersicht('piraten');
  await p.locator('[data-kauf="tour"]').click(); await p.waitForTimeout(200);
  ok(kassen.length===0 && /Häkchen/.test(await p.locator('#tour .kauf-fehler').innerText()), 'Ohne Häkchen: Hinweis bei der Tour, keine Kasse');
  await p.locator('[data-kauf-widerruf="tour"]').check();
  await Promise.all([p.waitForURL(/kasse\.test/, {timeout:5000}).catch(()=>{}), p.locator('[data-kauf="tour"]').click()]);
  const k=kassen[kassen.length-1]||{body:{}}, cs=track.filter(x=>x.name==='checkout_started');
  ok(/kasse\.test/.test(p.url()) && k.body.produkt==='tour' && k.body.party_id===sid && k.body.widerruf_ok===true, 'Sprung zur Kasse mit Produkt tour, Party und Häkchen');
  ok(cs.length===1 && cs[0].properties.produkt==='abenteuer:piraten' && cs[0].properties.betrag===1990 && cs[0].properties.checkout_id===k.body.checkout_id, 'checkout_started mit produkt abenteuer:piraten (MAR-61)');

  // 6. Zurück: erst nach „bezahlt“ freigeschaltet
  await uebersicht('piraten', '#gekauft-tour');
  ok(await p.locator('#tour .kauf-danke').count()===0 && /wird bestätigt/.test(await p.locator('#tour').innerText()), 'Zurück ohne Zahlung: kein „Danke“, „wird bestätigt“ bei der Tour');
  db.kaeufe[db.kaeufe.length-1].status='bezahlt';
  await p.waitForSelector('#tour .kauf-danke', {timeout:6000}).catch(()=>{});
  ok(/Danke, ist freigeschaltet/.test(await p.locator('#tour').innerText()) && await p.locator('[data-kauf="tour"]').count()===0, 'Nach „bezahlt“: „Danke, ist freigeschaltet“, kein Kaufknopf');
  await p.locator('#tour').scrollIntoViewIfNeeded(); await bild(p, '5-freigeschaltet');
  ok(await p.evaluate(()=>Party.lesen('piraten').tourFrei==='gekauft'), 'Party merkt sich die gekaufte Tour (geht mit der Party aufs andere Gerät)');
  v=await planer('piraten'); ok(!v.da, 'Nach dem Kauf: Planer ohne Preis');

  // 7. Ganze Tour
  await spiel('piraten'); t=await ganzeTour();
  ok(t.ende && !t.sperre, 'Nach dem Kauf: ganze Tour bis zum Ende');

  // 8. Schalter aus: nirgends etwas, nichts gesperrt
  schalter='aus';
  await vorbereiten('piraten', {party:mk('piraten', new Date().toISOString()), plan:plan('piraten'), konto:KONTO});
  await uebersicht('piraten');
  ok(await p.locator('#tour').count()===0 && !/19,90|Tour kaufen/.test(await p.locator('#seite').innerText()), 'Schalter aus: Übersicht ohne Hinweis und Preis');
  await spiel('piraten'); t=await ganzeTour();
  ok(t.ende && !t.sperre, 'Schalter aus: ganze Tour ohne Sperre');
  await vorbereiten('ritter');
  v=await detail('ritter'); ok(!v.da && v.wort, 'Schalter aus: Seite des Abenteuers zeigt nur das Preis-Wort');

  ok(!errs.length, 'keine Skriptfehler'+(errs.length?': '+errs.join(' | '):''));
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Tour kaufen: alles grün'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
