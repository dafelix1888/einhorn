// Funde aus dem dritten Neuling-Durchgang (Felix, 31. Dezember 2026, UNICORN-552 bis UNICORN-558). Jeder Fall war vorher rot.
// Ohne Browser stehen UNICORN-552 (Packliste) und UNICORN-553 (Stationsnamen) in tests/neuling.test.cjs, hier alles, was eine Seite braucht.
const { chromium }=require('playwright'), fs=require('fs'), path=require('path');
const W=process.env.BASIS||'http://localhost:8765', B=W+'/app/', R=path.join(__dirname,'..');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const lies=n=>JSON.parse(fs.readFileSync(path.join(R,'app/themen',n),'utf8')), roh=n=>fs.readFileSync(path.join(R,n),'utf8'), THEMEN=['einhorn','piraten','dino','ritter'];

// ---------- Ohne Browser ----------
{ // UNICORN-554: Eltern heißen „ihr“ (HPM-2 D1), auch im Satz zum Versteck
  ok(!/\bsuch eine Stelle\b/.test(roh('app/planer.js')) && /sucht eine Stelle abseits vom Weg/.test(roh('app/planer.js')), 'Planer: „sucht eine Stelle abseits vom Weg“, nicht „such“');
  // Einhorn, Station 6 und 7: „Gesucht“ (wo) und „Passt gut“ (planer.ort) nennen denselben Ort
  const e=lies('einhorn/tour.json').stationen, orte=s=>[s.planer.ort].concat(['papier','digital','offen','kauf'].map(k=>(s.planer[k]||{}).ort)).filter(Boolean);
  ok(/Ruhige Ecke/.test(e[5].wo) && /Hügel/.test(e[5].wo) && orte(e[5]).every(o=>/ruhige Ecke/i.test(o) && /Hügel/.test(o)), 'Einhorn, Station 6: beide Angaben nennen die ruhige Ecke und den Hügel');
  ok(/Bank oder Baum/.test(e[6].wo) && orte(e[6]).length===4 && orte(e[6]).every(o=>/Bank oder ein Baum/.test(o) && /Hügel/.test(o)), 'Einhorn, Station 7: beide Angaben nennen Bank oder Baum, der Hügel ist ein Wunsch'); }

{ // UNICORN-555: Drinnen sind genau das Blatt für Erwachsene, die Schatzkarte und die Stationskarten anders, die Wegkarten entfallen. So sagt es die Party-Seite.
  const Kern=require('../app/papier-kern.js'), punkt=i=>({lat:53.55+i*0.0007, lng:9.95, name:'Ort '+i, nachMeter:i*70, gefunden:true}), sieben=[0,1,2,3,4,5,6];
  for(const x of THEMEN){ const tour=lies(x+'/tour.json'), pap=lies(x+'/papier.json'), pl={thema:x, variante:'a', stationen:sieben.map(punkt), route:sieben.map(i=>[punkt(i).lat,9.95])};
    const gr=l=>{ const z={}; l.forEach(b=>{ (z[b.teil]=z[b.teil]||[]).push(Kern.klartext(b.html)); }); return z; }, A=gr(Kern.blaetter(tour,pap,{ort:'a',plan:pl,thema:x,kinder:6})), C=gr(Kern.blaetter(tour,pap,{ort:'c',plan:null,thema:x,kinder:6}));
    const anders=Object.keys(A).filter(k=>JSON.stringify(A[k])!==JSON.stringify(C[k]||[])).sort().join();
    ok(anders==='erwachsene,schatzkarte,stationen,wege' && !C.wege, x+': drinnen anders sind Blatt für Erwachsene, Karte und Stationskarten, ohne Wegkarten ('+anders+')'); } }

{ // UNICORN-557: Jede Zeile der Druckliste sagt, wofür das Blatt ist (HPM-2 A13), der Text kommt aus den Daten. Die Strecke steht bei allen gleich da.
  const Kern=require('../app/papier-kern.js'), FEST=['erwachsene','schatzkarte','wege','stationen','bildkarten','urkunden'];
  for(const x of THEMEN){ const t=Kern.teile(lies(x+'/papier.json')), eigen=t.filter(z=>!FEST.includes(z.id)), ohne=eigen.filter(z=>!z.wofuer || z.wofuer.length<8 || /[.!]$/.test(z.wofuer));
    ok(eigen.length>=1 && !ohne.length, x+': '+eigen.map(z=>z.name+' („'+(z.wofuer||'')+'“)').join(', ')+(ohne.length?': fehlt bei '+ohne.map(z=>z.id).join():'')); }
  // Schreibweise wie im Planer (ab 1000 m in km) und auf den Themenseiten: „300 m bis 1,5 km“. Vorher bei Piraten, Dino und Ritter „300 bis 1.500 m“.
  const str=THEMEN.concat('detektiv').map(x=>lies(x+'/tour.json').strecke.text), seiten=fs.readdirSync(path.join(R,'ideen')).filter(n=>/\.html$/.test(n)).map(n=>roh('ideen/'+n)).join(' ');
  ok(str.every(z=>/^\d+ m bis 1,5 km$/.test(z)) && str.every(z=>seiten.includes('<dd>'+z+'</dd>') || z===str[4]) && !/bis 1\.500 m/.test(seiten), 'Strecke bei allen in derselben Schreibweise, wie auf den Themenseiten: '+str.join(' | ')); }

{ // UNICORN-559: Sätze, die nur zum Einhorn passen, standen fest im Code und damit in jeder Schatzsuche
  global.location=global.location||{href:'http://localhost/app/party.html', search:''};
  const P=require('../app/party.js').Party, Kern=require('../app/papier-kern.js'), spiel=roh('app/spiel.html');
  for(const x of THEMEN){ const t=lies(x+'/tour.json'), p={thema:x, kind:{name:'Mia',alter:6}, datum:'2027-06-12', start:'15:00', kinder:8, helfer:3, vorausgeher:true, ort:'draussen', ausdrucke:true, erledigt:{}, einkauf:{}, material:'kauf'};
    const packen=P.aufgaben(p,t,null).filter(a=>a.id==='partytag')[0].teile.filter(a=>a.id==='packen')[0], tuete=t.utensilien.some(u=>/tüte/i.test(u.name));
    ok(packen && /Etwa \d+ Minuten/.test(packen.text) && /Geschenktüte/.test(packen.text)===tuete && (tuete || /Zählt dabei ab, was jedes Kind bekommt\./.test(packen.text)), x+': „Taschen packen“ nennt '+(tuete?'die Geschenktüte':'keine Geschenktüte, die es hier nicht gibt')+' („'+packen.text.replace(/^.*gepackt\. /,'')+'“)');
    const innen=P.aufgaben(Object.assign({}, p, {ort:'drinnen'}),lies(x+'/tour.json'),null).filter(a=>a.id==='route')[0], raeume=Object.values(t.varianten.c.st).map(s=>s.wo||'').join(' ');
    ok(innen && innen.titel==='Räume festlegen' && (/Toberaum/.test(innen.kurz) ? /Toberaum/.test(raeume) && /Sofa/.test(raeume) : innen.kurz==='Jede Station bekommt einen Raum'), x+' drinnen: „Räume festlegen“ nennt nur Räume, die es dort gibt („'+innen.kurz+'“)'); }
  // Spiel: Schatz zu Hause, Nebel und Spur kommen aus den Daten des Abenteuers
  ok(/SPIEL\.zuHause/.test(spiel) && /SPIEL\.zuHauseListe/.test(spiel) && /SPIEL\.wegTitel/.test(spiel) && /merken\b[^\n]{0,40}\.hinweis/.test(spiel), 'Spiel liest „zu Hause“, Titel unterwegs und den Hinweis beim Merken aus tour.json');
  for(const x of ['piraten','dino','ritter']){ const sp=lies(x+'/tour.json').spiel; ok(typeof sp.zuHause==='string' && !/Schatz verteilen/.test(sp.zuHause) && /Urkunde/.test(sp.zuHause) && Array.isArray(sp.zuHauseListe) && !/Schatz/.test(sp.zuHauseListe.join()), x+': zu Hause wird kein Schatz mehr verteilt, den es schon an Station 7 gab („'+sp.zuHause+'“)'); }
  ok(lies('einhorn/tour.json').spiel.zuHause===undefined, 'Einhorn: Die Schatzkiste wird weiter zu Hause verteilt');
  const d3=lies('dino/tour.json').stationen[2], r3=lies('ritter/tour.json').stationen[2];
  ok(/Sand/.test(d3.merken.hinweis) && !/Nebel/.test(d3.merken.hinweis) && /Buch/.test(r3.merken.hinweis) && !/Nebel/.test(r3.merken.hinweis) && lies('piraten/tour.json').stationen[2].merken.hinweis===undefined, 'Merk-Rätsel: Dino nennt den Sand, Ritter das Buch, Piraten bleiben beim Nebel');
  ok(lies('ritter/tour.json').spiel.wegTitel==='Weiter zur nächsten Station!' && !lies('dino/tour.json').spiel.wegTitel, 'Ritter: unterwegs steht nicht mehr „Folgt der Spur!“, Dino behält seine Spur');
  // Blätter: Ist keine Karte richtig (Piraten und Dino, Station 4), heißt es nicht „auf das Falsche“
  for(const [x,erwartet] of [['piraten','eine Karte'],['dino','eine Karte'],['einhorn','das Falsche']]){ const st=Kern.blaetter(lies(x+'/tour.json'), lies(x+'/papier.json'), {ort:'a', plan:null, thema:x, kinder:6}).filter(z=>z.teil==='stationen'), t=Kern.klartext(st[3].html);
    ok(new RegExp('Zeigt ein Kind auf '+erwartet+', sagt ').test(t), x+', Station 4: „Zeigt ein Kind auf '+erwartet+', sagt …“'); } }

{ // UNICORN-560 bis UNICORN-563: Textfunde aus den vier Schatzsuchen, die sich ohne Entscheidung richten ließen
  const Kern=require('../app/papier-kern.js'), t=x=>JSON.stringify(lies(x)), pi=lies('piraten/tour.json'), ei=lies('einhorn/tour.json'), rp=lies('ritter/papier.json');
  ok(!/sorry/i.test(t('piraten/tour.json')) && /Kniffel entschuldigt sich/.test(pi.stationen[6].planer.was), 'Piraten: „Kniffel entschuldigt sich“, kein Englisch in Eltern-Texten (HPM-2 B2)');
  ok(/Zählt laut mit: Bumm, eins!/.test(pi.stationen[4].kauf.task) && /Zählt laut mit: Bumm, eins!/.test(pi.stationen[4].kauf.c.task) && /Ich zähle mit/.test(pi.stationen[4].say), 'Piraten, Station 5: Kringel sagt „Ich zähle mit“, das Fernrohr zählt nicht, also zählen alle laut mit');
  const d=['a','c'].map(ort=>Kern.klartext(Kern.blaetter(lies('dino/tour.json'), lies('dino/papier.json'), {ort, plan:null, thema:'dino', kinder:6}).filter(z=>z.teil==='stationen')[1].html));
  ok(d.every(x=>/Macht Riesen-Schritte wie ein Dino/.test(x) && !/Lauft in der Spur/.test(x)) && /Keine\. Die Kinder machen die Riesen-Schritte selbst/.test(d[1]), 'Dino auf Papier, Station 2: drinnen kein „Lauft in der Spur!“, es liegt keine da');
  ok(/Komm mit auf Funkels Regenbogen-Abenteuer, eine Einhorn-Schatzsuche/.test(ei.texte.einladungDruck) && /Bei jedem in den Spiegel schauen/.test(JSON.stringify(ei.info['3.0'].b)), 'Einhorn: „eine Einhorn-Schatzsuche“ in der Einladung, „Bei jedem“ Band');
  // Bleibt, wie es war: Der Text einer Zeile der Packliste ist der Schlüssel ihres Hakens (sj.einhorn.liste). „Ein Helfer als Vorausgeher“ in den
  // Grundlisten umzubenennen, nähme Partys von früher den Haken und machte „Taschen packen“ wieder offen. Das Wort wechselt erst mit Umzug der Haken (UNICORN-561).
  const vor=['a','b','c'].map(v=>ei.vorbereitung.liste[v].vorher.find(z=>/Vorausgeher/.test(z.x)).x).join(' | ');
  ok(vor==='Ein Helfer als Vorausgeher, geht 20 Min. früher los | Ein Helfer als Vorausgeher, geht 20 Min. früher los | Ein Helfer als Vorausgeher', 'Einhorn, Grundlisten: Zeile zum Vorausgeher trägt den alten Text, alte Haken bleiben ('+vor+')');
  // Straße: Der Satz stimmt für einen Erwachsenen und für mehrere. Die Regel aus UNICORN-89 bleibt: Ist der zweite als Vorausgeher unterwegs, wartet die Gruppe auf ihn.
  global.location=global.location||{href:'http://localhost/app/party.html'}; global.localStorage=global.localStorage||{getItem:()=>null, setItem(){}, removeItem(){}};
  const PP=require('../app/party.js').Party, s3=ei.stationen[2], pa=(helfer, vorausgeher)=>({thema:'einhorn', ort:'draussen', helfer, vorausgeher, material:'kauf', erledigt:{}, einkauf:{}});
  ok(s3.vorOrt==='Seil auspacken. Ein Erwachsener geht vorn. Seid ihr mehrere, geht einer hinten.' && s3.digital.vorOrt==='Ein Erwachsener geht vorn. Seid ihr mehrere, geht einer hinten.' && !/gehst du/.test(t('einhorn/tour.json')), 'Einhorn, Station 3: Der Satz zur Straße geht auch mit einem Erwachsenen auf, ohne „du“');
  ok(PP.vorOrt(pa(1, false), s3, null, ei)===s3.vorOrt && PP.vorOrt(pa(3, true), s3, null, ei)===s3.vorOrt && /Wartet hier, bis der Vorausgeher bei euch ist/.test(PP.vorOrt(pa(2, true), s3, null, ei)), 'Ein Erwachsener allein und drei Erwachsene: derselbe Satz. Zwei mit Vorausgeher: Die Gruppe wartet auf ihn (wie bisher)');
  ok(/Ein Stein hilft gegen Wind\./.test(rp.erwachsene.amTag[1].a) && /Karte „Burggraben“ liegt an Station 2/.test(rp.erwachsene.amTag[2]) && !/an der Haustür dabei/.test(rp.erwachsene.amTag[2]), 'Ritter, Blatt für Erwachsene: Stein gegen Wind, Karte „Burggraben“ an Station 2, „am Start“ statt „an der Haustür“');
  // Wechsel der Spielart: Welche Stationen andere Texte bekommen, kommt aus den Daten
  const w={}; new Function('window', roh('app/spielart.js'))(w); const satz=w.Spielart.wechsel(ei, 'a', 'b');
  const anders=Object.keys(ei.varianten.b.st).map(k=>+k+1).join();
  ok(anders==='2,4,7' && /Das Spiel nimmt an Station 2, 4 und 7 andere Texte\./.test(satz) && !/und 6/.test(satz), 'Einhorn, Extra einschalten: „an Station 2, 4 und 7“ wie in den Daten (vorher fest „2, 4 und 6“)');
  ok(!/andere Texte/.test(w.Spielart.wechsel(lies('piraten/tour.json'), 'a', 'c')), 'Wechsel nach drinnen: Der Satz zu den Stationen steht nur, wenn die Route bleibt'); }

{ // UNICORN-567: Party drinnen mit Vorausgeher. Der Plan ließ ihn „20 Minuten vor dem Tourstart losgehen und unterwegs aufbauen“, mit „Vorsprung“.
  global.location=global.location||{href:'http://localhost/app/party.html'}; global.localStorage=global.localStorage||{getItem:()=>null, setItem(){}, removeItem(){}};
  const P=require('../app/party.js').Party, falsch=[];
  for(const x of THEMEN) for(const ort of ['drinnen','draussen']){
    const p={format:1, thema:x, kind:{name:'Mia',alter:6}, datum:'2027-06-12', start:'15:00', kinder:6, helfer:3, vorausgeher:true, ort, ausdrucke:true, material:'kauf', erledigt:{}, einkauf:{}};
    const pt=P.aufgaben(p, lies(x+'/tour.json'), null).find(s=>s.id==='partytag'), teil=pt.teile.filter(Boolean).find(z=>z.id==='vorausgeher');
    if(ort==='drinnen' ? !/20 Minuten vor dem Tourstart, um 15:00 Uhr, geht der Vorausgeher mit der Tasche durch die Räume und baut die Stationen [\d, bisund]+ auf\. Türen zu, damit kein Kind vorher hineinschaut\./.test(pt.text) || /geht der Vorausgeher los|unterwegs|Vorsprung/.test(pt.text)
      : !/20 Minuten vor dem Tourstart geht der Vorausgeher los und baut unterwegs auf\. Der Vorsprung reicht, weil ihr an jeder Station spielt\./.test(pt.text)) falsch.push(x+' '+ort+': '+pt.text);
    if(!teil || teil.minuten!==0 || !/^Mit der Tasche vorgehen und die Stationen /.test(teil.text)) falsch.push(x+' '+ort+': Zeile „Vorausgeher startet“'); }
  ok(!falsch.length, 'Partytag drinnen: Der Vorausgeher baut vor der Tour in den Räumen auf, ohne „los“, „unterwegs“ und „Vorsprung“. Draußen bleibt der Satz'+(falsch.length?': '+falsch.slice(0,3).join(' | '):''));
  const ohne=P.aufgaben({format:1, thema:'einhorn', kind:{name:'Mia',alter:6}, datum:'2027-06-12', start:'15:00', kinder:6, helfer:1, vorausgeher:false, ort:'drinnen', material:'kauf', erledigt:{}, einkauf:{}}, lies('einhorn/tour.json'), null).find(s=>s.id==='partytag');
  ok(!/Vorausgeher/.test(ohne.text), 'Drinnen ohne Vorausgeher: kein Satz über ihn'); }

// ---------- Browser ----------
const L0=53.55, G0=9.95;
const st=i=>({lat:+(L0+i*0.0007).toFixed(6), lng:G0, name:['Haustür','Ecke am Kirchweg','Übergang am Kirchweg','Zaun an der Lindenallee','Kreuzung an der Lindenallee','Wegpunkt am Alten Markt','Bank am Alten Markt'][i], nachMeter:i*70, gefunden:true});
const plan=(t,x)=>Object.assign({format:1, thema:t, variante:'a', kinder:8, adresse:'Musterweg 1, Musterstadt', start:{lat:L0,lng:G0}, richtung:'egal', distanz:500, rundkurs:false, strecke:412, heimweg:412, stand:'2026-12-29T10:00:00Z', stationen:[0,1,2,3,4,5,6].map(st), route:[0,1,2,3,4,5,6].map(i=>[st(i).lat,G0])}, x);
const party=(t,x)=>Object.assign({format:1, thema:t, kind:{name:'Mia',alter:6}, datum:'2027-06-12', start:'15:00', kinder:6, helfer:3, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, material:'gemischt', erledigt:{}, einkauf:{}}, x);
function nachbarschaft(){   // dieselbe erfundene Gegend wie in tests/neuling.test.cjs: 9 mal 9 Wege, Bänke, ein Spielplatz, ein Park
  const N=9, el=[], lat=i=>L0+(i-4)*0.00076, lng=j=>G0+(j-4)*0.00128, nid=(i,j)=>1000+i*N+j; let id=1;
  for(let i=0;i<N;i++){ const a=[], g=[], a2=[], g2=[]; for(let j=0;j<N;j++){ a.push(nid(i,j)); g.push({lat:lat(i),lon:lng(j)}); a2.push(nid(j,i)); g2.push({lat:lat(j),lon:lng(i)}); }
    el.push({type:'way', id:id++, nodes:a, geometry:g, tags:{highway:'residential', name:'Weg '+String.fromCharCode(65+i)}}, {type:'way', id:id++, nodes:a2, geometry:g2, tags:{highway:i%3?'residential':'footway', name:'Gasse '+(i+1)}}); }
  for(let i=0;i<N;i+=2) for(let j=0;j<N;j+=3) el.push({type:'node', id:5000+i*N+j, lat:lat(i), lon:lng(j), tags:{highway:'crossing', crossing:'zebra'}});
  [[1,1],[2,6],[5,2],[6,7],[7,4],[3,3]].forEach(([i,j],k)=>el.push({type:'node', id:6000+k, lat:lat(i)+0.00008, lon:lng(j)+0.0002, tags:{amenity:'bench'}}));
  el.push({type:'node', id:7001, lat:lat(5)+0.0002, lon:lng(5)+0.0004, tags:{leisure:'playground', name:'Spielplatz Mitte'}}, {type:'way', id:8001, center:{lat:lat(6), lon:lng(3)}, tags:{leisure:'park', name:'Stadtpark'}});
  return {version:0.6, elements:el};
}
(async()=>{
  const b=await chromium.launch(), err=[];
  const auf=async(daten, o)=>{ o=o||{};
    const c=await b.newContext({viewport:{width:o.breit||390, height:o.hoch||844}, hasTouch:true, reducedMotion:'reduce', timezoneId:'Europe/Berlin'}); c.setDefaultTimeout(20000);
    const j=(r,x)=>r.fulfill({contentType:'application/json', headers:{'Access-Control-Allow-Origin':'*'}, body:JSON.stringify(x)});
    await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>{ const u=new URL(r.request().url());
      if(/\/adresse$/.test(u.pathname)){ const q=u.searchParams.get('q')||''; return j(r, /Unbekannt/.test(q) ? [] : [{lat:String(L0), lon:String(G0), display_name:q+', Deutschland'}]); }
      if(/overpass|interpreter/.test(u.pathname)) return j(r, nachbarschaft());
      if(/hoehe$/.test(u.pathname)) return j(r, {elevation:u.searchParams.get('latitude').split(',').map((x,i)=>o.huegel ? 10+i*3 : 10)}); return r.abort(); });
    if(o.konto) await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; Object.defineProperty(window, 'KONTO_TEST', {writable:false}); });   // Konto gibt es, niemand ist angemeldet
    await c.addInitScript(d=>{ window.KONTO_TEST={url:'',key:''}; window.print=()=>{}; if(!/^http/.test(location.protocol)) return; if(!localStorage.getItem('__da')){ localStorage.setItem('__da','1'); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); } }, daten||{});
    const p=await c.newPage(); p.on('pageerror', e=>err.push(e.message)); if(o.uhr) await p.clock.setFixedTime(new Date(o.uhr)); return p; };
  const DOM={waitUntil:'domcontentloaded'};   // Druckseite: nicht auf alle Bilder warten, geprüft wird nur die Liste
  const bereit=p=>p.waitForSelector('#strecke-kurz:not(:empty)');   // erst dann hängen die Knöpfe des Planers (KM-50: auf etwas warten, nicht auf eine Zeit)
  const planen=async(p, adresse)=>{ await bereit(p); await p.fill('#adresse', adresse||'Musterweg 1, Musterstadt'); await p.keyboard.press('Escape'); await p.click('#planen'); await p.waitForSelector('.pin', {state:'attached'}); await p.waitForFunction(()=>/bis zum Ziel/.test(document.getElementById('k-kurz').textContent)); };

  const faelle=[
    async()=>{   // UNICORN-554: Meldung zur fehlenden Adresse, Länge, ein Satz zum Ort, Minuten, flache Strecke
      const p=await auf(); await p.goto(B+'planer.html?thema=piraten&ziel=wahl'); await bereit(p); await p.click('#planen'); await p.waitForFunction(()=>document.getElementById('status').textContent!=='');
      const fehlt=await p.innerText('#status'); await p.fill('#adresse','M'); const weg=await p.innerText('#status');
      ok(/Bitte eine Startadresse/.test(fehlt) && weg==='', 'Ohne Adresse geplant: Die Meldung verschwindet, sobald getippt wird');
      await p.fill('#adresse','Unbekannt 7, Musterstadt'); await p.keyboard.press('Escape'); await p.click('#planen'); await p.waitForFunction(()=>/finden wir nicht/.test(document.getElementById('status').textContent));
      await p.fill('#adresse','Unbekannt 7, Musterstad'); ok(/finden wir nicht/.test(await p.innerText('#status')), 'Andere Meldungen bleiben beim Tippen stehen');
      await planen(p);
      const lang=await p.innerText('#laenge-hinweis'), ist=await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.plan.piraten')).strecke);
      ok(ist<700 && lang===ist+' m statt 800 m: Dort liegt ein guter Platz für den Schluss. Länger? „Andere Route“.' && await p.isVisible('#laenge-hinweis'), '800 m eingestellt, '+ist+' m bekommen: „'+lang+'“');
      // Der Satz steht an der Stelle des Tipps zum Ziehen und ist nicht höher: Das Blatt wächst nicht, die Karte bleibt so groß wie vorher
      const hoch=await p.evaluate(()=>{ const h=document.getElementById('laenge-hinweis'), t=document.getElementById('zieh-tipp'), hh=h.getBoundingClientRect().height; h.hidden=true; t.hidden=false; const th=t.getBoundingClientRect().height; h.hidden=false; t.hidden=true; return [hh, th]; });
      ok(await p.isHidden('#zieh-tipp') && await p.isHidden('#rueck-zeile') && hoch[0]>0 && hoch[0]<=hoch[1], 'Der Satz ersetzt den Tipp zum Ziehen und ist nicht höher ('+hoch.join(' und ')+' px)');
      await p.click('#anders'); await p.waitForSelector('#rueck-zeile:not([hidden])');
      ok(await p.isHidden('#laenge-hinweis') && await p.isHidden('#zieh-tipp'), 'Nach „Andere Route“ steht dort „Vorige Route zurückholen“, sonst nichts');
      await p.click('#rueckgaengig'); await p.waitForSelector('#laenge-hinweis:not([hidden])'); ok(await p.isHidden('#rueck-zeile') && await p.isHidden('#zieh-tipp'), 'Zurückgeholt: Der Satz zur Länge steht wieder da');
      // Station ohne passenden Ort: der gesuchte Ort steht einmal da
      const ersatz=await p.evaluate(()=>{ const pl=JSON.parse(localStorage.getItem('sj.plan.piraten')); return pl.stationen.findIndex((s,i)=>i>0 && !s.gefunden); });
      if(ersatz>0){ await p.evaluate(i=>document.querySelector('#liste button[data-i="'+i+'"]').click(), ersatz); const t=await p.innerText('#st-text');
        ok(!/Gesucht war/.test(t) && /Passt so\. Wer mag, zieht die Station an eine Stelle, die besser passt\./.test(t) && (t.match(/Passt gut:/g)||[]).length===1, 'Station '+(ersatz+1)+' ohne passenden Ort: kein „Gesucht war“, der Ort steht einmal unter „Passt gut“'); }
      else ok(false, 'Erfundene Gegend hat keine Station ohne passenden Ort mehr, der Fall prüft nichts');
      // Papier oder Tablet noch offen: kein Gerät als gegeben
      const tipp=await p.textContent('.tipp-info .tipp'); ok(/Spielt ihr später mit Tablet/.test(tipp) && !/Fernrohr|Spiegel/.test(tipp), 'Weg noch offen: „So bedient ihr die Karte“ nennt kein Fernrohr');
      // Minuten und Höhe
      const dauer=await p.textContent('#k-dauer'), heim=await p.textContent('#k-heim-min'), alles=await p.textContent('#sheet');
      ok(/^etwa \d+ Min\.$/.test(dauer) && /^etwa \d+ Min\./.test(heim) && !/\d min\b/.test(alles), 'Minuten heißen im Blatt „Min.“: „'+dauer+'“, „'+heim+'“');
      ok(!/m hoch|Höhe \d/.test(alles) && await p.evaluate(()=>getComputedStyle(document.getElementById('profil')).display==='none'), 'Flache Strecke: keine „Höhe 10 bis 10 m“, kein „10 m hoch“');
      await p.context().close(); },
    async()=>{   // UNICORN-554: Was bleibt, wie es war
      const p=await auf({}, {huegel:true}); await p.goto(B+'planer.html?thema=einhorn&ziel=karten'); await planen(p);
      ok(await p.isHidden('#laenge-hinweis') && await p.textContent('#laenge-hinweis')==='' && await p.isVisible('#zieh-tipp'), 'Einhorn, 500 m eingestellt und rund 500 m bekommen: kein Satz zur Länge, der Tipp zum Ziehen steht da');
      await p.evaluate(()=>{ document.getElementById('mehr').open=true; document.querySelector('#liste button[data-i="1"]').click(); });
      ok(/· Höhe \d+ m/.test(await p.innerText('#st-text')) && /Höhe \d+ bis \d+ m/.test(await p.textContent('#profil')) && await p.evaluate(()=>getComputedStyle(document.getElementById('profil')).display!=='none'), 'Mit Hügeln: Höhe an der Station und im Profil');
      const q=await auf({'sj.party.einhorn':party('einhorn'), 'sj.plan.einhorn':plan('einhorn',{kartenDa:1, mitKarte:1})}); await q.goto(B+'planer.html?thema=einhorn'); await q.waitForSelector('.pin', {state:'attached'});
      ok(/dasselbe Gerät, das bei der Tour der Spiegel ist/.test(await q.textContent('.tipp-info .tipp')), 'Party mit Tablet: Der Rat zum Gerät steht wie bisher da');
      await p.context().close(); await q.context().close(); },
    async()=>{   // UNICORN-555: Party auf Papier mit Plan B
      const pa=party('piraten',{material:'papier', planB:true}), p=await auf({'sj.party.piraten':pa, 'sj.plan.piraten':plan('piraten',{kartenDa:1, mitKarte:1}), 'sj.papier.piraten':{ort:'a', druck:'sw'}});
      await p.goto(B+'party.html?thema=piraten#s-karten'); await p.waitForSelector('#planb-blaetter');
      const t=await p.innerText('#planb-blaetter'), ziel=await p.getAttribute('#planb-blaetter a', 'href');
      ok(/Plan B/.test(t) && /Blatt für Erwachsene/.test(t) && /Seekarte/.test(t) && /Stationskarten/.test(t) && /papier\.html\?thema=piraten&ort=drinnen/.test(ziel), 'Schritt „Alles ausdrucken“: Plan B nennt die drei Blätter für drinnen und führt hin („'+t.replace(/\s+/g,' ').slice(0,90)+'…“)');
      await p.goto(B+'party.html?thema=piraten#s-partytag'); await p.waitForSelector('#umschalten');
      const vor=await p.innerText('.karte.planb'); ok(!/das Spiel läuft drinnen/.test(vor) && /mit den Blättern für drinnen/.test(vor), 'Partytag auf Papier: „Plan B bereit“ sagt nicht mehr „das Spiel läuft drinnen“');
      await p.click('#umschalten'); await p.waitForFunction(()=>/Plan B aktiv/.test(document.querySelector('.karte.planb').innerText));
      const nach=await p.innerText('.karte.planb'), link=await p.getAttribute('.karte.planb a', 'href').catch(()=>null);
      ok(/Blatt für Erwachsene/.test(nach) && /Stationskarten/.test(nach) && /papier\.html\?thema=piraten&ort=drinnen/.test(link||''), 'Nach „Drinnen spielen“: Die Blätter für drinnen stehen mit Link dabei');
      // Die Druckseite folgt der Party, auch wenn das Gerät sich „draußen“ gemerkt hat (die Wahl „Schwarz-Weiß“ schrieb den Ort mit)
      await p.goto(B+'papier.html?thema=piraten', DOM); await p.waitForSelector('#pp-liste .zd-zeile');
      ok(await p.getAttribute('.pp-wahl [data-ort="c"]','aria-pressed')==='true' && await p.getAttribute('.pp-wahl [data-druck="sw"]','aria-pressed')==='true' && !/Wegkarten/.test(await p.innerText('#pp-liste')), 'Druckseite der Party: drinnen wie die Party, Schwarz-Weiß bleibt gemerkt');
      await p.goto(B+'papier.html?thema=piraten&ort=draussen', DOM); await p.waitForSelector('#pp-liste .zd-zeile'); ok(await p.getAttribute('.pp-wahl [data-ort="a"]','aria-pressed')==='true', 'Die Adresse mit ?ort= geht weiter vor');
      await p.context().close();
      // Mit Tablet und ohne Plan B bleibt alles, wie es war
      const q=await auf({'sj.party.piraten':party('piraten',{planB:true}), 'sj.plan.piraten':plan('piraten',{kartenDa:1, mitKarte:1})}); await q.goto(B+'party.html?thema=piraten#s-partytag'); await q.waitForSelector('#umschalten');
      ok(/Regen\? Ein Tipp, und das Spiel läuft drinnen\./.test(await q.innerText('.karte.planb')) && !(await q.locator('.karte.planb a').count()), 'Mit Tablet: „Ein Tipp, und das Spiel läuft drinnen.“ bleibt');
      const r=await auf({'sj.party.piraten':party('piraten',{material:'papier', planB:false}), 'sj.plan.piraten':plan('piraten',{kartenDa:1, mitKarte:1})}); await r.goto(B+'party.html?thema=piraten#s-karten'); await r.waitForSelector('#karten-kachel, .kachel');
      ok(!(await r.locator('#planb-blaetter').count()), 'Ohne Plan B steht im Schritt nichts von Blättern für drinnen'); await q.context().close(); await r.context().close(); },
    async()=>{   // UNICORN-556, Fund 1: im Schnellstart alles gedruckt, dann die Party angelegt
      const p=await auf({'sj.plan.einhorn':plan('einhorn',{weg:'schnell', gedruckt:1})}); await p.goto(B+'party.html?thema=einhorn'); await p.waitForSelector('#name');
      await p.fill('#name','Lena'); await p.fill('#alter','4'); await p.fill('#datum','2027-06-12'); await p.click('#weiter'); await p.waitForFunction(()=>/Schritten erledigt/.test(document.body.innerText));
      const t=await p.innerText('main'); ok(/3 von 9 Schritten erledigt/.test(t) && !/ALS NÄCHSTES\s*Eure Karten/i.test(t) && /Eure Karten\s*erledigt/i.test(t), 'Schnellstart gedruckt, Party angelegt: „Eure Karten“ ist erledigt, 3 von 9');
      await p.context().close();
      const q=await auf({'sj.plan.einhorn':plan('einhorn',{weg:'schnell'})}); await q.goto(B+'party.html?thema=einhorn'); await q.waitForSelector('#name');
      await q.fill('#name','Lena'); await q.fill('#alter','4'); await q.fill('#datum','2027-06-12'); await q.click('#weiter'); await q.waitForFunction(()=>/Schritten erledigt/.test(document.body.innerText));
      ok(/2 von 9 Schritten erledigt/.test(await q.innerText('main')), 'Ohne Drucken bleibt „Eure Karten“ offen, 2 von 9'); await q.context().close(); },
    async()=>{   // UNICORN-556, Fund 2 und 4: Start der App
      const alle={}; THEMEN.forEach(t=>{ alle['sj.plan.'+t]=plan(t,{weg:'schnell'}); });
      const p=await auf(alle); await p.goto(B+'#/'); await p.waitForSelector('.handy .noch-mehr-neu');
      const titel=await p.innerText('.handy .noch-mehr-neu h2'), kacheln=await p.locator('.handy .noch-mehr-neu .kacheln > *').count();
      ok(titel==='Kommt bald' && kacheln>=1 && !/Diese Abenteuer passen/.test(await p.innerText('.handy')), 'Alle vier begonnen: Über den „Bald“-Kacheln steht „Kommt bald“ ('+kacheln+' Kacheln)');
      await p.context().close();
      const q=await auf({'sj.plan.einhorn':plan('einhorn',{weg:'schnell'})}, {konto:true}); await q.goto(B+'#/'); await q.waitForSelector('.handy .noch-mehr-neu');
      ok(await q.innerText('.handy .noch-mehr-neu h2')==='Diese Abenteuer passen' && /Nur auf diesem Gerät/.test(await q.innerText('.handy')), 'Eine begonnen: „Diese Abenteuer passen“ und der Hinweis „Nur auf diesem Gerät“ bleiben'); await q.context().close();
      const r=await auf({'sj.plan.einhorn':plan('einhorn',{weg:'schnell', gedruckt:1, geschafft:'2026-12-30T15:00:00.000Z'})}, {konto:true}); await r.goto(B+'#/'); await r.waitForSelector('.handy .noch-mehr-neu');
      const start=await r.innerText('.handy'); await r.goto(B+'#/meine'); await r.waitForFunction(()=>/Geschafft/.test(document.getElementById('haupt').innerText)); const meine=await r.innerText('#haupt');
      ok(!/Nur auf diesem Gerät/.test(start) && !/Nur auf diesem Gerät/.test(meine) && /Funkels Regenbogen/.test(meine), 'Nur eine geschaffte Route: kein Hinweis „Nur auf diesem Gerät“, weder auf dem Start noch unter „Meine Abenteuer“'); await r.context().close(); },
    async()=>{   // UNICORN-556, Fund 3: Menü der Startseite nennt die Party wie die Karten
      const p=await auf({'sj.party.einhorn':party('einhorn',{kind:{name:'Lena',alter:4}}), 'sj.plan.einhorn':plan('einhorn',{kartenDa:1, mitKarte:1})});
      await p.goto(W+'/'); await p.waitForSelector('#kopf-konto.da'); await p.click('#kopf-konto'); const ohne=await p.innerText('#konto-menue');
      ok(/Lenas Party: Funkels Regenbogen/.test(ohne), 'Menü der Startseite, Party-Seite noch nie offen: der alte Text bleibt');
      await p.goto(B+'party.html?thema=einhorn'); await p.waitForFunction(()=>/Schritten erledigt/.test(document.body.innerText)); const karte=await p.innerText('main');
      await p.goto(W+'/'); await p.waitForSelector('#kopf-konto.da'); await p.click('#kopf-konto'); const mit=await p.innerText('#konto-menue');
      ok(/Lenas Einhorn-Party/.test(karte) && /Lenas Einhorn-Party/.test(mit) && !/Lenas Party: /.test(mit), 'Danach nennt das Menü die Party wie die Karten: „Lenas Einhorn-Party“');
      await p.evaluate(()=>{ const x=JSON.parse(localStorage.getItem('sj.party.einhorn')); x.kind.name='Ole'; localStorage.setItem('sj.party.einhorn', JSON.stringify(x)); }); await p.reload(); await p.waitForSelector('#kopf-konto.da'); await p.click('#kopf-konto');
      ok(/Oles Party: Funkels Regenbogen/.test(await p.innerText('#konto-menue')), 'Anderer Name seit dem Merken: kein fremder Name im Menü'); await p.context().close(); },
    async()=>{   // UNICORN-556, Fund 5: Partytag nach der Startzeit
      const heute={datum:'2027-01-02', start:'15:00', material:'papier'};
      const p=await auf({'sj.party.piraten':party('piraten',heute), 'sj.plan.piraten':plan('piraten',{kartenDa:1, mitKarte:1})}, {uhr:'2027-01-02T17:00:00+01:00'}); await p.goto(B+'party.html?thema=piraten'); await p.waitForSelector('#heute');
      const spaet=await p.innerText('#heute'); ok(/Die Tour war für 15:20 Uhr geplant\./.test(spaet) && !/startet um/.test(spaet) && /Starten könnt ihr/.test(spaet), 'Partytag um 17 Uhr: „Die Tour war für 15:20 Uhr geplant.“'); await p.context().close();
      const q=await auf({'sj.party.piraten':party('piraten',heute), 'sj.plan.piraten':plan('piraten',{kartenDa:1, mitKarte:1})}, {uhr:'2027-01-02T10:00:00+01:00'}); await q.goto(B+'party.html?thema=piraten'); await q.waitForSelector('#heute');
      ok(/Die Tour startet um 15:20 Uhr\./.test(await q.innerText('#heute')), 'Partytag um 10 Uhr: „Die Tour startet um 15:20 Uhr.“ bleibt'); await q.context().close(); },
    // UNICORN-557: Druckliste. Dass jedes eigene Blatt aller vier Schatzsuchen einen Zweck in papier.json hat, prüft der Teil ohne Browser.
    // Hier: Die Seite zeigt ihn in jeder Zeile, einmal draußen und einmal drinnen (jede Druckseite kostet rund eine Sekunde Testzeit).
    async()=>{ const p=await auf();
      for(const [x, ort] of [['piraten','draussen'],['einhorn','drinnen']]){ await p.goto(B+'papier.html?thema='+x+'&schnell=1&ort='+ort, DOM); await p.waitForSelector('#pp-liste .zd-zeile');
        const z=(await p.locator('#pp-liste .zd-zeile').allInnerTexts()).map(t=>t.replace(/\s+/g,' ').replace(/ (Drucken|Öffnen)$/,'')), ohne=z.filter(t=>!/Seiten?, \S/.test(t) && !/groß, /.test(t));
        ok(z.length>=6 && !ohne.length, x+' '+ort+': jede der '+z.length+' Zeilen sagt, wofür das Blatt ist'+(ohne.length?': nicht „'+ohne.join('“, „')+'“':'')); }
      await p.context().close(); },
    async()=>{   // UNICORN-557: Seite des Abenteuers, Steckbrief einer Schatzsuche, die erst kommt
      const p=await auf();
      for(const [x,min] of [['einhorn',50],['piraten',60],['dino',55],['ritter',55]]){ await p.goto(B+'#/abenteuer/'+x); await p.waitForSelector('#haupt .held .wer'); await p.waitForFunction(()=>document.querySelectorAll('#haupt .fakten .fakt').length>=6);
        const wer=await p.innerText('#haupt .held .wer'), fakten=await p.innerText('#haupt .fakten');
        ok(wer.includes('7 Stationen · '+min+' Min. plus Heimweg') && fakten.includes(min+' Min. plus Heimweg') && !/\d min\b/.test(wer+fakten) && /\d+ m bis 1,5 km/.test(fakten), x+': Seite des Abenteuers nennt „'+min+' Min. plus Heimweg“ wie der Steckbrief, Strecke „'+(fakten.match(/\d+ m bis 1,5 km/)||[''])[0]+'“'); }
      await p.goto(B+'#/abenteuer/weltraum'); await p.waitForSelector('#haupt .held .wer'); ok(/60 Min\./.test(await p.innerText('#haupt .held .wer')) && !/Heimweg/.test(await p.innerText('#haupt .held .wer')), 'Schatzsuche, die erst kommt: Minuten ohne Heimweg');
      await p.goto(B+'#/alle'); await p.waitForSelector('a[href="#/abenteuer/weltraum"]'); await p.click('a[href="#/abenteuer/weltraum"]'); await p.waitForSelector('#jetzt .sb-bald');
      await p.waitForFunction(()=>{ const d=document.querySelector('#jetzt [data-zeile="dauer"]'); return d && d.textContent; });
      const sb=await p.innerText('#jetzt'); ok(!/Kosten/.test(sb) && /Kommt bald\./.test(sb) && /Herz/.test(sb) && /Meine Abenteuer/.test(sb), 'Steckbrief „Mission Mondkäse“: keine Zeile „Kosten“, dafür „Kommt bald“ und was das Herz tut');
      await p.goto(B+'#/alle'); await p.click('a[href="#/abenteuer/einhorn"]'); await p.waitForFunction(()=>{ const d=document.querySelector('#jetzt [data-zeile="kosten"]'); return d && /kostenlos/.test(d.textContent); });
      ok(!(await p.locator('#jetzt .sb-bald').count()), 'Steckbrief Einhorn: Zeile „Kosten“ wie bisher, kein „Kommt bald“'); await p.context().close(); },
    async()=>{   // UNICORN-558: Blatt „Mehr“ und Fenster „Anmelden“ bleiben nicht über einer anderen Seite liegen
      const p=await auf({}, {konto:true}), offen=()=>p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.className).join());
      await p.goto(B+'#/'); await p.waitForSelector('.handy .noch-mehr-neu'); await p.goto(B+'#/alle'); await p.waitForSelector('a[href="#/abenteuer/einhorn"]');
      await p.click('button.mn-mehr'); await p.waitForSelector('dialog.mn-blatt[open]'); await p.goBack(); await p.waitForFunction(()=>location.hash==='#/');
      ok(await offen()==='', 'Blatt „Mehr“ offen, im Browser zurück: Die Seite wechselt zum Start, das Blatt ist zu');
      await p.goto(B+'#/alle'); await p.waitForSelector('a[href="#/abenteuer/einhorn"]'); await p.click('button.kopf-konto'); await p.waitForSelector('dialog.konto-dlg[open]'); await p.goBack(); await p.waitForFunction(()=>location.hash==='#/');
      ok(await offen()==='', 'Fenster „Anmelden“ offen, im Browser zurück: Das Fenster ist zu');
      await p.goto(B+'#/alle'); await p.waitForSelector('a[href="#/abenteuer/einhorn"]'); await p.click('button.mn-mehr'); await p.waitForSelector('dialog.mn-blatt[open]');
      await p.click('dialog.mn-blatt [data-m-blatt="einstellungen"]'); await p.waitForURL(/einstellungen\.html/); ok(true, 'Ein Tipp auf „Einstellungen“ im Blatt geht wie bisher');
      await p.context().close(); },
  ];
  await Promise.all([0,1,2,3].map(async()=>{ for(let x; x=faelle.shift();) try{ await x(); }catch(e){ ok(false, 'Abbruch: '+String(e.message).slice(0,300)); } }));
  ok(!err.length, 'Keine Skriptfehler'+(err.length?': '+err.slice(0,3).join(' | '):'')); await b.close(); console.log(f ? '\n'+f+' FEHLER' : '\nalles ok'); process.exit(f?1:0);
})();
