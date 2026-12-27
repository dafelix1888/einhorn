// Fast Lane (UNICORN-457, Felix, 27. Dezember): Route planen und Karten ausdrucken, ohne Party, in jeder Schatzsuche gleich.
// Zählt die Tipps vom Einstieg `planer.html?thema=<x>&ziel=karten` bis zum Druckfenster (höchstens 3, mit dem Knopf der
// Landingpage 4) und prüft die Bausteine: Knöpfe im Planer ohne Scrollen zu sehen, Druckseite beginnt mit dem Blatt,
// Druck-Knopf steht fest unten, Rückweg von der Druckseite über den Planer, Messpunkte, kein Zwang zur Party.
// Karte und Kacheln sind nachgestellt wie in tests/klickzahl.test.cjs (erfundene Nachbarschaft, keine echten Adressen).
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const W=''+(process.env.BASIS||'http://localhost:8765')+'/', B=W+'app/', HOECHSTENS=3;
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

  // Die fünf Teile laufen gleichzeitig (jeder in seinem eigenen Browser-Kontext), damit die Test-Reihe kurz bleibt.
  // 1. Der kurze Weg: Einstieg mit ?ziel=karten → Adresse → „Karten ausdrucken“ → Druckfenster. Ohne Party, ohne Konto.
  const kurzerWeg=()=>Promise.all(themen.map(async th=>{
    const p=await geraet(), kn=jl('app/themen/index.json').themen.find(t=>t.id===th).druckkarte; let n=0; const weg=[];
    const tipp=async(sel,was)=>{ const l=p.locator(sel).first(); await l.waitFor({state:'visible', timeout:25000}); await l.click(); n++; weg.push(was); await p.waitForTimeout(100); };
    try{
      await p.goto(B+'planer.html?thema='+th+'&ziel=karten'); await p.waitForSelector('#ziel-satz', {state:'attached', timeout:20000}); await p.waitForSelector('#adresse', {state:'visible', timeout:15000});   // der Satz kommt, wenn die Tour geladen und der Planer verdrahtet ist
      const s0=await p.evaluate(()=>({karten:document.querySelectorAll('[data-spielart]').length, weg:document.getElementById('wegweiser').innerText, satz:(document.getElementById('ziel-satz')||{}).innerText||'', adr:document.getElementById('adresse').getBoundingClientRect().bottom<innerHeight}));
      ok(s0.karten===0 && s0.adr, th+': Mit ?ziel=karten fragt der Planer nicht „Wo spielt ihr?“, das Adressfeld steht gleich da');
      ok(/Schritt 1 von 2/.test(s0.weg) && s0.satz.includes(kn) && /Wegkarten/.test(s0.satz) && /Party braucht ihr dafür nicht/.test(s0.satz), th+': „Schritt 1 von 2“ und ein Satz, was aus der Route entsteht ('+s0.satz+')');
      await p.fill('#adresse','Musterweg 1'); await tipp('#vorschlaege li[data-i="0"]','Adresse');
      await p.locator('#schatzkarte').waitFor({state:'visible', timeout:25000});
      const s1=await p.evaluate(()=>{ const k=document.getElementById('schatzkarte'), s=document.getElementById('speichern'); return {k:k.textContent, kKl:k.className, s:s.textContent, sKl:s.className, inLeiste:k.parentNode.classList.contains('haupt')}; });
      ok(s1.k==='Karten ausdrucken' && s1.kKl==='knopf' && s1.inLeiste && s1.s==='Party anlegen' && s1.sKl==='textknopf', th+': Hauptknopf „Karten ausdrucken“, „Party anlegen“ als Textknopf darüber (C5)');
      ok(await imBild(p,'#schatzkarte') && await imBild(p,'#speichern') && await imBild(p,'#anders'), th+': Alle drei Knöpfe sind bei 390 × 664 ohne Scrollen zu sehen');
      await tipp('#schatzkarte','Karten ausdrucken'); await p.waitForURL('**/papier.html**'); await blaetterDa(p); await p.waitForTimeout(300);
      ok(/teil=karte/.test(p.url()) && /ort=draussen/.test(p.url()) && !/art=wege/.test(p.url()), th+': Ziel ist die Seite der Karte ('+p.url().replace(B,'')+')');
      const s2=await p.evaluate(()=>{ const bl=document.querySelector('#vorschau .pp-blatt').getBoundingClientRect(), le=document.getElementById('pp-leiste').getBoundingClientRect(), e=document.getElementById('pp-einst');
        return {h1:document.getElementById('pp-titel').innerText, weg:document.getElementById('pp-wegweiser').innerText, blattOben:Math.round(bl.top), leisteOben:Math.round(le.top), zu:!e.open && !e.classList.contains('immer'), kurz:document.getElementById('pp-einst-kurz').innerText,
          reiter:[...document.querySelectorAll('#pp-art-wahl [data-art]')].map(k=>k.innerText+(k.getAttribute('aria-pressed')==='true'?'*':'')), knopf:document.getElementById('pp-alles').innerText, auch:!document.getElementById('pp-auch').hidden, frei:document.documentElement.scrollWidth<=innerWidth}; });
      ok(s2.h1===(kn==='Stadtplan'?'Euer ':'Eure ')+kn && /Schritt 2 von 2/.test(s2.weg) && s2.reiter.join('|')===kn+'*|Wegkarten', th+': Druckseite „'+s2.h1+'“, „Schritt 2 von 2“, Reiter '+s2.reiter.join(' | '));
      ok(s2.zu && /^A3 · mit Straßennamen · in Farbe$/.test(s2.kurz), th+': Einstellungen als eine Zeile („'+s2.kurz+'“)');
      ok(s2.blattOben<s2.leisteOben && s2.frei, th+': Das Blatt beginnt auf dem ersten Bildschirm (oben bei '+s2.blattOben+' px, Leiste ab '+s2.leisteOben+' px), nichts ragt heraus');
      ok(await imBild(p,'#pp-alles') && await imBild(p,'#pp-pdf') && s2.knopf===kn+' drucken', th+': „'+s2.knopf+'“ und „Als PDF sichern“ stehen fest unten im Bild');
      ok(s2.auch, th+': Unter dem Blatt steht das Angebot „Party anlegen“, kein Zwang');
      await tipp('#pp-alles', kn+' drucken');
      ok(await p.evaluate(()=>window.__druck)===1, th+': Der dritte Tipp öffnet das Druckfenster');
      // Wegkarten: ein Tipp auf den Reiter, sechs Karten, eigener Druck-Knopf (am Muster und einmal mit anderem Kartennamen)
      if(th==='einhorn' || th==='piraten'){
      await p.click('#pp-art-wahl [data-art="wege"]'); await p.waitForFunction(()=>document.querySelectorAll('#vorschau .sk-karte').length===6, null, {timeout:15000}).catch(()=>{});
      ok(await p.locator('#vorschau .sk-karte').count()===6 && await p.locator('#pp-alles').innerText()==='Wegkarten drucken' && await imBild(p,'#pp-alles'), th+': Reiter „Wegkarten“: sechs Karten, „Wegkarten drucken“ steht unten');
      await p.click('#pp-einst > summary'); ok(await p.locator('[data-wegmass="a4"]').isVisible() && await p.locator('[data-druck="sw"]').isVisible(), th+': „ändern“ klappt Größe und Druckart auf');
      }
    }catch(e){ ok(false, th+': Weg bricht ab nach „'+weg[weg.length-1]+'“: '+String(e.message).split('\n')[0]); }
    zahlen[th]=n; const l=await ev(p), namen=l.map(x=>x[0]);
    ok(n<=HOECHSTENS, th+': '+n+' Tipps vom Planer bis zum Druckfenster ('+weg.join(' → ')+'), mit dem Knopf der Landingpage '+(n+1));
    ok(namen.filter(x=>x==='route_planned').length===1 && namen.filter(x=>x==='druck_geoeffnet').length===1, th+': route_planned und druck_geoeffnet je einmal ('+[...new Set(namen)].join(', ')+')');
    const g=l.filter(x=>x[0]==='druck_gedruckt')[0]; ok(g && g[1].vorlage==='karte' && g[1].thema===th && !('name' in g[1]), th+': druck_gedruckt mit vorlage „karte“ und thema, ohne Namen');
    ok(await p.evaluate(t=>!localStorage.getItem('sj.party.'+t) && !!localStorage.getItem('sj.plan.'+t), th), th+': Die Route ist gespeichert, eine Party gibt es nicht');
    ok(p.fehler.length===0, th+': keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  })).then(()=>ok(new Set(Object.values(zahlen)).size===1, 'In allen Schatzsuchen gleich viele Tipps ('+JSON.stringify(zahlen)+')'));

  // 2. Der gewohnte Planer (ohne ?ziel): „Route übernehmen“ bleibt der Hauptknopf, „Karten ausdrucken“ steht sichtbar darüber
  const gewohnt=async()=>{
    const p=await geraet({'sj.plan.piraten':PLAN('piraten')});
    await p.goto(B+'planer.html?thema=piraten'); await p.locator('#schatzkarte').waitFor({state:'visible', timeout:20000});
    const s=await p.evaluate(()=>{ const k=document.getElementById('schatzkarte'), sp=document.getElementById('speichern'); return {k:k.textContent, kKl:k.className, s:sp.textContent, sKl:sp.className, ueber:k.getBoundingClientRect().bottom<=sp.getBoundingClientRect().top+1, weg:document.getElementById('wegweiser').innerText}; });
    ok(s.k==='Karten ausdrucken' && s.kKl==='textknopf' && s.s==='Route übernehmen' && s.sKl==='knopf' && s.ueber, 'Planer ohne ?ziel: „Route übernehmen“ gefüllt, „Karten ausdrucken“ als Textknopf darüber');
    ok(await imBild(p,'#schatzkarte') && await imBild(p,'#speichern'), 'Planer ohne ?ziel: beide ohne Scrollen zu sehen (vorher lag der Weg zur Karte unter dem Rand)');
    await p.click('#mehr > summary'); await p.waitForTimeout(350);
    ok(await imBild(p,'#speichern') && await p.locator('#liste li').first().isVisible().catch(()=>false), 'Planer: „Alle Stationen“ aufgeklappt, die Knöpfe bleiben stehen');
    await p.click('#schatzkarte'); await p.waitForURL('**/papier.html**'); await blaetterDa(p);
    await p.goBack(); await p.locator('#speichern').waitFor({state:'visible', timeout:20000}); await p.click('#speichern'); await p.waitForURL('**/party.html**');
    const n=(await ev(p)).filter(x=>x[0]==='route_planned').length; ok(n>=1 && n<=2, 'Erst Karten, dann „Route übernehmen“: route_planned kommt an ('+n+' Mal), der Weg führt in die Party');
    ok(p.fehler.length===0, 'Planer ohne ?ziel: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  };

  // 3. Rückweg: Wegkarten ohne Route → „Route planen“ → Route → wieder Wegkarten (vorher: Party-Formular)
  const rueckweg=async()=>{
    const p=await geraet();
    await p.goto(B+'papier.html?thema=ritter&teil=karte&art=wege&ort=draussen'); await p.waitForSelector('#pp-planen:not([hidden])', {timeout:15000});
    ok(/ziel=wege/.test(await p.getAttribute('#pp-planen','href')) && !(await p.locator('#pp-leiste').isVisible()), 'Wegkarten ohne Route: „Route planen“ merkt sich das Ziel, keine leere Leiste');
    await p.click('#pp-planen'); await p.waitForURL('**/planer.html**'); await p.waitForSelector('#ziel-satz', {state:'attached', timeout:20000}); await p.waitForSelector('#adresse', {state:'visible', timeout:15000});
    await p.fill('#adresse','Musterweg 1'); await p.click('#vorschlaege li[data-i="0"]'); await p.locator('#schatzkarte').waitFor({state:'visible', timeout:25000});
    await p.click('#schatzkarte'); await p.waitForURL('**/papier.html**'); await p.waitForFunction(()=>document.querySelectorAll('#vorschau .sk-karte').length===6, null, {timeout:15000}).catch(()=>{});
    ok(/art=wege/.test(p.url()) && await p.locator('#vorschau .sk-karte').count()===6 && await p.locator('#pp-titel').innerText()==='Eure Wegkarten', 'Nach der Route wieder bei den Wegkarten, sechs Karten sind da');
    ok(p.fehler.length===0, 'Rückweg: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  };

  // 4. „Schatzsuche auf Papier“ ohne Route: „Route planen“ führt nach der Route zurück zu den Blättern; die Fragen liegen dort offen wie bisher
  const aufPapier=async()=>{
    const p=await geraet();
    await p.goto(B+'papier.html?thema=einhorn'); await blaetterDa(p);
    const s=await p.evaluate(()=>({ziel:document.getElementById('pp-planen').getAttribute('href'), offen:document.getElementById('pp-einst').open, ort:document.querySelector('[data-ort="c"]').offsetParent!==null, einseitig:/Bitte einseitig drucken/.test(document.getElementById('pp-leiste').innerText), reiter:document.getElementById('pp-art-wahl').hidden}));
    ok(/ziel=papier/.test(s.ziel) && s.offen && s.ort && s.einseitig && s.reiter && await imBild(p,'#pp-alles'), '„Schatzsuche auf Papier“: Fragen offen, „Bitte einseitig drucken“ und „Alles drucken“ fest unten');
    await p.click('#pp-planen'); await p.waitForURL('**/planer.html**'); await p.click('[data-spielart="draussen"]');
    await p.fill('#adresse','Musterweg 1'); await p.click('#vorschlaege li[data-i="0"]'); await p.locator('#speichern').waitFor({state:'visible', timeout:25000});
    ok(await p.locator('#speichern').textContent()==='Route übernehmen' && await p.evaluate(()=>document.getElementById('speichern').className)==='knopf', 'Von den Blättern aus bleibt „Route übernehmen“ der Hauptknopf');
    await p.click('#speichern'); await p.waitForURL('**/papier.html**'); await blaetterDa(p);
    ok(!/teil=/.test(p.url()) && /eure Route/.test(await p.locator('#pp-route').innerText()), 'Nach der Route wieder bei „Schatzsuche auf Papier“, die Schatzkarte zeigt die Route');
    await p.context().close();
  };

  // 5. Mit Party: Der Nebenweg heißt „Zur Party“. Am Rechner steht der Druck-Knopf ebenfalls im Bild.
  const mitParty=async()=>{
    const p=await geraet({'sj.plan.dino':PLAN('dino'), 'sj.party.dino':PARTY('dino')}, {width:1440, height:900});
    await p.goto(B+'planer.html?thema=dino&ziel=karten'); await p.locator('#schatzkarte').waitFor({state:'visible', timeout:20000});
    ok(await p.locator('#speichern').textContent()==='Zur Party', 'Mit Party heißt der Nebenweg „Zur Party“');
    await p.click('#schatzkarte'); await p.waitForURL('**/papier.html**'); await blaetterDa(p); await p.waitForTimeout(500);
    ok(await imBild(p,'#pp-alles') && await p.evaluate(()=>document.getElementById('pp-auch').hidden && !document.getElementById('pp-wegweiser').innerText), 'Rechner 1440 × 900: Druck-Knopf im Bild; mit Party kein „Schritt 2 von 2“ und kein Angebot „Party anlegen“');
    await p.context().close();
  };

  const teile=await Promise.allSettled([kurzerWeg(), gewohnt(), rueckweg(), aufPapier(), mitParty()]);
  teile.forEach((t,i)=>{ if(t.status==='rejected') ok(false, 'Teil '+(i+1)+' bricht ab: '+String(t.reason && t.reason.message||t.reason).split('\n')[0]); });
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Fast Lane: alles grün');
  process.exit(fehler?1:0);
})();
