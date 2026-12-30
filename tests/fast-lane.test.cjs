// Schnellstart (Fast Lane: UNICORN-457, UNICORN-478, Felix, 27. Dezember), in jeder Schatzsuche gleich:
//   1. Route planen (planer.html?ziel=karten)  2. Ausdrucken (papier.html?schnell=1)  3. Tour starten (vorlesen.html). Ohne Party, ohne Tablet.
// Zählt die Tipps vom Einstieg bis Station 1 (höchstens 5: Adresse, „Weiter: ausdrucken“, „Alles drucken“, „Weiter: Tour starten“, „Los: Station 1“).
// Dazu der gewohnte Weg: Nach „Route übernehmen“ seht ihr zuerst eure Route als Karte, erst danach kommt die Party.
// Karte und Kacheln sind nachgestellt wie in tests/klickzahl.test.cjs (erfundene Nachbarschaft, keine echten Adressen).
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const W=''+(process.env.BASIS||'http://localhost:8765')+'/', B=W+'app/', HOECHSTENS=5;
const R=path.join(__dirname,'..'), jl=f=>JSON.parse(fs.readFileSync(path.join(R,f),'utf8'));
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

function nachbarschaft(){
  const L0=53.55, G0=9.95, N=9, el=[], lat=i=>L0+(i-4)*0.00076, lng=j=>G0+(j-4)*0.00128, nid=(i,j)=>1000+i*N+j; let id=1;
  for(let i=0;i<N;i++){ const a=[], g=[], a2=[], g2=[]; for(let j=0;j<N;j++){ a.push(nid(i,j)); g.push({lat:lat(i),lon:lng(j)}); a2.push(nid(j,i)); g2.push({lat:lat(j),lon:lng(i)}); }
    el.push({type:'way', id:id++, nodes:a, geometry:g, tags:{highway:'residential', name:'Weg '+String.fromCharCode(65+i)}}, {type:'way', id:id++, nodes:a2, geometry:g2, tags:{highway:i%3?'residential':'footway', name:'Gasse '+(i+1)}}); }
  for(let i=0;i<N;i+=2) for(let j=0;j<N;j+=3) el.push({type:'node', id:5000+i*N+j, lat:lat(i), lon:lng(j), tags:{highway:'crossing', crossing:'zebra'}});
  [[1,1],[2,6],[5,2],[6,7],[7,4],[3,3]].forEach(([i,j],k)=>el.push({type:'node', id:6000+k, lat:lat(i)+0.00008, lon:lng(j)+0.0002, tags:{amenity:'bench'}}));
  el.push({type:'node', id:7001, lat:lat(5)+0.0002, lon:lng(5)+0.0004, tags:{leisure:'playground', name:'Spielplatz Mitte'}}, {type:'way', id:8001, center:{lat:lat(6), lon:lng(3)}, tags:{leisure:'park', name:'Stadtpark'}});
  return JSON.stringify({version:0.6, elements:el});
}
const OSM=nachbarschaft(), PHOTON={features:[{properties:{name:'Musterweg', housenumber:'1', postcode:'12345', city:'Musterstadt'}, geometry:{coordinates:[9.95,53.55]}}]};
const PLAN=th=>({format:1, thema:th, variante:'a', kinder:7, adresse:'Musterweg 1', strecke:800, stand:'x', stationen:Array.from({length:7},(_,i)=>({lat:53.55+i*.0006, lng:9.95, name:i?'Platz '+i:'Haustür'}))});
const PARTY=th=>({format:1, thema:th, kind:{name:'Emma',alter:6}, datum:'2030-06-15', start:'15:00', kinder:7, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, erledigt:{}, einkauf:{}, material:'gemischt'});

(async()=>{
  const b=await chromium.launch();
  async function geraet(daten, vp){
    const c=await b.newContext({viewport:vp||{width:390,height:664}, timezoneId:'Europe/Berlin', reducedMotion:'reduce'});
    const j=(r,o)=>r.fulfill({status:200, contentType:'application/json', body:typeof o==='string'?o:JSON.stringify(o===undefined?null:o), headers:{'Access-Control-Allow-Origin':'*'}});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.route(/schnitzeljagd-karte\./, r=>{ const u=new URL(r.request().url());
      if(u.pathname==='/suche') return j(r, PHOTON); if(u.pathname==='/adresse') return j(r, [{lat:'53.55', lon:'9.95', display_name:'Musterweg 1, Musterstadt'}]); if(u.pathname==='/overpass') return j(r, OSM);
      if(u.pathname==='/hoehe') return j(r, {elevation:u.searchParams.get('latitude').split(',').map((_,i)=>10+(i%7))});
      if(/^\/kachel\//.test(u.pathname)) return r.fulfill({status:200, contentType:'application/x-protobuf', headers:{'Access-Control-Allow-Origin':'*'}, body:Buffer.alloc(0)});   // leere Kachel: Gegend geladen, nichts darin
      return r.fulfill({status:404}); });
    await c.addInitScript(d=>{ window.KONTO_TEST={url:'',key:''}; window.print=()=>{ window.__druck=(window.__druck||0)+1; };
      window.marketer={track:(n,e)=>{ const l=JSON.parse(localStorage.getItem('__ev')||'[]'); l.push([n, e||{}]); localStorage.setItem('__ev', JSON.stringify(l)); }};
      if(!sessionStorage.getItem('__da')){ sessionStorage.setItem('__da','1'); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); } }, daten||{});
    const p=await c.newPage(); p.fehler=[]; p.on('pageerror', e=>p.fehler.push(e.message)); return p;
  }
  const ev=async p=>JSON.parse(await p.evaluate(()=>localStorage.getItem('__ev')||'[]'));
  const imBild=(p,sel)=>p.evaluate(s=>{ const e=document.querySelector(s); if(!e || e.hidden) return false; const r=e.getBoundingClientRect(); return r.height>=44 && r.top>=0 && r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth; }, sel);
  const blaetterDa=p=>p.waitForSelector('#vorschau .pp-blatt', {state:'attached', timeout:15000});

  const themen=jl('app/themen/index.json').themen.filter(t=>t.status==='verfuegbar' && t.tour && t.druckkarte).map(t=>t.id), zahlen={};
  ok(['einhorn','piraten','dino','ritter'].every(t=>themen.includes(t)), 'Geprüft werden alle Schatzsuchen mit Karte: '+themen.join(', '));

  // Die Teile laufen gleichzeitig (jeder in seinem eigenen Browser-Kontext), damit die Test-Reihe kurz bleibt.
  // 1. Schnellstart: Einstieg → Adresse → Weiter: ausdrucken → Alles drucken → Weiter: Tour starten → Los: Station 1
  const schnellstart=()=>Promise.all(themen.map(async th=>{
    const p=await geraet(), kn=jl('app/themen/index.json').themen.find(t=>t.id===th).druckkarte; let n=0; const weg=[];
    const tipp=async(sel,was)=>{ const l=p.locator(sel).first(); await l.waitFor({state:'visible', timeout:25000}); await l.click(); n++; weg.push(was); await p.waitForTimeout(100); };
    const leiste=()=>p.evaluate(()=>[...document.querySelectorAll('.schnell li')].map(l=>l.innerText.trim()+(l.className==='dran'?'*':'')).join(' | '));
    try{
      await p.goto(B+'planer.html?thema='+th+'&ziel=karten'); await p.waitForSelector('#ziel-satz', {state:'attached', timeout:20000}); await p.waitForSelector('#adresse', {state:'visible', timeout:15000});
      const s0=await p.evaluate(()=>({karten:document.querySelectorAll('[data-spielart]').length, satz:document.getElementById('ziel-satz').innerText, adr:document.getElementById('adresse').getBoundingClientRect().bottom<innerHeight}));
      ok(s0.karten===1 && s0.adr, th+': Das Adressfeld steht gleich da, ohne die Frage „Wo spielt ihr?“');
      ok(await leiste()==='1. Route planen* | 2. Ausdrucken | 3. Tour starten' && /Ihr lest vor/.test(s0.satz) && /^Ohne Tablet Schnellstart · Schritt 1 von 3$/.test((await p.innerText('.schnell-titel')).replace(/\s+/g,' ').trim()), th+': Schritt 1 von 3, „Ohne Tablet“ und die drei Schritte stehen da ('+s0.satz+')');
      await p.fill('#adresse','Musterweg 1'); await tipp('#vorschlaege li[data-i="0"]','Adresse');
      await p.locator('#speichern').waitFor({state:'visible', timeout:25000});
      ok(await p.locator('#speichern').textContent()==='Weiter: ausdrucken' && await imBild(p,'#speichern') && await imBild(p,'#anders') && !(await p.$('#schatzkarte')), th+': ein Ausgang, „Weiter: ausdrucken“, bei 390 × 664 ohne Scrollen zu sehen');
      const k1=await p.evaluate(()=>({karte:document.getElementById('station').offsetParent===null, blatt:document.getElementById('sheet').getBoundingClientRect().top>innerHeight*.5}));
      ok(k1.karte && k1.blatt, th+': Euer Weg füllt die obere Hälfte, die Stationskarte kommt erst beim Antippen');
      await tipp('#speichern','Weiter: ausdrucken'); await p.waitForURL('**/papier.html**'); await blaetterDa(p); await p.waitForTimeout(300);
      const s2=await p.evaluate(()=>{ const t={}; document.querySelectorAll('#vorschau .pp-blatt').forEach(b=>{ t[b.dataset.teil]=(t[b.dataset.teil]||0)+1; }); const e=document.getElementById('pp-einst');
        return {t, h1:document.getElementById('pp-titel').innerText, kurz:document.getElementById('pp-kurz').innerText, zu:!e.open, einst:document.getElementById('pp-einst-kurz').innerText, auch:!document.getElementById('pp-auch').hidden, frei:document.documentElement.scrollWidth<=innerWidth, n:document.querySelectorAll('#vorschau .pp-blatt').length}; });
      ok(/schnell=1/.test(p.url()) && s2.h1==='Alles ausdrucken' && await leiste()==='1. Route planen | 2. Ausdrucken* | 3. Tour starten', th+': Schritt 2 von 3, „Alles ausdrucken“');
      ok(s2.t.schatzkarte===1 && s2.t.wege===3 && s2.t.stationen===8 && s2.t.erwachsene===1 && s2.t.urkunden>=1 && s2.kurz.includes(s2.n+' Blätter') && s2.kurz.includes(kn), th+': alles auf einmal: Karte, Wegkarten, Stationskarten, Urkunden ('+s2.n+' Blätter)');
      ok(s2.zu && /^Draußen · in Farbe · \d+ Kinder$/.test(s2.einst) && s2.auch && s2.frei, th+': Einstellungen in einer Zeile, Party nur als Angebot, nichts ragt heraus');
      ok(await imBild(p,'#pp-alles') && await imBild(p,'#pp-los') && await p.evaluate(()=>document.getElementById('pp-los').className)==='textknopf', th+': „Alles drucken“ ist der Hauptknopf, „Tour starten“ steht daneben');
      await tipp('#pp-alles','Alles drucken');
      const s3=await p.evaluate(()=>({druck:window.__druck, los:document.getElementById('pp-los').className, text:document.getElementById('pp-los').textContent, noch:document.getElementById('pp-alles').className}));
      ok(s3.druck===1 && s3.los==='knopf' && s3.text==='Weiter: Tour starten' && s3.noch==='textknopf' && await imBild(p,'#pp-los'), th+': Nach dem Drucken ist „Weiter: Tour starten“ der Hauptknopf');
      await tipp('#pp-los','Weiter: Tour starten'); await p.waitForURL('**/vorlesen.html**'); await p.locator('#vl-weiter').waitFor({state:'visible', timeout:15000});
      ok(await p.locator('h1').innerText()==='Tour starten' && await leiste()==='1. Route planen | 2. Ausdrucken | 3. Tour starten*' && await p.locator('.vl-vorher li').count()===3, th+': Schritt 3 von 3, „Tour starten“ mit drei Handgriffen vorab');
      await tipp('#vl-weiter','Los: Station 1');
      ok(await p.locator('#vl-station .pp-vorlesen').count()>0 && await p.locator('#vl-weiter').innerText()==='Weiter: Station 2', th+': Station 1 steht zum Vorlesen da');
    }catch(e){ ok(false, th+': Weg bricht ab nach „'+weg[weg.length-1]+'“: '+String(e.message).split('\n')[0]); }
    zahlen[th]=n; const l=await ev(p), namen=l.map(x=>x[0]);
    ok(n<=HOECHSTENS, th+': '+n+' Tipps bis Station 1 ('+weg.join(' → ')+')');
    ok(['route_planned','druck_geoeffnet','druck_gedruckt','papier_tour_gestartet'].every(x=>namen.filter(y=>y===x).length===1), th+': Messpunkte je einmal ('+[...new Set(namen)].join(', ')+')');
    ok(await p.evaluate(t=>!localStorage.getItem('sj.party.'+t) && !!localStorage.getItem('sj.plan.'+t), th), th+': Die Route ist gespeichert, eine Party gibt es nicht');
    ok(p.fehler.length===0, th+': keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  })).then(()=>ok(new Set(Object.values(zahlen)).size===1, 'In allen Schatzsuchen gleich viele Tipps ('+JSON.stringify(zahlen)+')'));

  // 2. Der gewohnte Weg: Nach dem Planer zuerst die Route als Karte, dann erst die Party
  const gewohnt=async()=>{
    const p=await geraet({'sj.plan.piraten':PLAN('piraten')});
    await p.goto(B+'planer.html?thema=piraten'); await p.locator('#speichern').waitFor({state:'visible', timeout:20000});
    ok(await p.locator('#speichern').textContent()==='Route übernehmen' && await imBild(p,'#speichern') && !(await p.$('#schatzkarte')), 'Planer: ein Ausgang, „Route übernehmen“');
    await p.click('#mehr > summary'); await p.waitForTimeout(350);
    ok(await imBild(p,'#speichern') && await p.locator('#liste li').first().isVisible().catch(()=>false), 'Planer: „Alle Stationen“ aufgeklappt, die Knöpfe bleiben stehen');
    await p.click('#speichern'); await p.waitForURL('**/papier.html?**teil=route**'); await p.waitForFunction(()=>document.querySelectorAll('#pr-wege li').length===6, null, {timeout:15000});
    const s=await p.evaluate(()=>({h1:document.getElementById('pp-titel').innerText, weg:document.getElementById('pp-wegweiser').innerText, karte:document.querySelectorAll('#pr-karte > svg').length, oben:document.querySelector('#pr-karte svg').getBoundingClientRect().top<innerHeight/2,
      h2:document.getElementById('pr-h-wege').innerText, da:document.getElementById('pp-da').hidden, los:document.getElementById('pr-los').getAttribute('href'), frei:document.documentElement.scrollWidth<=innerWidth}));
    ok(s.h1==='So sieht eure Route aus' && s.karte===1 && s.oben && s.da, 'Danach steht sofort eure Route als Karte da, ohne Druck-Einstellungen');
    ok(/Schritt 2 von 9 · Karten/.test(s.weg) && s.h2==='Von Station zu Station' && s.frei, 'Schritt 2 heißt „Karten“, darunter die sechs Wegkarten „Von Station zu Station“');
    ok(/schnell=1/.test(s.los) && await p.locator('#pr-weiter').innerText()==='Weiter: Party anlegen' && await imBild(p,'#pr-weiter'), '„Weiter: Party anlegen“ fest unten, der Schnellstart als Angebot');
    await p.click('#pr-weiter'); await p.waitForURL('**/party.html**');
    ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.plan.piraten')).kartenDa)===1, 'Der Schritt „Karten“ ist damit erledigt');
    const n=(await ev(p)).filter(x=>x[0]==='route_planned').length; ok(n===1, '„Route übernehmen“ meldet route_planned');
    ok(p.fehler.length===0, 'Gewohnter Weg: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  };

  // 3. Rückweg: Wegkarten ohne Route → „Route planen“ → Route → wieder Wegkarten
  const rueckweg=async()=>{
    const p=await geraet();
    await p.goto(B+'papier.html?thema=ritter&teil=karte&art=wege&ort=draussen'); await p.waitForSelector('#pp-planen:not([hidden])', {timeout:15000});
    ok(/ziel=wege/.test(await p.getAttribute('#pp-planen','href')) && !(await p.locator('#pp-leiste').isVisible()), 'Wegkarten ohne Route: „Route planen“ merkt sich das Ziel, keine leere Leiste');
    await p.click('#pp-planen'); await p.waitForURL('**/planer.html**'); await p.waitForSelector('#adresse', {state:'visible', timeout:15000}); await p.waitForTimeout(400);
    await p.fill('#adresse','Musterweg 1'); await p.click('#vorschlaege li[data-i="0"]'); await p.locator('#speichern').waitFor({state:'visible', timeout:25000});
    ok(await p.locator('#speichern').textContent()==='Zu den Wegkarten', 'Der Knopf sagt, wohin es geht: „Zu den Wegkarten“');
    await p.click('#speichern'); await p.waitForURL('**/papier.html**'); await p.waitForFunction(()=>document.querySelectorAll('#vorschau .sk-karte').length===6, null, {timeout:15000}).catch(()=>{});
    ok(/art=wege/.test(p.url()) && await p.locator('#vorschau .sk-karte').count()===6 && await p.locator('#pp-titel').innerText()==='Eure Wegkarten', 'Nach der Route wieder bei den Wegkarten, sechs Karten sind da');
    ok(await p.evaluate(()=>{ const bl=document.querySelector('#vorschau .pp-blatt').getBoundingClientRect(), le=document.getElementById('pp-leiste').getBoundingClientRect(); return bl.top<le.top; }) && await imBild(p,'#pp-alles') && await imBild(p,'#pp-pdf'), 'Druckseite der Wegkarten: Das Blatt beginnt auf dem ersten Bildschirm, die Knöpfe stehen fest unten');
    ok(p.fehler.length===0, 'Rückweg: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  };

  // 4. Drinnen: Der Schnellstart geht auch ohne Route, „Tour starten“ merkt sich die Stelle
  const drinnen=async()=>{
    const p=await geraet();
    await p.goto(B+'planer.html?thema=dino&ziel=karten'); await p.click('[data-spielart="drinnen"]'); await p.waitForURL('**/papier.html**'); await blaetterDa(p);
    ok(/schnell=1/.test(p.url()) && /ort=drinnen/.test(p.url()) && /^Drinnen · in Farbe · \d+ Kinder$/.test(await p.locator('#pp-einst-kurz').innerText()) && await p.locator('#vorschau [data-teil="wege"]').count()===0, 'Drinnen: gleich zu den Blättern, ohne Route und ohne Wegkarten');
    await p.goto(B+'vorlesen.html?thema=dino&ort=drinnen'); await p.locator('#vl-weiter').click();
    for(let i=1;i<3;i++) await p.locator('#vl-weiter').click();
    await p.reload(); await p.locator('.vl-nav [aria-current]').waitFor({timeout:15000});
    ok(await p.locator('.vl-nav [aria-current]').getAttribute('data-n')==='3', 'Neu geladen: weiter an derselben Station');
    await p.click('.vl-nav [data-n="8"]'); ok(await p.locator('#vl-weiter').innerText()==='Geschafft', 'Alle Stationen sind antippbar, zuletzt „Zum Schluss“');
    await p.click('#vl-weiter'); await p.click('#vl-ja'); ok(await p.locator('h1').innerText()==='Geschafft!' && await p.evaluate(()=>!localStorage.getItem('sj.vorlesen.dino')), '„Geschafft!“, und beim nächsten Mal geht es von vorn los');
    ok(!/Tablet|Spiegel|\bApp\b/.test(await p.locator('#vl').innerText()) && p.fehler.length===0, 'Vorlesen: kein Tablet-Wort, keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  };

  // 5. Mit Party: Karten zuerst, danach nennt der Knopf den nächsten Schritt. Am Rechner steht er ebenfalls im Bild.
  const mitParty=async()=>{
    const p=await geraet({'sj.plan.dino':PLAN('dino'), 'sj.party.dino':PARTY('dino')}, {width:1440, height:900});
    await p.goto(B+'party.html?thema=dino'); await p.waitForSelector('.weg .station');
    ok(await p.locator('.weg .station.dran b').first().innerText()==='Eure Karten' && await p.locator('.weg .station').first().innerText().then(t=>/Eure Karten/.test(t)), 'Party: „Eure Karten“ ist der erste Schritt und als Nächstes dran');
    await p.goto(B+'papier.html?thema=dino&teil=route'); await p.waitForFunction(()=>document.querySelectorAll('#pr-wege li').length===6, null, {timeout:15000});
    ok(await p.locator('#pr-weiter').innerText()==='Weiter: Material besorgen' && await imBild(p,'#pr-weiter') && !(await p.locator('#pp-wegweiser').innerText()), 'Rechner 1440 × 900, mit Party: Danach geht es mit „Material besorgen“ weiter');
    await p.click('#pr-weiter'); await p.waitForURL('**/party.html**'); await p.goto(B+'party.html?thema=dino'); await p.waitForSelector('.weg .station');
    ok(await p.locator('.weg .station.fertig b').first().innerText()==='Eure Karten', 'Party: „Eure Karten“ hat einen Haken');
    await p.context().close();
  };

  // 6. Zwei Wege (UNICORN-492): Startseite, Landingpages und App führen zuerst in den Schnellstart, darunter steht die ganze Party
  const zweiWege=async()=>{
    const p=await geraet(), oben=sel=>p.evaluate(s=>{ const e=document.querySelector(s).getBoundingClientRect(); return e.top; }, sel);
    await p.goto(W); let n=0;
    const h=await p.evaluate(()=>{ const a=document.querySelector('[data-hauptknopf]'), z=document.querySelector('[data-ziel="party_wahl"]'), s=getComputedStyle(a), r=a.getBoundingClientRect(), q=z.getBoundingClientRect();
      const x=document.createElement('i'); x.style.color='var(--sonne)'; document.body.appendChild(x); const gelb=getComputedStyle(x).color; x.remove();
      return {t:a.textContent, gelb:s.backgroundColor===gelb, zt:z.textContent, unter:q.top>=r.bottom && q.bottom<innerHeight, satz:z.parentNode.innerText, wahl:document.querySelectorAll('.kopf-teil a').length}; });
    ok(h.t==='Ausdrucken und losgehen' && h.gelb && h.zt==='Ganze Party planen' && h.unter && /GPS/.test(h.satz) && h.wahl===2, 'Startseite: gelb „Ausdrucken und losgehen“, darunter „Ganze Party planen“ mit GPS, beides ohne Scrollen');
    await p.click('[data-hauptknopf]'); n++; await p.waitForTimeout(400);
    ok(await p.evaluate(()=>[...document.querySelectorAll('#schnellstart .welche a')].length===4 && [...document.querySelectorAll('#schnellstart .welche a')].every(a=>{ const r=a.getBoundingClientRect(); return r.top>=0 && r.bottom<=innerHeight; })), 'Startseite: Nach dem Tipp stehen alle vier Geschichten ohne Scrollen da');
    await p.click('#schnellstart [data-geschichte="dino"]'); n++; await p.waitForURL('**/planer.html?thema=dino&ziel=karten'); await p.waitForSelector('#adresse', {state:'visible', timeout:15000});
    await p.waitForSelector('#ziel-satz', {state:'attached', timeout:15000}); ok(n===2 && /Schritt 1 von 3/.test(await p.innerText('#wegweiser')), 'Startseite → Geschichte → Adresse: 2 Tipps bis zum Schnellstart');
    await p.goto(W); await p.click('[data-ziel="party_wahl"]'); await p.waitForTimeout(400); ok(Math.abs(await oben('#party'))<60, 'Startseite: „Ganze Party planen“ springt zur Party');
    await p.click('#party [data-geschichte="dino"]'); await p.waitForURL('**/planer.html?thema=dino'); await p.waitForSelector('#adresse', {state:'visible', timeout:15000});
    await p.waitForSelector('#wegweiser .wegweiser', {timeout:15000}); ok(/Schritt 1 von 9/.test(await p.innerText('#wegweiser')), 'Ganze Party: ebenfalls 2 Tipps, Schritt 1 von 9');
    const kl=(await ev(p)).filter(x=>x[0]==='cta_clicked').map(x=>x[1].ziel+':'+x[1].thema).join(); ok(kl==='schnellstart_wahl:,schnellstart:dino,party_wahl:,party:dino', 'Messung trennt beide Wege ('+kl+')');
    for(const th of themen){
      await p.goto(W+th+'/'); const l=await p.evaluate(()=>({cta:[...document.querySelectorAll('main a.cta')].map(a=>a.getAttribute('href')), ganz:[...document.querySelectorAll('main .ganze a')].map(a=>a.getAttribute('href')+a.textContent), danach:document.querySelector('.held .danach').innerText, oben:document.querySelector('.held .ganze a').getBoundingClientRect().top>=document.querySelector('[data-hauptknopf]').getBoundingClientRect().bottom}));
      ok(l.cta.length===3 && l.cta.every(x=>x==='/app/planer.html?thema='+th+'&ziel=karten') && l.ganz.length===2 && l.ganz.every(x=>x==='/app/planer.html?thema='+th+'Ganze Party planen') && /ausdrucken/.test(l.danach) && l.oben, th+': Landingpage: jeder Hauptknopf ist der Schnellstart, darunter „Ganze Party planen“');
      await p.goto(B+'#/abenteuer/'+th); await p.waitForSelector('.aktion [data-ganze-party]');
      ok(await p.getAttribute('.aktion a.voll','href')==='planer.html?thema='+th+'&ziel=karten' && await p.getAttribute('.aktion [data-ganze-party]','href')==='planer.html?thema='+th, th+': Seite des Abenteuers: Hauptknopf Schnellstart, daneben die ganze Party');
    }
    await p.goto(B); await p.waitForSelector('.handy .fahrplan');
    ok(/^Ohne Tablet, ihr lest vor\s+Schritt 1 von 3/.test(await p.innerText('.handy .fahrplan')) && await p.getAttribute('.handy .buehne a.voll','href')==='planer.html?thema=einhorn&ziel=karten' && await p.getAttribute('.handy [data-ganze-party]','href')==='planer.html?thema=einhorn' && await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), 'Übersicht: drei Schritte statt sieben, darunter „Ganze Party planen“');
    ok(p.fehler.length===0, 'Zwei Wege: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  };

  // 7. Wiederkommen (UNICORN-492): Wer im Schnellstart geplant hat, macht dort weiter und nicht bei „Party anlegen“
  const wiederkommen=async()=>{
    const p=await geraet({'sj.plan.piraten':Object.assign(PLAN('piraten'), {mitKarte:1, weg:'schnell'})});
    const lage=async()=>{ await p.goto(B); await p.waitForSelector('.handy .auch .klein-karte'); const a=await p.evaluate(()=>{ const k=document.querySelector('.handy .auch .klein-karte a.knopf'); return {k:k.textContent, h:k.getAttribute('href'), vorn:document.querySelector('.handy .auch').compareDocumentPosition(document.querySelector('.handy .sn-wer'))===4}; });
      await p.goto(W); await p.waitForSelector('[data-weiter]:not([hidden])', {state:'attached'}); a.s=await p.textContent('[data-weiter] p span'); a.sh=await p.getAttribute('[data-weiter] a','href');
      await p.goto(W+'piraten/'); a.l=await p.innerText('[data-hauptknopf]'); return a; };
    let a=await lage();
    ok(/Ausdrucken/.test(a.k) && a.h==='papier.html?thema=piraten&schnell=1&ort=draussen' && a.vorn && /als Nächstes: Ausdrucken/.test(a.s) && a.sh==='/app/'+a.h && a.l==='Weiter: Ausdrucken', 'Mit Route: Übersicht, Startseite und Landingpage führen zum Ausdrucken ('+[a.k,a.s,a.l].join(' | ')+')');
    await p.goto(B+a.h); await blaetterDa(p); await p.click('#pp-alles'); a=await lage();
    ok(/Tour starten/.test(a.k) && a.h==='vorlesen.html?thema=piraten&ort=draussen' && /als Nächstes: Tour starten/.test(a.s) && a.l==='Weiter: Tour starten', 'Nach dem Drucken führen sie zu „Tour starten“ ('+[a.k,a.s,a.l].join(' | ')+')');
    const d=(await ev(p)).filter(x=>/^druck_/.test(x[0])); ok(d.length===2 && d.every(x=>x[1].weg==='schnell'), 'Messung: Druckseite und Drucken mit weg „schnell“');
    await p.goto(B+'planer.html?thema=piraten'); await p.locator('#speichern').waitFor({state:'visible', timeout:20000}); await p.click('#speichern'); await p.waitForURL('**/papier.html?**teil=route**');
    ok(await p.evaluate(()=>!JSON.parse(localStorage.getItem('sj.plan.piraten')).weg), 'Wer dann doch die ganze Party plant, ist im Weg der Party');
    ok(p.fehler.length===0, 'Wiederkommen: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  };

  // 8. Am Handy geplant, am Rechner gedruckt (UNICORN-492): Der Link trägt die Route, sonst nichts
  const linkDrucken=async()=>{
    const DL=require('../app/druck-link.js'), pl=Object.assign(PLAN('ritter'), {route:Array.from({length:60},(_,i)=>[53.55+i*.00006, 9.95+(i%5)*.00001]), luft:false}); pl.stationen.forEach((s,i)=>{ s.nachMeter=i*67.4; });
    const url=DL.adresse(pl,'ritter',B+'papier.html'), zu=DL.lesen(new URL(url).hash,'ritter');
    ok(zu && zu.stationen.length===7 && zu.stationen.every((s,i)=>Math.abs(s.lat-pl.stationen[i].lat)<1e-5 && s.name===pl.stationen[i].name && s.nachMeter===Math.round(i*67.4)) && zu.route.length===60 && zu.route.every((q,i)=>Math.abs(q[0]-pl.route[i][0])<1.1e-5 && Math.abs(q[1]-pl.route[i][1])<1.1e-5), 'Link: Stationen, Namen und Weg kommen genau an');
    ok([[8,8],[30,30],[99,undefined],[undefined,undefined]].every(([k,soll])=>DL.lesen(new URL(DL.adresse(Object.assign({}, pl, {kinder:k}),'ritter',B+'papier.html')).hash,'ritter').kinder===soll), 'Link: Die Kinderzahl kommt mit, damit es am Rechner gleich viele Urkunden sind, höchstens 30 (UNICORN-496)');
    ok(url.length<1500 && !/Musterweg/.test(JSON.stringify(zu)) && !/Musterweg/.test(decodeURIComponent(url)), 'Link: kurz ('+url.length+' Zeichen), ohne Adresse');
    ok(['','#route=','#route=..','#route=AAAA.!.x.y','#route=__.A.A.e30','#route='+DL.packen([[99,200],[98,200]])+'...e30','#route='+DL.packen([[53.5,9.9]])+'...e30'].every(x=>DL.lesen(x,'ritter')===null), 'Link: kaputte oder fremde Angaben ergeben keine Route');
    // Handy: Karte zuerst, Link teilen; ohne „Teilen“ wird kopiert
    const p=await geraet({'sj.plan.ritter':Object.assign(pl,{mitKarte:1, weg:'schnell'})}); await p.addInitScript(()=>{ window.__geteilt=[]; Object.defineProperty(navigator,'share',{configurable:true, value:d=>{ window.__geteilt.push(d); return Promise.resolve(); }}); });
    await p.goto(B+'papier.html?thema=ritter&schnell=1&ort=draussen'); await blaetterDa(p); await p.waitForTimeout(300);
    const s=await p.evaluate(()=>{ const b=document.getElementById('pp-bild'), ids=[...document.querySelectorAll('[id]')].map(e=>e.id); return {bild:!b.hidden && b.children.length===1 && b.getBoundingClientRect().top<innerHeight/2, doppelt:ids.filter((x,i)=>ids.indexOf(x)!==i).length, n:document.querySelectorAll('#vorschau .pp-blatt').length}; });
    ok(s.bild && s.doppelt===0, 'Schritt 2 zeigt zuerst eure eigene Karte, mit eigenen Kennungen ('+s.doppelt+' doppelt)');
    ok(await imBild(p,'#pp-link') && await imBild(p,'#pp-alles'), 'Handy: „Link schicken“ und „Alles drucken“ stehen fest unten');
    await p.click('#pp-link'); await p.waitForFunction(()=>/Verschickt/.test(document.getElementById('pp-link-text').textContent)); const link=await p.evaluate(()=>window.__geteilt[0].url);
    ok(link.split('#')[0]===B+'papier.html?thema=ritter&schnell=1&ort=draussen' && (await ev(p)).some(x=>x[0]==='druck_link_geschickt' && x[1].weg==='schnell' && x[1].art==='teilen'), 'Handy: geteilt wird die Druckseite, gemessen als druck_link_geschickt');
    ok(p.fehler.length===0, 'Link am Handy: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
    // Rechner: leer und mit eigener anderer Route
    const r=await geraet({}, {width:1440, height:900}); await r.goto(link); await blaetterDa(r); await r.waitForTimeout(300);
    ok(await r.locator('#vorschau .pp-blatt').count()===s.n && await r.locator('#vorschau [data-teil="wege"]').count()===3 && !(await r.locator('#pp-link').isVisible()) && await r.evaluate(()=>JSON.parse(localStorage.getItem('sj.plan.ritter')).stationen.length)===7, 'Rechner: dieselben '+s.n+' Blätter mit Karte und Wegkarten, ohne Anmeldung');
    ok(r.fehler.length===0, 'Link am Rechner: keine JS-Fehler '+r.fehler.join(' | ')); await r.context().close();
    const eigen=Object.assign(PLAN('ritter'), {stand:'meins'}), e=await geraet({'sj.plan.ritter':eigen}, {width:1440, height:900}); await e.goto(link); await blaetterDa(e);
    ok(await e.evaluate(()=>JSON.parse(localStorage.getItem('sj.plan.ritter')).stand)==='meins', 'Rechner mit eigener Route: Sie bleibt liegen'); await e.context().close();
  };

  const teile=await Promise.allSettled([schnellstart(), gewohnt(), rueckweg(), drinnen(), mitParty(), zweiWege(), wiederkommen(), linkDrucken()]);
  teile.forEach((t,i)=>{ if(t.status==='rejected') ok(false, 'Teil '+(i+1)+' bricht ab: '+String(t.reason && t.reason.message||t.reason).split('\n')[0]); });
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Schnellstart: alles grün');
  process.exit(fehler?1:0);
})();
