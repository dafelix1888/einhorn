// UNICORN-114: „Sagt mir Bescheid“ auf „Nach der Party“ und der Danke-Seite.
// Solange AN in bescheid.js aus ist (Mails von MAR-71 gehen noch nicht raus), ist nichts zu sehen; mit Adresse: Häkchen nicht vorausgewählt,
// E-Mail erst nach dem Häkchen, Senden im Format von MAR-71, Fehler (400, 503, Netz) und Erfolg mit Text.
// Dazu app/bescheid.html: Bestätigen und Abmelden aus der Mail erst nach dem Klick.
const { chromium } = require('playwright');
const S='https://test.supabase.co', B=''+(process.env.BASIS||'http://localhost:8765')+'/app/', Z='https://bescheid.test/an';
const db={parties:{}, links:{}};
async function mock(route){
  const req=route.request(), u=new URL(req.url()), m=req.method(), body=req.postData()?JSON.parse(req.postData()):null;
  const a=req.headers()['authorization']||'', me=a.startsWith('Bearer AT-')?'U-'+a.slice(10):null;
  const j=(s,o)=>route.fulfill({status:s, contentType:'application/json', body:o===undefined?'':JSON.stringify(o)});
  if(u.pathname==='/auth/v1/verify') return j(200,{access_token:'AT-'+body.email, refresh_token:'RT', expires_in:3600, user:{id:'U-'+body.email, email:body.email}});
  if(u.pathname==='/rest/v1/rpc/link_lesen'){ const l=db.links[body.t]; return j(200, l?{rolle:l.rolle, daten:l.daten}:null); }
  if(u.pathname==='/rest/v1/feedback') return j(200,[]);
  if(u.pathname==='/rest/v1/parties'&&m==='POST'){ db.parties[body.id]={...body, owner:me}; return j(201); }
  if(u.pathname==='/rest/v1/parties'&&m==='GET') return j(200,[]);
  if(u.pathname==='/rest/v1/links'&&m==='POST'){ for(const l of body) db.links[l.token]={...l}; return j(201); }
  if(u.pathname.startsWith('/functions/')) return j(401,{fehler:'x'});
  return j(404,{});
}
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
(async()=>{
  const b=await chromium.launch(), errs=[], gesendet=[]; let antwort=500;
  async function geraet(mitZiel){
    const c=await b.newContext({viewport:{width:393,height:852}});
    await c.route('https://efdjomgubucdnvgtuqmp.supabase.co/**', r=>r.abort());
    await c.addInitScript(z=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; if(z) window.BESCHEID_TEST={ziel:z}; }, mitZiel?Z:'');
    await c.route(S+'/**', mock);
    await c.route(Z, r=>{ gesendet.push(JSON.parse(r.request().postData())); return r.fulfill({status:antwort, contentType:'application/json', body:'{}'}); });
    const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); return p;
  }
  const gestern=new Date(Date.now()-864e5).toISOString().slice(0,10);
  const party={format:1,thema:'einhorn',kind:{name:'Emma',alter:5},datum:gestern,start:'00:01',kinder:6,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}};
  async function nachParty(p){
    await p.goto(B+'party.html?thema=einhorn');
    await p.evaluate(x=>localStorage.setItem('sj.party.einhorn',JSON.stringify(x)), party);
    await p.evaluate(()=>Konto.codePruefen('e@test.de','123456')); await p.reload(); await p.waitForSelector('#nach-der-party');
  }
  // 1. AN aus (heutiger Stand): nichts zu sehen
  const o=await geraet(false); await nachParty(o);
  ok(await o.locator('.bescheid').count()===0, 'ohne Schnittstelle: kein Häkchen auf „Nach der Party“');
  await o.waitForFunction(()=>Party.dankeLink(Party.lesen('einhorn'), Party.plan('einhorn')), null, {timeout:8000});
  const link=await o.evaluate(()=>Party.dankeLink(Party.lesen('einhorn'), Party.plan('einhorn')));
  const og=await geraet(false); await og.goto(link); await og.waitForSelector('#kind');
  ok(await og.locator('.bescheid').count()===0, 'ohne Schnittstelle: kein Häkchen auf der Danke-Seite');

  // 2. Mit Schnittstelle: Häkchen leer, E-Mail erst nach dem Haken
  const a=await geraet(true); await nachParty(a);
  const box=a.locator('#nach-der-party .bescheid');
  ok(await box.count()===1, 'Häkchen auf „Nach der Party“');
  ok(!(await box.locator('[data-bescheid-an]').isChecked()), 'nichts vorausgewählt');
  ok(!(await box.locator('input[type=email]').isVisible()), 'E-Mail-Feld erst nach dem Häkchen');
  ok(/Höchstens eine Mail pro Abenteuer, abmelden jederzeit/.test(await box.innerText()), 'Satz zu Mails und Abmelden');
  await box.locator('.haken').click();
  ok(await box.locator('input[type=email]').isVisible(), 'E-Mail-Feld nach dem Häkchen');
  const hoehe=await box.locator('.haken').evaluate(e=>e.getBoundingClientRect().height);
  ok(hoehe>=44, 'Häkchen-Zeile mindestens 44 px hoch: '+Math.round(hoehe));
  await box.locator('button[type=submit]').click();
  ok(/Bitte eine E-Mail eintragen/.test(await box.locator('.bescheid-text').innerText()) && gesendet.length===0, 'leere E-Mail wird nicht gesendet');
  await box.locator('input[type=email]').fill('eltern@test.de');
  antwort=503; await box.locator('button[type=submit]').click(); await a.waitForTimeout(400);
  ok(/Gerade nicht möglich, bitte später noch einmal/.test(await box.locator('.bescheid-text').innerText()) && await box.locator('button[type=submit]').isEnabled(), '503: „Gerade nicht möglich“');
  antwort=400; await box.locator('button[type=submit]').click(); await a.waitForTimeout(400);
  ok(/Bitte prüft eure E-Mail/.test(await box.locator('.bescheid-text').innerText()), '400: E-Mail prüfen');
  ok(await box.locator('input[name=website]').evaluate(e=>e.getBoundingClientRect().right<=0 && e.tabIndex===-1), 'Falle „website“ liegt außerhalb und ist nicht per Tab erreichbar');
  antwort=500; await box.locator('button[type=submit]').click(); await a.waitForTimeout(400);
  ok(/Das ging nicht/.test(await box.locator('.bescheid-text').innerText()) && await box.locator('button[type=submit]').isEnabled(), 'Fehler: Text und erneut senden möglich');
  antwort=200; await box.locator('button[type=submit]').click(); await a.waitForTimeout(400);
  const g=gesendet[gesendet.length-1]||{};
  ok(g.app==='schatzweg' && g.email==='eltern@test.de' && g.quelle==='nach-party' && g.einwilligung==='ja' && g.website==='', 'an die Schnittstelle gesendet: '+JSON.stringify(g));
  ok(/Bitte bestätigt den Link in der Mail/.test(await box.locator('.bescheid-text').innerText()), 'Hinweis auf die Bestätigungs-Mail');
  await a.screenshot({path:require('path').join(require('os').tmpdir(),'bescheid-party.png')});
  await a.reload(); await a.waitForSelector('#nach-der-party');
  ok(/Ihr bekommt Bescheid/.test(await a.locator('#nach-der-party .bescheid').innerText()), 'nach dem Neuladen: schon eingetragen');

  // 3. Danke-Seite
  const d=await geraet(true); await d.goto(link); await d.waitForSelector('#kind');
  const db2=d.locator('#bescheid .bescheid');
  ok(await db2.count()===1 && !(await db2.locator('[data-bescheid-an]').isChecked()), 'Häkchen auf der Danke-Seite, nicht vorausgewählt');
  await db2.locator('.haken').click(); await db2.locator('input[type=email]').fill('gast@test.de');
  await db2.locator('button[type=submit]').click(); await d.waitForTimeout(400);
  ok((gesendet[gesendet.length-1]||{}).quelle==='danke', 'Danke-Seite sendet mit Quelle „danke“');
  await d.screenshot({path:require('path').join(require('os').tmpdir(),'bescheid-danke.png'), fullPage:true});

  // 4. app/bescheid.html: Links aus der Mail, gesendet wird erst nach dem Klick
  const n0=gesendet.length;
  const h=await geraet(true); await h.goto(B+'bescheid.html?bestaetigen=tok12345678'); await h.waitForSelector('#knopf:not([hidden])');
  await h.waitForTimeout(300);
  ok(gesendet.length===n0, 'Bestätigen: ohne Klick nichts gesendet');
  ok(/Ja, Bescheid sagen/.test(await h.locator('#knopf').innerText()), 'Knopf „Ja, Bescheid sagen“');
  ok((await h.locator('#knopf').evaluate(e=>e.getBoundingClientRect().height))>=44, 'Knopf mindestens 44 px hoch');
  antwort=200; await h.locator('#knopf').click(); await h.waitForTimeout(400);
  const hb=gesendet[gesendet.length-1]||{};
  ok(hb.app==='schatzweg' && hb.aktion==='bestaetigen' && hb.token==='tok12345678', 'Bestätigen gesendet: '+JSON.stringify(hb));
  ok(/Danke, wir sagen euch Bescheid/.test(await h.locator('.karte').innerText()) && await h.locator('#knopf').isHidden(), 'Bestätigt: Danke-Text');
  await h.screenshot({path:require('path').join(require('os').tmpdir(),'bescheid-bestaetigen.png')});
  await h.goto(B+'bescheid.html?abmelden=tok12345678'); await h.waitForSelector('#knopf:not([hidden])');
  ok(/Abmelden/.test(await h.locator('#knopf').innerText()), 'Knopf „Abmelden“');
  antwort=400; await h.locator('#knopf').click(); await h.waitForTimeout(400);
  ok((gesendet[gesendet.length-1]||{}).aktion==='abmelden' && /Der Link geht nicht mehr/.test(await h.locator('.karte').innerText()), 'Abmelden mit altem Link: „Der Link geht nicht mehr“');
  await h.goto(B+'bescheid.html?abmelden=tok12345678'); await h.waitForSelector('#knopf:not([hidden])');
  antwort=200; await h.locator('#knopf').click(); await h.waitForTimeout(400);
  ok(/Ihr seid abgemeldet/.test(await h.locator('.karte').innerText()), 'Abgemeldet');
  antwort=500; await h.goto(B+'bescheid.html?bestaetigen=tok12345678'); await h.waitForSelector('#knopf:not([hidden])');
  await h.locator('#knopf').click(); await h.waitForTimeout(400);
  ok(/nicht geklappt/.test(await h.locator('.karte').innerText()) && await h.locator('#knopf').isEnabled(), 'Fehler: noch einmal möglich');
  await h.goto(B+'bescheid.html'); await h.waitForTimeout(200);
  ok(/Link unvollständig/.test(await h.locator('#titel').innerText()) && await h.locator('#knopf').isHidden(), 'ohne Token: „Link unvollständig“, kein Knopf');
  // Schalter und Datenschutz
  const js=require('fs').readFileSync(require('path').join(__dirname,'..','app','bescheid.js'),'utf8');
  ok(/var ZIEL='https:\/\/efdjomgubucdnvgtuqmp\.supabase\.co\/functions\/v1\/bescheid'/.test(js), 'Adresse der Schnittstelle aus MAR-71');
  const ds=require('fs').readFileSync(require('path').join(__dirname,'..','app','datenschutz.html'),'utf8');
  ok(/id="bescheid"/.test(ds) && /Unbestätigte Adressen löschen wir nach 7 Tagen/.test(ds), 'Datenschutz: Abschnitt „Benachrichtigung bei neuen Abenteuern“');

  ok(errs.length===0, 'keine Seitenfehler '+errs.join(' | '));
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
