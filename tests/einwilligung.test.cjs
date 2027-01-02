// Einwilligung für Google (UNICORN-502, Auftrag Felix, 28.12.2026, Ausnahme zu ADR-24): Vor „Zustimmen“ geht nichts an Google, „Ablehnen“ ist gleich
// auffällig, der Widerruf löscht die Cookies, und in der App (Namen, Adressen, geheime Links) steht der Tag Manager nie.
// Google wird nachgestellt, der Test braucht kein Netz.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const B=process.env.BASIS||'http://localhost:8765', R=path.join(__dirname,'..'), lies=f=>fs.readFileSync(path.join(R,f),'utf8');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };

// 1. Einbau: alle öffentlichen Seiten, sonst nirgends. Kommt eine Landingpage neu von Marketer und die Zeile fehlt, wird es hier rot.
const TAG='<script src="/app/einwilligung.js" defer></script>';
const themen=JSON.parse(lies('app/themen/index.json')).themen.map(t=>t.id).filter(id=>fs.existsSync(path.join(R,id,'index.html')));
const OEFFENTLICH=['index.html','start/index.html'].concat(themen.map(t=>t+'/index.html'), fs.readdirSync(path.join(R,'ideen')).filter(n=>n.endsWith('.html')).map(n=>'ideen/'+n));
ok(OEFFENTLICH.length>=19 && themen.length>=5, OEFFENTLICH.length+' öffentliche Seiten gefunden');
for(const s of OEFFENTLICH) ok(lies(s).split(TAG).length===2, s+': einwilligung.js genau einmal eingebunden');
const APP=fs.readdirSync(path.join(R,'app')).filter(n=>/\.(html|js)$/.test(n) && n!=='einwilligung.js');
ok(APP.filter(n=>/googletagmanager|GTM-[A-Z0-9]+|gtag\(/.test(lies('app/'+n))).length===0, 'Kein Google-Schnipsel in einer anderen Datei der App');
const NUR_KNOPF=['datenschutz.html','einstellungen.html'];   // „Einstellungen“ → „Dieses Gerät“ → „Cookies“ (UNICORN-520)
ok(APP.filter(n=>/src="[^"]*einwilligung\.js/.test(lies('app/'+n))).join()===NUR_KNOPF.join() && NUR_KNOPF.every(n=>lies('app/'+n).split('einwilligung.js"').length===2 && lies('app/'+n).includes('<script src="einwilligung.js" data-nur="einstellungen"></script>')), 'In der App nur auf Datenschutz und Einstellungen, dort nur der Knopf, nie der Tag Manager');
ok(OEFFENTLICH.every(s=>!/googletagmanager/.test(lies(s))), 'Kein Tag Manager fest im HTML (er käme sonst vor der Einwilligung)');

// 2. Datenschutz sagt dasselbe wie der Code
const ds=lies('app/datenschutz.html'), google=(ds.split('id="google"')[1]||'').split('<h2>')[0];
ok(/Google Tag Manager/.test(google) && /§ 25 Abs\. 1 TDDDG/.test(google) && /Art\. 6 Abs\. 1 lit\. a DSGVO/.test(google) && /Widerruf/.test(google) && /Hamburgische Beauftragte für Datenschutz/.test(ds) && /Google Ireland Limited/.test(google) && /USA/.test(google), 'Datenschutz: Google mit Rechtsgrundlage, Empfänger, USA und Widerruf');
ok(!/<li>Keine Cookies, keine Werbung/.test(ds), 'Datenschutz: verspricht nicht mehr pauschal „Keine Cookies“');
// Die Abfrage der Wege enthält die Lage des Zuhauses: kein Server in Russland, und jeder Ausweichserver steht im Text
for(const d of ['app/planer.js','worker/karte.js']){
  const server=(lies(d).match(/OVERPASS ?= ?\[([^\]]*)\]/)||['',''])[1].match(/https:\/\/[^/'"]+/g)||[];
  ok(server.length>=2 && server.every(u=>!/\.ru$/.test(u) && ds.includes(u.replace('https://',''))), d+': Server für Wege stehen im Datenschutz, keiner in Russland ('+server.join(', ')+')');
}

(async()=>{
  const b=await chromium.launch(), fehler=[];
  const kennung=require('./einwilligung-kennung.cjs')(b, ok);   // 9. Einwilligung an die eigene Statistik (UNICORN-527), nebenher: die Testreihe ist voll (UNICORN-574)
  async function seite(pfad, {breit=390, hoch=664, an=true, wahl}={}){
    const c=await b.newContext({viewport:{width:breit,height:hoch}}), google=[];
    await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>{ const u=r.request().url();
      if(!/google/.test(u)) return r.abort();
      google.push(u); return r.fulfill({contentType:'application/javascript', body:'window.__gtm=(window.__gtm||0)+1; document.cookie="_ga=GA1.1.1.1;path=/"; document.cookie="_ga_TEST=GS1.1;path=/"; localStorage.setItem("_gcl_ls","x"); addEventListener("pagehide",()=>{ document.cookie="_ga_TEST=GS1.2;path=/"; });'}); });
    await c.addInitScript(([an, wahl])=>{ if(an) window.EINWILLIGUNG_TEST=1; window.KONTO_TEST={url:'',key:''}; if(wahl && !localStorage.getItem('sj.einwilligung')) localStorage.setItem('sj.einwilligung', JSON.stringify(wahl)); }, [an, wahl||null]);
    const p=await c.newPage(); p.on('pageerror', e=>fehler.push(pfad+': '+e.message));
    await p.goto(B+pfad); await p.waitForTimeout(400);
    return {c, p, google, zu:()=>c.close()};
  }
  const da=p=>p.locator('.ew:not([hidden])').count(), kekse=async c=>(await c.cookies()).map(x=>x.name).join();
  const dl=p=>p.evaluate(()=>(window.dataLayer||[]).map(x=>Array.from(x)).map(x=>x[0]==='js' ? ['js', x[1] instanceof Date] : x));

  // 3. Jede Seite: Banner da, nichts an Google, kein Cookie, gleichwertige Knöpfe, lesbar, ragt nicht heraus, Fußzeile erreichbar
  const faelle=[]; for(const pfad of ['/','/einhorn/','/piraten/','/dino/','/ritter/','/wichtel/','/ideen/','/ideen/dino-schatzsuche.html']) for(const breit of [320,390,1280]) faelle.push([pfad, breit]);
  const pruefen=async([pfad, breit])=>{
    const s=await seite(pfad, {breit, hoch:breit>1000?800:664});
    for(let i=0;i<3;i++){ await s.p.evaluate(()=>window.scrollTo({top:1e7, behavior:'instant'})); await s.p.waitForTimeout(150); }   // Bilder laden erst beim Scrollen, die Seite wächst noch
    const r=await s.p.evaluate(()=>{
      const box=document.querySelector('.ew'); if(!box) return null;
      const k=[...box.querySelectorAll('[data-ew]')], cs=k.map(x=>getComputedStyle(x)), m=k.map(x=>x.getBoundingClientRect());
      const lum=c=>{ const v=c.match(/[\d.]+/g).slice(0,3).map(x=>{ x/=255; return x<=.03928 ? x/12.92 : Math.pow((x+.055)/1.055,2.4); }); return .2126*v[0]+.7152*v[1]+.0722*v[2]; };
      const kon=(a,b)=>{ const [h,d]=[lum(a),lum(b)].sort((x,y)=>y-x); return (h+.05)/(d+.05); };
      const t=getComputedStyle(box);
      const imp=[...document.querySelectorAll('footer a[href$="impressum.html"]')].pop().getBoundingClientRect(), g=box.getBoundingClientRect();
      return { satz:box.innerText.replace(/\s+/g,' '), texte:k.map(x=>x.textContent).join('|'), stil:new Set(cs.map(x=>[x.backgroundColor,x.color,x.fontSize,x.fontWeight,x.borderColor].join())).size, gleich:Math.abs(m[0].width-m[1].width)<1 && Math.abs(m[0].height-m[1].height)<1, hoch:Math.min(...m.map(x=>x.height)),
        kText:kon(t.color,t.backgroundColor), kKnopf:kon(cs[0].color,cs[0].backgroundColor), breit:g.left>=-1 && g.right<=innerWidth+1 && box.scrollWidth<=box.clientWidth+1, frei:imp.bottom<=g.top+1, anteil:g.height/innerHeight,
        links:[...box.querySelectorAll('a')].map(x=>x.getAttribute('href')).join() };
    });
    const w=pfad+' '+breit+' px: ';
    ok(!!r && await da(s.p)===1, w+'Banner ist da'); if(!r){ await s.zu(); return; }
    ok(s.google.length===0 && !(await kekse(s.c)) && !(await s.p.evaluate(()=>!!window.dataLayer)), w+'vor der Wahl nichts an Google, kein Cookie');
    ok(r.texte==='Ablehnen|Zustimmen' && r.stil===1 && r.gleich && r.hoch>=48, w+'„Ablehnen“ und „Zustimmen“ gleich groß und gleich auffällig');
    ok(r.kText>=4.5 && r.kKnopf>=4.5, w+'Kontrast '+r.kText.toFixed(1)+' und '+r.kKnopf.toFixed(1));
    ok(r.breit && r.frei && r.anteil<=(breit<360 ? .36 : .31), w+'Banner ragt nicht heraus, Impressum unten erreichbar, höchstens ein Drittel des Bildschirms ('+Math.round(r.anteil*100)+' %)');
    ok(/datenschutz\.html#google/.test(r.links) && /impressum\.html/.test(r.links), w+'verlinkt Datenschutz und Impressum');
    ok(['Google Analytics','welche Seiten Eltern helfen','Cookies','USA','Ohne Ja geht alles genauso','Jederzeit änderbar','Mehr dazu'].every(x=>r.satz.includes(x)), w+'wer, wozu, Cookies, USA, freiwillig und jederzeit zu ändern stehen da, ohne einen Tipp');
    await s.zu();
  };
  while(faelle.length) await Promise.all(faelle.splice(0,4).map(pruefen));   // vier Seiten gleichzeitig, das spart Zeit

  // 3b. Kürzer, ohne etwas wegzulassen, und der Hauptknopf der Landingpage bleibt frei (UNICORN-512; vorher 41 % des Bildschirms, der Knopf lag darunter)
  const frei=p=>p.evaluate(()=>{ const l=[...document.querySelectorAll('main:not([hidden]) a.cta')].filter(a=>{ const r=a.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2; return r.height>=44 && r.top>=0 && r.bottom<=innerHeight && a.contains(document.elementFromPoint(x,y)); });
    return {n:l.length, ziel:l.length ? l[0].getAttribute('href') : '', offen:document.documentElement.classList.contains('ew-knopf')}; });
  await Promise.all(['einhorn','piraten','dino','ritter'].map(async th=>{
    for(const [breit,hoch] of [[320,568],[360,640],[390,664],[390,844],[820,1180],[1280,800]]){
      const s=await seite('/'+th+'/', {breit, hoch}), a=await frei(s.p), voll='/app/planer.html?thema='+th+'&ziel=karten';
      ok(a.n===1 && a.ziel===voll, th+' '+breit+' × '+hoch+' px, Banner offen: genau ein Hauptknopf zu sehen und zu tippen');
      if(breit===390 && hoch===664){
        for(const t of [0.3,0.6]){ await s.p.evaluate(t=>scrollTo({top:document.documentElement.scrollHeight*t, behavior:'instant'}), t); await s.p.waitForTimeout(200); ok((await frei(s.p)).n>=1, th+': beim Lesen ('+t*100+' %) liegt die Leiste mit dem Hauptknopf über dem Banner'); }
        await s.p.evaluate(()=>scrollTo({top:0, behavior:'instant'})); await s.p.waitForTimeout(150); await s.p.locator('[data-ew="nein"]').click(); await s.p.waitForTimeout(150);
        const z=await s.p.evaluate(()=>({leiste:!!document.querySelector('.bleib').offsetParent || getComputedStyle(document.querySelector('.bleib')).display!=='none', unten:document.body.style.paddingBottom, kl:document.documentElement.className})), n=await frei(s.p);
        ok(!z.leiste && !z.unten && !/ew-/.test(z.kl) && n.n===1, th+': nach der Antwort steht alles wie ohne Banner, der Hauptknopf an seinem Platz');
      }
      await s.zu();
    }
  }));
  { const s=await seite('/'), m=s.p.locator('.ew-mehr'), vorher=await s.p.locator('.ew').innerText();
    ok(!/Tag Manager/.test(vorher) && await m.getAttribute('aria-expanded')==='false', '„Mehr dazu“ ist zu');
    await m.click(); const t=(await s.p.locator('.ew').innerText()).replace(/\s+/g,' '), h=await s.p.evaluate(()=>({pad:parseFloat(document.body.style.paddingBottom), hoch:document.querySelector('.ew').offsetHeight}));
    ok(/Google Tag Manager/.test(t) && /unten auf der Seite unter „Cookie-Einstellungen“/.test(t) && await m.getAttribute('aria-expanded')==='true' && Math.abs(h.pad-h.hoch)<=1, '„Mehr dazu“ zeigt Tag Manager und Widerruf, die Seite macht unten Platz');
    await m.click(); ok(await s.p.locator('#ew-rest').isHidden() && await da(s.p)===1, 'Noch ein Tipp klappt es wieder zu, der Banner bleibt'); await s.zu(); }

  // 4. Ablehnen: bleibt so, auch nach neuem Laden
  let s=await seite('/einhorn/');
  await s.p.locator('[data-ew="nein"]').click(); await s.p.reload(); await s.p.waitForTimeout(400);
  ok(await da(s.p)===0 && s.google.length===0 && !(await kekse(s.c)), 'Ablehnen: kein Banner mehr, nichts an Google, auch nach neuem Laden');
  await s.p.locator('nav[aria-label="Rechtliches"] [data-einwilligung]').click();
  ok(await da(s.p)===1 && await s.p.evaluate(()=>document.activeElement.id)==='ew-titel', '„Cookie-Einstellungen“ in der Fußzeile öffnet den Banner wieder');
  await s.zu();

  // 5. Zustimmen: Tag Manager genau einmal, Reihenfolge Standard → Freigabe → Start, Werbung bleibt aus; dann Widerruf
  s=await seite('/');
  await s.p.locator('[data-ew="ja"]').click(); await s.p.waitForFunction(()=>window.__gtm===1, null, {timeout:5000}).catch(()=>{});
  ok(s.google.length===1 && s.google[0]==='https://www.googletagmanager.com/gtm.js?id=GTM-KZDKHNZJ', 'Zustimmen: lädt den Tag Manager einmal ('+s.google.join()+')');
  const l=await dl(s.p);
  ok(l.length===3 && l[0][0]==='consent' && l[0][1]==='default' && Object.keys(l[0][2]).length===4 && Object.values(l[0][2]).every(x=>x==='denied') && l[1][1]==='update' && JSON.stringify(l[1][2])==='{"analytics_storage":"granted"}' && l[2][0]==='js' && l[2][1]===true, 'Reihenfolge: alles aus, nur Statistik an, dann Start');
  await s.p.reload(); await s.p.waitForTimeout(400);
  ok(await da(s.p)===0 && s.google.length===2, 'Nächster Aufruf: ohne neue Frage, Tag Manager lädt');
  ok(/_ga/.test(await kekse(s.c)), 'Cookies der Statistik sind da (nachgestellt)');
  await s.p.locator('footer [data-einwilligung]').click(); await s.p.locator('[data-ew="nein"]').click(); await s.p.waitForTimeout(700);
  ok(!(await kekse(s.c)) && await s.p.evaluate(()=>!localStorage.getItem('_gcl_ls') && !window.dataLayer && !window.__gtm) && s.google.length===2, 'Widerruf: Cookies weg (auch die beim Verlassen neu geschriebenen), Seite ohne Tag Manager neu geladen');
  // Zwei Tabs: Widerruf in einem hält auch den anderen an
  await s.p.locator('footer [data-einwilligung]').click(); await s.p.locator('[data-ew="ja"]').click(); await s.p.waitForFunction(()=>window.__gtm===1);
  const tab=await s.c.newPage(); await tab.goto(B+'/app/datenschutz.html'); await tab.waitForTimeout(300);
  await tab.locator('main [data-einwilligung]').click(); await tab.locator('[data-ew="nein"]').click(); await s.p.waitForFunction(()=>!window.__gtm && document.readyState==='complete', null, {timeout:5000}).catch(()=>{}); await s.p.waitForTimeout(300);
  ok(await s.p.evaluate(()=>!window.__gtm) && !(await kekse(s.c)), 'Widerruf in einem Tab: der andere lädt ohne Tag Manager neu, Cookies weg');
  await s.zu();

  // 6. Datenschutz-Seite: Knopf ja, Banner und Tag Manager nie von selbst, Widerruf löscht auch dort
  s=await seite('/app/datenschutz.html', {wahl:{v:2, ja:true, am:new Date().toISOString()}});
  await s.c.addCookies([{name:'_ga', value:'x', url:B}]);
  ok(await da(s.p)===0 && s.google.length===0, 'Datenschutz: kein Banner, kein Tag Manager, auch mit Ja');
  await s.p.locator('main [data-einwilligung]').click(); await s.p.locator('[data-ew="nein"]').click();
  ok(!(await kekse(s.c)) && await s.p.evaluate(()=>JSON.parse(localStorage.getItem('sj.einwilligung')).ja)===false, 'Datenschutz: „Ablehnen“ löscht die Cookies und merkt sich das');
  await s.zu();

  // 7. Alte oder abgelaufene Antwort: neu fragen
  await Promise.all([['älter als 12 Monate',{v:2, ja:true, am:new Date(Date.now()-400*864e5).toISOString()}], ['alte Fassung',{v:1, ja:true, am:new Date().toISOString()}], ['kaputt',{v:2, ja:true, am:'x'}]].map(async([t, wahl])=>{
    const s=await seite('/einhorn/', {wahl}); ok(await da(s.p)===1 && s.google.length===0, 'Antwort '+t+': fragt neu, vorher nichts an Google'); await s.zu();
  }));
  // 8. App und Kinder-Ansicht mit Ja: nichts an Google. Außerhalb von schatzweg.de (hier ohne Test-Schalter): gar nichts
  const inDerApp=['/app/','/app/planer.html?thema=einhorn','/app/party.html?thema=einhorn','/app/spiel.html?thema=einhorn','/app/einladung.html','/app/wichtel.html','/app/wichtel-kind.html'];
  while(inDerApp.length) await Promise.all(inDerApp.splice(0,4).map(async pfad=>{
    const s=await seite(pfad, {wahl:{v:2, ja:true, am:new Date().toISOString()}}); ok(s.google.length===0 && await da(s.p)===0, pfad+': nie Google, kein Banner'); await s.zu();
  }));
  s=await seite('/', {an:false}); ok(await s.p.locator('.ew,[data-einwilligung]:not([hidden])').count()===0, 'Andere Adresse als schatzweg.de: kein Banner, kein Knopf'); await s.zu();

  await kennung;   // 9. läuft seit dem Start nebenher

  ok(fehler.length===0, 'keine Seitenfehler '+fehler.slice(0,3).join(' | '));
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
