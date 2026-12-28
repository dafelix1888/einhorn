// Abmelden räumt das Gerät auf (UNICORN-296): Was im Konto gesichert ist, verschwindet vom Gerät und kommt beim
// Anmelden zurück. Was sich nicht sichern lässt oder nie gesichert war, bleibt, und die Übersicht sagt „Nur auf diesem Gerät“.
const { chromium } = require('playwright');
const S='https://test.supabase.co', B=(process.env.BASIS||'http://localhost:8765')+'/app/';
const db={parties:{}, links:{}, wichtel:{}}; let klemmt=false;
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const nutzer=req=>{ const a=req.headers()['authorization']||''; return a.startsWith('Bearer AT-') ? 'U-'+a.slice(10) : null; };
async function mock(route){
  const req=route.request(), u=new URL(req.url()), m=req.method(), body=req.postData()?JSON.parse(req.postData()):null, me=nutzer(req);
  const j=(s,o)=>route.fulfill({status:s, contentType:'application/json', body:o===undefined?'':JSON.stringify(o)});
  if(u.pathname==='/auth/v1/user') return j(200,{id:me,email:(me||'').slice(2)});
  if(u.pathname==='/auth/v1/logout') return j(204);
  if(!me) return j(401,{message:'permission denied'});
  if(klemmt && m==='POST') return j(500,{message:'kaputt'});
  if(u.pathname==='/rest/v1/parties'){
    if(m==='POST'){ db.parties[body.id]={...body, owner:me}; return j(201); }
    if(m==='GET') return j(200, Object.values(db.parties).filter(p=>p.owner===me));
  }
  if(u.pathname==='/rest/v1/links'){ if(m==='POST'){ for(const l of body) db.links[l.token]={...l, owner:me}; return j(201); } return j(200, []); }
  if(u.pathname==='/rest/v1/wichtel'){
    if(m==='POST'){ db.wichtel[me]={...(db.wichtel[me]||{erinnern:false}), ...body}; return j(201); }
    if(m==='GET') return j(200, db.wichtel[me] ? [{daten:db.wichtel[me].daten, erinnern:!!db.wichtel[me].erinnern}] : []);
  }
  return j(200, []);
}
const PARTY={format:1,thema:'einhorn',kind:{name:'Mia',alter:5},datum:'2030-06-01',start:'15:00',kinder:6,helfer:2,vorausgeher:true,ort:'draussen',erledigt:{},einkauf:{}};
const PLAN={format:1,thema:'einhorn',variante:'a',kinder:6,stationen:[],strecke:0};
const WAHL={nr:[1,2,3,4,5,6,7,8], schritt:3};
const an=(p, wer)=>p.evaluate(w=>{ localStorage.setItem('sj.konto', JSON.stringify({access_token:'AT-'+w, refresh_token:'RT-'+w, ablauf:Date.now()+3600e3, email:w, id:'U-'+w})); }, wer);
const da=(p, k)=>p.evaluate(k=>localStorage.getItem(k)!==null, k);
// Kopf-Knopf → Fenster „Euer Konto“ (UNICORN-495) → „Abmelden“, mit Ja auf die Rückfrage
async function abmelden(p){
  p.once('dialog', d=>d.accept());
  await p.click('.kopfzeile .kopf-konto'); await p.click('.kd-konto [data-konto="abmelden"]');
  await p.waitForFunction(()=>!localStorage.getItem('sj.konto'));
  await p.waitForSelector('.kd-abgemeldet');
}

(async()=>{
  const b=await chromium.launch(), c=await b.newContext({viewport:{width:1280,height:900}});
  await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co',key:'anon'}; });
  await c.route(S+'/**', mock);
  await c.route(/^https?:\/\/(?!localhost)(?!test\.supabase)/, r=>r.abort());
  const p=await c.newPage(); const pf=[]; p.on('pageerror', e=>pf.push(e.message));
  await p.goto(B);
  await p.evaluate(([party, plan, wahl])=>{ localStorage.clear(); localStorage.setItem('sj.einfuehrung.v2','1');
    localStorage.setItem('sj.party.einhorn', JSON.stringify(party)); localStorage.setItem('sj.plan.einhorn', JSON.stringify(plan));
    localStorage.setItem('sj.wichtel', JSON.stringify(wahl)); localStorage.setItem('sj.wichtel.gespielt', '[1,2]'); localStorage.setItem('sj.wichtel.zeit', String(Date.now())); }, [PARTY, PLAN, WAHL]);

  // 1) Abgemeldet mit Eigenem auf dem Gerät: Hinweis mit Knopf
  await p.reload(); await p.waitForSelector('#haupt .gruss');
  ok(await p.locator('.desk .nur-hier').isVisible(), 'Abgemeldet mit Party auf dem Gerät: Hinweis „Nur auf diesem Gerät“');
  ok(/Anmelden und sichern/.test(await p.locator('.desk .nur-hier button').innerText()), 'Hinweis hat den Knopf „Anmelden und sichern“');
  const kn=await p.locator('.desk .nur-hier button').boundingBox(); ok(kn && kn.height>=44, 'Knopf ist mindestens 44 px hoch');
  await p.click('.desk .nur-hier button'); ok(await p.locator('dialog.konto-dlg[open] input[type=email]').count()===1, 'Knopf öffnet die Anmeldung');
  await p.keyboard.press('Escape');

  // 2) Angemeldet: kein Hinweis. Party und Wichtel gehen ins Konto.
  await an(p, 'a@x.de'); await p.reload(); await p.waitForFunction(()=>window.Konto && Konto.angemeldet());
  ok(await p.locator('.nur-hier').count()===0, 'Angemeldet: kein Hinweis');
  await p.evaluate(()=>Konto.sync('einhorn', true));
  const id=await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.party.einhorn')).server.id);
  ok(!!db.parties[id], 'Party liegt im Konto');

  // 3) Abmelden: Gesichertes verschwindet vom Gerät, im Konto liegt der letzte Stand
  await p.evaluate(()=>{ const x=JSON.parse(localStorage.getItem('sj.party.einhorn')); x.kinder=9; localStorage.setItem('sj.party.einhorn', JSON.stringify(x)); });   // Änderung kurz vor dem Abmelden
  await abmelden(p);
  ok(!(await da(p,'sj.party.einhorn')) && !(await da(p,'sj.plan.einhorn')), 'Nach dem Abmelden: Party und Route sind vom Gerät weg');
  ok(!(await da(p,'sj.wichtel')) && !(await da(p,'sj.wichtel.gespielt')), 'Nach dem Abmelden: Wichtel-Stand ist vom Gerät weg');
  ok(db.parties[id].party.kinder===9, 'Vor dem Entfernen wurde der letzte Stand der Party gesichert');
  const w=db.wichtel['U-a@x.de']; ok(w && w.daten.gespielt.join()==='1,2' && w.daten.wahl.schritt===3, 'Vor dem Entfernen wurde der Wichtel-Stand gesichert');
  ok(/Abgemeldet/.test(await p.locator('.kd-konto').innerText()) && /nach dem Anmelden wieder da/.test(await p.locator('.kd-abgemeldet').innerText()), 'Meldung „Abgemeldet“');
  await p.goto(B); await p.waitForSelector('#haupt .gruss');
  ok(await p.locator('.nur-hier').count()===0, 'Abgemeldet und alles gesichert: kein Hinweis, nichts Eigenes mehr');
  await p.click('.menue [data-m="meine"]'); await p.waitForSelector('#haupt .ma');   // Seite „Meine Abenteuer“ (UNICORN-429)
  ok(/Noch nichts angefangen/.test(await p.locator('#haupt .ma').innerText()), '„Meine Abenteuer“ ist leer');
  await p.click('.menue [data-m="start"]'); await p.waitForSelector('#haupt .gruss');
  ok(!/Bommeln|Schritt \d/.test(await p.locator('#haupt').innerText()), 'Kein Stand mehr auf den Karten');

  // 4) Wieder anmelden: alles ist zurück
  await an(p, 'a@x.de'); await p.reload(); await p.waitForFunction(()=>window.Konto && Konto.angemeldet());
  await p.evaluate(()=>new Promise(f=>{ addEventListener('konto', e=>{ if(e.detail.art==='angemeldet') f(); }); Konto.bereit('einhorn'); }));
  const zur=await p.evaluate(()=>({p:JSON.parse(localStorage.getItem('sj.party.einhorn')), pl:JSON.parse(localStorage.getItem('sj.plan.einhorn')), w:JSON.parse(localStorage.getItem('sj.wichtel')), g:JSON.parse(localStorage.getItem('sj.wichtel.gespielt'))}));
  ok(zur.p && zur.p.kinder===9 && zur.p.server.id===id && zur.pl && zur.pl.variante==='a', 'Nach dem Anmelden: Party und Route sind zurück');
  ok(zur.w && zur.w.schritt===3 && zur.g.join()==='1,2', 'Nach dem Anmelden: Wichtel-Stand ist zurück');

  // 5) Server klemmt beim Abmelden: nichts geht verloren, es bleibt auf dem Gerät und der Hinweis sagt es
  klemmt=true;
  await p.evaluate(()=>{ localStorage.setItem('sj.wichtel.gespielt', '[1,2,3]'); localStorage.setItem('sj.wichtel.zeit', String(Date.now())); });
  await p.reload(); await p.waitForFunction(()=>window.Konto && Konto.angemeldet());
  await abmelden(p);
  ok(await da(p,'sj.party.einhorn') && await da(p,'sj.plan.einhorn') && await da(p,'sj.wichtel'), 'Server klemmt: Party, Route und Wichtel bleiben auf dem Gerät');
  ok(/bleibt auf diesem Gerät/.test(await p.locator('.kd-abgemeldet').innerText()), 'Meldung sagt, dass etwas auf dem Gerät bleibt');
  await p.goto(B); await p.waitForSelector('#haupt .gruss');
  ok(await p.locator('.desk .nur-hier').isVisible(), 'Danach abgemeldet: Hinweis „Nur auf diesem Gerät“');
  klemmt=false;

  // 6) Party aus einem fremden Link und nie gesicherte Party bleiben beim Abmelden liegen
  await p.evaluate(party=>{ localStorage.clear(); localStorage.setItem('sj.einfuehrung.v2','1'); localStorage.setItem('sj.party.einhorn', JSON.stringify({...party, fremd:true}));
    localStorage.setItem('sj.party.dino', JSON.stringify({...party, thema:'dino'})); }, PARTY);
  await an(p, 'a@x.de'); await p.reload(); await p.waitForFunction(()=>window.Konto && Konto.angemeldet());
  const erg=await p.evaluate(()=>Konto.abmeldenAufraeumen());
  ok(await da(p,'sj.party.einhorn') && await da(p,'sj.party.dino'), 'Fremde und nie gesicherte Party bleiben auf dem Gerät');
  ok(erg.weg.length===0 && erg.bleibt.join()==='party:dino' && !(await da(p,'sj.konto')), 'Ergebnis nennt, was geblieben ist; abgemeldet ist trotzdem');

  // 7) Handy: Hinweis steht auch dort, ohne Überlauf
  await p.setViewportSize({width:390, height:844}); await p.reload(); await p.waitForSelector('#haupt .handy');
  ok(await p.locator('.handy .nur-hier').isVisible(), 'Handy: Hinweis sichtbar');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), 'Handy: kein Überlauf nach rechts');

  // 8) Seite ohne party.js (Wichtel): Abmelden sichert die Party trotzdem, bevor sie verschwindet
  await p.setViewportSize({width:1280, height:900});
  await p.evaluate(([party, plan])=>{ localStorage.clear(); localStorage.setItem('sj.einfuehrung.v2','1'); localStorage.setItem('sj.party.einhorn', JSON.stringify(party)); localStorage.setItem('sj.plan.einhorn', JSON.stringify(plan)); }, [PARTY, PLAN]);
  await an(p, 'b@x.de'); await p.reload(); await p.waitForFunction(()=>window.Konto && Konto.angemeldet());
  await p.evaluate(()=>Konto.sync('einhorn', true));
  await p.goto(B+'impressum.html'); await p.waitForFunction(()=>window.Konto && Konto.angemeldet());
  ok(await p.evaluate(()=>!window.Party), 'Impressum lädt party.js nicht von selbst');
  const erg2=await p.evaluate(()=>Konto.abmeldenAufraeumen());
  ok(erg2.weg.join()==='party:einhorn' && !(await da(p,'sj.party.einhorn')), 'Auch dort: gesichert und vom Gerät entfernt');

  ok(!pf.length, 'Keine JS-Fehler'+(pf.length?': '+pf[0]:''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})();
