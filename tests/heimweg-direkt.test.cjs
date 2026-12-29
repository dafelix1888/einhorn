// UNICORN-518 (Felix, 29.12.2026): Der Planer denkt pragmatisch. Eine Station neben dem Haus, und der Heimweg lief trotzdem einmal um das ganze Viertel.
// Zwei Ursachen: 1. Einfahrten (service=driveway) fehlten im Wegenetz, auch das kurze Stück zwischen Straßenende und Fußweg. Die Straße galt als Sackgasse.
//                   Dasselbe, wo ein Weg 2 bis 4 m neben dem nächsten endet.
//                2. Beim Rundkurs kostete jeder doppelt gelaufene Meter das Sechsfache, ohne Grenze für den Umweg.
// Erst der Planer-Kern (ohne Browser), dann der Planer mit einer gespeicherten Route von früher. Alle Koordinaten und Namen sind erfunden.
const { chromium } = require('playwright');
const path=require('path');
const K=require(path.join(__dirname,'..','app','planer-kern.js'));
const TOUR=require(path.join(__dirname,'..','app','themen','einhorn','tour.json'));
const B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

// ---------- Nachgebaute Gegend: Meter, x nach Osten, y nach Norden. Drei Sackgassen nach Süden, unten der Wiesenweg ----------
const L0=53.55, G0=9.95, MY=Math.PI/180*6371000, MX=MY*Math.cos(L0*Math.PI/180);
const G=(x,y)=>({lat:L0+y/MY, lng:G0+x/MX}), XY=p=>{ const a=Array.isArray(p)?p:[p.lat,p.lng]; return [(a[1]-G0)*MX, (a[0]-L0)*MY]; };
// Der Kartendienst liefert nur, was die Abfrage des Planers verlangt: ihre Ausschlüsse (["service"!~"…"]) gelten auch hier
const AUS=[...K.overpassAbfrage(L0, G0, 500).split('->.w')[0].matchAll(/\["(\w+)"!~"([^"]+)"\]/g)].map(m=>[m[1], new RegExp(m[2])]);
function gegend(mehr){
  const el=[], ids={}; let id=1, n=100;
  const weg=(tags, punkte)=>el.push({type:'way', id:id++, tags, nodes:punkte.map(p=>ids[p]=ids[p]||n++), geometry:punkte.map(p=>{ const g=G(...p); return {lat:g.lat, lon:g.lng}; })});
  const str=(name, punkte)=>weg({highway:'residential', name}, punkte);
  str('Oberweg', [[-250,300],[0,300],[150,300],[300,300],[450,300]]);
  str('Westgasse', [[0,300],[0,200],[0,100],[0,0]]); str('Mittelgasse', [[150,300],[150,200],[150,100],[150,0]]); str('Ostgasse', [[300,300],[300,200],[300,100],[300,0]]);
  weg({highway:'cycleway', name:'Wiesenweg'}, [[300,-15],[225,-15],[150,-15],[75,-15],[5,-15],[0,-20],[20,-150],[-100,-150],[-250,-100],[-250,300]]);
  weg({highway:'footway'}, [[150,0],[150,-15]]); weg({highway:'footway'}, [[300,0],[300,-15]]);
  (mehr||[]).forEach(([tags, punkte])=>weg(tags, punkte));
  const bank=(x,y)=>{ const g=G(x,y); el.push({type:'node', id:9000+n++, lat:g.lat, lon:g.lng, tags:{amenity:'bench'}}); };
  bank(304,40); bank(225,-19); bank(153,60); bank(446,296);
  return {version:0.6, elements:el.filter(e=>!e.tags.highway || AUS.every(([k,re])=>!re.test(e.tags[k]||'')))};
}
const EINFAHRT=[{highway:'service', service:'driveway', name:'Wiesenweg'}, [[0,0],[0,-20]]];        // das kurze Stück am Ende der Westgasse
const HAUS=Object.assign({haustuer:true}, G(-4,150)), netzMit=mehr=>K.netzBauen(gegend(mehr));
const legen=(netz, ...p)=>{ const r=K.routeDurch(netz, [HAUS].concat(p.map(x=>G(...x)))); if(r){ r.teile=r.nach.slice(1).map((x,i)=>x-r.nach[i]); r.heim=K.rueckweg(netz, r.ids, true); } return r; };
const hat=(netz, x, y)=>Object.keys(netz.nachbarn).some(k=>{ const q=XY(netz.knoten[k]); return Math.hypot(q[0]-x, q[1]-y)<1; });

(async()=>{
  // ---------- 1. Die drei gemeldeten Fälle ----------
  let netz=netzMit([EINFAHRT]);
  let r=legen(netz, [80,300], [300,150], [295,-15], [20,-15]);
  ok(r.heim.laenge<200 && r.heim.gleich===0, 'Letzte Station auf dem Wiesenweg neben dem Haus: direkt die Westgasse hoch ('+r.heim.laenge+' m, vorher 1.232 m)');
  r=legen(netz, [80,300], [300,150], [295,-15], [3,2]);
  ok(r.teile[3]<330 && r.heim.laenge<=151, 'Letzte Station am Ende der Westgasse: von Station davor über den Wiesenweg ('+r.teile[3]+' m, vorher 910 m), heim '+r.heim.laenge+' m');
  r=legen(netz, [80,300], [300,150], [295,-15], [150,60]);
  ok(r.heim.laenge<400 && r.heim.gleich<.25, 'Letzte Station in der Mittelgasse: unten herum heim ('+r.heim.laenge+' m, vorher 540 m)');

  // ---------- 2. Welche Einfahrt zählt? ----------
  const weg=(tags, erwartet, text)=>{ const n=netzMit([[Object.assign({highway:'service'}, tags), EINFAHRT[1]]]), l=legen(n, [150,-15], [20,-15]).heim.laenge; ok(erwartet ? l<250 : l>250, text+' (Heimweg '+l+' m)'); };
  weg({service:'driveway'}, true, 'Kurze Einfahrt ohne Namen als Verbindung: wird genommen');
  weg({service:'driveway', access:'private'}, false, 'Private Einfahrt: nie');
  weg({service:'driveway', foot:'no'}, false, 'Für Fußgänger verboten: nie');
  weg({access:'no', foot:'yes'}, true, 'Gesperrt für Autos, erlaubt zu Fuß (Poller): wird genommen');
  weg({access:'private', foot:'designated'}, true, 'Privat, aber mit Fußweg-Schild: wird genommen');
  weg({service:'parking_aisle'}, true, 'Durch die Parkgasse: wird genommen');
  netz=netzMit([EINFAHRT, [{highway:'service', service:'driveway'}, [[0,100],[-20,100],[-30,95]]], [{highway:'service', service:'driveway'}, [[0,-20],[-10,-40],[-10,-60]]]]);
  ok(!hat(netz,-20,100) && !hat(netz,-30,95) && !hat(netz,-10,-60) && hat(netz,0,-20) && hat(netz,0,100), 'Einfahrt, die an einem Haus endet, ist kein Weg; die durchgehende bleibt');
  ok(netz.wegeAnKnoten[Object.keys(netz.nachbarn).find(k=>{ const q=XY(netz.knoten[k]); return Math.hypot(q[0],q[1]-100)<1; })].every(w=>!w.einfahrt), 'An der Straße bleibt keine Spur von ihr (keine Kreuzung, kein Übergang)');
  netz=netzMit([[{highway:'service', service:'driveway'}, [[0,200],[75,205],[150,200]]]]);   // Hof zwischen zwei Straßen: 150 m statt 350 m
  r=legen(netz, [75,300], [150,250]); ok(r.heim.laenge<=360 && !r.route.some(p=>{ const q=XY(p); return Math.hypot(q[0]-75,q[1]-205)<2; }), 'Hof zwischen zwei Straßen: Für eine kleine Ersparnis läuft niemand über fremde Höfe');
  let imHof=0, geplant=0; const hof=gegend([EINFAHRT, [{highway:'service', service:'driveway'}, [[150,100],[180,100],[210,100],[240,100],[270,100],[300,100]]]]);
  for(const rundkurs of [false,true]) for(const distanz of [500,700,900,1200]) for(let v=0, n=1; v<n; v++){ const x=await K.planen(hof, {start:G(-4,150), stationen:TOUR.stationen, hoehen:null, richtung:'egal', distanz, rundkurs, versuch:v}).catch(()=>null); if(!x) break; n=x.varianten; geplant++;
    if(x.stationen.slice(1,6).some(s=>{ const q=XY(s); return Math.abs(q[1]-100)<3 && q[0]>155 && q[0]<295; })) imHof++; }
  ok(geplant>5 && !imHof, 'Geplante Stationen liegen nie in einer fremden Einfahrt ('+geplant+' Routen)');

  // ---------- 3. Rundkurs: anderer Weg zurück, wenn er sich lohnt, nie um jeden Preis ----------
  netz=netzMit([EINFAHRT]);
  r=legen(netz, [80,300], [300,250], [300,20]);
  ok(r.heim.gleich<.1 && r.heim.laenge<560, 'Lohnt sich: Rundkurs führt auf eigenem Weg heim ('+r.heim.laenge+' m, '+Math.round(r.heim.gleich*100)+' % wie hin)');
  r=legen(netz, [0,280], [60,300]);
  ok(r.heim.gleich>.99 && r.heim.laenge<=211, 'Lohnt sich nicht: denselben Weg zurück statt einmal ums Viertel ('+r.heim.laenge+' m)');
  let zahl=0, schlimm=0, umwege=0; const enden=[];
  for(let y=0;y<=290;y+=29) enden.push([0,y],[150,y],[300,y]); for(let x=5;x<=300;x+=20) enden.push([x,-15],[x,300]); enden.push([-250,100],[-100,-150],[20,-150],[-250,300]);
  for(const mitte of [[[80,300]], [[80,300],[300,150]], [[150,150],[225,-15]], [[-150,300],[-250,0]]]) for(const e of enden){
    const x=legen(netz, ...mitte, e); if(!x) continue; zahl++;
    const kurz=K.rueckweg(netz, x.ids, false).laenge, luft=K.routeDurch(netz, [G(...e), HAUS]).strecke;
    if(x.heim.laenge>kurz*1.5+51) schlimm++; if(Math.abs(kurz-luft)>8) umwege++;
  }
  ok(zahl>150 && !schlimm, zahl+' letzte Stationen: Der Heimweg ist höchstens um die Hälfte (plus 50 m) länger als der kürzeste'+(schlimm?' ('+schlimm+' zu lang)':''));
  ok(!umwege, '„Hin und zurück“: immer der kürzeste Weg heim');

  // ---------- 4. Weg um einen Sportplatz ohne Anschluss: Station landet auf einem Weg, der erreichbar ist ----------
  netz=netzMit([EINFAHRT, [{highway:'footway'}, [[180,-60],[240,-60],[240,-30],[180,-30],[180,-60]]]]);
  r=legen(netz, [80,300], [210,-32]);
  ok(r && Math.abs(XY(r.knoten[2])[1]+15)<1 && r.heim, 'Station neben einem Weg ohne Anschluss: sitzt auf dem nächsten erreichbaren Weg, die Strecke bleibt gerechnet');
  ok(!hat(netz,180,-60) && hat(netz,450,300), 'Insel fällt weg, die Gegend bleibt ganz');
  const klein=K.netzBauen({elements:gegend().elements.filter(e=>e.type==='way').slice(1,2)}); ok(Object.keys(klein.nachbarn).length===4, 'Nur ein kurzer Weg in der Nähe: Der bleibt, auch wenn er kurz ist');
  ok(Object.keys(K.netzBauen({elements:[]}).nachbarn).length===0, 'Leere Karte: kein Absturz');

  // ---------- 5. Kleine Lücken: Der Weg endet neben dem nächsten, in der Karte ohne gemeinsamen Punkt ----------
  const steg=y=>[[{highway:'path', name:'Stichweg'}, [[0,0],[0,y]]]];   // das nächste Stück Wiesenweg liegt bei (0,-20)
  const heim=mehr=>legen(netzMit(mehr), [150,-15], [20,-15]).heim.laenge;
  ok(heim(steg(-16.5))<250, 'Weg endet 2,5 m neben dem nächsten: ein Schritt, kein Umweg um den Block ('+heim(steg(-16.5))+' m)');
  ok(heim(steg(-10))>250, 'Mehr als 4 m daneben: bleibt eine Lücke, der Planer erfindet keine Wege');
  const quer=t=>steg(-16.5).concat([[t, [[-20,-20],[-1,-17.5],[1,-17.5],[20,-10]]]]);
  for(const [t,wort] of [[{barrier:'fence'},'Zaun'],[{barrier:'hedge'},'Hecke'],[{barrier:'retaining_wall'},'Stützmauer'],[{waterway:'stream'},'Bach']]) ok(heim(quer(t))>250, wort+' dazwischen: bleibt zu');
  ok(heim([[{highway:'path', name:'Stichweg', bridge:'yes', layer:'1'}, [[0,0],[0,-16.5]]]])>250, 'Brücke über dem Weg: bleibt zu');
  ok(heim([[{highway:'footway'}, [[0,0],[0,-16.5]]]])>250 && heim([[{highway:'service', service:'driveway'}, [[0,0],[0,-16.5]]]])>250, 'Hauszugang und Einfahrt, die daneben enden: bleiben zu, das ist ein Garten');
  const rand=radius=>{ const n=K.netzBauen(gegend(steg(-16.5)), Object.assign({radius}, G(-4,150))), x=K.routeDurch(n, [HAUS, G(150,-15), G(20,-15)]); return K.rueckweg(n, x.ids, true).laenge; };
  ok(rand(300)<250 && rand(160)>250, 'Am Rand des geladenen Ausschnitts fehlen Zäune und Mauern: Dort bleibt die Lücke');
  const ohneZaun=K.netzBauen(Object.assign(gegend(steg(-16.5)), {generator:'Schatzweg aus OpenFreeMap'})); ok(K.rueckweg(ohneZaun, K.routeDurch(ohneZaun, [HAUS, G(150,-15), G(20,-15)]).ids, true).laenge>250 && /generator: 'Schatzweg aus OpenFreeMap'/.test(require('fs').readFileSync(path.join(__dirname,'..','worker','karte.js'),'utf8')), 'Ersatzkarte ohne Zäune und Mauern: Dort bleibt die Lücke auch');
  netz=netzMit(quer({barrier:'retaining_wall'})); ok(!netz.zaeune.length && netzMit(quer({barrier:'fence'})).zaeune.length===1, 'Stützmauer und Bach sperren nur, sie sind kein „Zaun“ für eine Station');

  // ---------- 6. Die Abfrage bringt Einfahrten mit ----------
  const frage=K.overpassAbfrage(53.55, 9.95, 500);
  ok(frage.length<4000 && !/driveway/.test(frage) && !/\["access"/.test(frage) && /\["foot"!~"\^\(no\|private\)\$"\]/.test(frage), 'Kartenabfrage: Einfahrten kommen mit, der Planer entscheidet');

  // ---------- 7. Im Planer: Eine Route von früher mit Umweg wird beim Öffnen gerichtet ----------
  const b=await chromium.launch(), errs=[], c=await b.newContext({viewport:{width:393,height:852}});
  const OSM=gegend([EINFAHRT]), stillt={url:'', key:''};
  await c.route(/^https?:\/\/(?!localhost)/, r=>{ const u=new URL(r.request().url()), json=o=>r.fulfill({status:200, contentType:'application/json', body:JSON.stringify(o), headers:{'Access-Control-Allow-Origin':'*'}});
    if(/overpass|interpreter/.test(u.pathname)) return json(OSM); if(u.pathname==='/hoehe') return json({elevation:u.searchParams.get('latitude').split(',').map(()=>10)}); return r.abort(); });
  await c.addInitScript(k=>{ window.KONTO_TEST=k; window.marketer={track:()=>{}}; }, stillt);
  const alt=K.netzBauen(gegend()), orte=[[-4,150],[0,280],[80,300],[220,300],[300,200],[295,-15],[20,-15]], punkte=orte.map((o,i)=>i ? G(...o) : HAUS);
  const vorher=K.routeDurch(alt, punkte), umweg=[[20,-15],[5,-15],[0,-20],[20,-150],[-100,-150],[-250,-100],[-250,300],[0,300],[0,150]].map(o=>{ const g=G(...o); return [g.lat, g.lng]; });
  const plan={format:1, thema:'einhorn', adresse:'Westgasse 5, 12345 Musterstadt', start:G(-4,150), richtung:'O', distanz:1000, rundkurs:true, stand:'2026-12-01T10:00:00.000Z', gedruckt:1,
    stationen:orte.map((o,i)=>Object.assign({name:'Ort '+(i+1), nachMeter:vorher.nach[i], gefunden:true}, G(...o))), strecke:vorher.strecke, route:vorher.route, heimweg:1232, heimRoute:umweg, heimGleich:12};
  const oeffnen=async (x, neu)=>{ const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); await p.goto(B+'impressum.html'); await p.evaluate(x=>localStorage.setItem('sj.plan.einhorn', JSON.stringify(x)), x);
    const wege=p.waitForResponse(/\/overpass$/); await p.goto(B+'planer.html?thema=einhorn'); await wege; if(neu) await p.waitForFunction(v=>JSON.parse(localStorage.getItem('sj.plan.einhorn')).stand!==v, x.stand, {timeout:15000}).catch(()=>{}); else await p.waitForTimeout(600);
    const l=await p.evaluate(()=>({plan:JSON.parse(localStorage.getItem('sj.plan.einhorn')), heim:document.querySelector('#k-heim').textContent})); await p.close(); return l; };
  let n=await oeffnen(plan, true);
  ok(n.plan.heimweg<200 && n.plan.heimRoute.length<umweg.length && /^1\d\d m$/.test(n.heim), 'Planer geöffnet: Der Heimweg geht jetzt direkt ('+n.heim+' statt 1,2 km)');
  ok(JSON.stringify(n.plan.stationen.map(s=>[s.lat,s.lng,s.name]))===JSON.stringify(plan.stationen.map(s=>[s.lat,s.lng,s.name])), 'Die Stationen bleiben, wo sie waren');
  const heil=Object.assign({}, n.plan, {stand:'2026-12-02T10:00:00.000Z', gedruckt:1}); n=await oeffnen(heil);
  ok(n.plan.stand===heil.stand && n.plan.gedruckt===1, 'Noch einmal geöffnet: bleibt unverändert, niemand druckt zweimal');
  const knapp=Object.assign({}, heil, {heimweg:heil.heimweg+60}); n=await oeffnen(knapp);
  ok(n.plan.stand===knapp.stand, 'Nur 60 m Umweg: bleibt, dafür druckt niemand neu');
  const gespielt=Object.assign({}, plan, {geschafft:'2026-12-05T15:00:00.000Z'}); n=await oeffnen(gespielt);
  ok(JSON.stringify(n.plan)===JSON.stringify(gespielt), 'Eine schon gespielte Tour bleibt, wie sie war');
  ok(!errs.length, 'keine Seitenfehler '+errs.join(' | '));
  await b.close();
  console.log(fehler?('\n'+fehler+' FEHLER'):'\nALLES OK'); process.exit(fehler?1:0);
})();
