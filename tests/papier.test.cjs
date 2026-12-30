// Schatzsuche auf Papier (UNICORN-349): die Einhorn-Schatzsuche ohne Tablet, alles zum Ausdrucken.
// Ohne Browser: jede Station hat eine Papier-Fassung, alle Verweise auf tour.json gehen auf, auf Papier steht kein
// Tablet-Wort und kein gekauftes Ding, Bilder und Lösungen sind dieselben wie im Spiel, jeder Bogen kommt genau einmal vor,
// die Schatzkarte passt aufs Blatt. Schatzkarte in A3 mit der echten Umgebung: tests/schatzkarte.test.cjs (UNICORN-434).
// Mit Browser (Handy und Tablet quer): 21 bis 27 Blätter, nichts läuft über, Schrift beim Vorlesen mindestens 12 pt,
// „Drucken“ je Teil, Wahl draußen/drinnen und Farbe/Schwarz-Weiß, Regeln C4 und C7, alles auf A4 hochkant im PDF,
// Größen für einen Druckpartner (A3, A5, A6) mit ?format=partner.
// Orte und Namen (UNICORN-547): Karte, Blätter und Vorlesen nennen den Ort aus der eigenen Route, jede Station heißt für Erwachsene überall gleich.
// Piraten (UNICORN-366): derselbe Druck-Baustein mit eigenen Teilen (Kartenfetzen, Blatt zum Zusammenlegen, Goldtaler).
// Ritter (UNICORN-367): sechs Zutaten zum Ausschneiden, Kessel-Blatt zum Auflegen, Goldtaler.
const fs=require('fs'), path=require('path');
const W=path.join(__dirname,'..'), APP=path.join(W,'app');
const PK=require('../app/papier-kern.js'), SK=require('../app/schatzkarte-kern.js'), SW=require('../app/schatzkarte-welten.js');
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const lies=n=>fs.readFileSync(path.join(APP,n),'utf8'), json=n=>JSON.parse(lies(n));
const tour=json('themen/einhorn/tour.json'), papier=json('themen/einhorn/papier.json');
const fenster={}; new Function('window', lies('themen/einhorn/bilder.js'))(fenster);
const BILDER=fenster.THEMA_BILDER;
const blaetter=(opt)=>PK.blaetter(tour, papier, Object.assign({bilder:BILDER}, opt));
const zaehlen=l=>l.reduce((z,b)=>(z[b.teil]=(z[b.teil]||0)+1, z), {});

// ---------- Blätter ----------
const N=tour.stationen.length;
for(const [name, opt] of [['draußen',{ort:'a'}], ['drinnen',{ort:'c'}], ['draußen, Schwarz-Weiß',{ort:'a', sw:true}]]){
  const z=zaehlen(blaetter(opt));
  ok(z.erwachsene===1 && z.schatzkarte===1 && z.stationen===N+1 && z.bildkarten===3 && z.boegen===2 && z.malblatt===2 && z.urkunden===10, name+': 27 Blätter (Erwachsene 1, Schatzkarte 1, Stationskarten '+(N+1)+', Bildkarten 3, Bögen 2, Fridolins Bau grau und bunt, Urkunden 10, je Kind ein Blatt A4)');
}
ok(PK.teile(papier).map(t=>t.id).join(',')==='erwachsene,schatzkarte,wege,stationen,bildkarten,boegen,malblatt,urkunden', 'Teile in der Reihenfolge des Drucks');
ok(papier.stationen.length===N && papier.stationen.every(s=>(s.ablauf||[]).some(b=>b.art==='vorlesen')), 'Jede der '+N+' Stationen hat eine Papier-Fassung mit Vorlesetext');
ok(papier.stationen.every(s=>s.wo && s.bild), 'Jede Station nennt ihren Platz und hat ein Bild');

// ---------- Verweise auf tour.json ----------
const verweise=[];
const sammeln=(v, st, wo)=>{
  if(typeof v==='string'){ if(v.charAt(0)==='@') verweise.push([v, st, wo]); }
  else if(Array.isArray(v)) v.forEach((x,i)=>sammeln(x, st, wo+'['+i+']'));
  else if(v && typeof v==='object') for(const k of Object.keys(v)) sammeln(v[k], st, wo+'.'+k);
};
papier.stationen.forEach((s,i)=>{ const {weg, ...rest}=s; sammeln(rest, tour.stationen[i], 'stationen['+i+']'); if(weg) sammeln(weg, tour.stationen[i], 'stationen['+i+'].weg'); });
sammeln(papier.schluss, {}, 'schluss'); sammeln(papier.erwachsene, {}, 'erwachsene');
const leer=verweise.filter(([v, st])=>!PK.text(v, tour, st, 'a') || !PK.text(v, tour, st, 'c'));
ok(verweise.length>=15 && !leer.length, verweise.length+' Verweise auf tour.json, alle gehen auf'+(leer.length?' – leer: '+leer.map(x=>x[2]+' '+x[0]).join(', '):''));
ok(PK.text({a:'draußen', c:'drinnen'}, tour, {}, 'c')==='drinnen' && PK.text({farbe:'', sw:'anmalen'}, tour, {}, 'a', true)==='anmalen' && PK.text({farbe:'bunt', sw:''}, tour, {}, 'a', false)==='bunt' && PK.text('@/titel', tour, {}, 'a')===tour.titel,
  'Texte je Ort ({a, c}), je Druckart ({farbe, sw}) und aus der Tour („@/feld“)');

// ---------- Kein Tablet-Wort, kein gekauftes Ding auf Papier ----------
const TABLET=/tipp|Tablet|Spiegel|Bildschirm|Handy|\bApp\b|\bKnopf|GPS|antippen|herunterladen/i;
const GEKAUFT=/Haarreif|\bSeil\b|Zaubertafel|Glücksstein|Sticker|Schüssel|\bBand\b|Bänder|Schleife|Karton|Kreide|Handtuch/i;
for(const [name, opt] of [['draußen',{ort:'a'}], ['drinnen',{ort:'c'}], ['Schwarz-Weiß',{ort:'a', sw:true}]]){
  const t=blaetter(opt).map(b=>PK.klartext(b.html));
  const tab=t.map((x,i)=>[i, (x.match(TABLET)||[])[0]]).filter(x=>x[1]), ding=t.map((x,i)=>[i, (x.match(GEKAUFT)||[])[0]]).filter(x=>x[1]);
  ok(!tab.length, name+': kein Tablet-Wort auf den Blättern'+(tab.length?' – '+tab.map(x=>'Blatt '+x[0]+' „'+x[1]+'“').join(', '):''));
  ok(!ding.length, name+': kein gekauftes Ding auf den Blättern'+(ding.length?' – '+ding.map(x=>'Blatt '+x[0]+' „'+x[1]+'“').join(', '):''));
  ok(t.every(x=>!/undefined|NaN|\[object|@[a-z\/]/.test(x)), name+': kein „undefined“, kein offener Verweis im Text');
}
const draussen=blaetter({ort:'a'}), drinnen=blaetter({ort:'c'});
const stText=(l,i)=>PK.klartext(l.filter(b=>b.teil==='stationen')[i].html);
ok(/Straße/.test(stText(draussen,2)) && !/Straße/.test(stText(drinnen,2)) && /Flur/.test(stText(drinnen,2)), 'Station 3: draußen über die Straße, drinnen durch den Flur');
ok(/Hüpft wie kleine Einhörner/.test(stText(draussen,N)) && !/nach Hause/.test(stText(drinnen,N)), 'Zum Schluss: Heimweg nur draußen');

// ---------- Geschichte und Rätsel wie im Spiel ----------
const st=tour.stationen;
ok(stText(draussen,0).includes(st[0].say2) && stText(draussen,1).includes(st[1].after) && stText(draussen,5).includes(st[5].after) && stText(draussen,6).includes(st[6].steps[2].say) && stText(draussen,6).includes(tour.texte.ende),
  'Funkels Sätze kommen aus tour.json (Station 1, 2, 6, 7 und der Schluss)');
ok(stText(draussen,1).includes(st[2].seek) && stText(draussen,4).includes(st[5].seek), 'Jede Karte endet mit dem Satz für den Weg zur nächsten Station');
const karte=id=>papier.karten.find(k=>k.id===id);
const farbe=c=>String(c||'').replace(/^var\((--[a-z-]+)\)$/, '$1');
ok(st[3].optionen.every(o=>{ const k=karte(o.id); return k && k.st===4 && k.bild.pic===o.id && (!o.farbe || farbe(o.farbe)===k.bild.farbe); }), 'Station 4: dieselben vier Quatschbilder in denselben Farben wie im Spiel');
const zeilen=(i)=>papier.stationen[i].ablauf.find(b=>b.art==='bilder').zeilen;
ok(st[3].optionen.every(o=>{ const z=zeilen(3).find(x=>x.karte===o.id); return z && !!z.richtig===!!o.ja; }) && st[4].optionen.every(o=>{ const z=zeilen(4).find(x=>x.karte==='spur-'+o.id); return z && !!z.richtig===!!o.ja && karte('spur-'+o.id).bild.spur===o.id; }),
  'Station 4 und 5: dieselbe richtige Antwort wie im Spiel (Sonne, Fuchs)');
ok(!papier.karten.filter(k=>k.bild.spur).some(k=>/Fuchs|Hase|Ente/.test((k.name||'')+PK.klartext(blaetter({ort:'a'}).filter(b=>b.teil==='bildkarten').map(b=>b.html).join('').split('data-karte="'+k.id+'"')[1].split('data-karte=')[0]))), 'Spur-Karten verraten nicht, welches Tier es war');
const spiel=lies('spiel.html');
const andere=Object.entries(papier.farben).filter(([n, w])=>n==='--ink' ? !/--ink:#241A3D/i.test(spiel) || w.toLowerCase()!=='#241a3d' : !new RegExp(n+':'+w+'\\b','i').test(spiel));
ok(Object.keys(papier.farben).length>=12 && !andere.length, 'Farben auf Papier sind die Farben des Spiels'+(andere.length?' – anders: '+andere.map(x=>x[0]).join(', '):''));

// ---------- Bögen ----------
const nr=papier.boegen.map(b=>b.nr), jeStation=papier.stationen.map(s=>s.ablauf.filter(b=>b.art==='boegen').flatMap(b=>b.nr));
ok(nr.join(',')==='1,2,3,4,5,6,7,8,9,10' && jeStation.flat().slice().sort((a,b)=>a-b).join(',')===nr.join(','), 'Zehn Bögen, jeder kommt an genau einer Station ins Spiel');
ok(jeStation.map(x=>x.join('+')).join('|')==='9+10|1+2||3+4||5+6|7+8', 'Reihenfolge wie in der Geschichte: die zwei kleinsten am Start, dann Rot, Gelb, Grün, Blau zuletzt');
const bogenBlatt=draussen.filter(b=>b.teil==='boegen');
ok(papier.boegen.every(b=>bogenBlatt.every(x=>new RegExp('data-nr="'+b.nr+'"').test(x.html) && x.html.includes('>'+b.nr+' · '+b.wort+'<')||(b.nr===10 && x.html.includes('>'+b.wort+'<')))), 'Bögen und Regenbogen-Blatt: jeder Bogen mit Zahl und Farbwort (auch ohne Farbe lesbar)');
const swBogen=blaetter({ort:'a', sw:true}).filter(b=>b.teil==='boegen')[0].html;
ok(!papier.boegen.some(b=>swBogen.includes('fill="'+b.farbe+'" stroke')) && /Wer mag, malt jeden Bogen/.test(swBogen) && !/malt jeden Bogen/.test(bogenBlatt[0].html), 'Schwarz-Weiß: Bögen blass zum Anmalen, mit Hinweis');
const swKarten=blaetter({ort:'a', sw:true}).filter(b=>b.teil==='bildkarten').map(b=>b.html).join('');
const farbKarten=draussen.filter(b=>b.teil==='bildkarten').map(b=>b.html).join('');   // gemalte Bilder (UNICORN-456): blass heißt halb durchsichtig
ok(/anmalen: blau/.test(swKarten) && (swKarten.match(/<image (?!opacity="\.42")/g)||[]).length===0 && farbKarten.includes('erdbeere-blau.webp') && !/<image opacity/.test(farbKarten), 'Schwarz-Weiß: Bildkarten blass, darunter „anmalen: …“');
const alles=draussen.map(b=>b.html).join(''), ids=[...alles.matchAll(/\sid="([\w-]+)"/g)].map(m=>m[1]);
ok(new Set(ids).size===ids.length && [...alles.matchAll(/url\(#([\w-]+)\)/g)].every(m=>ids.includes(m[1])), 'Namen in den Bildern (Muster der Kuh, Schrift am Bogen) sind auf der Seite eindeutig');

// ---------- Schatzkarte ----------
const F=SK.FELD;
const plan=(pkt, mehr)=>Object.assign({format:1, thema:'einhorn', variante:'a', stationen:pkt.map((p,i)=>({lat:p[0], lng:p[1], name:'Geheimweg '+(i+1)}))}, mehr||{});
const breit=[[53.5500,10.0000],[53.5502,10.0015],[53.5506,10.0031],[53.5501,10.0046],[53.5507,10.0060],[53.5503,10.0075],[53.5508,10.0090]];
const hoch=breit.map(p=>[53.55+(p[1]-10)*0.6, 10+(p[0]-53.55)*1.6]);
const imFeld=w=>w.stationen.concat(w.weg).every(p=>p[0]>=F.x-.1 && p[0]<=F.x+F.b+.1 && p[1]>=F.y-.1 && p[1]<=F.y+F.h+.1);
const wb=SK.lage(plan(breit), N), wh=SK.lage(plan(hoch), N);
ok(wb && wb.stationen.length===N && imFeld(wb) && wb.nord===0, 'Route quer: '+N+' Stationen im Feld, Norden oben');
ok(wh && imFeld(wh) && wh.nord===-90 && wh.s>wb.s*.6, 'Route hochkant: gedreht, damit sie größer aufs Blatt passt (Norden links)');
// Mitte der Zahlen auf der fertigen Karte (Medaillons), in Millimetern
const halte=h=>[...h.matchAll(/<g class="pp-halt" data-nr="\d+"><ellipse cx="([\d.]+)" cy="([\d.]+)"/g)].map(m=>[+m[1]-1.4, +m[2]-2]);
const abstand=w=>Math.min(...w.flatMap((a,i)=>w.slice(i+1).map(b=>Math.hypot(a[0]-b[0], a[1]-b[1]))));
const eng=halte(blaetter({ort:'a', plan:plan(breit.map((p,i)=>i<3 ? [53.55, 10+i*0.00002] : p))}).find(b=>b.teil==='schatzkarte').html);
ok(eng.length===N && abstand(eng)>=14, 'Stationen dicht beieinander: die Zahlen decken sich nicht ('+Math.round(abstand(eng)*10)/10+' mm auf A3)');
ok(SK.lage(null, N)===null && SK.lage(plan(breit.slice(0,3)), N)===null && SK.lage(plan(breit.map(()=>[53.55,10])), N)===null && SK.lage(plan(breit.map((p,i)=>i===2?[NaN,10]:p)), N)===null,
  'Keine Route, zu wenige Stationen, alles auf einem Fleck oder kaputte Koordinate: Musterkarte');
const mu=halte(draussen.find(b=>b.teil==='schatzkarte').html);
ok(mu.length===N && abstand(mu)>=20, 'Musterkarte: '+N+' Halte im Feld, mit Abstand');
const mitRoute=blaetter({ort:'a', plan:plan(breit, {route:breit.flatMap((p,i)=>i ? [[breit[i-1][0], p[1]], p] : [p])})}).find(b=>b.teil==='schatzkarte');
const ohneRoute=draussen.find(b=>b.teil==='schatzkarte'), innen=blaetter({ort:'c', plan:plan(breit)}).find(b=>b.teil==='schatzkarte');
ok(mitRoute.art==='route' && (mitRoute.html.match(/class="pp-halt"/g)||[]).length===N && /class="pp-nord"/.test(mitRoute.html) && /class="pp-massstab"/.test(mitRoute.html) && !/class="pp-zeile"/.test(mitRoute.html), 'Karte mit Route: '+N+' Halte, Norden, Maßstab, keine freien Zeilen');
ok(!/Geheimweg/.test(mitRoute.html), 'Karte mit Route nennt keine Namen aus dem Planer (keine Straßen)');
{ const nord=(mitRoute.html.match(/class="pp-nord" transform="translate\(([\d.]+) ([\d.]+)\)/)||[]).slice(1).map(Number), h=halte(mitRoute.html);
  ok(nord.length===2 && h.length===N && h.every(x=>Math.hypot(x[0]-nord[0], x[1]-nord[1])>=30), 'Karte mit Route: Der Kompass steht frei, nicht auf einer Station'); }
ok(ohneRoute.art==='muster' && (ohneRoute.html.match(/class="pp-zeile"/g)||[]).length===N && !/class="pp-nord"/.test(ohneRoute.html), 'Ohne Route: Musterkarte mit '+N+' Zeilen zum Eintragen');
ok(innen.art==='muster' && /Küche/.test(innen.html), 'Drinnen: Musterkarte mit Räumen, auch wenn eine Route gespeichert ist');
ok((ohneRoute.html.match(/class="pp-huf"/g)||[]).length>20 && (ohneRoute.html.match(/class="pp-pfote"/g)||[]).length>5, 'Auf der Karte: Hufspuren und daneben kleine Pfoten');

// ---------- Text aus den Dateien ist nur Text ----------
const boese=JSON.parse(JSON.stringify(papier)); boese.stationen[0].ablauf[1].text='<img src=x onerror=alert(1)> & "Zitat"'; boese.erwachsene.geschichte='<script>alert(1)</script>';
const bh=PK.blaetter(tour, boese, {ort:'a', bilder:BILDER}).map(b=>b.html).join('');
ok(!/<img src=x|<script>alert/.test(bh) && bh.includes('&lt;img src=x onerror=alert(1)&gt; &amp; &quot;Zitat&quot;'), 'Texte werden maskiert, nie als Auszeichnung eingesetzt');

// ---------- Einbau in die App ----------
const katalog=json('themen/index.json').themen, mitPapier=katalog.filter(t=>t.papier).map(t=>t.id);
const ohnePapier=(katalog.find(t=>t.status==='verfuegbar' && t.tour && !t.papier)||{}).id;   // ein Abenteuer ohne Fassung auf Papier (seit UNICORN-361 nicht mehr Dino), sonst entfällt die Prüfung
ok(['einhorn','piraten','dino','ritter'].every(id=>mitPapier.includes(id)) && mitPapier.every(id=>fs.existsSync(path.join(APP,'themen',id,'papier.json'))), 'Katalog: „papier“ nur bei Abenteuern mit papier.json ('+mitPapier.join(', ')+')');
const party=lies('party.html'), seite=lies('papier.html'), sw=lies('sw.js');
ok(/info && info\.papier/.test(party) && /papier\.html\?thema=/.test(party) && /name:'Schatzsuche auf Papier'/.test(party), 'Party, „Basteln und drucken“: Zeile „Schatzsuche auf Papier“ nur mit Fassung auf Papier');
ok(["'./papier.html'", "'./papier-kern.js'", "'./themen/einhorn/papier.json'", "'./themen/piraten/papier.json'", "'./themen/dino/papier.json'", "'./themen/ritter/papier.json'"].every(d=>sw.includes(d)), 'Service Worker hält Seite, Baustein und Texte vor');
ok(/<meta name="robots" content="noindex">/.test(seite) && fs.readFileSync(path.join(W,'robots.txt'),'utf8').includes('Disallow: /app/papier.html'), 'Seite nicht für Suchmaschinen (verrät die Lösung)');
ok(seite.split('</head>')[0].indexOf('<link rel="stylesheet" href="basis.css">')<seite.indexOf('<style') && /class="kopfzeile"/.test(seite) && /<script src="recht\.js">/.test(seite), 'Seite: basis.css zuerst, Kopfzeile, Impressum und Datenschutz');
ok(!/Atkinson|googleapis/.test(seite) && /schrift\/baloo2\.woff/.test(seite), 'Schrift aus dem Repo (Baloo 2), keine fremden Server');

// ---------- Piraten (UNICORN-366): Druck-Baustein mit eigenen Teilen ----------
const pTour=json('themen/piraten/tour.json'), pPapier=json('themen/piraten/papier.json');
const pFenster={}; new Function('window', lies('themen/piraten/bilder.js'))(pFenster);
const pBlaetter=opt=>PK.blaetter(pTour, pPapier, Object.assign({bilder:pFenster.THEMA_BILDER}, opt));
const PN=pTour.stationen.length;
ok(PK.teile(pPapier).map(t=>t.id).join(',')==='erwachsene,schatzkarte,wege,stationen,bildkarten,fetzen,taler,urkunden', 'Piraten: Teile aus papier.json (ohne Bögen, mit Fetzen und Talern)');
for(const [name, opt] of [['draußen',{ort:'a'}], ['drinnen',{ort:'c'}], ['Schwarz-Weiß',{ort:'a', sw:true}]]){
  const l=pBlaetter(opt), z=zaehlen(l), t=l.map(b=>PK.klartext(b.html));
  ok(l.length===22 && z.erwachsene===1 && z.schatzkarte===1 && z.stationen===PN+1 && z.bildkarten===3 && z.fetzen===2 && z.taler===1 && z.urkunden===6, 'Piraten '+name+': 22 Blätter (Erwachsene, Schatzkarte, '+(PN+1)+' Stationskarten, 3 Bildkarten, Fetzen und Zusammenlegen, Taler, 6 Urkunden)');
  const PTAB=/tipp|Tablet|Fernrohr|Spiegel|Bildschirm|Handy|\bApp\b|\bKnopf|GPS|antippen|herunterladen/i, PDING=/Kopftu|Augenklappe|Kreide|Malerband|Schoko|Eimer|Socke|Wäschekorb|Kiste|Truhe/i;
  const tab=t.map((x,i)=>[i, (x.match(PTAB)||[])[0]]).filter(x=>x[1]), ding=t.map((x,i)=>[i, (x.match(PDING)||[])[0]]).filter(x=>x[1]);
  ok(!tab.length, 'Piraten '+name+': kein Tablet- oder Fernrohr-Wort auf den Blättern'+(tab.length?' – '+tab.map(x=>'Blatt '+x[0]+' „'+x[1]+'“').join(', '):''));
  ok(!ding.length, 'Piraten '+name+': kein gekauftes Ding auf den Blättern'+(ding.length?' – '+ding.map(x=>'Blatt '+x[0]+' „'+x[1]+'“').join(', '):''));
  ok(t.every(x=>!/undefined|NaN|\[object|@[a-z\/]/.test(x)), 'Piraten '+name+': kein „undefined“, kein offener Verweis');
  ok(l.filter(b=>b.teil==='stationen').every(b=>/<h2>[^<]+<\/h2>/.test(b.html)), 'Piraten '+name+': jede Stationskarte hat einen Titel');
}
{ const pv=[]; const sam=(v, st, wo)=>{ if(typeof v==='string'){ if(v.charAt(0)==='@') pv.push([v, st, wo]); } else if(Array.isArray(v)) v.forEach((x,i)=>sam(x, st, wo+'['+i+']')); else if(v && typeof v==='object') for(const k of Object.keys(v)) sam(v[k], st, wo+'.'+k); };
  pPapier.stationen.forEach((s,i)=>{ const {weg, ...rest}=s; sam(rest, pTour.stationen[i], 'stationen['+i+']'); if(weg) sam(weg, pTour.stationen[i], 'stationen['+i+'].weg'); });
  sam(pPapier.schluss, {}, 'schluss'); sam(pPapier.erwachsene, {}, 'erwachsene');
  const leer=pv.filter(([v, st])=>!PK.text(v, pTour, st, 'a') || !PK.text(v, pTour, st, 'c'));
  ok(pv.length>=20 && !leer.length, 'Piraten: '+pv.length+' Verweise auf tour.json, alle gehen auf'+(leer.length?' – leer: '+leer.map(x=>x[2]+' '+x[0]).join(', '):'')); }
const pDr=pBlaetter({ort:'a'}), pDi=pBlaetter({ort:'c'}), pSt=(l,i)=>PK.klartext(l.filter(b=>b.teil==='stationen')[i].html), ps=pTour.stationen;
ok(pSt(pDr,0).includes(ps[0].say) && pSt(pDr,0).includes(ps[0].say2) && pSt(pDr,2).includes(ps[2].after) && pSt(pDr,3).includes(ps[3].after) && pSt(pDr,5).includes(ps[5].say2) && /Legt alle sieben Fetzen zusammen!/.test(pSt(pDr,6)) && pSt(pDr,6).includes(ps[6].steps[1].say.split('. ').slice(1).join('. ')) && pSt(pDr,6).includes(pTour.texte.ende),
  'Piraten: Kringels Sätze kommen aus tour.json (Station 1, 3, 4, 6, 7)');
ok(pSt(pDr,0).includes(ps[1].digital.seek) && pSt(pDr,1).includes(ps[2].seek) && pSt(pDr,5).includes(ps[6].seek), 'Piraten: Jede Karte endet mit dem Satz für den Weg (Station 2 ohne Kreide-Linie)');
ok(/Flur/.test(pSt(pDi,1)) && !/Flur/.test(pSt(pDr,1)) && /Küche/.test(pSt(pDi,3)), 'Piraten: drinnen die Räume aus tour.json (Flur, Küche)');
ok(/Anker, Fisch und Krone/.test(pSt(pDr,2)) && /hinter einer Tür/.test(pSt(pDi,2)) && /hinter einem Baum/.test(pSt(pDr,2)) && /nicht zu sehen/.test(pSt(pDr,2)), 'Piraten Station 3: Schild mit der Krone draußen hinter einem Baum, drinnen hinter einer Tür, vom Rätsel aus nicht zu sehen');
{ const z=i=>pPapier.stationen[i].ablauf.find(b=>b.art==='bilder').zeilen;
  ok(ps[2].optionen.filter(o=>o.id!=='keiner').every(o=>{ const r=z(2).find(x=>x.karte===o.id); return r && !!r.richtig===!!o.ja; }) && pPapier.stationen[2].loesung==='Die Krone', 'Piraten Station 3: dieselbe Lösung wie im Spiel (Krone)');
  ok(ps[3].optionen.filter(o=>o.id!=='keiner').every(o=>{ const r=z(3).find(x=>x.karte===o.id); return r && !r.richtig; }) && ps[3].optionen.find(o=>o.ja).id==='keiner' && /Keiner von denen/.test(pSt(pDr,3)), 'Piraten Station 4: alle drei Verdächtigen falsch, Lösung „Keiner von denen“ wie im Spiel'); }
ok(pPapier.karten.every(k=>typeof pFenster.THEMA_BILDER.PIC[k.bild.pic]==='function') && pPapier.karten.length===12, 'Piraten: 12 Bildkarten aus den vorhandenen Bildern');
{ const nr=pPapier.stationen.map(s=>s.ablauf.filter(b=>b.art==='fetzen').flatMap(b=>b.nr)).map(x=>x.join('+')).join('|');
  ok(nr==='1|2|3|4|5|6|7', 'Piraten: an jeder Station genau ein Kartenfetzen, 1 bis 7 der Reihe nach'); }
{ const fz=pDr.filter(b=>b.teil==='fetzen');
  ok((fz[0].html.match(/class="pp-fetzen"/g)||[]).length===7 && (fz[1].html.match(/class="pp-platz-fetzen"/g)||[]).length===7, 'Piraten: Karte in 7 Fetzen mit Zahl, Blatt zum Zusammenlegen mit 7 Plätzen');
  const t=pDr.find(b=>b.teil==='taler'), tsw=pBlaetter({ort:'a', sw:true}).find(b=>b.teil==='taler');
  ok(t.anzahl>=31 && (t.html.match(/class="pp-taler"/g)||[]).length===t.anzahl && /30 Kinder/.test(PK.klartext(t.html)), 'Piraten: '+t.anzahl+' Goldtaler, genug für 30 Kinder und Kniffel');
  ok(!tsw.html.includes(pPapier.taler.farbe) && /gelb an/.test(PK.klartext(tsw.html)) && !/gelb an/.test(PK.klartext(t.html)), 'Piraten Schwarz-Weiß: Taler weiß zum Anmalen, mit Hinweis'); }
{ const e=PK.klartext(pDr[0].html), esw=PK.klartext(pBlaetter({ort:'a', sw:true})[0].html), m=pPapier.erwachsene.minuten;
  ok(m && +m.sw>+m.farbe && e.includes('etwa '+m.farbe+' Minuten') && esw.includes('etwa '+m.sw+' Minuten'), 'Piraten: Zeit fürs Vorbereiten je Druckart (F6: '+(m&&m.farbe)+' und '+(m&&m.sw)+' Minuten)'); }
{ const k=pDr.find(b=>b.teil==='schatzkarte'), kr=pBlaetter({ort:'a', plan:plan(breit)}).find(b=>b.teil==='schatzkarte');
  ok(k.art==='muster' && (k.html.match(/class="pp-fuss-spur"/g)||[]).length>20 && !/class="pp-huf"/.test(k.html) && pPapier.karte.welt==='see' && k.html.includes(SW.holen('see').banner), 'Piraten: Seekarte mit Fußspuren, Tau und Band in Piraten-Farben');
  ok(kr.art==='route' && (kr.html.match(/class="pp-halt"/g)||[]).length===PN && !/Geheimweg/.test(kr.html), 'Piraten: Schatzkarte aus der Route, ohne Namen aus dem Planer'); }
// Generalprobe (UNICORN-366, F5): Das Blatt mit dem Weg heißt bei den Piraten „Seekarte“ und hat kein Kreuz. „Schatzkarte“ meint nur die Karte in sieben Fetzen.
{ const KREUZ='class="sk-kreuz"', kn=pPapier.karte.name;
  ok(kn==='Seekarte' && PK.teile(pPapier).find(t=>t.id==='schatzkarte').name===kn && PK.teile(papier).find(t=>t.id==='schatzkarte').name==='Schatzkarte', 'Piraten: das Blatt mit dem Weg heißt „Seekarte“ (Einhorn weiter „Schatzkarte“)');
  for(const [name, l] of [['draußen', pDr], ['drinnen', pDi], ['mit Route', pBlaetter({ort:'a', plan:plan(breit)})]]){
    const k=l.find(b=>b.teil==='schatzkarte'), kt=PK.klartext(k.html);
    ok(!k.html.includes(KREUZ) && !/Kreuz|Schatzkarte/.test(kt) && kt.includes('Kringels Seekarte'), 'Piraten '+name+': Seekarte ohne Kreuz am Ziel und ohne „Schatzkarte“');
    const e=PK.klartext(l[0].html), s1=PK.klartext(l.filter(b=>b.teil==='stationen')[0].html);
    ok(/Seekarte/.test(e) && !/(auf|in) die Schatzkarte|auf der Schatzkarte/.test(e) && (name==='mit Route' ? /Die Seekarte ist für euch/.test(e) && /bekommen die Kinder Wegkarte 1/.test(s1) && !/Seekarte/.test(s1) : /bekommt die Seekarte/.test(s1)) && !/bekommt die Schatzkarte/.test(s1), 'Piraten '+name+': Die Seekarte ist mit Route für Erwachsene, sonst bekommt sie ein Kind (UNICORN-496)');
  }
  ok(draussen.find(b=>b.teil==='schatzkarte').html.includes(KREUZ), 'Einhorn: Schatzkarte weiter mit Kreuz am Ziel');
  // Die vier Kleinigkeiten
  const s1=pSt(pDr,0), s4=pSt(pDr,3), s3=pSt(pDr,2), s5=pSt(pDr,4), e=PK.klartext(pDr[0].html), ei=PK.klartext(pDi[0].html);
  ok(/lehnt an Station 3/.test(e) && !/Klebeband|Wäscheklammer/.test(e+ei) && /lehnt ein paar Schritte weiter hinter einem Baum oder Zaun/.test(s3), 'Piraten: Das Kronen-Schild lehnt, es braucht nichts zum Aufhängen (UNICORN-478)');
  ok(pPapier.karten.find(k=>k.id==='kugel').name==='Kanonenkugeln' && !/„Kanone“/.test(e+s5) && /„Kanonenkugeln“/.test(s5), 'Piraten: Bildkarte heißt „Kanonenkugeln“ wie die Station');
  ok(s1.lastIndexOf('Weiter')>s1.indexOf('Ein Stück von meiner Schatzkarte'), 'Piraten Station 1: „Weiter“ steht am Ende der Karte');
  const spurSatz='Diese Spuren gehen nicht geradeaus. Die gehen seitwärts!';   // im Spiel „Schaut in mein Fernrohr!“, auf Papier „Schaut auf den Boden!“, dort liegt die Karte (UNICORN-455)
  ok(ps[3].seek.includes(spurSatz) && !s3.includes(spurSatz) && s4.includes('Schaut auf den Boden! '+spurSatz) && !/Fernrohr/.test(s4) && s4.indexOf(spurSatz)>s4.indexOf('Karte „Spuren“'), 'Piraten Station 4: der Spuren-Satz wird beim Ankommen gelesen, nicht auf dem Weg');
}

// ---------- Funde aus der Generalprobe (UNICORN-377): alle vier Schatzsuchen ----------
for(const id of ['einhorn','piraten','dino','ritter']){
  const t=json('themen/'+id+'/tour.json'), pa=json('themen/'+id+'/papier.json'), w={}; new Function('window', lies('themen/'+id+'/bilder.js'))(w);
  for(const ort of ['a','c']){
    const l=PK.blaetter(t, pa, {bilder:w.THEMA_BILDER, ort}), erw=l.find(b=>b.teil==='erwachsene').html, karten=l.filter(b=>b.teil==='stationen').map(b=>b.html), wo=id+' '+(ort==='a'?'draußen':'drinnen');
    ok(/<h3>Ihr braucht<\/h3><ul><li>[^<]*Bitte einseitig drucken\./.test(erw), wo+': „Bitte einseitig drucken.“ unter „Ihr braucht“');
    const reihen=[...erw.matchAll(/<tr><th scope="row"><b>(\d+)<\/b>[\s\S]*?<\/tr>/g)].map(m=>m[0]), falsch=[];
    for(const name of ['Nest-Blatt','Kessel-Blatt']){
      const tab=reihen.findIndex(r=>r.includes(name)), kar=karten.findIndex(k=>((k.match(/<div class="pp-bereit">[\s\S]*?<\/dl>/)||[''])[0]).includes(name));
      if(tab!==kar) falsch.push(name+': Tabelle '+(tab+1)+', Karte '+(kar+1));
    }
    ok(!falsch.length, wo+': Tabelle und Stationskarte nennen jedes Blatt an derselben Station'+(falsch.length?' – '+falsch.join(', '):''));
    const krah=karten.join('').split('<div class="pp-vor').slice(1).filter(x=>/Krah/.test(x.split('</p>')[0]));
    ok(krah.every(x=>/Rabe Rupert/.test(x.split('<p>')[0]) && !/Dodo sagt|sagt Dodo/.test(x.split('<p>')[0])) && krah.length===(id==='ritter'?3:0), wo+': Sätze mit „Krah“ sagt Rabe Rupert ('+krah.length+')');
    if(id==='ritter'){
      const k1=PK.klartext(karten[0]), k7=PK.klartext(karten[6]), glatt=x=>x.replace(/\s+/g,' ');
      ok(!/sechs/.test(k1) && /sieben Zutaten/.test(k1), wo+': Station 1 nennt keine „sechs“ neben der „sieben“');
      ok(k7.indexOf('im Kreis um den Kessel')>0 && k7.indexOf('im Kreis um den Kessel')<k7.indexOf('Sechs Zutaten sind im Kessel') && k7.includes('Und ganz in der Nähe liegt mein Schatz!') && !/Dodos Schatz/.test(k7) && /Blasen aus Luft/.test(k7), wo+': Station 7: erst zählen, dann im Kreis aufstellen, dann rühren; der Schatz wird angesagt');
      ok(/Wer mag, nimmt dazu:.*Seifenblasen/.test(erw) && !/<li>[^<]*Seifenblasen/.test(erw), wo+': Seifenblasen stehen nur unter „Wer mag, nimmt dazu“');
      // geteilte Sätze sind zusammen genau der Satz aus dem Spiel
      const teile=(l)=>l.filter(b=>b.art==='vorlesen' && typeof b.text==='string' && !/^@/.test(b.text)).map(b=>b.text), alles=glatt(teile(pa.stationen[0].ablauf).concat(pa.stationen[2].weg.map(x=>x.text), teile(pa.stationen[6].ablauf)).join(' '));
      ok([t.stationen[0].say2, t.stationen[2].seek, t.stationen[6].steps[2].say].every(x=>alles.includes(glatt(x))), wo+': Ruperts und Dodos Teile ergeben zusammen den Satz aus dem Spiel');
    }
  }
}
ok(!/Bildkarten/.test(json('themen/ritter/papier.json').druckart.sw), 'Ritter Schwarz-Weiß: der Satz nennt keine Bildkarten');
ok(/id="pp-alles"[\s\S]{0,80}Bitte einseitig drucken\./.test(lies('papier.html')), '„Bitte einseitig drucken.“ steht bei „Alles drucken“');

// ---------- Dino (UNICORN-361): sieben Farnblätter und das Nest-Blatt mit dem Ei ----------
const dTour=json('themen/dino/tour.json'), dPapier=json('themen/dino/papier.json');
const dFenster={}; new Function('window', lies('themen/dino/bilder.js'))(dFenster);
const dBlaetter=opt=>PK.blaetter(dTour, dPapier, Object.assign({bilder:dFenster.THEMA_BILDER}, opt));
const DN=dTour.stationen.length, ds=dTour.stationen;
ok(PK.teile(dPapier).map(t=>t.id).join(',')==='erwachsene,schatzkarte,wege,stationen,bildkarten,sammeln,urkunden', 'Dino: Teile aus papier.json (mit Farnblättern und Nest-Blatt)');
for(const [name, opt] of [['draußen',{ort:'a'}], ['drinnen',{ort:'c'}], ['Schwarz-Weiß',{ort:'a', sw:true}]]){
  const l=dBlaetter(opt), z=zaehlen(l), t=l.map(b=>PK.klartext(b.html));
  ok(l.length===21 && z.erwachsene===1 && z.schatzkarte===1 && z.stationen===DN+1 && z.bildkarten===3 && z.sammeln===2 && z.urkunden===6, 'Dino '+name+': 21 Blätter (Erwachsene, Schatzkarte, '+(DN+1)+' Stationskarten, 3 Bildkarten, Farnblätter und Nest-Blatt, 6 Urkunden)');
  const DTAB=/tipp|Tablet|Lupe|Bildschirm|Handy|\bApp\b|\bKnopf|GPS|antippen|herunterladen/i, DDING=/Tattoo|Kreide|Ei zum Aufklappen|kleine Dinos|Pappteller/i;
  const tab=t.map((x,i)=>[i, (x.match(DTAB)||[])[0]]).filter(x=>x[1]), ding=t.map((x,i)=>[i, (x.match(DDING)||[])[0]]).filter(x=>x[1]);
  ok(!tab.length, 'Dino '+name+': kein Tablet- oder Lupen-Wort auf den Blättern'+(tab.length?' – '+tab.map(x=>'Blatt '+x[0]+' „'+x[1]+'“').join(', '):''));
  ok(!ding.length, 'Dino '+name+': kein gekauftes Ding auf den Blättern'+(ding.length?' – '+ding.map(x=>'Blatt '+x[0]+' „'+x[1]+'“').join(', '):''));
  ok(t.every(x=>!/undefined|NaN|\[object|@[a-z\/]/.test(x)), 'Dino '+name+': kein „undefined“, kein offener Verweis');
}
{ const pv=[]; const sam=(v, st, wo)=>{ if(typeof v==='string'){ if(v.charAt(0)==='@') pv.push([v, st, wo]); } else if(Array.isArray(v)) v.forEach((x,i)=>sam(x, st, wo+'['+i+']')); else if(v && typeof v==='object') for(const k of Object.keys(v)) sam(v[k], st, wo+'.'+k); };
  dPapier.stationen.forEach((s,i)=>{ const {weg, ...rest}=s; sam(rest, ds[i], 'stationen['+i+']'); if(weg) sam(weg, ds[i], 'stationen['+i+'].weg'); });
  sam(dPapier.schluss, {}, 'schluss'); sam(dPapier.erwachsene, {}, 'erwachsene');
  const leer=pv.filter(([v, st])=>!PK.text(v, dTour, st, 'a') || !PK.text(v, dTour, st, 'c'));
  ok(pv.length>=20 && !leer.length, 'Dino: '+pv.length+' Verweise auf tour.json, alle gehen auf'+(leer.length?' – leer: '+leer.map(x=>x[2]+' '+x[0]).join(', '):'')); }
const dDr=dBlaetter({ort:'a'}), dDi=dBlaetter({ort:'c'}), dSt=(l,i)=>PK.klartext(l.filter(b=>b.teil==='stationen')[i].html);
ok(dSt(dDr,0).includes(ds[0].say) && dSt(dDr,0).includes(ds[0].say2) && dSt(dDr,2).includes(ds[2].after) && dSt(dDr,3).includes(ds[3].after) && dSt(dDr,5).includes(ds[5].say) && dSt(dDr,5).includes(ds[5].say2) && [0,1,2].every(j=>dSt(dDr,6).includes(ds[6].steps[j].say)) && dSt(dDr,6).includes(dTour.texte.ende),
  'Dino: Knochenfelds Sätze kommen aus tour.json (Station 1, 3, 4, 6, 7)');
ok(dSt(dDr,2).includes(ds[3].seek) && dSt(dDr,3).includes(ds[4].seek) && dSt(dDr,4).includes(ds[5].seek) && !dSt(dDr,0).includes(ds[1].seek) && !dSt(dDr,5).includes(ds[6].seek), 'Dino: Jede Karte endet mit dem Satz für den Weg (ohne „Lupe hoch“ zu Station 2 und 7)');
ok(/Flur/.test(dSt(dDi,1)) && /sieben Riesen-Schritte/.test(dSt(dDi,1)) && !/Flur/.test(dSt(dDr,1)) && /Küche/.test(dSt(dDi,3)) && /unter dem Tisch/.test(dSt(dDi,5)) && /unter der Hecke/.test(dSt(dDr,5)), 'Dino: drinnen die Räume aus tour.json (Flur, Küche, unter dem Tisch)');
{ const z=i=>dPapier.stationen[i].ablauf.find(b=>b.art==='bilder').zeilen;
  ok(ds[2].optionen.every(o=>{ const r=z(2).find(x=>x.karte===o.id); return r && !!r.richtig===!!o.ja; }) && dPapier.stationen[2].loesung==='Rund und riesig', 'Dino Station 3: dieselbe Lösung wie im Spiel (rund und riesig)');
  ok(ds[3].optionen.filter(o=>o.id!=='keiner').every(o=>{ const r=z(3).find(x=>x.karte===o.id); return r && !r.richtig; }) && ds[3].optionen.find(o=>o.ja).id==='keiner' && /Keiner von denen/.test(dSt(dDr,3)), 'Dino Station 4: alle drei Verdächtigen falsch, Lösung „Keiner von denen“ wie im Spiel');
  ok(ds[3].optionen.filter(o=>o.nein).every(o=>dSt(dDr,3).includes(o.nein)) && ds[2].optionen.filter(o=>o.nein).every(o=>dSt(dDr,2).includes(o.nein)), 'Dino: Was die Professorin bei der falschen Karte sagt, kommt aus tour.json'); }
ok(dPapier.karten.every(k=>k.bild.datei ? fs.existsSync(path.join(APP, k.bild.datei)) : typeof dFenster.THEMA_BILDER.PIC[k.bild.pic]==='function') && dPapier.karten.length===9 && /Mama Langhals/.test(PK.klartext(dDr.filter(b=>b.teil==='bildkarten').map(b=>b.html).join(''))), 'Dino: 9 Bildkarten aus den vorhandenen Bildern (Spuren, Verdächtige, Mama Langhals, Pieps)');
{ const nr=dPapier.stationen.map(s=>s.ablauf.filter(b=>b.art==='sammeln').flatMap(b=>b.nr)).map(x=>x.join('+')).join('|');
  ok(nr==='1|2|3|4|5|6|7', 'Dino: an jeder Station genau ein Farnblatt, 1 bis 7 der Reihe nach');
  const sm=dDr.filter(b=>b.teil==='sammeln'), sw=dBlaetter({ort:'a', sw:true}).filter(b=>b.teil==='sammeln');
  ok((sm[0].html.match(/class="pp-sammel"/g)||[]).length===7 && (sm[1].html.match(/class="pp-platz-sammel"/g)||[]).length===7 && /dinoei\.webp/.test(sm[1].html) && /Das Nest für das Ei/.test(PK.klartext(sm[1].html)), 'Dino: sieben Farnblätter mit Zahl, Nest-Blatt mit dem Ei und sieben Plätzen');
  ok(/grün an/.test(PK.klartext(sw[0].html)) && !/grün an/.test(PK.klartext(sm[0].html)) && /class="pp-sammel"[^]*?opacity="\.5"/.test(sw[0].html), 'Dino Schwarz-Weiß: Farnblätter blass zum Anmalen, mit Hinweis');
  ok(/Farnblatt/.test(dSt(dDr,0)) && (PK.klartext(dDr[0].html).match(/Farnbl/g)||[]).length>=4, 'Dino: Blatt für Erwachsene und Stationskarten nennen die Farnblätter'); }
{ const e=PK.klartext(dDr[0].html), esw=PK.klartext(dBlaetter({ort:'a', sw:true})[0].html), ei=PK.klartext(dDi[0].html), m=dPapier.erwachsene.minuten;
  ok(m && +m.sw>+m.farbe && e.includes('etwa '+m.farbe+' Minuten') && esw.includes('etwa '+m.sw+' Minuten'), 'Dino: Zeit fürs Vorbereiten je Druckart (F6: '+(m&&m.farbe)+' und '+(m&&m.sw)+' Minuten)');
  ok(!/Wäscheklammer|Klebeband/.test(e+ei) && /Wer mag, nimmt dazu:.*Kissen/.test(ei), 'Dino: nichts zum Aufhängen nötig, Kissen nur für die, die mögen (UNICORN-478)');
  ok(/Mama Langhals/.test(e) && /Pieps/.test(e), 'Dino: Blatt für Erwachsene sagt, wo Mama Langhals und Pieps liegen'); }
{ const k=dDr.find(b=>b.teil==='schatzkarte'), kt=PK.klartext(k.html);
  ok(k.art==='muster' && (k.html.match(/class="pp-rund-spur"/g)||[]).length>20 && !/class="pp-huf"/.test(k.html) && dPapier.karte.welt==='urzeit' && k.html.includes(SW.holen('urzeit').banner) && /Knochenfelds Schatzkarte/.test(kt) && !/Nest/.test(kt), 'Dino: Schatzkarte mit runden Riesen-Spuren, verrät das Nest nicht');
  const kr=dBlaetter({ort:'a', plan:plan(breit)}).find(b=>b.teil==='schatzkarte');
  ok(kr.art==='route' && (kr.html.match(/class="pp-halt"/g)||[]).length===DN && !/Geheimweg/.test(kr.html), 'Dino: Schatzkarte aus der Route, ohne Namen aus dem Planer'); }
// Funde aus den Generalproben (UNICORN-349, UNICORN-366): Bildkarten heißen wie ihr Bild, Sätze über etwas am Boden dort, wo es liegt
{ const s1=dSt(dDr,0), s6=dSt(dDr,5), s7=dSt(dDr,6);
  ok(s1.indexOf('Leere Vitrine')<s1.indexOf(ds[0].say) && s6.indexOf('dreht es um')<s6.indexOf(ds[5].say), 'Dino: Vitrine und Ei liegen vor den Kindern, bevor die Professorin davon spricht');
  ok(s7.indexOf('Karte „Pieps“')<s7.indexOf(ds[6].steps[2].say) && s7.indexOf('Farnblätter auf ihre Zahlen')<s7.indexOf(ds[6].steps[1].say), 'Dino Station 7: erst das Nest, dann wärmen, dann liegt Pieps auf dem Ei'); }
// ---------- Ritter (UNICORN-367): Zutaten und Kessel-Blatt ----------
const rTour=json('themen/ritter/tour.json'), rPapier=json('themen/ritter/papier.json');
const rFenster={}; new Function('window', lies('themen/ritter/bilder.js'))(rFenster);
const rBlaetter=opt=>PK.blaetter(rTour, rPapier, Object.assign({bilder:rFenster.THEMA_BILDER}, opt));
const RN=rTour.stationen.length;
ok(PK.teile(rPapier).map(t=>t.id).join(',')==='erwachsene,schatzkarte,wege,stationen,bildkarten,zutaten,taler,urkunden', 'Ritter: Teile aus papier.json (mit Zutaten und Talern)');
for(const [name, opt] of [['draußen',{ort:'a'}], ['drinnen',{ort:'c'}], ['Schwarz-Weiß',{ort:'a', sw:true}]]){
  const l=rBlaetter(opt), z=zaehlen(l), t=l.map(b=>PK.klartext(b.html));
  ok(l.length===22 && z.erwachsene===1 && z.schatzkarte===1 && z.stationen===RN+1 && z.bildkarten===3 && z.zutaten===2 && z.taler===1 && z.urkunden===6, 'Ritter '+name+': 22 Blätter (Erwachsene, Schatzkarte, '+(RN+1)+' Stationskarten, 3 Bildkarten, Zutaten und Kessel-Blatt, Taler, 6 Urkunden)');
  const RTAB=/tipp|Tablet|Zauberbuch|Spiegel|Bildschirm|Handy|\bApp\b|\bKnopf|GPS|antippen|herunterladen/i, RDING=/Sticker|Kreide|Handtuch|Schoko/i;
  const tab=t.map((x,i)=>[i, (x.match(RTAB)||[])[0]]).filter(x=>x[1]), ding=t.map((x,i)=>[i, (x.match(RDING)||[])[0]]).filter(x=>x[1]);
  ok(!tab.length, 'Ritter '+name+': kein Tablet- oder Zauberbuch-Wort auf den Blättern'+(tab.length?' – '+tab.map(x=>'Blatt '+x[0]+' „'+x[1]+'“').join(', '):''));
  ok(!ding.length, 'Ritter '+name+': kein gekauftes Ding auf den Blättern'+(ding.length?' – '+ding.map(x=>'Blatt '+x[0]+' „'+x[1]+'“').join(', '):''));
  ok(t.every(x=>!/undefined|NaN|\[object|@[a-z\/]/.test(x)), 'Ritter '+name+': kein „undefined“, kein offener Verweis');
}
{ const rv=[]; const sam=(v, st, wo)=>{ if(typeof v==='string'){ if(v.charAt(0)==='@') rv.push([v, st, wo]); } else if(Array.isArray(v)) v.forEach((x,i)=>sam(x, st, wo+'['+i+']')); else if(v && typeof v==='object') for(const k of Object.keys(v)) sam(v[k], st, wo+'.'+k); };
  rPapier.stationen.forEach((s,i)=>{ const {weg, ...rest}=s; sam(rest, rTour.stationen[i], 'stationen['+i+']'); if(weg) sam(weg, rTour.stationen[i], 'stationen['+i+'].weg'); });
  sam(rPapier.schluss, {}, 'schluss'); sam(rPapier.erwachsene, {}, 'erwachsene'); sam(rPapier.zutaten, {}, 'zutaten');
  const leer=rv.filter(([v, st])=>!PK.text(v, rTour, st, 'a') || !PK.text(v, rTour, st, 'c'));
  ok(rv.length>=20 && !leer.length, 'Ritter: '+rv.length+' Verweise auf tour.json, alle gehen auf'+(leer.length?' – leer: '+leer.map(x=>x[2]+' '+x[0]).join(', '):'')); }
const rDr=rBlaetter({ort:'a'}), rDi=rBlaetter({ort:'c'}), rSt=(l,i)=>PK.klartext(l.filter(b=>b.teil==='stationen')[i].html), rs=rTour.stationen;
ok(rSt(rDr,0).includes(rs[0].say) && rSt(rDr,0).includes('Also: Steht gerade') && rSt(rDr,2).includes(rs[2].after) && rSt(rDr,5).includes(rs[5].say2) && rs[6].steps.every((x,i)=>i===2 || i===4 || rSt(rDr,6).includes(x.say)) && rSt(rDr,6).includes(rTour.texte.ende),
  'Ritter: Dodos Sätze kommen aus tour.json (Station 1, 3, 6 und 7; wo Rupert spricht, ist der Satz geteilt, siehe UNICORN-377)');
ok(rSt(rDr,0).includes(rs[1].seek) && rSt(rDr,2).includes(rs[3].seek) && rSt(rDr,5).includes(rs[6].seek), 'Ritter: Jede Karte endet mit dem Satz für den Weg');
ok(!rSt(rDr,4).includes(rs[5].seek) && rSt(rDr,5).includes(rs[5].seek) && rSt(rDr,5).indexOf(rs[5].seek)>rSt(rDr,5).indexOf('Karte „Burg-Katze“'), 'Ritter Station 6: der Katzen-Satz wird dort gelesen, wo die Karte liegt, nicht auf dem Weg');
ok(/Flur/.test(rSt(rDi,1)) && /Türschwelle/.test(rSt(rDi,1)) && !/Flur/.test(rSt(rDr,1)) && /Küche/.test(rSt(rDi,3)) && /an der Tür/.test(rSt(rDi,2)) && /Baum oder Zaun/.test(rSt(rDr,2)), 'Ritter: drinnen die Räume aus tour.json (Flur mit Türschwelle, Küche, Zutat 3 an der Tür)');
{ const z=rPapier.stationen[2].ablauf.find(b=>b.art==='bilder').zeilen;
  ok(rs[2].optionen.every(o=>{ const r=z.find(x=>x.karte===o.id); return r && !!r.richtig===!!o.ja; }) && /Sternen-Krümel/.test(rPapier.stationen[2].loesung), 'Ritter Station 3: dieselbe Lösung wie im Spiel (Sternen-Krümel)'); }
ok(rPapier.karten.every(k=>typeof rFenster.THEMA_BILDER.PIC[k.bild.pic]==='function') && rPapier.karten.length===12 && ['graben','rezept'].every(id=>rPapier.karten.some(k=>k.id===id)), 'Ritter: 12 Bildkarten aus den vorhandenen Bildern, mit Burggraben und Rezept');
{ const nr=rPapier.stationen.map(s=>s.ablauf.filter(b=>b.art==='zutat').flatMap(b=>b.nr)).map(x=>x.join('+')).join('|');
  ok(nr==='1|2|3|4|5|6|', 'Ritter: an den Stationen 1 bis 6 je eine Zutat, der Reihe nach'); }
ok(rPapier.zutaten.liste.every((z,i)=>z.nr===i+1 && PK.text(z.was, rTour, {}, 'a')===rTour.zutaten[i].was), 'Ritter: die Zutaten heißen wie im Spiel');
{ const zt=rDr.filter(b=>b.teil==='zutaten'), sw=rBlaetter({ort:'a', sw:true}).filter(b=>b.teil==='zutaten');
  ok((zt[0].html.match(/class="pp-zutat"/g)||[]).length===6 && (zt[1].html.match(/class="pp-platz-zutat"/g)||[]).length===6 && /Dodos Kessel/.test(PK.klartext(zt[1].html)), 'Ritter: sechs Zutaten zum Ausschneiden, Kessel-Blatt mit sechs Plätzen');
  ok(rPapier.zutaten.liste.every(z=>zt[0].html.includes('fill="'+z.farbe+'"') && !sw[0].html.includes('fill="'+z.farbe+'"') && PK.klartext(sw[0].html).includes(z.wort)) && /in ihrer Farbe an/.test(PK.klartext(sw[0].html)) && !/in ihrer Farbe an/.test(PK.klartext(zt[0].html)), 'Ritter Schwarz-Weiß: Zutaten blass zum Anmalen, Farbwort steht darauf');
  ok(/class="pp-chips"/.test(rDr[0].html) && rPapier.zutaten.liste.every(z=>PK.klartext(rDr[0].html).includes(z.nr+' '+z.wort)), 'Ritter: Blatt für Erwachsene nennt je Station die Zutat'); }
{ const e=PK.klartext(rDr[0].html), esw=PK.klartext(rBlaetter({ort:'a', sw:true})[0].html), ei=PK.klartext(rDi[0].html), m=rPapier.erwachsene.minuten;
  ok(m && +m.sw>+m.farbe && e.includes('etwa '+m.farbe+' Minuten') && esw.includes('etwa '+m.sw+' Minuten'), 'Ritter: Zeit fürs Vorbereiten je Druckart (F6: '+(m&&m.farbe)+' und '+(m&&m.sw)+' Minuten)');
  ok(/Wer mag, nimmt dazu:.*Kochtopf/.test(e) && /Es ist der Kessel/.test(e) && !/Klebeband|Wäscheklammer|Steine/.test(e+ei), 'Ritter: Das Kessel-Blatt ist der Kessel, der Kochtopf ist freiwillig (UNICORN-478)'); }
{ const k=rDr.find(b=>b.teil==='schatzkarte');
  ok(k.art==='muster' && (k.html.match(/class="pp-huf"/g)||[]).length>20 && rPapier.karte.welt==='ritter' && k.html.includes(SW.holen('ritter').banner) && /Dodos Schatzkarte/.test(PK.klartext(k.html)), 'Ritter: Schatzkarte mit Hufspuren und Rahmen in Ritter-Farbe');
  const t=rDr.find(b=>b.teil==='taler'); ok(t.anzahl===36 && /36 Taler/.test(PK.klartext(t.html)), 'Ritter: 36 Goldtaler'); }

// ---------- Ein Name je Station, der echte Ort, Lücken in den Aufgaben (UNICORN-547) ----------
// Erfundene Straßen. Zwei gleiche Orte, einer ohne Straße, einer nicht gefunden („Wegpunkt“), ein sehr langer Name, einer von Hand gesetzt, das Ziel ohne Bank.
const ORTE=['Haustür','Ecke an der Musterstraße','Übergang','Wegpunkt','Kreuzung an der Bürgermeister-Mustermann-Straße','Ecke an der Musterstraße','Letzte Station'];
const eigen=(id, namen, mehr)=>({format:1, thema:id, variante:'a', kinder:6, strecke:790, stationen:namen.map((name,i)=>Object.assign({lat:+(53.55+i*.0012).toFixed(6), lng:9.95, name}, mehr===false ? {} : {nachMeter:[0,128,267,399,532,648,1238][i]})), route:namen.map((_,i)=>[+(53.55+i*.0012).toFixed(6), 9.95])});
const VIER=['einhorn','piraten','dino','ritter'], SPIEGEL=/Tablet|Spiegel|Fernrohr|Lupe|Zauberbuch|tippen|Bildschirm/i;
for(const id of VIER){
  const t=json('themen/'+id+'/tour.json'), pa=json('themen/'+id+'/papier.json'), w={}; new Function('window', lies('themen/'+id+'/bilder.js'))(w);
  const bau=o=>{ const l=PK.blaetter(t, pa, Object.assign({bilder:w.THEMA_BILDER, ort:'a', thema:id, strassen:true}, o)), h=l.find(b=>b.teil==='schatzkarte').html, kx=[...h.matchAll(/class="sk-(name|ort)"[^>]*>([^<]*)</g)], karte=[];
    kx.forEach(m=>{ if(m[1]==='name') karte.push({name:m[2], zeilen:[]}); else karte[karte.length-1].zeilen.push(m[2]); }); karte.forEach(x=>{ x.ort=x.zeilen.join(' '); });
    return {karte, st:l.filter(b=>b.teil==='stationen').slice(0,7).map(b=>({name:PK.klartext((/<h2>([\s\S]*?)<\/h2>/.exec(b.html)||[])[1]||''), ort:PK.klartext((/<p class="pp-wo">([\s\S]*?)<\/p>/.exec(b.html)||[])[1]||''), text:PK.klartext(b.html)})),
      erw:[...l[0].html.matchAll(/<th scope="row"><b>\d<\/b>([^<]*)<\/th><td>([^<]*)<\/td>/g)].map(m=>({name:PK.klartext(m[1]), ort:PK.klartext(m[2])})), blatt:PK.klartext(l[0].html), l}; };
  const gesch=t.stationen.map((s,i)=>PK.text(pa.stationen[i].wo, t, s, 'a')), mit=bau({plan:eigen(id, ORTE)}), ohne=bau({}), drin=bau({ort:'c', plan:eigen(id, ORTE)}), namen=l=>l.map(x=>x.name).join('|'), orteVon=l=>l.map(x=>x.ort);
  const soll=['An der Haustür','Ecke an der Musterstraße, nach etwa 130 m','Übergang, nach etwa 270 m',gesch[3]+', nach etwa 400 m','Kreuzung an der Bürgermeister-Mustermann-Straße','Ecke an der Musterstraße, nach etwa 650 m',gesch[6]+', nach etwa 1240 m'];
  ok(orteVon(mit.st).join('|')===soll.join('|') && orteVon(mit.erw).join('|')===soll.join('|'), id+': Stationskarten, Vorlesen und Blatt für Erwachsene nennen den Ort aus der Route, auch ohne Straße, zwei gleiche mit der Strecke'+(orteVon(mit.erw).join('|')===soll.join('|') ? '' : ' – '+orteVon(mit.erw).join(' | ')));
  ok(orteVon(mit.karte).join('|')===soll.join('|') && mit.karte.every(x=>x.zeilen.length<=2 && x.zeilen.every(z=>z.length<=33 && !/…/.test(z))), id+': die gemalte Karte nennt dieselben Orte, in höchstens zwei Zeilen und nichts gekürzt');
  const kurz=bau({plan:eigen(id, ORTE), strassen:false});
  ok(!/straße/i.test(orteVon(kurz.karte).slice(1).join().replace(gesch[3],'')) && kurz.karte[1].ort==='Ecke, nach etwa 130 m' && kurz.karte[5].ort==='Ecke, nach etwa 650 m' && kurz.karte[4].ort==='Kreuzung, nach etwa 530 m', id+': Karte ohne Straßennamen: „'+kurz.karte[1].ort+'“ und „'+kurz.karte[5].ort+'“');
  // Von Hand gesetzt: Der Planer nennt den Ort nach der Geschichte. Sehr lange Straße doppelt: auf der Karte bleibt die Strecke
  const hand=bau({plan:eigen(id, t.stationen.map((s,i)=>i===0 ? 'Haustür' : i===2 ? s.name : i===3 ? 'Alter Name an der Lindenallee' : i>4 ? 'Kreuzung an der Bürgermeister-Mustermann-Straße' : s.name+' an der Lindenallee'+(i===4 ? ' Nord' : '')))});
  ok(hand.st[2].ort==='Eure Stelle, nach etwa 270 m' && hand.st[4].ort==='Eure Stelle an der Lindenallee Nord' && hand.st[1].ort==='Eure Stelle an der Lindenallee, nach etwa 130 m' && hand.st[3].ort==='Eure Stelle an der Lindenallee, nach etwa 400 m', id+': von Hand gesetzt heißt „Eure Stelle“, nicht „'+t.stationen[4].name+' an der …“');
  ok(hand.karte[5].ort==='Kreuzung, nach etwa 650 m' && hand.karte[6].ort==='Kreuzung, nach etwa 1240 m' && hand.erw[5].ort==='Kreuzung, nach etwa 650 m' && /Mustermann-Straße, nach etwa 650 m$/.test(hand.st[5].ort), id+': zu lang für Karte und Tabelle: dort ohne Straße, auf der Stationskarte ganz');
  // Route über einen Link ohne Strecken: aus der Route gemessen. Ohne Route und drinnen: der Platz aus der Geschichte, der Satz zum Suchen bleibt
  const link=bau({plan:eigen(id, ORTE, false)}); ok(/^Übergang, nach etwa 2[67]0 m$/.test(link.st[2].ort) && link.st[1].ort!==link.st[5].ort, id+': Route ohne gespeicherte Strecken: '+link.st[2].ort);
  ok(orteVon(ohne.st).join('|')===gesch.join('|') && orteVon(ohne.erw).join('|')===gesch.join('|') && orteVon(drin.st).join('|')===t.stationen.map((s,i)=>PK.text(pa.stationen[i].wo, t, s, 'c')).join('|') && !/nach etwa \d/.test(ohne.blatt+drin.blatt+orteVon(ohne.karte.concat(drin.karte)).join()), id+': ohne Route und drinnen bleibt der Platz aus der Geschichte');
  ok(!/Sucht für jede Station/.test(mit.blatt) && /Die (Schatz|See)karte ist für euch\. Darauf und unten in der Tabelle steht, wo jede Station liegt/.test(mit.blatt) && /Sucht für jede Station einen Platz/.test(ohne.blatt) && /Legt fest, welcher Raum/.test(drin.blatt) && ![ohne,drin].some(x=>/wo jede Station liegt/.test(x.blatt)), id+': „Sucht für jede Station einen Platz“ nur, wenn die Plätze noch fehlen');
  // Ein Name je Station: Der Planer nimmt „title“, sonst den ersten Schritt, die Seite des Abenteuers ebenso
  const planer=t.stationen.map(s=>s.title||(s.steps&&s.steps[0]&&s.steps[0].title)||s.name), helfer=t.figuren.filter(x=>x.rolle!=='Hauptfigur').flatMap(x=>x.name.split(/[^A-Za-zÄÖÜäöüß]+/)).filter(x=>x.length>3);
  ok([mit.karte, mit.st, mit.erw, ohne.st, ohne.erw, drin.erw].every(l=>namen(l)===planer.join('|')), id+': jede Station heißt auf der Karte für Erwachsene, den Blättern und beim Vorlesen wie im Planer ('+planer[6]+')'+(namen(mit.karte)===planer.join('|') ? '' : ' – Karte: '+namen(mit.karte)));
  ok(!!t.stationen[6].title && !helfer.some(x=>planer[6].includes(x)), id+': der Name der letzten Station verrät niemanden (A12)');
  ok((id==='piraten' || id==='dino') ? [ohne,drin].every(x=>x.karte[6].name==='Der letzte Ort' && !/Krabbe|Kniffel|\bNest\b/.test(namen(x.karte))) : true, id+': die Karte für die Kinder verrät weiter nichts');
  // „offen“ steht im Planer, solange Papier oder Tablet nicht gewählt ist
  const offen=t.stationen.map((s,i)=>[i+1, (Object.assign({}, s.planer, s.planer.offen).was+' '+Object.assign({}, s.planer, s.planer.offen).ort).match(SPIEGEL)]).filter(x=>x[1]);
  ok(!offen.length, id+': Planer nennt kein Gerät, solange Papier oder Tablet offen ist'+(offen.length ? ' – '+offen.map(x=>'Station '+x[0]+' „'+x[1][0]+'“').join(', ') : ''));
  if(!pa.taler) ok(/Der Schatz am Ende sind die Urkunden\. Wer mag, legt für jedes Kind etwas Süßes dazu\./.test(ohne.blatt) && /Wer mag, nimmt dazu: Etwas Süßes/.test(ohne.blatt) && /Schatz [^.]*\. ?[^.]*Wer mag, (gibt|legt) etwas Süßes dazu/.test(PK.klartext(ohne.l.filter(b=>b.teil==='stationen').slice(-2).map(b=>b.html).join(' '))), id+': der Tipp „etwas Süßes“ steht auf dem Blatt für Erwachsene und beim Schatz, freiwillig');
  if(id==='dino') ok(ohne.st.concat(drin.st).filter(x=>/Urkunden/.test(x.text)).length===2 && [ohne,drin].every(x=>/Urkunden für jedes Kind eine, auch bei euch in der Tasche/.test(x.st[6].text) && /Holt die Urkunden aus der Tasche/.test(x.st[6].text) && !/Neben dem Nest/.test(x.st[6].text)), 'dino, Station 7: Die Urkunden kommen aus der Tasche, nicht zugleich neben dem Nest');
  if(id==='ritter') ok([ohne,drin].every(x=>/Nichts Rotes in der Nähe\? Dann ist die Zutat selbst das Rote\./.test(x.st[3].text)) && /Nichts Rotes in der Nähe\?/.test(t.stationen[3].task) && /auch wenn nichts Rotes in der Nähe ist/.test(t.stationen[3].digital.task), 'ritter, Station 4: klar, was gilt, wenn nichts Rotes in der Nähe ist, auf Papier und mit Tablet');
  if(id==='einhorn') ok([t.stationen[0], t.stationen[0].digital].every(x=>x.task.indexOf('Das Horn ist die Hand an der Stirn')>x.task.indexOf('mit dem Horn wackeln')), 'einhorn, Station 1 mit Tablet: gewackelt wird mit der Hand an der Stirn, das Horn gibt es erst danach');
}

(async()=>{
  let chromium; try{ ({chromium}=require('playwright')); }catch(e){ console.log('ohne Playwright: Browser-Teil übersprungen'); return ende(); }
  const b=await chromium.launch(), errs=[];
  const neu=async(vp)=>{ const c=await b.newContext({viewport:vp}); await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()) && !/^(data|blob):/.test(u.toString()), r=>r.abort());
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; window.print=()=>{ (window.__druck=window.__druck||[]).push([...document.querySelectorAll('.pp-blatt')].filter(x=>getComputedStyle(x).display!=='none').map(x=>x.dataset.teil)); }; });
    const p=await c.newPage(); p.on('pageerror', e=>errs.push(e.message)); return [c, p]; };
  const offen=async(p, q)=>{ await p.goto(B+'/app/papier.html?thema=einhorn'+(q||'')); await p.waitForSelector('#vorschau .pp-blatt[data-passt]'); await p.evaluate(()=>{ document.getElementById('pp-einst').open=true; return document.fonts.ready; }); await p.waitForTimeout(250); };   // die Fragen stehen im Schnellstart in einer Zeile (UNICORN-478)
  const masse=p=>p.evaluate(()=>[...document.querySelectorAll('#vorschau .pp-blatt[data-passt]')].map(x=>({name:x.getAttribute('aria-label'), s:+x.dataset.skala, passt:x.dataset.passt})));

  for(const [name, vp] of [['Handy',{width:390,height:844}],['Tablet quer',{width:1180,height:820}]]){
    const [c, p]=await neu(vp);
    await offen(p);
    ok(await p.locator('#vorschau .pp-blatt').count()===27 && (await p.locator('h1').innerText())==='Alles ausdrucken', name+': Seite zeigt 27 Blätter');
    let m=await masse(p);
    ok(m.length===9 && m.every(x=>x.passt==='ja' && x.s>=0.86 && x.s<=1.14), name+': Jede Karte passt auf ihr Blatt, Schrift beim Vorlesen 12 bis 16 pt'+(m.every(x=>x.passt==='ja')?'':' – zu voll: '+m.filter(x=>x.passt!=='ja').map(x=>x.name).join(', ')));
    const bild=await p.evaluate(()=>({sw:document.documentElement.scrollWidth, iw:innerWidth, kn:[...document.querySelectorAll('.pp-steuer .knopf, .pp-steuer .zd-knopf, .pp-steuer .textknopf:not([hidden])')].filter(k=>k.offsetParent).map(k=>{ const r=k.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }),
      kopf:!!document.querySelector('.kopfzeile .kopf-link'), recht:document.querySelectorAll('#recht-fuss a').length, breit:Math.max(...[...document.querySelectorAll('.pp-blatt')].map(x=>x.getBoundingClientRect().right))}));
    ok(bild.sw<=bild.iw && bild.breit<=bild.iw, name+': nichts ragt seitlich heraus (C7)');
    ok(bild.kn.length>=9 && bild.kn.every(k=>k[0]>=44 && k[1]>=44), name+': '+bild.kn.length+' Knöpfe mindestens 44 × 44 px (C4)');
    ok(bild.kopf && bild.recht===2, name+': Kopfzeile, Impressum und Datenschutz (A5, A6)');
    const zeilen=await p.locator('#pp-liste .zd-zeile').allInnerTexts();
    ok(zeilen.length===8 && /Urkunden\s*10 Seiten/.test(zeilen[7]) && /Blatt für Erwachsene\s*1 Seite/.test(zeilen[0]) && /Schatzkarte in A3/.test(zeilen[2]) && /Öffnen/.test(zeilen[2]) && /Stationskarten\s*8 Seiten/.test(zeilen[3]) && /Bildkarten\s*3 Seiten, zum Zeigen: 12 Bilder/.test(zeilen[4]) && /Fridolins Bau/.test(zeilen[6]) && zeilen.every((z,i)=>i===2 || /Drucken/.test(z)), name+': „Zum Ausdrucken“ mit sieben Teilen, Seitenzahl und der Schatzkarte in A3');
    ok(/Alles drucken \(27 Seiten\)/.test(await p.locator('#pp-alles').innerText()) && await p.locator('#pp-planen').isVisible(), name+': „Alles drucken (27 Seiten)“, ohne Route der Weg zum Planer');

    // Drucken: ein Teil, dann alles
    await p.click('#pp-d-stationen'); await p.click('#pp-d-schatzkarte'); await p.evaluate(()=>window.dispatchEvent(new Event('afterprint'))); await p.click('#pp-alles');
    const dr=await p.evaluate(()=>window.__druck);
    ok(dr.length===3 && dr[0].length===8 && dr[0].every(t=>t==='stationen') && dr[1].join()==='schatzkarte' && dr[2].length===27, name+': „Drucken“ je Teil druckt nur diesen Teil, „Alles drucken“ alle 27');
    await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    ok(await p.locator('#vorschau .pp-blatt.aus').count()===0, name+': Nach dem Drucken sind alle Blätter wieder da');

    // Drinnen und Schwarz-Weiß, bleibt auf dem Gerät gemerkt
    await p.click('[data-ort="c"]'); await p.waitForFunction(()=>/Küche/.test(document.querySelector('#vorschau').textContent));
    ok(await p.locator('[data-ort="c"]').getAttribute('aria-pressed')==='true' && await p.locator('#vorschau .pp-zeile').count()===7 && !(await p.locator('#pp-planen').isVisible()), name+': „Drinnen“ zeigt Räume und freie Zeilen, kein Weg zum Planer');
    await p.click('[data-druck="sw"]'); await p.waitForFunction(()=>/anmalen: blau/.test(document.querySelector('#vorschau').textContent));
    m=await masse(p);
    ok(m.every(x=>x.passt==='ja'), name+': Drinnen in Schwarz-Weiß passt jede Karte');
    await offen(p);
    ok(await p.locator('[data-ort="c"]').getAttribute('aria-pressed')==='true' && await p.locator('[data-druck="sw"]').getAttribute('aria-pressed')==='true', name+': Wahl bleibt nach dem Neuladen');
    await offen(p, '&ort=draussen&druck=farbe');
    ok(await p.locator('[data-ort="a"]').getAttribute('aria-pressed')==='true' && await p.locator('[data-druck="farbe"]').getAttribute('aria-pressed')==='true', name+': Adresse mit ?ort= und ?druck= geht vor');
    if(name==='Handy') await p.screenshot({path:path.join(process.env.BILDER||require('os').tmpdir(),'papier-handy.png')}).catch(()=>{});

    // Mit Party und Route: Karte aus der Route, Urkunden als Zeile, zurück zur Party
    await p.evaluate(()=>{
      const pk=[[53.5500,10.0000],[53.5502,10.0015],[53.5506,10.0031],[53.5501,10.0046],[53.5507,10.0060],[53.5503,10.0075],[53.5508,10.0090]];
      localStorage.setItem('sj.plan.einhorn', JSON.stringify({format:1,thema:'einhorn',variante:'a',kinder:6,stationen:pk.map((s,i)=>({lat:s[0],lng:s[1],name:'Geheimweg '+i})),route:pk,strecke:700}));
      localStorage.setItem('sj.party.einhorn', JSON.stringify({format:1,thema:'einhorn',kind:{name:'Mia',alter:5},datum:'2030-06-15',start:'15:00',kinder:6,helfer:2,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}}));
      localStorage.removeItem('sj.papier.einhorn');
    });
    await offen(p);
    ok(await p.locator('#vorschau [data-teil="schatzkarte"] .pp-halt').count()===7 && await p.locator('#vorschau [data-teil="schatzkarte"] .pp-nord').count()===1 && await p.locator('#vorschau [data-teil="wege"] .sk-karte').count()===6 && /eure Route/.test(await p.locator('#pp-route').innerText()) && !(await p.locator('#pp-planen').isVisible()) && !/Geheimweg/.test(await p.locator('#vorschau').innerHTML()),
      name+': Mit Route zeigt die Schatzkarte den Weg, ohne Namen aus dem Planer');
    ok(await p.locator('#pp-urkunden').getAttribute('href')==='druck.html?thema=einhorn' && /party\.html\?thema=einhorn/.test(await p.locator('#zurueck').getAttribute('href')), name+': Mit Party: Urkunden und Einladung als Zeile, „Zurück“ führt zur Party');

    // Von der Party aus erreichbar
    await p.goto(B+'/app/party.html?thema=einhorn'); await p.click('[data-oeffne="basteln"]');
    const da=await p.waitForSelector('#zd-papier', {timeout:8000}).then(()=>true, ()=>false);
    ok(da && await p.locator('#zd-papier').getAttribute('href')==='papier.html?thema=einhorn', name+': Party, „Basteln und drucken“ führt zur Schatzsuche auf Papier');
    if(da){ await p.click('#zd-papier'); await p.waitForSelector('#vorschau .pp-blatt[data-passt]'); ok(/papier\.html\?thema=einhorn/.test(p.url()), name+': ein Tipp, selbe Seite'); }
    if(ohnePapier){ await p.goto(B+'/app/party.html?thema='+ohnePapier); await p.waitForTimeout(600);
      ok(await p.locator('#zd-papier').count()===0, name+': Abenteuer ohne Fassung auf Papier zeigen die Zeile nicht ('+ohnePapier+')'); }
    await c.close();
  }

  // Abenteuer ohne papier.json: klare Meldung statt leerer Seite
  if(ohnePapier){ const [c, p]=await neu({width:390,height:844});
    await p.goto(B+'/app/papier.html?thema='+ohnePapier); await p.waitForSelector('#pp-zustand .zustand-leer', {timeout:8000}).catch(()=>{});
    ok(/noch keine Schatzsuche auf Papier/.test(await p.locator('#pp-zustand').innerText()) && await p.locator('#pp-zustand a.knopf').getAttribute('href')==='papier.html?thema=einhorn' && await p.locator('#vorschau .pp-blatt').count()===0 && !(await p.locator('#pp-da').isVisible()), 'Abenteuer ohne Fassung auf Papier: klarer Satz und der Weg zu Funkels Regenbogen statt leerer Blätter');
    await c.close(); }

  // Druck: alles auf A4 hochkant, Querformat gedreht, nichts läuft über
  { const [c, p]=await neu({width:1200,height:900});
    await offen(p); await p.emulateMedia({media:'print'});
    const d=await p.evaluate(()=>{ const mm=96/25.4; return [...document.querySelectorAll('#vorschau .pp-blatt')].map(x=>{ const r=x.getBoundingClientRect(), i=x.querySelector('.pp-inhalt'), l=i && i.lastElementChild, dr=x.querySelector('.pp-dreh'), q=dr && dr.getBoundingClientRect();
      return {b:Math.round(r.width/mm), h:Math.round(r.height/mm), ueber:l ? Math.round(l.getBoundingClientRect().bottom-i.getBoundingClientRect().bottom) : 0, quer:x.classList.contains('quer'), drin:!q || (q.left>=r.left-1 && q.right<=r.right+1 && q.top>=r.top-1 && q.bottom<=r.bottom+1 && Math.round(q.width/mm)===210 && Math.round(q.height/mm)===297)}; }); });
    ok(d.length===27 && d.every(x=>x.b===210 && x.h===297), 'Druck: 27 Blätter, jedes 210 × 297 mm');
    ok(d.filter(x=>x.quer).length===5 && d.every(x=>x.drin), 'Druck: Querformat (Karte, Bögen, Regenbogen-Blatt, Fridolins Bau) liegt gedreht ganz auf dem Hochformat-Blatt');
    ok(d.every(x=>x.ueber<=0), 'Druck: Auch im Druckbild läuft kein Text über den Rand'+(d.some(x=>x.ueber>0)?' ('+d.map((x,i)=>x.ueber>0?i+': '+x.ueber+' px':'').filter(Boolean).join(', ')+')':''));
    const boxen=pdf=>[...pdf.toString('latin1').matchAll(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/g)].map(m=>Math.round(m[3])+'x'+Math.round(m[4]));
    const z=l=>l.reduce((o,x)=>(o[x]=(o[x]||0)+1, o), {});
    let pdf=null; try{ pdf=await p.pdf({preferCSSPageSize:true}); }catch(e){ console.log('PDF nicht möglich: '+e.message); }
    if(pdf){ const s=z(boxen(pdf)); ok(s['595x842']===27 && Object.keys(s).length===1, 'PDF: 27 Seiten, alle A4 hochkant ('+JSON.stringify(s)+')'); }
    // Größen für den Druckpartner
    await p.emulateMedia({media:'screen'}); await offen(p, '&format=partner'); await p.emulateMedia({media:'print'});
    const fo=await p.evaluate(()=>[...document.querySelectorAll('#vorschau .pp-blatt')].map(x=>x.dataset.teil+':'+x.dataset.partner));
    ok(fo.filter(x=>x==='schatzkarte:A3').length===1 && fo.filter(x=>x==='stationen:A5').length===8 && fo.filter(x=>x==='bildkarten:A6').length===12, 'Druckpartner: Karte A3, 8 Stationskarten A5, 12 Bildkarten A6');
    const pa=await p.evaluate(()=>[...document.querySelectorAll('#vorschau .pp-blatt[data-passt]')].map(x=>{ const i=x.querySelector('.pp-inhalt'), l=i.lastElementChild; return [x.dataset.passt, +x.dataset.skala, Math.round(l.getBoundingClientRect().bottom-i.getBoundingClientRect().bottom)]; }));
    ok(pa.length===9 && pa.every(x=>x[0]==='ja' && x[1]>=0.86 && x[2]<=0), 'Druckpartner: Auch verkleinert auf A5 läuft keine Karte über');
    try{ pdf=await p.pdf({preferCSSPageSize:true}); }catch(e){ pdf=null; }
    if(pdf){ const s=z(boxen(pdf)); ok(s['1191x842']===1 && s['420x595']===8 && s['298x421']===12 && s['842x595']===4 && s['595x842']===1, 'Druckpartner-PDF: A3 quer 1, A5 8, A6 12, A4 quer 4, A4 hoch 1 ('+JSON.stringify(s)+')'); }
    await c.close(); }

  // Piraten auf Papier (UNICORN-366)
  for(const [name, vp] of [['Handy',{width:390,height:844}],['Tablet quer',{width:1180,height:820}]]){
    const [c, p]=await neu(vp);
    await p.goto(B+'/app/papier.html?thema=piraten'); await p.waitForSelector('#vorschau .pp-blatt[data-passt]'); await p.evaluate(()=>{ document.getElementById('pp-einst').open=true; return document.fonts.ready; }); await p.waitForTimeout(250);
    ok(await p.locator('#vorschau .pp-blatt').count()===22 && /Käpt’n Kringels Schatz/.test(await p.locator('#pp-kurz').innerText()), 'Piraten '+name+': Seite zeigt 22 Blätter');
    let m=await masse(p);
    ok(m.length===9 && m.every(x=>x.passt==='ja' && x.s>=0.86 && x.s<=1.14), 'Piraten '+name+': Jede Karte passt auf ihr Blatt, Schrift beim Vorlesen 12 bis 16 pt'+(m.every(x=>x.passt==='ja')?'':' – zu voll: '+m.filter(x=>x.passt!=='ja').map(x=>x.name).join(', ')));
    const zeilen=await p.locator('#pp-liste .zd-zeile').allInnerTexts();
    ok(zeilen.length===8 && /Seekarte in A3/.test(zeilen[2]) && /Karte in 7 Fetzen/.test(zeilen[5]) && /Goldtaler/.test(zeilen[6]) && /Bildkarten\s*3 Seiten, zum Zeigen: 12 Bilder/.test(zeilen[4]), 'Piraten '+name+': „Zum Ausdrucken“ mit sieben Teilen, darunter Fetzen und Goldtaler');
    const bild=await p.evaluate(()=>({sw:document.documentElement.scrollWidth, iw:innerWidth}));
    ok(bild.sw<=bild.iw, 'Piraten '+name+': nichts ragt seitlich heraus (C7)');
    await p.click('[data-druck="sw"]'); await p.waitForFunction(()=>/gelb an/.test(document.querySelector('#vorschau').textContent));
    ok(/Taler/.test(await p.locator('#pp-druckart').innerText()), 'Piraten '+name+': Satz zur Druckart nennt Fetzen und Taler');
    await p.click('[data-ort="c"]'); await p.waitForFunction(()=>/Küche/.test(document.querySelector('#vorschau').textContent));
    m=await masse(p);
    ok(m.every(x=>x.passt==='ja'), 'Piraten '+name+': Drinnen in Schwarz-Weiß passt jede Karte');
    await p.evaluate(()=>localStorage.setItem('sj.party.piraten', JSON.stringify({format:1,thema:'piraten',kind:{name:'Mia',alter:5},datum:'2030-06-15',start:'15:00',kinder:6,helfer:2,ort:'draussen',erledigt:{},einkauf:{}})));
    await p.goto(B+'/app/party.html?thema=piraten'); await p.click('[data-oeffne="basteln"]');
    const da=await p.waitForSelector('#zd-papier', {timeout:8000}).then(()=>true, ()=>false);
    ok(da && await p.locator('#zd-papier').getAttribute('href')==='papier.html?thema=piraten', 'Piraten '+name+': Party, „Basteln und drucken“ führt zur Schatzsuche auf Papier');
    await c.close();
  }
  // Ritter auf Papier (UNICORN-367)
  for(const [name, vp] of [['Handy',{width:390,height:844}],['Tablet quer',{width:1180,height:820}]]){
    const [c, p]=await neu(vp);
    await p.goto(B+'/app/papier.html?thema=ritter'); await p.waitForSelector('#vorschau .pp-blatt[data-passt]'); await p.evaluate(()=>{ document.getElementById('pp-einst').open=true; return document.fonts.ready; }); await p.waitForTimeout(250);
    ok(await p.locator('#vorschau .pp-blatt').count()===22 && /Der Drache ohne Feuer/.test(await p.locator('#pp-kurz').innerText()), 'Ritter '+name+': Seite zeigt 22 Blätter');
    let m=await masse(p);
    ok(m.length===9 && m.every(x=>x.passt==='ja' && x.s>=0.86 && x.s<=1.14), 'Ritter '+name+': Jede Karte passt auf ihr Blatt, Schrift beim Vorlesen 12 bis 16 pt'+(m.every(x=>x.passt==='ja')?'':' – zu voll: '+m.filter(x=>x.passt!=='ja').map(x=>x.name).join(', ')));
    const zeilen=await p.locator('#pp-liste .zd-zeile').allInnerTexts();
    ok(zeilen.length===8 && /Zutaten und Kessel-Blatt/.test(zeilen[5]) && /Goldtaler/.test(zeilen[6]), 'Ritter '+name+': „Zum Ausdrucken“ mit sieben Teilen, darunter Zutaten und Goldtaler');
    const bild=await p.evaluate(()=>({sw:document.documentElement.scrollWidth, iw:innerWidth}));
    ok(bild.sw<=bild.iw, 'Ritter '+name+': nichts ragt seitlich heraus (C7)');
    await p.click('[data-druck="sw"]'); await p.click('[data-ort="c"]'); await p.waitForFunction(()=>/Küche/.test(document.querySelector('#vorschau').textContent));
    m=await masse(p);
    ok(m.every(x=>x.passt==='ja'), 'Ritter '+name+': Drinnen in Schwarz-Weiß passt jede Karte');
    await c.close();
  }
  { const [c, p]=await neu({width:1200,height:900});
    await p.goto(B+'/app/papier.html?thema=ritter'); await p.waitForSelector('#vorschau .pp-blatt[data-passt]'); await p.evaluate(()=>document.fonts.ready); await p.emulateMedia({media:'print'});
    let pdf=null; try{ pdf=await p.pdf({preferCSSPageSize:true}); }catch(e){}
    if(pdf){ const s=[...pdf.toString('latin1').matchAll(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/g)].map(m=>Math.round(m[3])+'x'+Math.round(m[4])); ok(s.length===22 && s.every(x=>x==='595x842'), 'Ritter PDF: 22 Seiten, alle A4 hochkant'); }
    await c.close(); }
  { const [c, p]=await neu({width:1200,height:900});
    await p.goto(B+'/app/papier.html?thema=piraten'); await p.waitForSelector('#vorschau .pp-blatt[data-passt]'); await p.evaluate(()=>document.fonts.ready); await p.emulateMedia({media:'print'});
    const d=await p.evaluate(()=>{ const mm=96/25.4; return [...document.querySelectorAll('#vorschau .pp-blatt')].map(x=>{ const r=x.getBoundingClientRect(), i=x.querySelector('.pp-inhalt'), l=i && i.lastElementChild; return {b:Math.round(r.width/mm), h:Math.round(r.height/mm), ueber:l ? Math.round(l.getBoundingClientRect().bottom-i.getBoundingClientRect().bottom) : 0}; }); });
    ok(d.length===22 && d.every(x=>x.b===210 && x.h===297 && x.ueber<=0), 'Piraten Druck: 22 Blätter A4 hochkant, kein Text läuft über');
    let pdf=null; try{ pdf=await p.pdf({preferCSSPageSize:true}); }catch(e){}
    if(pdf){ const s=[...pdf.toString('latin1').matchAll(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/g)].map(m=>Math.round(m[3])+'x'+Math.round(m[4])); ok(s.length===22 && s.every(x=>x==='595x842'), 'Piraten PDF: 22 Seiten, alle A4 hochkant'); }
    await c.close(); }

  // Dino auf Papier (UNICORN-361)
  for(const [name, vp] of [['Handy',{width:390,height:844}],['Tablet quer',{width:1180,height:820}]]){
    const [c, p]=await neu(vp);
    await p.goto(B+'/app/papier.html?thema=dino'); await p.waitForSelector('#vorschau .pp-blatt[data-passt]'); await p.evaluate(()=>{ document.getElementById('pp-einst').open=true; return document.fonts.ready; }); await p.waitForTimeout(250);
    ok(await p.locator('#vorschau .pp-blatt').count()===21 && /Dino-Ei/.test(await p.locator('#pp-kurz').innerText()), 'Dino '+name+': Seite zeigt 21 Blätter');
    let m=await masse(p);
    ok(m.length===9 && m.every(x=>x.passt==='ja' && x.s>=0.86 && x.s<=1.14), 'Dino '+name+': Jede Karte passt auf ihr Blatt, Schrift beim Vorlesen 12 bis 16 pt'+(m.every(x=>x.passt==='ja')?'':' – zu voll: '+m.filter(x=>x.passt!=='ja').map(x=>x.name).join(', ')));
    const zeilen=await p.locator('#pp-liste .zd-zeile').allInnerTexts();
    ok(zeilen.length===7 && /Farnblätter und Nest-Blatt\s*2 Seiten/.test(zeilen[5]) && /Bildkarten\s*3 Seiten, zum Zeigen: 9 Bilder/.test(zeilen[4]) && /Urkunden\s*6 Seiten/.test(zeilen[6]), 'Dino '+name+': „Zum Ausdrucken“ mit allen Teilen, darunter Farnblätter, Nest-Blatt und Urkunden');
    const bild=await p.evaluate(()=>({sw:document.documentElement.scrollWidth, iw:innerWidth}));
    ok(bild.sw<=bild.iw, 'Dino '+name+': nichts ragt seitlich heraus (C7)');
    await p.click('[data-druck="sw"]'); await p.waitForFunction(()=>/grün an/.test(document.querySelector('#vorschau').textContent));
    ok(/Farnblätter/.test(await p.locator('#pp-druckart').innerText()), 'Dino '+name+': Satz zur Druckart nennt die Farnblätter');
    await p.click('[data-ort="c"]'); await p.waitForFunction(()=>/Küche/.test(document.querySelector('#vorschau').textContent));
    m=await masse(p);
    ok(m.every(x=>x.passt==='ja'), 'Dino '+name+': Drinnen in Schwarz-Weiß passt jede Karte');
    await p.evaluate(()=>localStorage.setItem('sj.party.dino', JSON.stringify({format:1,thema:'dino',kind:{name:'Mia',alter:5},datum:'2030-06-15',start:'15:00',kinder:6,helfer:2,ort:'draussen',erledigt:{},einkauf:{}}))); await p.evaluate(()=>localStorage.setItem('sj.plan.dino', JSON.stringify({format:1, thema:'dino', variante:'a', kinder:6, strecke:800, stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*.0006, lng:9.95}))})));
    await p.goto(B+'/app/party.html?thema=dino'); await p.click('[data-oeffne="karten"]');   // Dino hat nichts zu basteln: die Zeile steht bei „Eure Karten“ (UNICORN-478)
    const da=await p.waitForSelector('#zd-papier', {timeout:8000}).then(()=>true, ()=>false);
    ok(da && await p.locator('#zd-papier').getAttribute('href')==='papier.html?thema=dino', 'Dino '+name+': Party, „Eure Karten“ führt zur Schatzsuche auf Papier');
    await c.close();
  }
  { const [c, p]=await neu({width:1200,height:900});
    await p.goto(B+'/app/papier.html?thema=dino'); await p.waitForSelector('#vorschau .pp-blatt[data-passt]'); await p.evaluate(()=>document.fonts.ready); await p.emulateMedia({media:'print'});
    const d=await p.evaluate(()=>{ const mm=96/25.4; return [...document.querySelectorAll('#vorschau .pp-blatt')].map(x=>{ const r=x.getBoundingClientRect(), i=x.querySelector('.pp-inhalt'), l=i && i.lastElementChild; return {b:Math.round(r.width/mm), h:Math.round(r.height/mm), ueber:l ? Math.round(l.getBoundingClientRect().bottom-i.getBoundingClientRect().bottom) : 0}; }); });
    ok(d.length===21 && d.every(x=>x.b===210 && x.h===297 && x.ueber<=0), 'Dino Druck: 21 Blätter A4 hochkant, kein Text läuft über');
    let pdf=null; try{ pdf=await p.pdf({preferCSSPageSize:true}); }catch(e){}
    if(pdf){ const s=[...pdf.toString('latin1').matchAll(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/g)].map(m=>Math.round(m[3])+'x'+Math.round(m[4])); ok(s.length===21 && s.every(x=>x==='595x842'), 'Dino PDF: 21 Seiten, alle A4 hochkant'); }
    await c.close(); }

  // Orte aus der eigenen Route (UNICORN-547): Karte und Blätter fassen auch lange Namen, in Schwarz-Weiß ist das Blatt für Erwachsene am vollsten
  { const [c, p]=await neu({width:390,height:664});
    const zeigen=async(id, namen, seite)=>{ await p.goto(B+'/app/impressum.html'); await p.evaluate(([id, pl])=>localStorage.setItem('sj.plan.'+id, JSON.stringify(pl)), [id, eigen(id, namen)]); await p.goto(B+'/app/'+seite+'?thema='+id+'&schnell=1&ort=draussen&druck=sw'); };
    const blaetterDa=async()=>{ await p.waitForSelector('#vorschau .pp-blatt[data-passt]', {state:'attached'}); await p.evaluate(()=>document.fonts.ready); };
    const voll=()=>p.evaluate(()=>[...document.querySelectorAll('#vorschau .pp-blatt[data-passt]')].filter(x=>x.dataset.passt!=='ja').map(x=>x.getAttribute('aria-label')));
    for(const id of VIER){
      await zeigen(id, ORTE, 'papier.html'); await blaetterDa();
      const m=await p.evaluate(()=>{ const t=[...document.querySelectorAll('#vorschau [data-teil="schatzkarte"] .sk-karte .sk-name, #vorschau [data-teil="schatzkarte"] .sk-karte .sk-ort')].map(x=>{ const b=x.getBBox(); return {rechts:b.x+b.width, y:+x.getAttribute('y')}; });
        return {n:t.length, raus:t.filter(b=>b.rechts>321+76-1.5).length, drauf:t.filter((b,i)=>i && b.y-t[i-1].y<3.6).length, frei:document.documentElement.scrollWidth<=innerWidth}; }), v=await voll();   // die Rolle ist 76 mm breit (LISTE in schatzkarte-kern.js)
      ok(m.n>=17 && !m.raus && !m.drauf && m.frei && !v.length, id+': lange Orte bleiben auf der Rolle der Karte ('+m.n+' Zeilen), alle Blätter passen auf A4'+(m.raus||m.drauf||v.length ? ' – '+JSON.stringify(m)+' zu voll: '+v.join(', ') : ''));
    }
    await zeigen('einhorn', ORTE.map((n,i)=>i ? 'Kreuzung an der Bürgermeister-Mustermann-Straße' : n), 'papier.html'); await blaetterDa(); const v=await voll();
    ok(!v.length, 'einhorn, der engste Fall: sechsmal dieselbe lange Straße, jedes Blatt passt'+(v.length ? ' – zu voll: '+v.join(', ') : ''));
    await zeigen('piraten', ORTE, 'vorlesen.html'); await p.click('#vl-weiter'); await p.click('.vl-nav [data-n="7"]');
    const l=await p.evaluate(()=>[document.querySelector('#vl-station h2').textContent, document.querySelector('#vl-station .pp-wo').textContent, document.documentElement.scrollWidth<=innerWidth]);
    ok(l[0]==='Der Schatz' && /, nach etwa 1240 m$/.test(l[1]) && l[2], 'Piraten, Vorlesen, Station 7: „'+l[0]+'“, '+l[1]);
    await c.close(); }

  ok(!errs.length, 'Keine Skriptfehler'+(errs.length?' ('+errs.slice(0,3).join(' | ')+')':''));
  await b.close(); ende();
})();
function ende(){ console.log(f?f+' Fehler':'Alles ok'); process.exit(f?1:0); }
