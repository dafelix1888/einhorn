// Party löschen räumt die Route mit weg, außer mit Häkchen „Route als Entwurf behalten“ (UNICORN-427).
// Rückfrage gleich in „Einstellungen“ und auf der Party-Seite; klappt der Server nicht, bleibt alles stehen.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const S='https://test.supabase.co', B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
const db={parties:{}, links:{}}; let serverKaputt=false;
function nutzer(req){ const a=req.headers()['authorization']||''; return a.startsWith('Bearer AT-') ? 'U-'+a.slice(10) : null; }
async function mock(route){
  const req=route.request(), u=new URL(req.url()), m=req.method(), body=req.postData()?JSON.parse(req.postData()):null, me=nutzer(req);
  const j=(s,o)=>route.fulfill({status:s, contentType:'application/json', body:o===undefined?'':JSON.stringify(o)});
  if(u.pathname==='/auth/v1/verify') return j(200,{access_token:'AT-'+body.email, refresh_token:'RT-'+body.email, expires_in:3600, user:{id:'U-'+body.email, email:body.email}});
  if(!me) return j(401,{message:'permission denied'});
  if(u.pathname==='/rest/v1/parties'){
    if(m==='POST'){ db.parties[body.id]={...body, owner:me}; return j(201); }
    if(m==='GET') return j(200, Object.values(db.parties).filter(p=>p.owner===me));
    if(m==='DELETE'){ if(serverKaputt) return j(500,{message:'kaputt'}); delete db.parties[u.searchParams.get('id').slice(3)]; return j(204); }
  }
  if(u.pathname==='/rest/v1/links'){ if(m==='POST'){ for(const l of body) db.links[l.token]=l; return j(201); } return j(204); }
  return j(404,{message:'?'});
}
let fehler=0; function pruefe(ok, t){ console.log((ok?'ok   ':'FEHLER ')+t); if(!ok) fehler++; }

(async()=>{
  const b=await chromium.launch(), errs=[];
  async function geraet(){
    const c=await b.newContext({viewport:{width:390,height:844}});
    await c.route('https://efdjomgubucdnvgtuqmp.supabase.co/**', r=>r.abort());
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; }); await c.route(S+'/**', mock);
    const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog', d=>{ errs.push('Browser-Fenster: '+d.message()); d.dismiss(); }); return p;
  }
  const d=new Date(Date.now()+12*864e5).toISOString().slice(0,10);
  const party={format:1,thema:'einhorn',kind:{name:'Emma',alter:5},datum:d,start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}};
  const plan={format:1,thema:'einhorn',variante:'a',kinder:8,adresse:'Teststraße 1',strecke:1200,stand:'x',stationen:[{lat:53.5,lng:9.9,name:'Haustür'},{lat:53.501,lng:9.901,name:'Ecke'}]};
  const liste={'1':true,'3':true};
  const stand=p=>p.evaluate(()=>({party:localStorage.getItem('sj.party.einhorn'), plan:localStorage.getItem('sj.plan.einhorn'), liste:localStorage.getItem('sj.einhorn.liste'), weiter:window.Weitermachen?Weitermachen.liste().map(x=>x.id+': '+x.text):null}));
  async function vorbereiten(p, anmelden){
    await p.goto(B); await p.evaluate(([pa,pl,li])=>{ localStorage.clear(); localStorage.setItem('sj.party.einhorn',JSON.stringify(pa)); localStorage.setItem('sj.plan.einhorn',JSON.stringify(pl)); localStorage.setItem('sj.einhorn.liste',JSON.stringify(li)); }, [party, plan, liste]);
    await p.goto(B+'party.html?thema=einhorn'); await p.waitForTimeout(500);
    if(anmelden){ await p.evaluate(()=>Konto.codePruefen('e'+Math.random().toString(36).slice(2,8)+'@test.de','123456')); await p.evaluate(()=>Konto.sync('einhorn', true)); }
  }

  // 1. Bausteine: planLoeschen nimmt Route und Checkliste, planZurueck legt sie genau wieder hin
  {
    const p=await geraet(); await vorbereiten(p, false);
    const vorher=await stand(p);
    const r=await p.evaluate(()=>{ const was=Party.planLoeschen('einhorn', {speicher:'sj.einhorn'}); const weg=!localStorage.getItem('sj.plan.einhorn') && !localStorage.getItem('sj.einhorn.liste'); Party.planZurueck('einhorn', was); return weg; });
    const nachher=await stand(p);
    pruefe(r, 'planLoeschen entfernt sj.plan.einhorn und sj.einhorn.liste');
    pruefe(nachher.plan===vorher.plan && nachher.liste===vorher.liste && nachher.party===vorher.party, 'planZurueck stellt den alten Stand genau wieder her');
    pruefe(await p.evaluate(()=>{ const was={'sj.party.einhorn':'x','sj.konto.stand.einhorn':'y'}; Party.planZurueck('einhorn', was); return localStorage.getItem('sj.konto.stand.einhorn')===null && localStorage.getItem('sj.party.einhorn')!=='x'; }), 'planZurueck schreibt nur Route und Checkliste');
    await p.context().close();
  }

  // 2. Party-Seite: Rückfrage statt Browser-Fenster, „Party behalten“ ändert nichts, „Löschen“ ohne Häkchen nimmt die Route mit
  {
    const p=await geraet(); await vorbereiten(p, true);
    pruefe(Object.keys(db.parties).length===1, 'Party liegt im Konto');
    await p.click('#loeschen');
    const t=await p.locator('#loesch-frage .mb-frage').innerText();
    pruefe(/Emmas Party wirklich löschen\? Die Links der Gäste gehen dann nicht mehr\./.test(t) && /Route als Entwurf behalten/.test(t), 'Party-Seite: Rückfrage mit Namen und Häkchen');
    pruefe(!(await p.locator('#loesch-frage [data-mb-entwurf]').isChecked()), 'Häkchen ist nicht vorausgewählt');
    pruefe(/Party behalten/.test(await p.locator('#loesch-frage [data-mb="behalten"]').innerText()) && /Löschen/.test(await p.locator('#loesch-frage [data-mb="weg"]').innerText()), 'Knöpfe „Party behalten“ und „Löschen“');
    const kb=await p.locator('#loesch-frage button').evaluateAll(l=>l.map(x=>{ const r=x.getBoundingClientRect(); return r.height>=44 && r.right<=390; }));
    pruefe(kb.length===2 && kb.every(Boolean), 'Knöpfe mindestens 44 px hoch, nichts ragt über 390 px');
    await p.click('#loesch-frage [data-mb="behalten"]');
    pruefe(await p.locator('#loesch-frage .mb-frage').count()===0 && await p.locator('#loeschen').isVisible() && !!(await stand(p)).party, '„Party behalten“ ändert nichts');
    await p.click('#loeschen'); await p.click('#loesch-frage [data-mb="weg"]'); await p.waitForTimeout(600);
    const s=await stand(p);
    pruefe(!s.party && !s.plan && !s.liste && Object.keys(db.parties).length===0, 'Ohne Häkchen: Party, Route und Checkliste weg, auch im Konto');
    await p.goto(B); await p.waitForTimeout(400);
    pruefe(!((await stand(p)).weiter||[]).some(x=>/^einhorn/.test(x)), 'Einhorn steht nicht unter „Weitermachen“');
    await p.context().close();
  }

  // 3. Meine Abenteuer (UNICORN-520, vorher „Einstellungen“): mit Häkchen bleibt die Route als Entwurf
  {
    const p=await geraet(); await vorbereiten(p, true);
    await p.goto(B+'index.html#/meine'); await p.waitForSelector('.ma [data-party-weg="einhorn"]');
    await p.click('.ma [data-party-weg="einhorn"]');
    pruefe(/Emmas (Einhorn-)?Party wirklich löschen\? Die Links der Gäste gehen dann nicht mehr\./.test(await p.locator('.mb-frage').innerText()), 'Meine Abenteuer: dieselbe Rückfrage');
    await p.locator('.mb-frage [data-mb-entwurf]').check(); await p.click('[data-mb="weg"]'); await p.waitForTimeout(600);
    pruefe(/Emmas (Einhorn-)?Party gelöscht/.test(await p.locator('#entwurf-toast').innerText()) && await p.locator('.ma .wm').count()===0 && await p.locator('.ma .m-laeuft .klein-karte[data-welt="einhorn"]').count()===1, 'Meine Abenteuer: Party weg, Satz „gelöscht“, die Route steht als Entwurf unter „Angefangen“');
    await p.goto(B); await p.waitForTimeout(400);
    const s=await stand(p);
    pruefe(!s.party && !!s.plan && Object.keys(db.parties).length===0, 'Mit Häkchen: nur die Party weg, Route bleibt');
    pruefe((s.weiter||[]).some(x=>/^einhorn: Route geplant/.test(x)), 'Karte „Route geplant“ bleibt unter „Weitermachen“');
    await p.context().close();
  }

  // 4. Server klappt nicht: nichts verschwindet, der Satz erscheint (beide Stellen)
  {
    const p=await geraet(); await vorbereiten(p, true);
    serverKaputt=true;
    await p.click('#loeschen'); await p.click('#loesch-frage [data-mb="weg"]'); await p.waitForTimeout(600);
    let s=await stand(p);
    pruefe(!!s.party && !!s.plan && !!s.liste && Object.keys(db.parties).length===1, 'Party-Seite, Serverfehler: nichts verschwindet');
    pruefe(/Hat gerade nicht geklappt\. Bitte gleich noch einmal\./.test(await p.locator('#loesch-frage').innerText()) && await p.locator('#loesch-frage [data-mb="weg"]').isEnabled(), 'Party-Seite: Satz erscheint, Knöpfe gehen wieder');
    await p.goto(B+'index.html#/meine'); await p.waitForSelector('.ma [data-party-weg="einhorn"]');
    await p.click('.ma [data-party-weg="einhorn"]'); await p.click('#party-weg [data-mb="weg"]'); await p.waitForTimeout(600);
    s=await stand(p);
    pruefe(!!s.party && !!s.plan && /Hat gerade nicht geklappt\. Bitte gleich noch einmal\./.test(await p.locator('#party-weg .mb-frage').innerText()), 'Meine Abenteuer, Serverfehler: nichts verschwindet, Satz erscheint');
    serverKaputt=false;
    await p.click('#party-weg [data-mb="weg"]'); await p.waitForTimeout(800);
    pruefe(Object.keys(db.parties).length===0, 'Noch einmal tippen: klappt');
    await p.context().close();
  }

  // 5. Kein Browser-Fenster mehr an dieser Stelle
  const html=fs.readFileSync(path.join(__dirname,'..','app/party.html'),'utf8');
  pruefe(!/confirm\('Party wirklich löschen/.test(html), 'party.html: kein confirm() beim Löschen');
  pruefe(!errs.length, 'keine Fehler im Browser'+(errs.length?': '+errs.join(' | '):''));
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Alles ok'); process.exit(fehler?1:0);
})();
