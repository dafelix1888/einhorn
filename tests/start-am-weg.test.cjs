// UNICORN-504: Die Route beginnt auf der Straße vor der Haustür, auch mitten zwischen zwei Ecken. Früher hing der Start am nächsten
// Kartenpunkt: Eine gerade Straße hat nur an den Ecken Punkte, also gewann der Gartenweg der Nachbarn, und die Linie lief quer über Grundstücke.
// Erst der Planer-Kern (ohne Browser), dann der Planer mit einer gespeicherten Route von früher. Alle Koordinaten und Namen sind erfunden.
const { chromium } = require('playwright');
const path=require('path');
const K=require(path.join(__dirname,'..','app','planer-kern.js'));
const TOUR=require(path.join(__dirname,'..','app','themen','einhorn','tour.json'));
const B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
const KARTE='https://schnitzeljagd-karte.schatzsuche-app.workers.dev';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

// ---------- Nachgebaute Gegend: Meter ab der Ecke Mittelgasse/Oberweg, x nach Osten, y nach Norden ----------
const L0=53.55, G0=9.95, MY=Math.PI/180*6371000, MX=MY*Math.cos(L0*Math.PI/180);
const G=(x,y)=>({lat:L0+y/MY, lng:G0+x/MX}), XY=p=>{ const a=Array.isArray(p)?p:[p.lat,p.lng]; return [(a[1]-G0)*MX, (a[0]-L0)*MY]; };
function gegend(){
  const el=[], ids={}; let id=1, n=100;
  const weg=(tags, punkte)=>el.push({type:'way', id:id++, tags, nodes:punkte.map(p=>ids[p]=ids[p]||n++), geometry:punkte.map(p=>{ const g=G(...p); return {lat:g.lat, lon:g.lng}; })});
  const dicht=punkte=>punkte.flatMap((p,i)=>{ if(!i) return [p]; const v=punkte[i-1], n=Math.max(1, Math.round(Math.hypot(p[0]-v[0], p[1]-v[1])/50)); return Array.from({length:n}, (_,k)=>[Math.round(v[0]+(p[0]-v[0])*(k+1)/n), Math.round(v[1]+(p[1]-v[1])*(k+1)/n)]); });
  const str=(name, punkte)=>weg({highway:'residential', name}, dicht(punkte)), pfad=punkte=>weg({highway:'footway'}, punkte);
  weg({highway:'residential', name:'Mittelgasse'}, [[0,0],[0,-300]]);     // gerade: Punkte nur an den Ecken, die anderen Straßen haben alle 50 m einen
  str('Oberweg', [[-150,0],[-32,0],[0,0],[60,0],[200,0]]);
  str('Unterweg', [[-150,-300],[-32,-300],[0,-300],[200,-300]]);
  str('Langer Weg', [[-150,-900],[-150,-300],[-150,0],[-150,300],[-150,600]]);
  str('Ostring', [[200,-300],[200,0],[200,300]]); str('Nordweg', [[-150,300],[-60,300],[40,300],[120,300],[200,300]]);
  pfad([[60,0],[48,-30]]); pfad([[48,-30],[44,-30]]);                     // Gartenweg der Nachbarn, in zwei Stücken
  pfad([[-32,0],[-32,-300]]);                                             // Fußweg hinter den Häusern, geht durch
  const bank=(x,y)=>{ const g=G(x,y); el.push({type:'node', id:9000+n++, lat:g.lat, lon:g.lng, tags:{amenity:'bench'}}); };
  bank(-146,-420); bank(-146,175); bank(204,125); bank(100,-304);
  return {version:0.6, elements:el};
}
const OSM=gegend(), HAUS=G(-4,-110), text=p=>XY(p).map(Math.round).join(' / ');
const plane=(start, opt)=>K.planen(OSM, Object.assign({start, stationen:TOUR.stationen, hoehen:null, richtung:'egal', distanz:500, rundkurs:false}, opt));
const nah=(p, x, y, m)=>{ const q=XY(p); return Math.hypot(q[0]-x, q[1]-y)<=(m||2); };
const abstandRoute=(route, p)=>{ const [px,py]=XY(p); let d=Infinity; for(let i=1;i<route.length;i++){ const [ax,ay]=XY(route[i-1]), [bx,by]=XY(route[i]), l=(bx-ax)**2+(by-ay)**2, t=l?Math.max(0,Math.min(1,((px-ax)*(bx-ax)+(py-ay)*(by-ay))/l)):0; d=Math.min(d, Math.hypot(ax+t*(bx-ax)-px, ay+t*(by-ay)-py)); } return d; };
const groesse=n=>JSON.stringify([Object.keys(n.knoten).length, Object.keys(n.nachbarn).map(k=>n.nachbarn[k].map(e=>e.n+':'+e.d.toFixed(3)).join()).join('|')]);

(async()=>{
  // ---------- 1. Haus mitten an der Mittelgasse ----------
  const erste=await plane(HAUS); let falsch=[];
  for(const rundkurs of [false,true]) for(let v=0; v<erste.varianten; v++){
    const r=await plane(HAUS, {rundkurs, distanz:rundkurs?1000:500, versuch:v}).catch(()=>null); if(!r) continue;
    if(!nah(r.route[0],0,-110)) falsch.push(text(r.route[0]));
    if(r.route.some(p=>nah(p,44,-30,3) || nah(p,48,-30,3))) falsch.push('Gartenweg');
    if(r.heimRoute && !nah(r.heimRoute[r.heimRoute.length-1],0,-110)) falsch.push('Heimweg endet '+text(r.heimRoute[r.heimRoute.length-1]));
  }
  ok(!falsch.length, 'Haus mitten an der Straße: Route beginnt und endet davor, nie am Gartenweg der Nachbarn'+(falsch.length?' ('+[...new Set(falsch)].join('; ')+')':''));
  ok(erste.stationen[0].name==='Haustür' && nah(erste.stationen[0],-4,-110,1), 'Station 1 bleibt an der Haustür');

  // ---------- 2. Welcher Weg gehört zum Haus? ----------
  const hinten=G(-20,-200), garten=G(40,-28);
  let r=await plane(hinten, {adresse:'Mittelgasse 7, 12345 Musterstadt'});
  ok(nah(r.route[0],0,-200), 'Adresse „Mittelgasse 7“: Start auf der Mittelgasse, nicht auf dem näheren Fußweg hinter dem Haus ('+text(r.route[0])+')');
  r=await plane(hinten, {adresse:'Mein Standort'});
  ok(nah(r.route[0],-32,-200), 'Nur Standort, keine Adresse: der nächste Weg ('+text(r.route[0])+')');
  r=await plane(garten);
  ok(nah(r.route[0],40,0), 'Standort direkt neben einem Gartenweg: Start auf der Straße davor ('+text(r.route[0])+')');

  // ---------- 3. Das Ziel sitzt am Weg neben der Bank, nicht an der nächsten Ecke ----------
  const ziele=[]; for(let v=0; v<erste.varianten; v++) ziele.push(await plane(HAUS, {versuch:v}));
  const mitBank=ziele.filter(x=>x.stationen[6].hinweis==='Bank'), weit=mitBank.filter(x=>K.meter(x.stationen[6], {lat:x.route[x.route.length-1][0], lng:x.route[x.route.length-1][1]})>6);
  ok(mitBank.length>0 && !weit.length, 'Ziel ist eine Bank: Die Route geht bis zur Bank ('+mitBank.length+' geprüft'+(weit.length?', '+weit.length+' enden vorher':'')+')');

  // ---------- 4. Stationen von Hand verschieben ----------
  const netz=K.netzBauen(OSM), vorher=groesse(netz), tuer=Object.assign({haustuer:true}, HAUS);
  let d=K.routeDurch(netz, [tuer, G(3,-60), G(-3,-20), G(100,4)]);
  ok(d && nah(d.knoten[1],0,-60) && nah(d.knoten[2],0,-20) && nah(d.knoten[3],100,0), 'Station verschoben: sitzt auf der Straße, wo sie losgelassen wurde');
  ok(d && Math.abs(d.strecke-210)<=2 && d.nach.map(x=>Math.round(x/10)).join()==='0,5,9,21', 'Mehrere Stationen auf einem Straßenstück: Strecke stimmt ('+(d&&d.strecke)+' m, '+(d&&d.nach.join(', '))+')');
  const heim=K.rueckweg(netz, d.ids, false), runde=K.rueckweg(netz, d.ids, true);
  ok(heim.gleich>.99 && Math.abs(heim.laenge-210)<=2, 'Heimweg auf demselben Weg zählt als derselbe Weg ('+Math.round(heim.gleich*100)+' %)');
  ok(runde.laenge===heim.laenge, 'Rundkurs: 210 m direkt heim statt 654 m im Kreis (UNICORN-518, '+runde.laenge+' m)');
  d=K.routeDurch(netz, [tuer, G(100,3), G(203,-150)]); const ring=K.rueckweg(netz, d.ids, true);
  ok(ring.gleich<.01 && Math.abs(ring.laenge-540)<=2, 'Rundkurs meidet den Hinweg auch auf geteilten Straßenstücken, wenn es sich lohnt ('+ring.laenge+' m, '+Math.round(ring.gleich*100)+' %)');
  for(let i=0;i<60;i++) d=K.routeDurch(netz, [tuer, G(2,-100+i), G(150-i,3)]);
  ok(Object.keys(netz.knoten).length<=JSON.parse(vorher)[0]+3, 'Langes Ziehen macht das Wegenetz nicht größer');
  K.routeDurch(netz, [G(0,0), G(200,0)]);
  ok(groesse(netz)===vorher, 'Danach ist das Wegenetz wieder wie geladen');
  ok(nah(K.routeDurch(netz, [G(-3,-4), G(199,1)]).knoten[0],0,0,.5), 'Neben der Ecke losgelassen: Station sitzt auf der Ecke');

  // Mehrere Bänke an einem langen Straßenstück ohne Punkte. Start gleich weit von beiden Enden: Die mittlere Bank kommt zuletzt dran, zwischen zwei Teilungen
  const lang={version:0.6, elements:OSM.elements.concat([[-5,-70],[5,-150],[-5,-230]].map(([x,y],i)=>{ const g=G(x,y); return {type:'node', id:9900+i, lat:g.lat, lon:g.lng, tags:{amenity:'bench'}}; }))};
  const daneben=[]; let bisBank=0;
  for(const distanz of [250,350,450]) for(let v=0, n=1; v<n; v++){ const x=await K.planen(lang, {start:G(-150,-150), stationen:TOUR.stationen, hoehen:null, richtung:'O', distanz, versuch:v}).catch(()=>null); if(!x) break; n=x.varianten;
    const z=x.stationen[6], e=x.route[x.route.length-1]; if(z.hinweis!=='Bank' || Math.abs(XY(z)[0])>6) continue; bisBank++; if(K.meter(z, {lat:e[0], lng:e[1]})>6) daneben.push(text(z)+' endet '+text(e)); }
  ok(bisBank>=3 && !daneben.length, 'Drei Bänke an einem geraden Straßenstück: Jede Route endet an ihrer Bank ('+bisBank+' geprüft'+(daneben.length ? ', '+daneben.join('; ') : '')+')');

  // ---------- 5. Viele Häuser: Die Route beginnt immer am nächsten Weg oder der nächsten Straße ----------
  const wege=OSM.elements.filter(e=>e.nodes).map(e=>e.geometry.map(g=>[g.lat,g.lon])); let schlecht=0, zahl=0;
  for(let i=0;i<300;i++){ const p=G((i*73)%340-145, -((i*41)%295)), q=K.routeDurch(netz, [p, G(200,300)]); zahl++;
    if(!q || Math.abs(K.meter(p, q.knoten[0])-Math.min(...wege.map(w=>abstandRoute(w, p))))>5) schlecht++; }
  ok(!schlecht, zahl+' Punkte: immer die nächste Stelle auf einem Weg'+(schlecht?' ('+schlecht+' daneben)':''));

  // ---------- 6. Im Planer: Eine Route von früher (Anfang am Gartenweg) wird beim Öffnen gerichtet ----------
  const b=await chromium.launch(), errs=[], c=await b.newContext({viewport:{width:393,height:852}});
  await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
  await c.addInitScript(()=>{ window.KONTO_TEST={url:'', key:''}; window.marketer={track:()=>{}}; });
  const json=(r,o)=>r.fulfill({status:200, contentType:'application/json', body:JSON.stringify(o), headers:{'Access-Control-Allow-Origin':'*'}});
  await c.route(KARTE+'/**', r=>{ const u=new URL(r.request().url()); if(u.pathname==='/overpass') return json(r,OSM);
    if(u.pathname==='/hoehe') return json(r,{elevation:u.searchParams.get('latitude').split(',').map(()=>10)}); return json(r,{features:[]}); });
  const gut=await plane(HAUS, {adresse:'Mittelgasse 5, 12345 Musterstadt'}), paar=(x,y)=>{ const g=G(x,y); return [+g.lat.toFixed(6), +g.lng.toFixed(6)]; };
  const ecke=gut.route.findIndex(p=>nah(p,0,0)), alt={format:1, thema:'einhorn', adresse:'Mittelgasse 5, 12345 Musterstadt', start:HAUS, richtung:'egal', distanz:500, rundkurs:false, stand:'2026-12-01T10:00:00.000Z', gedruckt:1,
    stationen:gut.stationen, strecke:gut.strecke, heimweg:gut.heimweg, route:[paar(44,-30),paar(48,-30),paar(60,0)].concat(ecke>0?gut.route.slice(ecke):gut.route.slice(1))};
  const oeffnen=async plan=>{ const vor=await c.newPage(); await vor.goto(B+'impressum.html'); await vor.evaluate(x=>localStorage.setItem('sj.plan.einhorn', JSON.stringify(x)), plan); await vor.close();
    const p=await c.newPage(), wege=p.waitForResponse(/\/overpass$/); p.on('pageerror',e=>errs.push(e.message)); await p.goto(B+'planer.html?thema=einhorn'); await wege; await p.waitForTimeout(600);
    const x=await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.plan.einhorn'))); if(process.env.BILD) await p.screenshot({path:process.env.BILD}); await p.close(); return x; };
  const neu=await oeffnen(alt);
  ok(nah(neu.route[0],0,-110) && !neu.route.some(p=>nah(p,44,-30,3)), 'Planer geöffnet: Die Route beginnt jetzt vor der Haustür ('+text(neu.route[0])+')');
  ok(JSON.stringify(neu.stationen.map(s=>[s.lat,s.lng,s.name]))===JSON.stringify(alt.stationen.map(s=>[s.lat,s.lng,s.name])), 'Die Stationen bleiben, wo sie waren');
  const heil=Object.assign({}, neu, {stand:'2026-12-02T10:00:00.000Z', gedruckt:1}), wieder=await oeffnen(heil);
  ok(wieder.stand===heil.stand && wieder.gedruckt===1, 'Eine Route, die stimmt, bleibt beim Öffnen unverändert');
  const gespielt=Object.assign({}, alt, {geschafft:'2026-12-05T15:00:00.000Z'});
  ok(JSON.stringify(await oeffnen(gespielt))===JSON.stringify(gespielt), 'Eine schon gespielte Tour bleibt, wie sie war');
  ok(!errs.length, 'keine Seitenfehler '+errs.join(' | '));
  await b.close();
  console.log(fehler?('\n'+fehler+' FEHLER'):'\nALLES OK'); process.exit(fehler?1:0);
})();
