// Weg von der Landingpage zur Tour: Planer → Party-Assistent → Tour startet ohne Anmeldung (UNICORN-447)
const { chromium } = require('playwright');
const S='https://test.supabase.co', B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const links={};
async function mock(route){
  const req=route.request(), u=new URL(req.url()), body=req.postData()?JSON.parse(req.postData()):null;
  const j=(s,o)=>route.fulfill({status:s, contentType:'application/json', body:o===undefined?'':JSON.stringify(o)});
  if(u.pathname==='/auth/v1/otp') return j(200,{});
  if(u.pathname==='/auth/v1/verify') return j(200,{access_token:'AT-x', refresh_token:'RT-x', expires_in:3600, user:{id:'U1', email:body.email, created_at:new Date().toISOString()}});
  if(u.pathname==='/rest/v1/rpc/link_lesen'){ const l=links[body.t]; return j(200, l||null); }
  if(u.pathname==='/rest/v1/parties' && req.method()==='GET') return j(200, []);
  if(u.pathname.startsWith('/rest/v1/rpc/') || u.pathname.startsWith('/functions/')) return j(200, null);
  return j(201);
}
(async()=>{
  const b=await chromium.launch(), errs=[];
  async function geraet(){
    const c=await b.newContext({viewport:{width:393,height:852}});
    await c.route('https://efdjomgubucdnvgtuqmp.supabase.co/**', r=>r.abort());
    await c.route(S+'/**', mock);
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; window.__ev=[]; window.marketer={track:(n)=>window.__ev.push(n)}; });
    const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); return p;
  }
  const plan={format:1,thema:'einhorn',variante:'a',kinder:8,adresse:'Teststraße 1',strecke:1200,stand:'x',stationen:[{lat:53.5,lng:9.9,name:'Haustür'},{lat:53.501,lng:9.901,name:'Ecke'}]};

  // 1. Planer ohne Party führt in den Assistenten, nicht ins Spiel
  const a=await geraet();
  await a.goto(B+'planer.html?thema=einhorn'); await a.evaluate(()=>localStorage.clear());
  const src=await (await a.request.get(B+'planer.js')).text();
  // Seit UNICORN-478 steht das Ziel von „Route übernehmen“ in weiterAdresse(): erst die Karten eurer Route, nie direkt ins Spiel.
  ok(!/'spiel\.html'\+'\?thema=/.test(src) && /\$\('speichern'\)\.addEventListener\('click', function\(\)\{ delete plan\.frisch; gefragt=false; speichern\(\); routeMelden\(!SCHNELL\); location\.href=weiterAdresse\(\); \}\)/.test(src) && /tour\.druckkarte \? papier\+'&teil=route' : 'party\.html\?thema='/.test(src), 'Planer: „Route übernehmen“ zeigt zuerst die Karten, ohne Karte geht es zur Party');
  await a.evaluate(pl=>localStorage.setItem('sj.plan.einhorn', JSON.stringify(pl)), plan);
  await a.goto(B+'party.html?thema=einhorn'); await a.waitForTimeout(600);
  ok(await a.locator('.route-geschafft').isVisible(), 'Assistent: Route schon gespeichert (Karte)');

  // 2. Spiel ohne Anmeldung: Aufwecken startet sofort (seit UNICORN-447 freiwillig)
  const party={format:1,thema:'einhorn',kind:{name:'Emma',alter:5},datum:new Date(Date.now()+9*864e5).toISOString().slice(0,10),start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}};
  await a.evaluate(p=>localStorage.setItem('sj.party.einhorn', JSON.stringify(p)), party);
  await a.goto(B+'spiel.html?thema=einhorn'); await a.waitForTimeout(800);
  await a.evaluate(()=>document.getElementById('btn-main').click());
  await a.waitForTimeout(300);
  ok(await a.locator('dialog.konto-dlg[open]').count()===0 && (await a.evaluate(()=>__zs.state().phase))!=='start' && !(await a.evaluate(()=>Konto.angemeldet())), 'Spiel: Tour startet sofort, kein Fenster, keine Anmeldung');
  ok((await a.evaluate(()=>__ev)).filter(x=>x==='activated').length===1, 'Marketer bekommt activated (einmal)');

  // 2b. Anmelden auf der Party-Seite: Code wird selbst geprüft, Marketer erfährt es
  await a.goto(B+'party.html?thema=einhorn'); await a.waitForTimeout(500); await a.click('.kopfzeile .kopf-konto'); await a.waitForSelector('#kd-mail');
  await a.fill('#kd-mail','eltern@example.org'); await a.click('#kd-los'); await a.waitForSelector('#kd-code');
  await a.fill('#kd-code','123456'); await a.waitForFunction(()=>/Geschafft/.test((document.querySelector('dialog.konto-dlg')||{}).innerText||''), null, {timeout:8000}).catch(()=>{});
  ok(/Geschafft/.test(await a.locator('dialog.konto-dlg').innerText().catch(()=>'')) , 'Code wird nach 6 Ziffern selbst geprüft, „Geschafft!“');
  ok(await a.evaluate(()=>Konto.angemeldet()) && (await a.evaluate(()=>__ev)).includes('signup'), 'Angemeldet, Marketer bekommt signup');

  // 3. Tablet mit geheimem Link: kein Konto nötig
  links['SPIELTOKENSPIELTOKEN1234']={rolle:'spiel', daten:Object.assign({}, plan, {party:{thema:'einhorn', kind:{name:'Emma',alter:5}, ort:'draussen'}})};
  const i=await geraet();
  await i.goto(B+'spiel.html?thema=einhorn&k=SPIELTOKENSPIELTOKEN1234'); await i.waitForURL(/bereit\.html/); await i.waitForTimeout(600);   // zuerst „Startklar“ (UNICORN-446)
  await i.click('#los'); await i.waitForURL(/spiel\.html/); await i.waitForTimeout(1200);
  await i.evaluate(()=>document.getElementById('btn-main').click()); await i.waitForTimeout(300);
  ok(!(await i.locator('dialog.konto-dlg[open]').count()) && (await i.evaluate(()=>__zs.state().phase))!=='start', 'Tablet mit geheimem Link startet ohne Anmeldung');

  // 4. Spiel ohne m.js: activated geht direkt an Marketers Schnittstelle
  const c4=await b.newContext(); const gesendet=[];
  await c4.route('https://efdjomgubucdnvgtuqmp.supabase.co/**', r=>{ if(r.request().method()==='POST') gesendet.push(JSON.parse(r.request().postData()||'{}')); r.fulfill({status:204}); });
  await c4.route(S+'/**', mock);
  await c4.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; window.MK_TEST=true; });
  const n=await c4.newPage(); n.on('pageerror',e=>errs.push(e.message));
  await n.goto(B+'spiel.html?thema=einhorn&k=SPIELTOKENSPIELTOKEN1234'); await n.waitForURL(/bereit\.html/); await n.goto(B+'spiel.html?thema=einhorn'); await n.waitForTimeout(1000);
  await n.evaluate(()=>document.getElementById('btn-main').click()); await n.waitForTimeout(500);
  ok(gesendet.some(e=>e.name==='activated' && e.properties && e.properties.rolle==='spiel' && !e.email), 'Spiel meldet activated direkt, ohne persönliche Daten');
  ok(gesendet.some(e=>e.name==='activated' && typeof e.properties.route==='boolean'), 'activated trägt route (UNICORN-79)');
  // Tour bis nach Hause: genau ein completed (UNICORN-79)
  await n.evaluate(()=>{ const st=__zs.state(); st.phase='heim'; st.step=0; }); await n.evaluate(()=>document.getElementById('btn-main').click()); await n.waitForTimeout(400);
  await n.evaluate(()=>document.getElementById('btn-main').click()); await n.waitForTimeout(300);
  ok(gesendet.filter(e=>e.name==='completed').length===1, 'Zu Hause angekommen: genau ein completed');
  // Generalprobe: probe_started statt activated, kein completed (UNICORN-79)
  gesendet.length=0;
  const gp=await c4.newPage(); gp.on('pageerror',e=>errs.push(e.message));
  await gp.goto(B+'spiel.html?thema=einhorn&probe=1'); await gp.waitForTimeout(800);
  await gp.evaluate(()=>document.getElementById('btn-main').click()); await gp.waitForTimeout(500);
  ok(gesendet.some(e=>e.name==='probe_started') && !gesendet.some(e=>e.name==='activated'), 'Generalprobe meldet probe_started, nicht activated');
  await gp.evaluate(()=>{ const st=__zs.state(); st.phase='heim'; st.step=0; }); await gp.evaluate(()=>document.getElementById('btn-main').click()); await gp.waitForTimeout(400);
  ok(!gesendet.some(e=>e.name==='completed'), 'Generalprobe meldet kein completed');

  // 5. Übergabe vom Planer: Routen-Karte
  await a.evaluate(()=>localStorage.removeItem('sj.party.einhorn')); await a.goto(B+'party.html?thema=einhorn'); await a.waitForTimeout(600);
  ok(await a.locator('.route-geschafft svg .rg-p').count()===1 && /Route gespeichert/.test(await a.locator('.route-geschafft').innerText()), 'Assistent zeigt die Routen-Karte');

  // 6. Mailversand gesperrt (Supabase ohne eigenen Mailserver): Notweg ohne Anmeldung
  const c6=await b.newContext({viewport:{width:393,height:852}});
  await c6.route('https://efdjomgubucdnvgtuqmp.supabase.co/**', r=>r.abort());
  const meldungen=[];
  await c6.route(S+'/**', r=>{ const u=new URL(r.request().url());
    if(u.pathname==='/auth/v1/otp') return r.fulfill({status:400, contentType:'application/json', body:JSON.stringify({code:400, error_code:'email_address_not_authorized', msg:'Email address not authorized'})});
    return mock(r); });
  await c6.route('https://fsqnzmwuojngopffcxso.supabase.co/rest/v1/rpc/fehler_melden', r=>{ meldungen.push(JSON.parse(r.request().postData()).meldung); r.fulfill({status:204}); });
  await c6.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; window.FEHLER_TEST=true; });
  const g=await c6.newPage(); g.on('pageerror',e=>errs.push(e.message));
  await g.goto(B+'party.html?thema=einhorn'); await g.evaluate(([p,pl])=>{ localStorage.clear(); localStorage.setItem('sj.party.einhorn', JSON.stringify(p)); localStorage.setItem('sj.plan.einhorn', JSON.stringify(pl)); }, [party, plan]);
  await g.goto(B+'party.html?thema=einhorn'); await g.waitForTimeout(600); await g.evaluate(()=>{ window.__weiter=0; Konto.fenster('einhorn', {titel:'Party sichern', weiter:function(){ window.__weiter=1; }}); });
  await g.fill('#kd-mail','fremd@example.org'); await g.click('#kd-los'); await g.waitForFunction(()=>/klemmt/.test((document.querySelector('dialog.konto-dlg')||{}).innerText||''), null, {timeout:8000}).catch(()=>{});
  ok(/klemmt/.test(await g.locator('dialog.konto-dlg').innerText()), 'Mailversand gesperrt: Notweg wird angeboten');
  await g.click('#kd-ohne'); await g.waitForTimeout(400);
  ok(await g.evaluate(()=>window.__weiter===1), 'Notweg: Es geht ohne Anmeldung weiter');
  ok(meldungen.some(m=>/Anmeldung gestört: 400 email_address_not_authorized/.test(m)), 'Störung wird als Fehler gemeldet (PBIM)');
  await g.goto(B+'party.html?thema=einhorn'); await g.waitForTimeout(600);
  ok(await g.evaluate(()=>/einladung\.html\?e=/.test(Party.einladungsLink(Party.lesen('einhorn'), Party.plan('einhorn'))||'')), 'Notweg: Einladungslink mit Daten wie früher');

  // 7. Startadresse: neu mit utm → bleibt auf der Startseite (seit UNICORN-365, A11), mit Party → Zeile „Weiter“ zur Party-Übersicht, alter #tour-Link → Spiel
  const r=await geraet(); await r.goto(B.replace(/app\/$/,'')); await r.evaluate(()=>localStorage.clear());
  await r.goto(B.replace(/app\/$/,'')+'?utm_source=test'); await r.waitForTimeout(600);
  ok(new URL(r.url()).pathname==='/' && /utm_source=test/.test(r.url()), 'Startadresse: neue Besucher mit utm bleiben auf der Startseite, utm bleibt (UNICORN-365)');
  await r.evaluate(p=>localStorage.setItem('sj.party.einhorn', JSON.stringify(p)), party);
  // Seit UNICORN-440 (HPM-2 A9 Punkt 3) bleibt die Startseite; Begonnenes steht im Menü oben rechts (UNICORN-496), ein Tipp darin führt zur eigenen Party.
  await r.goto(B.replace(/app\/$/,'')); await r.locator('.kopf-konto.da').click({timeout:10000}); await r.locator('[data-weiter]:not([hidden]) a').click({timeout:10000}); await r.waitForURL(/party\.html\?thema=einhorn/);
  ok(true, 'Startadresse: mit Party „Weiter“ zur eigenen Party (UNICORN-25, UNICORN-440)');
  await r.goto(B.replace(/app\/$/,'')+'#tour'); await r.waitForURL(/spiel\.html/);
  ok(/spiel\.html\?thema=einhorn#tour/.test(r.url()), 'Startadresse: alter #tour-Link ins Spiel');

  ok(errs.length===0, 'keine Seitenfehler '+errs.join(' | '));
  console.log(fehler?fehler+' FEHLER':'ALLES OK'); await b.close(); process.exit(fehler?1:0);
})();
