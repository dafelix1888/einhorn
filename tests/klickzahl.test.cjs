// Kurzer Weg (UNICORN-446, UNICORN-447, Felix, 25. und 26. Dezember): von der Startseite bis zum Start der Tour höchstens 8 Tipps, in jeder Schatzsuche gleich.
// Spielt den Weg eines neuen Besuchers am Handy ganz durch (Karte und Konto nachgestellt) und zählt jeden Tipp mit.
// Dazu die Bausteine: Planer plant beim Tipp auf die Adresse, Party auf einer Seite, Partytag zuerst „starten“,
// Tablet-Link zuerst „Startklar“, „Anmelden“ öffnet gleich das Fenster, die Tour startet ohne Anmeldung.
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const W=''+(process.env.BASIS||'http://localhost:8765')+'/', B=W+'app/', S='https://test.supabase.co', HOECHSTENS=8;
const R=path.join(__dirname,'..'), jl=f=>JSON.parse(fs.readFileSync(path.join(R,f),'utf8'));
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const iso=n=>new Date(Date.now()+n*864e5).toLocaleDateString('sv', {timeZone:'Europe/Berlin'});   // JJJJ-MM-TT, wie der Browser unten

// Erfundene Nachbarschaft: Raster aus Wegen, dazu ein paar Plätze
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

(async()=>{
  const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), links={};
  async function geraet(daten){
    const c=await b.newContext({viewport:{width:393,height:852}, geolocation:{latitude:53.55,longitude:9.95,accuracy:6}, permissions:['geolocation'], timezoneId:'Europe/Berlin', reducedMotion:'reduce'});
    const j=(r,o)=>r.fulfill({status:200, contentType:'application/json', body:typeof o==='string'?o:JSON.stringify(o===undefined?null:o), headers:{'Access-Control-Allow-Origin':'*'}});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.route(/schnitzeljagd-karte\./, r=>{ const u=new URL(r.request().url());
      if(u.pathname==='/suche') return j(r, PHOTON); if(u.pathname==='/adresse') return j(r, [{lat:'53.55', lon:'9.95', display_name:'Musterweg 1, Musterstadt'}]); if(u.pathname==='/overpass') return j(r, OSM);
      if(u.pathname==='/hoehe') return j(r, {elevation:u.searchParams.get('latitude').split(',').map((_,i)=>10+(i%7))}); return r.fulfill({status:404}); });
    await c.route(S+'/**', r=>{ const q=r.request(), u=new URL(q.url()); let body=null; try{ body=JSON.parse(q.postData()||'null'); }catch(e){}
      if(u.pathname==='/auth/v1/verify') return j(r, {access_token:'AT', refresh_token:'RT', expires_in:3600, user:{id:'U1', email:body.email, created_at:new Date().toISOString()}});
      if(u.pathname==='/rest/v1/rpc/link_lesen') return j(r, links[body.t]||null);
      if(u.pathname==='/rest/v1/parties' && q.method()==='GET') return j(r, []); return j(r, u.pathname==='/auth/v1/otp' ? {} : null); });
    await c.addInitScript(d=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'};
      window.marketer={track:(n,e)=>{ const l=JSON.parse(localStorage.getItem('__ev')||'[]'); l.push(n+((e&&e.name)?':'+e.name:'')); localStorage.setItem('__ev', JSON.stringify(l)); }};
      if(!sessionStorage.getItem('__da')){ sessionStorage.setItem('__da','1'); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); } }, daten||{});
    const p=await c.newPage(); p.fehler=[]; p.on('pageerror', e=>p.fehler.push(e.message)); return p;
  }
  const PLAN=th=>({format:1, thema:th, variante:'a', kinder:7, adresse:'Musterweg 1', strecke:800, stand:'x', stationen:Array.from({length:7},(_,i)=>({lat:53.55+i*.0006, lng:9.95, name:i?'Platz '+i:'Haustür'}))});
  const PARTY=(th,tage,mehr)=>Object.assign({format:1, thema:th, kind:{name:'Emma',alter:6}, datum:iso(tage), start:'23:30', kinder:7, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, erledigt:{}, einkauf:{}, material:'gemischt'}, mehr||{});

  const themen=jl('app/themen/index.json').themen.filter(t=>t.status==='verfuegbar' && t.tour && fs.existsSync(path.join(R,t.id,'index.html'))).map(t=>t.id), zahlen={};
  ok(['einhorn','piraten','dino','ritter'].every(t=>themen.includes(t)), 'Geprüft werden alle Schatzsuchen: '+themen.join(', '));

  // 1. Der ganze Weg: Startseite → Schatzsuche → Route → Party → Tour läuft, ohne Konto. Vorausgewählt ist „Mit Tablet“ (UNICORN-506), „Auf Papier“ kostet einen Tipp mehr.
  await Promise.all(themen.map(t=>[t,false]).concat([['einhorn',true],['ritter',true]]).map(async([thema,tablet])=>{
    const th=thema;
    const p=await geraet(), T=jl('app/themen/'+th+'/tour.json'); let n=0; const weg=[];
    const tipp=async(sel,was)=>{ const l=p.locator(sel).first(); await l.waitFor({state:'visible', timeout:15000}); await l.click(); n++; weg.push(was); await p.waitForTimeout(250); };
    try{
      await p.goto(W); await tipp('.karte-wahl[data-geschichte="'+th+'"]','Geschichte'); await p.waitForFunction(t=>location.hash==='#'+t, th);
      await tipp('#l-knopf[data-geschichte="'+th+'"]','Route planen'); await p.waitForURL('**/planer.html?thema='+th+'&ziel=wahl');   // UNICORN-540: Papier oder Tablet kommt erst nach der Route
      ok(await p.evaluate(()=>{ const r=document.getElementById('adresse').getBoundingClientRect(); return r.height>0 && r.bottom<innerHeight; }), th+': Das Adressfeld steht gleich da, „Draußen“ ist vorgewählt (UNICORN-478)');
      await p.fill('#adresse','Musterweg 1'); await tipp('#vorschlaege li[data-i="0"]','Adresse');
      await p.locator('#speichern').waitFor({state:'visible', timeout:20000});
      ok(await p.evaluate(()=>{ const k=document.getElementById('karte').getBoundingClientRect(), t=document.getElementById('zieh-tipp').getBoundingClientRect(); return !(t.width && t.top<document.getElementById('sheet').getBoundingClientRect().top && t.bottom>k.top); }), th+': Ein Tipp auf die Adresse plant die Route, kein Hinweis liegt über der Karte');
      await tipp('#speichern','Route übernehmen'); await p.waitForURL('**/papier.html**');
      ok(await p.locator('#pr-karte > svg').waitFor({timeout:15000}).then(()=>true, ()=>false), th+': Nach dem Planer seht ihr zuerst eure Route als Karte');
      await tipp('#pr-mit','Ganze Party planen'); await p.waitForURL('**/party.html**'); await p.waitForSelector('#name');
      await p.fill('#name','Emma'); await p.fill('#alter','6'); await p.fill('#datum', iso(0)); await p.evaluate(()=>{ const s=document.getElementById('start'); s.value='23:30'; s.dispatchEvent(new Event('input',{bubbles:true})); });
      ok(await p.getAttribute('[data-womit="tablet"]','aria-pressed')==='true', th+': „Mit Tablet“ ist vorausgewählt (UNICORN-506)');
      if(!tablet) await tipp('[data-womit="papier"]','Auf Papier');
      await tipp('#weiter','Plan erstellen');
      const start=tablet ? T.spiel && T.spiel.geraet || 'Spiegel' : 'Tour';
      ok((await p.innerText('#heute-start'))===start+' starten' && await p.evaluate(()=>document.getElementById('heute-start').getBoundingClientRect().bottom<innerHeight), th+': Partytag, „'+start+' starten“ steht oben, auch wenn noch etwas offen ist');
      await tipp('#heute-start', start+' starten');
      if(!tablet){ await p.waitForURL('**/vorlesen.html**'); ok(await p.locator('#vl-weiter').waitFor({timeout:15000}).then(()=>true,()=>false), th+': Auf Papier liegt gleich der erste Satz zum Vorlesen da'); await tipp('#vl-weiter','los'); throw 0; }
      await p.waitForURL('**/spiel.html**'); await p.waitForFunction(()=>window.__zs && document.getElementById('btn-main') && !document.getElementById('btn-main').hidden);
      await tipp('#btn-main', start+' aufwecken');
      await p.waitForFunction(()=>__zs.state().phase!=='start', null, {timeout:15000}).catch(()=>{});
      ok(await p.evaluate(()=>__zs.state().phase!=='start' && !document.querySelector('dialog[open]')), th+': Die Tour startet sofort, ohne Anmeldung');
    }catch(e){ if(e) ok(false, th+': Weg bricht ab nach „'+weg[weg.length-1]+'“: '+String(e.message).split('\n')[0]); }
    zahlen[th+(tablet?' mit Tablet':'')]=n; const ev=JSON.parse(await p.evaluate(()=>localStorage.getItem('__ev')||'[]'));
    ok(n<=HOECHSTENS+(tablet?0:1), th+(tablet?' mit Tablet':'')+': '+n+' Tipps von der Startseite bis zum Start ('+weg.join(' → ')+')');
    ok(['route_planned','party_teil_fertig:wer','party_teil_fertig:fertig','party_created'].concat(tablet?'activated':'papier_tour_gestartet').every(x=>ev.filter(y=>y===x).length===1), th+': Messpunkte je einmal ('+[...new Set(ev)].join(', ')+')');
    ok(p.fehler.length===0, th+': keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  }));
  ok(new Set(themen.map(t=>zahlen[t])).size===1 && zahlen['einhorn mit Tablet']===zahlen['ritter mit Tablet'], 'In allen Schatzsuchen gleich viele Tipps ('+JSON.stringify(zahlen)+')');

  // 2. Partytag: Übersicht und Startseite sagen dasselbe; nicht am Partytag bleibt alles wie bisher
  await Promise.all(themen.map(async th=>{
    const T=jl('app/themen/'+th+'/tour.json'), kn=(T.spiel&&T.spiel.geraet||'Spiegel')+' starten';
    const p=await geraet({['sj.plan.'+th]:PLAN(th), ['sj.party.'+th]:PARTY(th,0)});
    await p.goto(B); await p.waitForSelector('.handy .sn-held .h-los');
    ok((await p.innerText('.handy .sn-held .h-los'))===kn && /spiel\.html\?thema=/.test(await p.getAttribute('.handy .sn-held .h-los','href')) && /Noch offen/.test(await p.innerText('.handy .sn-held')), th+': Übersicht am Partytag: „'+kn+'“, Offenes steht dabei');
    await p.goto(W); await p.waitForSelector('[data-weiter]:not([hidden])', {state:'attached'}); ok(/Heute ist Partytag/.test(await p.innerText('[data-weiter]')), th+': Startseite: „Heute ist Partytag“');
    await p.context().close();
  }));
  { const p=await geraet({'sj.plan.piraten':PLAN('piraten'), 'sj.party.piraten':PARTY('piraten',5)}); await p.goto(B+'party.html?thema=piraten'); await p.waitForSelector('.held');
    ok(!await p.locator('#heute').count() && await p.locator('.station.dran').count()===1, 'Vor dem Partytag: keine Heute-Karte, „Als Nächstes“ wie bisher');
    await p.evaluate(()=>{ const x=JSON.parse(localStorage.getItem('sj.party.piraten')); x.datum=new Date().toLocaleDateString('sv'); x.material='papier'; localStorage.setItem('sj.party.piraten', JSON.stringify(x)); });
    await p.reload(); await p.waitForSelector('#heute'); ok(/Tour starten/.test(await p.innerText('#heute-start')) && /vorlesen\.html/.test(await p.getAttribute('#heute-start','href')), 'Partytag „Auf Papier“: „Tour starten“ öffnet das Vorlesen statt das Gerät');
    await p.evaluate(()=>{ localStorage.removeItem('sj.plan.piraten'); }); await p.reload(); await p.waitForSelector('#heute'); ok((await p.innerText('#heute-start'))==='Weiter: Route planen, dann Tour starten' && /planer\.html\?thema=piraten$/.test(await p.getAttribute('#heute-start','href')), 'Partytag draußen ohne Route: Heute-Karte, der Knopf führt erst zur Route (UNICORN-454)');
    await p.context().close(); }

  // 3. Tablet-Link: zuerst „Startklar“, ohne Anmeldung; ist alles geprüft oder läuft die Tour, gleich ins Spiel
  const K='AbCdEfGhIjKlMnOpQrStUvWx', inhalt=th=>({rolle:'spiel', daten:Object.assign(PLAN(th), {party:PARTY(th,0)})});
  await Promise.all(themen.map(async (th, nr)=>{ const k=K+nr; links[k]=inhalt(th);
    const p=await geraet(); await p.goto(B+'spiel.html?thema='+th+'&k='+k); await p.waitForURL('**/bereit.html**', {timeout:10000}).catch(()=>{});
    ok(/bereit\.html\?thema=/.test(p.url()) && !/[?&]k=/.test(p.url()), th+': Tablet-Link öffnet „Startklar“');
    await p.waitForFunction(()=>document.querySelectorAll('.check').length>3);
    ok(await p.evaluate(()=>{ const r=document.getElementById('los').getBoundingClientRect(); return r.top>0 && r.bottom<=innerHeight && document.getElementById('zurueck').hidden; }), th+': „starten“ ist in „Startklar“ ohne Scrollen zu sehen');
    await p.click('#los'); await p.waitForFunction(()=>window.__zs && !document.getElementById('btn-main').hidden); await p.evaluate(()=>document.getElementById('btn-main').click()); await p.waitForTimeout(500);
    ok(await p.evaluate(()=>__zs.state().phase!=='start' && !document.querySelector('dialog[open]')), th+': Tablet startet ohne Anmeldung');
    await p.goto(B+'spiel.html?thema='+th+'&k='+k); await p.waitForURL(u=>!/[?&]k=/.test(u.search), {timeout:10000}); ok(/spiel\.html/.test(p.url()), th+': Läuft die Tour, führt derselbe Link gleich zurück ins Spiel');
    ok(p.fehler.length===0, th+': Tablet ohne JS-Fehler '+p.fehler.join(' | ')); await p.context().close(); }));

  // 4. „Anmelden“ auf der Startseite: Fenster gleich offen
  { const p=await geraet(); await p.goto(W); await p.click('#kopf-konto'); await p.waitForSelector('dialog.konto-dlg[open] #kd-mail', {timeout:10000}).catch(()=>{});
    ok(await p.locator('dialog.konto-dlg[open] #kd-mail').count()===1 && /^Anmelden/.test(await p.innerText('dialog.konto-dlg[open]')) && !/anmelden/.test(p.url()), 'Startseite: „Anmelden“ öffnet das Fenster mit einem Tipp'); await p.context().close(); }
  await b.close(); console.log(fehler?fehler+' Fehler':'Alles grün'); process.exit(fehler?1:0);
})();
