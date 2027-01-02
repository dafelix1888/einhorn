// Funde aus dem Neuling-Durchgang (Felix, 29. Dezember 2026, UNICORN-529 bis UNICORN-534): Angaben, die nicht stimmten, Entwürfe,
// die man nicht wiederfand, Längen, die nur den Hinweg meinten, Aufgaben auf Papier mit Lücken. Jeder Fall war vorher rot.
// Dazu UNICORN-543 (30. Dezember): neue Route über eine Party oder einen Schnellstart, Orte ohne Platz, Strecke und Dauer mit Heimweg.
const { chromium }=require('playwright'), fs=require('fs'), path=require('path');
const W=process.env.BASIS||'http://localhost:8765', B=W+'/app/', R=path.join(__dirname,'..');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const lies=n=>JSON.parse(fs.readFileSync(path.join(R,'app/themen',n),'utf8')), THEMEN=['einhorn','piraten','dino','ritter'];

// ---------- Ohne Browser: Straßennamen im Satz (UNICORN-531) ----------
const K=require('../app/planer-kern.js');
[['Bei der Alten Mühle','Bei der Alten Mühle'],['Hinter den Höfen','Hinter den Höfen'],['Alter Markt','am Alten Markt'],['Lange Reihe','an der Langen Reihe'],['Neues Tor','am Neuen Tor'],['Alter Park','im Alten Park'],
 ['Hamburger Straße','an der Hamburger Straße'],['Altenaer Straße','an der Altenaer Straße'],['Neustraße','an der Neustraße'],['Kirchweg','am Kirchweg'],['Am Markt','Am Markt']]
  .forEach(([n,an])=>ok(K.praeposition(n).an===an, '„'+n+'“ → „'+K.praeposition(n).an+'“'));
// UNICORN-553 (31. Dezember): Grundwort vorn („Straße des Friedens“), weibliche Namen, die die Liste nicht kannte, Mehrzahl, „Zu den …“.
// Jeder Name mit „an“ und „zu“, weil beide auf den Blättern stehen („Ecke an der …“, „weiter zur …“).
[['Straße des Friedens','an der Straße des Friedens','zur Straße des Friedens'],['Straße der Jugend','an der Straße der Jugend','zur Straße der Jugend'],['Straße des 17. Juni','an der Straße des 17. Juni','zur Straße des 17. Juni'],
 ['Allee der Kosmonauten','an der Allee der Kosmonauten','zur Allee der Kosmonauten'],['Brücke der Einheit','an der Brücke der Einheit','zur Brücke der Einheit'],['Straße am See','an der Straße am See','zur Straße am See'],
 ['Planstraße A','an der Planstraße A','zur Planstraße A'],['Ringstraße Nord','an der Ringstraße Nord','zur Ringstraße Nord'],['Hauptstraße 12','an der Hauptstraße 12','zur Hauptstraße 12'],['Gasse 4','an der Gasse 4','zur Gasse 4'],
 ['Kolonie Abendruh','an der Kolonie Abendruh','zur Kolonie Abendruh'],['Platz der Einheit','am Platz der Einheit','zum Platz der Einheit'],['Weg zum See','am Weg zum See','zum Weg zum See'],['Weg B','am Weg B','zum Weg B'],
 ['Park der Jugend','im Park der Jugend','in den Park der Jugend'],['Heide Park','im Heide Park','in den Heide Park'],
 ['Obermühle','an der Obermühle','zur Obermühle'],['Sternschanze','an der Sternschanze','zur Sternschanze'],['Lehmkuhle','an der Lehmkuhle','zur Lehmkuhle'],['Siedlung','an der Siedlung','zur Siedlung'],
 ['Gartenstadt','an der Gartenstadt','zur Gartenstadt'],['Kuhweide','an der Kuhweide','zur Kuhweide'],['Landwehr','an der Landwehr','zur Landwehr'],['Dorfstr.','an der Dorfstr.','zur Dorfstr.'],['Dicke Eiche','an der Dicken Eiche','zur Dicken Eiche'],
 ['Wallanlagen','an den Wallanlagen','zu den Wallanlagen'],['Kolonnaden','an den Kolonnaden','zu den Kolonnaden'],['Rheinwiesen','an den Rheinwiesen','zu den Rheinwiesen'],['Drei Linden','an den Drei Linden','zu den Drei Linden'],['Hohe Tannen','an den Hohen Tannen','zu den Hohen Tannen'],
 ['Zu den Eichen','Zu den Eichen','Zu den Eichen'],['Oberhalb der Kirche','Oberhalb der Kirche','Oberhalb der Kirche'],
 // bleibt, wie es war
 ['1. Querstraße','an der 1. Querstraße','zur 1. Querstraße'],['Karl-Marx-Allee','an der Karl-Marx-Allee','zur Karl-Marx-Allee'],['Nordring','am Nordring','zum Nordring'],['Wall','am Wall','zum Wall'],['Stadtpark','im Stadtpark','in den Stadtpark'],['Elbufer','am Elbufer','zum Elbufer'],['Schöne Aussicht','an der Schönen Aussicht','zur Schönen Aussicht']]
  .forEach(([n,an,zu])=>{ const p=K.praeposition(n); ok(p.an===an && p.zu===zu, '„'+n+'“ → „'+p.an+'“, „'+p.zu+'“'); });

// ---------- Ohne Browser: Blätter (UNICORN-534) ----------
{ const P=lies('piraten/papier.json'), D=lies('dino/papier.json'), t=x=>JSON.stringify(x);
  ok(P.stationen[2].bereit[1][1].a.includes('nicht zu sehen') && P.stationen[2].bereit[1][1].c.includes('nicht zu sehen'), 'Piraten, Station 3: Das Schild mit der Krone ist vom Rätsel aus nicht zu sehen, draußen und drinnen');
  ok([P,D].every(x=>/Ecke Richtung Station 5/.test(t(x.stationen[3]))), 'Piraten und Dino, Station 4: „nächste Ecke“ heißt Richtung Station 5');
  ok(D.stationen[6].bereit.some(z=>z[0]==='Urkunden'), 'Dino, Station 7: Die Urkunden stehen unter „Das liegt bereit“');
  // Alle Blätter der vier Schatzsuchen: Was im Ablauf vorkommt (Wegkarte, Urkunden), steht vorher unter „Das liegt bereit“
  const Kern=require('../app/papier-kern.js'), punkt=i=>({lat:53.55+i*0.0007, lng:9.95, name:'Ort '+i, nachMeter:i*70, gefunden:true}), sieben=[0,1,2,3,4,5,6];
  for(const x of THEMEN) for(const ort of ['a','c']){
    const pl=ort==='a' ? {thema:x, variante:'a', stationen:sieben.map(punkt), route:sieben.map(i=>[punkt(i).lat,9.95])} : null, l=Kern.blaetter(lies(x+'/tour.json'), lies(x+'/papier.json'), {ort, plan:pl, thema:x, kinder:6}).filter(z=>z.teil==='stationen');
    const wo=l.map(z=>{ const m=(z.html.match(/<div class="pp-bereit">[\s\S]*?<\/dl><\/div>/)||[''])[0]; return {da:Kern.klartext(m), rest:Kern.klartext(z.html.replace(m,''))}; }), fehlt=[];
    wo.forEach((z,i)=>{ const nr=(z.rest.match(/bekommen die Kinder Wegkarte (\d)/)||[])[1]; if(nr && !new RegExp('Wegkarte '+nr).test(z.da)) fehlt.push('Station '+(i+1)+' Wegkarte'); });
    if(!wo.slice(-2).some(z=>/Urkunden/.test(z.da))) fehlt.push('Schluss Urkunden');
    ok(l.length===8 && !fehlt.length && (ort==='c' || wo.filter(z=>/Wegkarte \d/.test(z.da)).length===6), x+(ort==='a'?', draußen':', drinnen')+': alles Nötige unter „Das liegt bereit“'+(fehlt.length?': fehlt '+fehlt.join(', '):'')); }
  ok(!/Schlüsselbund/.test(t(P)), 'Piraten: Zum Klappern reicht, was da ist');
  ok(THEMEN.every(x=>{ const e=lies(x+'/papier.json').erwachsene; return /Stift/.test(t(e.braucht)) && /ohne Einladen/.test(e.vorherTitel); }), 'Blatt für Erwachsene: Schere und Stift, die Minuten zählen das Einladen nicht mit'); }
// ---------- Ohne Browser: gleicher Knopf, gleicher Weg (UNICORN-533) ----------
{ const alle=[].concat(...fs.readdirSync(path.join(R,'ideen')).filter(n=>/\.html$/.test(n)).map(n=>'ideen/'+n), THEMEN.map(t=>t+'/index.html'));
  const falsch=alle.filter(n=>[...fs.readFileSync(path.join(R,n),'utf8').matchAll(/<a\b[^>]*href="([^"]*planer\.html[^"]*)"[^>]*>(?:<[^>]+>)*Route für eure Straße planen/g)].some(m=>!/ziel=karten/.test(m[1])));
  ok(alle.length>14 && !falsch.length, '„Route für eure Straße planen“ führt auf allen '+alle.length+' Seiten in den Schnellstart'+(falsch.length?': '+falsch.join(', '):''));
  const ohne=['index.html','start/index.html','app/index.html'].concat(THEMEN.map(t=>t+'/index.html')).filter(n=>/nur einen Drucker und eine Schere/.test(fs.readFileSync(path.join(R,n),'utf8')));
  ok(!ohne.length, 'Überall „einen Drucker, eine Schere und einen Stift“'+(ohne.length?': '+ohne.join(', '):'')); }
// ---------- Ohne Browser: Verspricht der Plan Urkunden, stehen sie in der Packliste (UNICORN-544) ----------
{ global.location={href:'http://localhost/app/party.html', search:''}; const P=require('../app/party.js').Party, KAUF=['kauf','selbst','gemischt',''];
  for(const x of THEMEN){ const t=lies(x+'/tour.json'), falsch=[]; let ja=0, nein=0;
    for(const m of KAUF.concat('digital','papier','letzte')) for(const ort of ['draussen','drinnen']){
      const p={thema:x, kind:{name:'Mia',alter:6}, datum:'2027-06-12', start:'15:00', kinder:6, helfer:3, vorausgeher:true, ort, ausdrucke:true, erledigt:{}, einkauf:{}, material:m==='letzte' ? 'gemischt' : m, materialJe:m==='letzte' ? {6:'digital'} : undefined};
      const plan=P.aufgaben(p,t,null).filter(a=>a.id==='partytag')[0].teile.filter(a=>a.id==='urkunden')[0], s=P.packStand(p,t), u=[].concat(...s.liste.gruppen.map(g=>g.items)).filter(i=>/Urkunde/.test(i.x)), verspricht=/Zu Hause bekommt jedes Kind seine Urkunde/.test(plan.text), wo=(m||'ohne Wahl')+' '+ort;
      if(verspricht!==KAUF.includes(m) || u.length!==(verspricht ? 1 : 0) || u.some(i=>i.druck!=='urkunden' || !i.extra)) falsch.push(wo);
      if(m==='papier' && !/bei euren Blättern/.test(plan.text)) falsch.push(wo+' (wo liegt sie?)');
      if(verspricht) ja++; else nein++;
      // Eine Party, die vorher fertig gepackt war, bleibt es: Die neue Zeile zählt nicht bei „n von m nötigen“
      const alt={}; s.liste.schluessel.forEach(k=>{ alt[k]=true; }); if(u.length && (alt[u[0].key] || s.noetig!==s.liste.gruppen.reduce((n,g)=>n+g.items.filter(i=>!i.extra).length,0))) falsch.push(wo+' (Zählung)');
      if(P.vorbereitungsListe(t, P.variante(p), 6).schluessel.length!==s.noetig) falsch.push(wo+' (andere Zahl als im Spiel)'); }
    ok(!falsch.length && ja===8 && nein===6, x+': Plan und Packliste sind sich bei den Urkunden einig, auch digital, auf Papier und mit digitaler letzter Station'+(falsch.length?': falsch '+falsch.join(', '):'')); } }

// ---------- Ohne Browser: Freiwilliges zählt in der Packliste nicht als nötig (UNICORN-552) ----------
// Vorher: Sobald ein Material-Weg gewählt war (jede neue Party: „Gemischt“), zählten Powerbank, Snack und „Wer mag …“ bei „n von m nötigen gepackt“ mit.
{ const P=require('../app/party.js').Party, FREI=/^(Powerbank|Regenbogen-Snack|Wer mag\b)/;
  for(const x of THEMEN){ const falsch=[]; let frei=0;
    for(const m of ['', 'kauf','selbst','gemischt','digital','papier']) for(const ort of ['draussen','drinnen']){
      const t=lies(x+'/tour.json'), p={thema:x, kind:{name:'Mia',alter:6}, kinder:8, helfer:3, vorausgeher:true, ort, ausdrucke:true, erledigt:{}, einkauf:{}, material:m}, s=P.packStand(p,t), alle=[].concat(...s.liste.gruppen.map(g=>g.items)), wo=(m||'ohne Wahl')+' '+ort;
      alle.filter(i=>FREI.test(i.x)).forEach(i=>{ frei++; if(!i.extra || s.liste.schluessel.includes(i.key)) falsch.push(wo+': '+i.x); });
      if(alle.some(i=>/^Wasser/.test(i.x))) falsch.push(wo+': Wasser steht in der Liste');
      if(s.noetig!==alle.filter(i=>!i.extra).length || s.liste.extras!==alle.filter(i=>i.extra).length) falsch.push(wo+': Zählung');
      // Was die Tour braucht, bleibt nötig
      if(m && m!=='papier' && !alle.some(i=>/^Tablet startklar/.test(i.x) && !i.extra)) falsch.push(wo+': Tablet fehlt');
      // Eine Party, die vorher fertig gepackt war (alle alten Haken gesetzt), bleibt es
      if(P.vorbereitungsListe(t, P.variante(p), 8).schluessel.length!==s.noetig) falsch.push(wo+': andere Zahl als im Spiel');
      // Das Spiel füllt die Listen vorher (tour-laden.js). Zeilen ohne „ding“ bekamen dort den Text „undefined“, dann zählte das Spiel
      // Powerbank und Snack als nötig, die Party-Seite nicht: 19 gegen 17. Die Zahl bleibt auch dann gleich.
      Object.values(t.vorbereitung.liste||{}).forEach(l=>[].concat(l.vorher||[], l.mit||[], ...(l.stationen||[]).map(r=>r.d||[])).forEach(i=>{ i.ding=String(i.ding); }));
      if(P.vorbereitungsListe(t, P.variante(p)).schluessel.length!==s.noetig) falsch.push(wo+': andere Zahl im Spiel, wenn „ding“ fehlt'); }
    ok(!falsch.length && frei>=8, x+': Powerbank, Snack und „Wer mag …“ sind in jedem Weg „Extra“ und zählen nicht mit ('+frei+' Zeilen)'+(falsch.length?': falsch '+falsch.slice(0,6).join(', '):'')); }
  const t=lies('einhorn/tour.json'), s=P.packStand({thema:'einhorn', kind:{name:'Mia',alter:6}, kinder:8, helfer:3, vorausgeher:true, ort:'draussen', erledigt:{}, einkauf:{}, material:'digital'}, t);
  ok(s.noetig===1 && s.liste.schluessel[0]==='a|Tablet startklar', 'Einhorn, „Ganz digital“: nötig ist nur das Tablet (vorher 3)');
  ok(!/i\.ding=fuellen\(i\.ding/.test(fs.readFileSync(path.join(R,'app/tour-laden.js'),'utf8').replace(/if\(i\.ding!=null\) i\.ding=fuellen\(i\.ding/g, '')), 'tour-laden.js schreibt in Zeilen ohne „ding“ kein „undefined“'); }

// ---------- Browser ----------
const L0=53.55, G0=9.95;
const st=i=>({lat:+(L0+i*0.0007).toFixed(6), lng:G0, name:['Haustür','Ecke am Kirchweg','Übergang am Kirchweg','Zaun an der Lindenallee','Kreuzung an der Lindenallee','Wegpunkt am Alten Markt','Bank am Alten Markt'][i], nachMeter:i*70, gefunden:true});
const plan=(t,x)=>Object.assign({format:1, thema:t, variante:'a', kinder:8, adresse:'Musterweg 1, Musterstadt', start:{lat:L0,lng:G0}, richtung:'egal', distanz:500, rundkurs:false, strecke:412, heimweg:412, stand:'2026-12-29T10:00:00Z', stationen:[0,1,2,3,4,5,6].map(st), route:[0,1,2,3,4,5,6].map(i=>[st(i).lat,G0])}, x);
const innen=t=>({format:1, thema:t, variante:'c', kinder:6, stationen:[], strecke:0, weg:'schnell', stand:'2026-12-29T10:00:00Z'});
const tag=n=>{ const d=new Date(Date.now()+n*864e5); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); };
const party=(t,x)=>Object.assign({format:1, thema:t, kind:{name:'Mia',alter:6}, datum:tag(20), start:'15:00', kinder:6, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, material:'gemischt', erledigt:{}, einkauf:{}}, x);
function nachbarschaft(){
  const N=9, el=[], lat=i=>L0+(i-4)*0.00076, lng=j=>G0+(j-4)*0.00128, nid=(i,j)=>1000+i*N+j; let id=1;
  for(let i=0;i<N;i++){ const a=[], g=[], a2=[], g2=[]; for(let j=0;j<N;j++){ a.push(nid(i,j)); g.push({lat:lat(i),lon:lng(j)}); a2.push(nid(j,i)); g2.push({lat:lat(j),lon:lng(i)}); }
    el.push({type:'way', id:id++, nodes:a, geometry:g, tags:{highway:'residential', name:'Weg '+String.fromCharCode(65+i)}}, {type:'way', id:id++, nodes:a2, geometry:g2, tags:{highway:i%3?'residential':'footway', name:'Gasse '+(i+1)}}); }
  for(let i=0;i<N;i+=2) for(let j=0;j<N;j+=3) el.push({type:'node', id:5000+i*N+j, lat:lat(i), lon:lng(j), tags:{highway:'crossing', crossing:'zebra'}});
  [[1,1],[2,6],[5,2],[6,7],[7,4],[3,3]].forEach(([i,j],k)=>el.push({type:'node', id:6000+k, lat:lat(i)+0.00008, lon:lng(j)+0.0002, tags:{amenity:'bench'}}));
  el.push({type:'node', id:7001, lat:lat(5)+0.0002, lon:lng(5)+0.0004, tags:{leisure:'playground', name:'Spielplatz Mitte'}}, {type:'way', id:8001, center:{lat:lat(6), lon:lng(3)}, tags:{leisure:'park', name:'Stadtpark'}});
  return {version:0.6, elements:el};
}
// ---------- Ohne Browser: Stationen, die Platz brauchen (UNICORN-543) ----------
const orte=async()=>{
  const wofuer=t=>lies(t+'/tour.json').stationen.map((s,i)=>K.brauchtPlatz(s) ? (i+1)+' '+K.brauchtPlatz(s) : '').filter(Boolean).join();
  ok(wofuer('piraten')==='5 zum Werfen' && wofuer('dino')==='5 zum Hüpfen' && wofuer('ritter')==='5 zum Laufen' && wofuer('einhorn')==='', 'Platz brauchen: Piraten '+wofuer('piraten')+', Dino '+wofuer('dino')+', Ritter '+wofuer('ritter')+', Einhorn keine');
  const los=osm=>K.planen(osm, {start:{lat:L0,lng:G0}, richtung:'egal', distanz:500, stationen:lies('piraten/tour.json').stationen}), leer={elements:nachbarschaft().elements.filter(x=>x.type!=='way' || x.nodes)}, a=(await los(leer)).stationen[4];
  const wiese=(await los({elements:leer.elements.concat({type:'way', id:8900, center:{lat:a.lat, lon:a.lng}, tags:{landuse:'meadow'}})})).stationen[4], rasen=(await los({elements:leer.elements.concat({type:'way', id:8900, center:{lat:a.lat, lon:a.lng}, tags:{landuse:'grass'}})})).stationen[4];
  ok(!a.platz && a.gefunden && wiese.platz==='Wiese' && wiese.hinweis==='Wiese' && !rasen.platz, 'Station 5 an der Ecke hat keinen Platz, an einer Wiese schon, an einem Rasenstreifen nicht'); };
(async()=>{
  await orte();
  const b=await chromium.launch(), err=[];
  const auf=async(daten, o)=>{ o=o||{};
    const c=await b.newContext({viewport:{width:o.breit||390, height:o.hoch||844}, hasTouch:true, reducedMotion:'reduce', timezoneId:'Europe/Berlin'}); c.setDefaultTimeout(20000);
    const j=(r,x)=>r.fulfill({contentType:'application/json', headers:{'Access-Control-Allow-Origin':'*'}, body:JSON.stringify(x)}), fragen=[];
    await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>{ const u=new URL(r.request().url());
      if(/\/adresse$/.test(u.pathname)){ fragen.push(u.searchParams.get('q')); return j(r, (o.adressen||{})[u.searchParams.get('q')]||[]); }
      if(/overpass|interpreter/.test(u.pathname)) return j(r, nachbarschaft()); if(/hoehe$/.test(u.pathname)) return j(r, {elevation:u.searchParams.get('latitude').split(',').map(()=>10)}); return r.abort(); });
    if(o.konto) await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; Object.defineProperty(window, 'KONTO_TEST', {writable:false}); }); await c.addInitScript(d=>{ window.KONTO_TEST={url:'',key:''}; if(!/^http/.test(location.protocol)) return; if(!localStorage.getItem('__da')){ localStorage.setItem('__da','1'); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); } }, daten||{});
    const p=await c.newPage(); p.fragen=fragen; p.on('pageerror', e=>err.push(e.message)); return p; };
  const plan0=(p,t)=>p.evaluate(t=>JSON.parse(localStorage.getItem('sj.plan.'+t)||'null'), t);
  const zeile=(p,n)=>p.evaluate(n=>{ const s=[...document.querySelectorAll('.voreins summary')].filter(x=>x.innerText.trim().startsWith(n))[0]; return s ? s.innerText.replace(/\s+/g,' ') : ''; }, n);

  const faelle=[
    async()=>{   // UNICORN-529: „Lieber drinnen“ nach einem Besuch auf der Party-Seite
      const p=await auf({'sj.plan.ritter':plan('ritter')});
      await p.goto(B+'party.html?thema=ritter'); await p.fill('#name','Toni'); await p.click('[data-z="kinder"][data-d="1"]'); ok(/Draußen/.test(await zeile(p,'Spielart')), 'Party angelegt: zuerst „Draußen“ wie im Planer');
      await p.goto(B+'planer.html?thema=ritter'); await p.click('#start-pille'); await p.click('#spielart-aendern'); await p.waitForURL(/party/); await p.waitForSelector('#name');
      ok(/Spielart Drinnen/.test(await zeile(p,'Spielart')) && await p.inputValue('#name')==='Toni' && await p.locator('.zaehlzeile b[aria-live]').first().innerText()==='9', 'Danach im Planer „Lieber drinnen“: Die Party ist drinnen, Name und Kinderzahl sind noch da');
      await p.reload(); await p.waitForSelector('#name'); ok(/Spielart Drinnen/.test(await zeile(p,'Spielart')), 'Neu geladen: bleibt drinnen');
      await p.evaluate(()=>{ [...document.querySelectorAll('.voreins summary')].filter(x=>/^Spielart/.test(x.innerText.trim()))[0].click(); }); await p.click('[data-spielart="draussen"]'); await p.reload(); await p.waitForSelector('#name');
      ok(/Spielart Draußen/.test(await zeile(p,'Spielart')), 'Auf der Party-Seite selbst gewechselt: Diese Wahl gilt, der Planer überschreibt sie nicht'); await p.context().close(); },
    async()=>{   // UNICORN-529: Schnellstart drinnen ohne Gerät und Adresse; mit Tablet bleibt der alte Satz
      const p=await auf(); for(const t of THEMEN){ await p.goto(B+'planer.html?thema='+t+'&ziel=karten&ort=drinnen'); await p.waitForSelector('.wahl-zeile'); await p.waitForSelector('#ziel-satz');
        const x=await p.innerText('main, body'); ok(/Jeder Raum ist eine Station/.test(x) && !/Station öffnen|GPS|Adresse|im Spiegel|im Fernrohr|in der Lupe|im Zauberbuch/.test(x), t+' Schnellstart drinnen: kein Gerät, kein GPS, keine Adresse'); }
      await p.goto(B+'planer.html?thema=piraten&ort=drinnen'); await p.waitForSelector('.wahl-zeile'); await p.waitForFunction(()=>/Fernrohr/.test(document.getElementById('drinnen').innerText)); ok(true, 'Ganze Party drinnen: „Station öffnen“ im Fernrohr steht weiter da');
      // UNICORN-531: Länge
      const kurz=async u=>{ await p.goto(B+u); await p.waitForSelector('#strecke-kurz:not(:empty)'); return [await p.innerText('#strecke-kurz'), await p.textContent('#distanz-hinweis')]; };
      const e=await kurz('planer.html?thema=einhorn&ort=draussen'), d=await kurz('planer.html?thema=dino&ort=draussen');
      ok(/500 m bis zum Ziel/.test(e[0]) && /700 m bis zum Ziel/.test(d[0]), 'Strecke: „500 m bis zum Ziel“ und „700 m bis zum Ziel“');
      ok(/gut 500 m/.test(e[1]) && /Ab 4 Jahren gehen gut 700 m\. Mit Kleineren lieber 500 m\./.test(d[1]), 'Der Rat passt zur Voreinstellung: „'+d[1]+'“');
      await p.evaluate(()=>{ document.getElementById('sek-strecke').open=true; document.querySelector('#form [data-f="true"]').click(); }); ok(/1,4 km ganze Runde/.test(await p.innerText('#strecke-kurz')) && /1,4 km/.test(await p.innerText('#distanz-hinweis')), 'Rundkurs: „1,4 km ganze Runde“');
      // UNICORN-543: der ganze Weg mit Heimweg und die Dauer für beides, 40 Minuten Spielen und 1,4 km mit 35 m je Minute
      const rund=await p.innerText('#strecke-ganz'); await p.click('#form [data-f="false"]'); const hin=await p.innerText('#strecke-ganz'); await p.evaluate(()=>{ const d=document.getElementById('distanz'); d.value=300; d.dispatchEvent(new Event('input')); }); const kleiner=await p.innerText('#strecke-ganz');
      ok(hin==='Mit Heimweg 1,4 km · etwa 1 Std. 20' && rund==='Mit Heimweg etwa 1 Std. 20' && kleiner==='Mit Heimweg 600 m · etwa 55 Min.', 'Eingabe: „'+hin+'“, Rundkurs „'+rund+'“, 300 m „'+kleiner+'“'); await p.context().close(); },
    async()=>{   // UNICORN-529: Adresse
      const treffer=[{lat:String(L0), lon:String(G0), display_name:'Marktplatz, Musterstadt, Deutschland'}];
      const p=await auf({}, {adressen:{'Marktplatz, Musterstadt':treffer, 'Rathausplatz 1, Musterstadt':[{lat:String(L0), lon:String(G0), display_name:'Rathausplatz, Musterstadt, Deutschland'}], 'Hof 3, Musterstadt':[{lat:String(L0), lon:String(G0), display_name:'3, Hof, Musterstadt, Deutschland'}]}});
      const los=async a=>{ await p.goto(B+'planer.html?thema=einhorn&ziel=karten'); await p.evaluate(()=>localStorage.removeItem('sj.plan.einhorn')); await p.reload(); await p.waitForSelector('.wahl-zeile'); await p.fill('#adresse', a); await p.keyboard.press('Escape'); await p.click('#planen'); };
      await los('Unbekannt 7, Musterstadt'); await p.waitForFunction(()=>/finden wir nicht/.test(document.getElementById('status').textContent)); let s=await p.innerText('#status');
      ok(!/den Ort dazu/.test(s) && p.fragen.includes('Unbekannt, Musterstadt'), 'Unbekannt mit Ort: kein Rat „Ort dazuschreiben“, vorher noch ohne Hausnummer gesucht');
      await los('Unbekannt 7'); await p.waitForFunction(()=>/finden wir nicht/.test(document.getElementById('status').textContent)); s=await p.innerText('#status'); ok(/den Ort dazu/.test(s), 'Unbekannt ohne Ort: „Schreibt den Ort dazu“');
      for(const [a,erwartet,wie] of [['Marktplatz 1, Musterstadt',true,'nur ohne Hausnummer gefunden'],['Rathausplatz 1, Musterstadt',true,'Suche kennt nur die Straße'],['Hof 3, Musterstadt',false,'Hausnummer gefunden']]){
        await los(a); await p.waitForSelector('.pin', {state:'attached'}); await p.waitForTimeout(80); const x=await p.innerText('body'); ok(/Eure Hausnummer kennt die Karte nicht/.test(x)===erwartet, a+' ('+wie+'): Hinweis zur Hausnummer '+(erwartet?'steht da':'fehlt')); }
      // UNICORN-530 und 531: Kennzahlen, neue Route, vorige Route
      ok(/bis zum Ziel · etwa \d+ Min\./.test(await p.innerText('#k-kurz')) && /^Mit Heimweg .+ · etwa (\d+ Min\.|\d Std\.( [1-5]0)?)$/.test(await p.innerText('#k-heimweg')), 'Kopf der Karte: '+await p.innerText('#k-kurz')+' / '+await p.innerText('#k-heimweg'));
      const eins=await plan0(p,'einhorn'); ok(await p.isHidden('#rueck-zeile'), 'Erste Route: noch nichts zurückzuholen');
      await p.evaluate(()=>{ const x=JSON.parse(localStorage.getItem('sj.plan.einhorn')); x.gedruckt=1; x.kinder=11; localStorage.setItem('sj.plan.einhorn', JSON.stringify(x)); }); await p.reload(); await p.waitForSelector('.pin', {state:'attached'});
      const vorher=await plan0(p,'einhorn'); await p.waitForTimeout(500); await p.click('#anders'); await p.click('dialog[open] [data-pl="neu"]'); await p.waitForFunction(()=>!document.getElementById('rueck-zeile').hidden);   // schon gedruckt: fragt erst (UNICORN-543)
     
      const zwei=await plan0(p,'einhorn'); ok(JSON.stringify(zwei.route)!==JSON.stringify(vorher.route) && !zwei.gedruckt && /Vorige Route zurückholen/.test(await p.innerText('#rueck-zeile')), '„Andere Route“: neue Route da, „Vorige Route zurückholen“ steht im Blatt');
      await p.click('#rueckgaengig'); const drei=await plan0(p,'einhorn');
      ok(JSON.stringify(drei.route)===JSON.stringify(eins.route) && drei.gedruckt===1 && await p.isHidden('#rueck-zeile') && await p.isVisible('#zieh-tipp'), 'Zurückgeholt: dieselbe Route, schon gedruckt bleibt gedruckt');
      ok((await p.locator('#sheet').innerText()).match(/verschieben/g).length===1 && !/Lila: Hinweg/.test(await p.textContent('#sheet')), 'Genau ein Satz zum Verschieben, keine Farbe „Lila“, die es nur beim Einhorn gibt'); await p.context().close(); },
    async()=>{   // UNICORN-543: Party fertig angelegt, dann von der Startseite eine andere Adresse
      const p=await auf({'sj.party.einhorn':party('einhorn',{erledigt:{karten:true, einladen:true}, erz:'rudi', erzSelbst:true}), 'sj.plan.einhorn':plan('einhorn',{kartenDa:1, mitKarte:1, erz:'rudi', erzSelbst:true})}, {hoch:664, adressen:{'Nebenweg 2, Musterstadt':[{lat:String(L0+.0006), lon:String(G0+.001), display_name:'2, Nebenweg, Musterstadt'}]}});
      const alles=()=>p.evaluate(()=>JSON.stringify([localStorage.getItem('sj.plan.einhorn'), localStorage.getItem('sj.party.einhorn')])), stand=()=>p.evaluate(async()=>{ const t=await (await fetch('themen/einhorn/tour.json')).json(), pa=Party.lesen('einhorn'), pl=Party.plan('einhorn'); return {ein:JSON.stringify(Party.einladungsDaten(pa, pl)), karten:Party.aufgaben(pa, t, pl).filter(a=>a.id==='karten')[0].fertig, w:Party.treffpunkt(pa, pl)}; });
      const frage=p.locator('dialog.pl-frage[open]'), zu=()=>frage.waitFor({state:'detached'}).catch(()=>{}), neu=async()=>{ await p.fill('#adresse','Nebenweg 2, Musterstadt'); await p.keyboard.press('Escape'); await p.click('#planen'); await frage.waitFor({timeout:4000}); };
      const wege=p.waitForResponse(/\/overpass$/); await p.goto(B+'planer.html?thema=einhorn&ziel=wahl'); await p.waitForSelector('.pin', {state:'attached'}); await wege; await p.click('#start-pille'); await p.waitForSelector('#adresse', {state:'visible'});
      const vorher=await alles(), s0=await stand(); await neu(); const t=await frage.innerText();
      ok(/Mias Party/.test(t) && /Einladung ändern sich dann Treffpunkt und Abholzeit/.test(t) && /schon raus/.test(t) && await frage.locator('button').allInnerTexts().then(x=>x.join('|'))==='Alte behalten|Neue Route nehmen', 'Party da, neue Adresse: fragt vorher und nennt Treffpunkt und Abholzeit');
      ok(await frage.evaluate(d=>{ const r=d.getBoundingClientRect(); return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight && d.scrollWidth<=d.clientWidth && [...d.querySelectorAll('button')].every(x=>x.offsetHeight>=44) && document.activeElement.textContent==='Alte behalten'; }), 'Die Frage passt auf 390 × 664, „Alte behalten“ ist vorgewählt');
      const gleich=async()=>{ await zu(); await p.waitForFunction(()=>document.getElementById('adresse').value==='Musterweg 1, Musterstadt', null, {timeout:4000}).catch(()=>{}); return await alles()===vorher && (await stand()).ein===s0.ein && !(await frage.count()) && await p.isVisible('#adresse') && await p.inputValue('#adresse')==='Musterweg 1, Musterstadt'; };
      await p.keyboard.press('Escape'); const g1=await gleich(); await neu(); await p.evaluate(()=>history.back()); const g2=await gleich(); await neu(); await frage.locator('[data-pl="alt"]').click(); const g3=await gleich();
      ok(g1 && g2 && g3, 'Escape, Zurück-Taste und „Alte behalten“: Route, Party und Einladung byte-gleich, die Seite bleibt ('+[g1,g2,g3]+')');
      await neu(); await frage.locator('[data-pl="neu"]').click(); await p.waitForFunction(()=>!document.getElementById('ergebnis').hidden); const s1=await stand(), eins=await plan0(p,'einhorn');
      ok(s0.karten && !s1.karten && s1.w==='Nebenweg 2, Musterstadt' && eins.erz==='rudi', '„Neue Route nehmen“: neuer Treffpunkt, „Eure Karten“ ist wieder offen, wer erzählt bleibt');
      await p.click('#anders'); await p.waitForFunction(r=>JSON.stringify(JSON.parse(localStorage.getItem('sj.plan.einhorn')).route)!==r, JSON.stringify(eins.route)); ok(!(await frage.count()), 'Danach „Andere Route“: keine zweite Frage auf dieser Seite');
      await p.click('#rueckgaengig'); await p.click('#rueckgaengig'); const s2=await stand(), z=await plan0(p,'einhorn'); ok(s2.karten && s2.ein===s0.ein && z.kartenDa===1 && JSON.stringify(z.route)===JSON.stringify(JSON.parse(JSON.parse(vorher)[0]).route) && await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.party.einhorn')).erledigt.karten)===true, 'Vorige Route zurückgeholt: Einladung und „Eure Karten“ wie vorher');
      // Weit in der Vorbereitung: Gedrucktes zählte auch als „Karten angesehen“. Auf Papier gehen Drucken und Ausschneiden wieder auf. Selbst Eingetragenes bleibt.
      for(const [x,satz,wie] of [[{erledigt:{drucken:true}, treffpunkt:'Am See', abholen:'18:00'}, /bleiben, wie ihr sie eingetragen habt/, 'Gedrucktes, eigener Treffpunkt'], [{material:'papier', erledigt:{drucken:true, basteln:true, 'schritt.karten':true}}, /gedruckten Karten passen dann nicht mehr/, 'Party auf Papier']]){
        await p.evaluate(([pa,pl])=>{ localStorage.setItem('sj.party.einhorn', pa); localStorage.setItem('sj.plan.einhorn', pl); }, [JSON.stringify(party('einhorn',x)), JSON.stringify(plan('einhorn'))]);
        const w=p.waitForResponse(/\/overpass$/); await p.goto(B+'planer.html?thema=einhorn'); await p.waitForSelector('.pin', {state:'attached'}); await w; const a=await stand(); await p.waitForTimeout(100); await p.click('#anders'); await frage.waitFor({timeout:4000}); const f1=await frage.innerText(); await frage.locator('[data-pl="neu"]').click(); await p.waitForSelector('#rueck-zeile:not([hidden])'); const c=await stand(); await p.click('#rueckgaengig');
        ok(satz.test(f1) && a.karten && !c.karten && (await stand()).karten, wie+': passender Satz, Karten offen, nach dem Zurückholen wieder erledigt'); }
      await p.context().close(); },
    async()=>{   // UNICORN-543: Schnellstart, noch nichts begonnen, Orte und Sätze
      const treffer=[{lat:String(L0), lon:String(G0), display_name:'3, Hof, Musterstadt'}], p=await auf({}, {hoch:664, adressen:{'Hof 3, Musterstadt':treffer}}), frage=p.locator('dialog.pl-frage[open]');
      const route=async()=>JSON.stringify((await plan0(p,'piraten')).route), anders=async()=>{ const r=await route(); await p.click('#anders'); await p.waitForFunction(r=>JSON.stringify(JSON.parse(localStorage.getItem('sj.plan.piraten')).route)!==r || document.querySelector('dialog[open]'), r); return await frage.count() ? 'Frage' : 'neu'; };
      const laden=async()=>{ const w=p.waitForResponse(/\/overpass$/); await p.goto(B+'planer.html?thema=piraten&ziel=karten'); await p.waitForSelector('.pin', {state:'attached'}); await w; await p.waitForTimeout(100); };
      await p.goto(B+'planer.html?thema=piraten&ziel=karten'); await p.waitForSelector('.wahl-zeile'); await p.fill('#adresse','Hof 3, Musterstadt'); await p.keyboard.press('Escape'); await p.click('#planen'); await p.waitForSelector('.pin', {state:'attached'});
      const toast=await p.innerText('#toast'); ok(/^Route 1 von \d+\. Gefällt sie euch\?$/.test(toast) && !/gespeichert/i.test(await p.innerText('body')), 'Neue Route: „'+toast+'“, kein Satz sagt „gespeichert“');
      const st5=async()=>{ await p.evaluate(()=>{ document.getElementById('mehr').open=true; document.querySelector('#liste button[data-i="4"]').click(); }); return {text:await p.innerText('#st-text'), alle:await p.innerText('#zusammenfassung'), zeile:await p.innerText('#liste button[data-i="4"]'), platz:(await plan0(p,'piraten')).stationen[4].platz}; };
      const arten={}; for(let i=0;i<3;i++){ const x=await st5(); arten[x.platz ? 'frei' : 'eng']=x; if(await anders()!=='neu') break; }
      ok(arten.eng && /^Braucht Platz zum Werfen\. Liegt (an einer Ecke|direkt am Weg): Zieht sie auf eine Wiese oder einen Platz\./.test(arten.eng.text) && /braucht mehr Platz \(Station 5\)/.test(arten.eng.alle) && !/alle Orte passen/.test(arten.eng.alle) && /Braucht mehr Platz/.test(arten.eng.zeile), 'Kanonenkugeln an der Ecke: „'+(arten.eng||{}).text.split('\n')[0]+'“ / '+(arten.eng||{}).alle);
      ok(!(await frage.count()), 'Noch nicht übernommen: mehrmals „Andere Route“ ohne Frage'); await laden(); ok(await anders()==='neu', 'Auch nach neuem Laden ohne Frage');
      await p.evaluate(()=>{ const x=JSON.parse(localStorage.getItem('sj.plan.piraten')); x.gedruckt=1; localStorage.setItem('sj.plan.piraten', JSON.stringify(x)); }); ok(await anders()==='Frage' && /Eure gedruckten Karten/.test(await frage.innerText()), 'Im anderen Tab schon gedruckt: Der Planer fragt'); await p.keyboard.press('Escape'); await p.waitForFunction(()=>!(history.state||{}).frage);
      await p.click('#speichern'); await p.waitForURL(/papier\.html/); await laden(); ok(await anders()==='Frage' && !/Einladung|Party/.test(await frage.innerText()) && /Karten gedruckt/.test(await frage.innerText()), 'Schnellstart übernommen: jetzt fragt der Planer, ohne ein Wort von der Einladung');
      await p.reload(); await p.waitForSelector('.pin', {state:'attached'}); ok(!(await frage.count()) && await p.isVisible('#anders'), 'Neu geladen, während die Frage offen war: Die Karte ist da, die Frage weg');
      // Von Hand gesetzt gilt. Eine übernommene Route, deren Karten niemand gesehen hat, ist noch nichts Begonnenes.
      await p.evaluate(x=>localStorage.setItem('sj.plan.piraten', x), JSON.stringify(plan('piraten',{stationen:[0,1,2,3,4,5,6].map(i=>Object.assign(st(i), i===4 ? {verschoben:true} : {}))}))); await laden(); const h=await st5(); ok(/alle Orte passen zur Geschichte/.test(h.alle) && !/Braucht Platz/.test(h.text), 'Von Hand gesetzt: Alle Orte passen'); ok(await anders()==='neu', 'Entwurf ohne gewählten Weg und ohne Karten: keine Frage');
      await p.context().close(); },
    async()=>{   // UNICORN-529: Seite des Abenteuers nennt dieselbe grobe Spanne wie die Landingpage
      const p=await auf(); for(const t of THEMEN){ await p.goto(B+'#/abenteuer/'+t); await p.waitForSelector('#material .weg-preis'); const m=await p.innerText('#material');
        const l=fs.readFileSync(path.join(R,t,'index.html'),'utf8').match(/bis rund (\d+) €/)[1]; const z=[...m.matchAll(/bis rund (\d+) €/g)].map(x=>x[1]);
        ok(z.length===2 && z.every(x=>x===l) && !/\bab \d+ €/.test(m) && /8 Kinder/.test(m), t+': „bis rund '+l+' €“ für 8 Kinder wie auf der Landingpage'); await p.goto('about:blank'); }
      const k=lies('index.json').themen.find(x=>x.id==='ritter').kurz; ok(/sechs Zutaten/.test(k) && /siebte/.test(k) && !/[Ll]achen/.test(k) && /sechs Zutaten/.test(fs.readFileSync(path.join(R,'ritter/index.html'),'utf8')), 'Ritter: sechs Zutaten, die siebte bleibt ein Geheimnis'); await p.context().close(); },
    async()=>{   // UNICORN-529: nur durchgeblättert ist nicht gespielt
      const p=await auf({'sj.plan.dino':plan('dino',{weg:'schnell',gedruckt:1})}); await p.clock.install({time:new Date()});
      const durch=async()=>{ await p.goto('about:blank'); await p.goto(B+'vorlesen.html?thema=dino&schnell=1&ort=draussen'); await p.waitForSelector('#vl-weiter:visible'); await p.click('#vl-weiter'); await p.click('.vl-nav [data-n="8"]'); };
      await durch(); await p.click('#vl-weiter'); ok(await p.isVisible('#vl-frage') && !(await plan0(p,'dino')).geschafft && await p.isHidden('#vl-leiste'), 'In Sekunden durchgetippt: „Habt ihr schon gespielt?“, noch nichts geschlossen');
      await p.reload(); await p.waitForSelector('#vl-frage'); ok(await p.isHidden('#vl-leiste'), 'Neu geladen: Die Frage steht noch da'); await durch(); await p.click('#vl-weiter'); await p.click('#vl-nein'); await p.waitForURL(/#\/meine/); await p.waitForSelector('.ma');
      ok(!(await plan0(p,'dino')).geschafft && await p.locator('.ma [aria-label="Angefangen"] [data-welt="dino"]').count()>0, '„Nein, nur angesehen“: Die Tour steht weiter unter „Angefangen“');
      await durch(); await p.click('#vl-weiter'); await p.click('#vl-ja'); ok(!!(await plan0(p,'dino')).geschafft && /Geschafft!/.test(await p.innerText('h1')) && await p.isVisible('#vl-zu'), '„Ja, wir haben gespielt“: geschafft');
      await p.click('#vl-vor'); ok(!(await plan0(p,'dino')).geschafft, '„Noch einmal“ öffnet sie wieder');
      await durch(); await p.clock.fastForward(21*6e4); await p.click('#vl-weiter'); ok(!(await p.locator('#vl-frage').count()) && !!(await plan0(p,'dino')).geschafft, 'Nach 21 Minuten: ohne Frage geschafft'); await p.context().close();
      const q=await auf({'sj.party.dino':party('dino',{material:'papier'}), 'sj.plan.dino':plan('dino')}); await q.goto(B+'vorlesen.html?thema=dino'); await q.waitForSelector('#vl-weiter:visible'); await q.click('#vl-weiter'); await q.click('.vl-nav [data-n="8"]'); await q.click('#vl-weiter');
      ok(!(await q.locator('#vl-frage').count()) && !(await q.evaluate(()=>JSON.parse(localStorage.getItem('sj.party.dino')).tourEnde)), 'Party in 20 Tagen durchgeblättert: keine Frage, nichts geschlossen, wie bisher'); await q.context().close(); },
    async()=>{   // UNICORN-530: Entwurf für drinnen, ein Wort, ein Knopf je Ziel
      const p=await auf({'sj.plan.piraten':innen('piraten'), 'sj.plan.dino':plan('dino',{mitKarte:1}), 'sj.plan.einhorn':plan('einhorn',{weg:'schnell'})});
      await p.goto(B+'#/meine'); await p.waitForSelector('.ma section'); const t=await p.innerText('.ma');
      ok(/Angefangen/.test(t) && !/Läuft|Entwürfe/.test(t) && await p.locator('.ma>section').count()===1, 'Meine Abenteuer: ein Abschnitt „Angefangen“ für alle drei');
      ok(/Käpt’n Kringels Schatz\s*Drinnen · als Nächstes: Ausdrucken/.test(t) && !/Käpt’n Kringels Schatz\s*Route geplant/.test(t) && /412 m bis zum Ziel/.test(t), 'Drinnen heißt „drinnen“, draußen steht „412 m bis zum Ziel“');
      const doppelt=await p.evaluate(()=>[...document.querySelectorAll('.ma .wm, .ma .klein-karte')].map(k=>{ const h=[...k.querySelectorAll('a.knopf, a.ma-chip, a.kk-knopf, .kk-reihe a')].map(a=>a.getAttribute('href')); return h.length-new Set(h).size; })); ok(doppelt.length===3 && doppelt.every(n=>n===0), 'Keine Karte hat zwei Knöpfe mit demselben Ziel');
      ok(await p.locator('.ma [data-entwurf-weg="piraten"]').count()===1, 'Der Entwurf für drinnen hat einen Papierkorb'); await p.click('.ma [data-entwurf-weg="piraten"]'); ok(!(await plan0(p,'piraten')) && !(await p.locator('.ma [data-welt="piraten"]').count()), 'Ein Tipp löscht ihn');
      await p.click('[data-entwurf-zurueck]'); ok((await plan0(p,'piraten')).variante==='c' && await p.locator('.ma [data-entwurf-weg="piraten"]').count()===1, '„Rückgängig“ holt ihn zurück');
      await p.goto(B); await p.waitForSelector('.handy .auch'); const a=await p.evaluate(()=>[...document.querySelectorAll('.handy .auch')].map(s=>[s.getAttribute('aria-label'), [...s.querySelectorAll('[data-welt]')].map(x=>x.dataset.welt).sort().join()]));
      ok(a.length===1 && a[0][0]==='Weitermachen' && /dino,.*einhorn,.*piraten|dino,einhorn,piraten/.test([...new Set(a[0][1].split(','))].join()), 'Start: alle drei unter „Weitermachen“ ('+JSON.stringify(a)+')');
      await p.goto(W+'/'); await p.click('#kopf-konto'); await p.waitForSelector('#konto-menue [data-weiter]'); const m=await p.innerText('#konto-menue'); ok(/Käpt’n Kringels Schatz\s*Drinnen · als Nächstes: Ausdrucken/.test(m), 'Startseite, Menü oben rechts: auch der Entwurf für drinnen');
      // Seite eines Abenteuers
      await p.goto('about:blank'); await p.goto(B+'#/abenteuer/dino'); await p.waitForSelector('.aktion'); const s=await p.innerText('body'); ok(!/Funkels Regenbogen/.test(s), 'Dino-Seite: nichts vom Einhorn unter „Eure nächste Tour“');
      const w=await p.evaluate(()=>[...document.querySelectorAll('#haupt a')].filter(x=>x.offsetParent && /^Weiter/.test(x.innerText.trim())).map(x=>x.innerText.trim())); ok(w.length===1, 'Dino-Seite mit Party-Entwurf: genau ein „Weiter“ ('+w.join(' | ')+')');
      // Auch neben einer fertigen Party: Die Seite eines anderen Abenteuers zeigt nur ihren eigenen Stand
      await p.evaluate(x=>localStorage.setItem('sj.party.einhorn', x), JSON.stringify(party('einhorn'))); await p.goto('about:blank'); await p.goto(B+'#/abenteuer/ritter'); await p.waitForSelector('.aktion'); const r=await p.innerText('#haupt'); ok(!/Eure nächste Party|Mias/.test(r) && /Der Drache ohne Feuer/.test(r), 'Ritter-Seite neben einer Einhorn-Party: keine fremde Party'); await p.evaluate(()=>localStorage.removeItem('sj.party.einhorn'));
      await p.goto('about:blank'); await p.goto(B+'#/abenteuer/einhorn'); await p.waitForSelector('.aktion'); ok(!/Danach ausdrucken und losgehen/.test(await p.innerText('.wege-zwei')) && /Danach geht es los/.test(await p.innerText('.wege-zwei')), 'Unter „Weiter: Ausdrucken“ steht, was danach kommt');
      // Landingpages: der Nebenknopf bleibt auf demselben Weg
      for(const [t,ziel,name] of [['dino','/app/planer.html?thema=dino','Route ändern'],['einhorn','/app/planer.html?thema=einhorn&ziel=karten','Route ändern'],['piraten','/app/planer.html?thema=piraten&ziel=karten','Planung ändern']]){ await p.goto(W+'/'+t+'/'); await p.waitForSelector('.held .vorn', {state:'attached'}); const v=p.locator('.held .vorn'), h=(await p.textContent('[data-hauptknopf]')).trim();
        ok(await v.getAttribute('href')===ziel && (await v.textContent()).trim()===name && /^Weiter: \S/.test(h), 'Landingpage '+t+': „'+h+'“ und „'+name+'“ → '+ziel); } await p.context().close(); },
    async()=>{   // UNICORN-545: vier Begonnene unterscheiden. Adresse als Text, überall derselbe Stand, ein Knopf je Ziel
      const LANG='<img src=x onerror="window.__boese=1">Allee der besonders langen Musternamen am Rand 123b, 12345 Musterstadt', jetzt=Date.now();
      const p=await auf({'sj.party.einhorn':party('einhorn'), 'sj.plan.einhorn':plan('einhorn'), 'sj.plan.piraten':plan('piraten',{weg:'schnell', adresse:'Musterweg 1, 12345 Musterstadt'}), 'sj.plan.dino':plan('dino',{weg:'schnell', gedruckt:1, adresse:LANG, strecke:881}),
        'sj.plan.ritter':plan('ritter',{offen:1, mitKarte:1, adresse:'Mein Standort'}), 'sj.zuletzt':{piraten:jetzt, dino:jetzt-1e3, ritter:jetzt-2e3, einhorn:jetzt-3e3}}, {hoch:664});
      const DREI=['piraten','dino','ritter'], karten=wo=>p.evaluate(([wo, l])=>l.map(t=>{ const k=document.querySelector(wo+' .klein-karte[data-welt="'+t+'"], '+wo+' .wm[data-welt="'+t+'"]'), s=k && k.querySelector('.kk-stand, .wm-stand'), w=k && k.querySelector('.kk-wo'), m=w && w.querySelector('.wo-m'), x=w && w.querySelector('.wo-str');
        return {stand:s && s.textContent, wo:w ? w.textContent.trim() : '', bild:!!(w && w.querySelector('img')), rechts:m ? Math.round(m.getBoundingClientRect().right) : 999, kurz:!!(x && x.scrollWidth>x.clientWidth && getComputedStyle(x).textOverflow==='ellipsis')}; }), [wo, DREI]);
      // Zwei Knöpfe mit demselben Ziel, auch verschieden geschrieben (mit und ohne &ort=)
      const doppelt=wo=>p.evaluate(wo=>[...document.querySelectorAll(wo+' .klein-karte, '+wo+' .wm')].map(k=>{ const h=[...k.querySelectorAll('a.knopf, a.ma-chip, a.kk-druck, a.wm-neben')].map(a=>a.getAttribute('href').replace(/&ort=\w+/,'')); return h.length-new Set(h).size; }), wo);
      await p.goto(B); await p.waitForSelector('.handy .auch'); const start=await karten('.handy'), d1=await doppelt('.handy'), breit1=await p.evaluate(()=>document.documentElement.scrollWidth), liste=await p.evaluate(()=>Weitermachen.liste().map(x=>[x.id, x.text]));
      const SOLL=['Route geplant · als Nächstes: Ausdrucken','Route geplant · als Nächstes: Tour starten','Route geplant · als Nächstes: Papier oder Tablet'];
      ok(start.map(x=>x.stand).join('|')===SOLL.join('|'), 'Start: ein Wort je Stand ('+start.map(x=>x.stand).join(' | ')+')');
      ok(start[0].wo==='Musterweg 1, 412 m bis zum Ziel' && start[2].wo==='412 m bis zum Ziel', 'Start: Straße ohne Ort und Länge, ohne Adresse nur die Länge ('+start[0].wo+' | '+start[2].wo+')');
      ok(/Allee der besonders langen Musternamen am Rand 123b, 881 m bis zum Ziel$/.test(start[1].wo) && start[1].wo.startsWith('<img') && !start[1].bild && !(await p.evaluate(()=>window.__boese)), 'Adresse aus dem Eingabefeld ist nur Text, nie HTML');
      ok(start[1].kurz && start.every(x=>x.rechts<=390) && breit1<=390, 'Lange Straße endet mit „…“, die Länge bleibt ganz, bei 390 px ragt nichts heraus');
      await p.goto(B+'#/meine'); await p.waitForSelector('.ma section'); const meine=await karten('.ma'), d2=await doppelt('.ma');
      ok(meine.map(x=>x.stand).join('|')===SOLL.join('|') && meine.every((x,i)=>x.wo===start[i].wo && x.rechts<=390) && await p.evaluate(()=>document.documentElement.scrollWidth<=390), 'Meine Abenteuer: dieselben Worte, dieselbe Straße');
      ok(d1.length>=4 && d2.length===4 && d1.concat(d2).every(n=>n===0) && !(await p.locator('.ma [data-ma="ritter"] [data-ma-druck]').count()), 'Keine Karte hat zwei Knöpfe mit demselben Ziel, auch beim Entwurf ohne gewählten Weg');
      await p.goto(B+'#/alle'); await p.waitForSelector('#alle-kacheln .kachel'); const alle=await p.evaluate(l=>l.map(t=>(document.querySelector('.kachel[data-kachel="'+t+'"] .stand')||{}).textContent), DREI);
      ok(alle.join('|')===SOLL.join('|') && DREI.every((t,i)=>(liste.find(x=>x[0]===t)||[])[1]===SOLL[i]), '„Alle Abenteuer“ und Weitermachen.liste: dieselben Worte wie auf den Karten');
      const paar=await p.evaluate(x=>[{}, {offen:1}, {offen:1,variante:'c'}, {mitKarte:1}, {mitKarte:1,kartenDa:1}, {mitKarte:1,variante:'c'}, {weg:'schnell'}, {weg:'schnell',gedruckt:1}, {weg:'schnell',variante:'c',offen:1}].map(o=>{ const pl=Object.assign({}, x, o), a=Stand.route(pl), b=Party.nachRoute('ritter', pl); return a.titel===b.titel && a.ziel===b.ziel; }), plan('ritter'));
      ok(paar.length===9 && paar.every(Boolean), 'Stand.route und Party.nachRoute nennen in allen neun Lagen dieselbe Stelle');
      const str=await p.evaluate(l=>l.map(a=>Stand.route({thema:'dino', adresse:a, strecke:1240}).strasse), ['Café Muster, Musterweg 1a, 12345 Musterstadt','12345 Musterstadt, Musterweg 1','Musterstadt',' , ',null,7]); ok(str.join('|')==='Musterweg 1a|Musterweg 1|Musterstadt|,||', 'Straße auch hinter einem Namen oder der Postleitzahl, kaputte Adressen stören nicht ('+str.join('|')+')');
      await p.goto(W+'/'); await p.click('#kopf-konto'); await p.waitForSelector('#konto-menue [data-weiter]'); const m=await p.evaluate(()=>[...document.querySelectorAll('#konto-menue [data-weiter]')].map(x=>x.querySelector('p span').textContent)); ok(SOLL.every(x=>m.includes(x)), 'Startseite, Menü oben rechts: dieselben Worte'); await p.context().close(); },
    async()=>{   // UNICORN-545: Wichtel nur geöffnet ist nicht begonnen
      const p=await auf(), begonnen=()=>p.evaluate(()=>Weitermachen.liste().some(x=>x.id==='wichtel')), offen=()=>p.waitForSelector('#s-auswahl:not([hidden]) #pakete button');
      await p.goto(B+'wichtel.html?von=landing'); await offen(); ok(!(await begonnen()) && !(await p.evaluate(()=>localStorage.getItem('sj.wichtel'))), 'Von der Landingpage nur geöffnet: nichts begonnen, nichts gespeichert');
      ok(/#auswahl$/.test(p.url()), 'Der erste Schritt hat seine Adresse'); await p.reload(); await offen(); ok(!(await begonnen()), 'Neu geladen: derselbe Schritt, weiter nichts begonnen');
      await p.goto(B); await p.waitForSelector('.handy .start-neu'); ok(!(await p.locator('.handy .auch').count()) && !(await p.evaluate(()=>Stand.wichtelStand(JSON.parse(localStorage.getItem('sj.wichtel')||'null'), [], '2026-12-30'))), 'Übersicht: kein „Auch angefangen“');
      await p.goto(B+'wichtel.html#auswahl'); await offen(); await p.click('#s-auswahl [data-weiter]'); await p.waitForSelector('#s-szenario:not([hidden])'); ok(await begonnen(), 'Weitergetippt: begonnen');
      await p.click('#s-szenario [data-zurueck]'); await offen(); ok(await begonnen(), 'Einen Schritt zurück: bleibt begonnen'); await p.goto(B); await p.waitForSelector('.handy .auch [data-welt="wichtel"]'); ok(/Geplant · /.test(await p.innerText('.handy .auch [data-welt="wichtel"]')), 'Übersicht: Wichtel unter „Auch angefangen“');
      await p.evaluate(()=>localStorage.removeItem('sj.wichtel')); await p.goto(B+'wichtel.html?von=landing'); await offen(); await p.click('#pakete [data-paket="ganz"]'); ok(await begonnen(), 'Die Vorauswahl angetippt: gewählt, also begonnen');
      const alt=await p.evaluate(M=>{ const w=x=>Object.assign({schritt:1, paket:'ganz', nr:M.pakete.ganz.nr, szenario:'gemischt', erster:'2027-'+M.standard.erster, letzter:'2027-'+M.standard.letzter, eigene:{}, vorbNr:null}, x);
        return [w(), w({schritt:0}), w({schritt:2}), w({paket:'klein',nr:[1,2,8]}), w({szenario:'selbst'}), w({letzter:'2027-12-24'}), w({eigene:{3:'2027-12-09'}})].map(x=>Stand.wichtelBegonnen(x, [])).concat(Stand.wichtelBegonnen(null, [1])); }, lies('wichtel/material.json'));
      ok(JSON.stringify(alt)==='[false,false,true,true,true,true,true,true]', 'Stand von früher: nur geöffnet zählt nicht mehr, jede echte Wahl und jeder spätere Schritt schon ('+alt.join(', ')+')'); await p.context().close(); },
    async()=>{   // UNICORN-532: Party
      const p=await auf({'sj.plan.dino':plan('dino',{mitKarte:1,kartenDa:1})}); await p.goto(B+'party.html?thema=dino'); await p.waitForSelector('#name');
      const schritt=await p.evaluate(async x=>{ const t=await (await fetch('themen/dino/tour.json')).json(), pl=JSON.parse(localStorage.getItem('sj.plan.dino')); return ['gemischt','papier'].map(m=>{ const s=Party.aufgaben(Object.assign({}, x, {material:m}), t, pl); return ((Array.isArray(s) ? s : s.liste||s.aufgaben||[]).filter(a=>a.id==='route')[0]||{}).kurz; }); }, party('dino')).catch(e=>[String(e)]);
      ok(schritt.length===2 && schritt.every(x=>/412 m bis zum Ziel$/.test(x)), 'Schritt Generalprobe, mit Tablet und auf Papier: „412 m bis zum Ziel“ ('+schritt.join(' | ')+')');
      await p.evaluate(()=>{ [...document.querySelectorAll('.voreins summary')].filter(x=>/^(Material|Aufwand)/.test(x.innerText.trim())).forEach(x=>x.click()); });
      ok(await p.locator('.womit [data-womit="papier"]').count()===1 && !(await p.locator('.voreins [data-material="papier"]').count()) && await p.locator('.voreins [data-material]').count()===4, 'Anlegen: „Auf Papier“ nur unter „Wer erzählt?“, unter „Material“ vier Wege mit Tablet');
      ok(/jede Station auf „Kaufen“, zusammen rund \d+ €/.test(await p.innerText('[data-gemischt-stand]')) && /startet 20 Min\. vor euch und baut unterwegs auf/.test(await p.innerText('.aufwand')), '„Gemischt“ sagt, dass alles auf „Kaufen“ steht; der Aufbau passt zum Vorsprung');
      await p.fill('#name','Mia'); await p.fill('#alter','6'); await p.fill('#datum',tag(20)); await p.click('#weiter'); await p.waitForSelector('.sprech');
      ok(/Nach dem Partytag ist das Nest fertig\.$/.test((await p.innerText('.sprech')).trim()) && (await p.innerText('#schritte-zahl'))==='3 von 9 Schritten erledigt' && !/\d von \d Farnbl/.test(await p.innerText('.held')), 'Überblick zählt Schritte, nicht Farnblätter, und nennt die neun wie jeder Schritt (UNICORN-544)');
      await p.goto(B+'party.html?thema=dino#so-spielt-ihr'); await p.waitForSelector('.mweg-st'); ok(await p.locator('[data-material="papier"]').count()===1 && /„schon dabei“: /.test(await p.innerText('body')) && await p.locator('[data-gemischt-stand]').count()===1, 'So spielt ihr: ganze Liste, „schon dabei“ erklärt');
      await p.locator('.mweg-um [data-wahl="digital"]').first().click(); ok(!(await p.locator('[data-gemischt-stand]').count()), 'Eine Station digital: Der Satz „jede Station auf Kaufen“ ist weg');
      await p.goto(B+'party.html?thema=dino#s-route'); await p.waitForSelector('.probe-tablet'); const g=await p.innerText('#seite'); ok(g.match(/wie am Partytag/g).length===1 && g.match(/Abstand zur Station/g).length===1, 'Generalprobe: jeder Satz einmal');
      const u=await p.evaluate(()=>fetch('themen/dino/tour.json').then(r=>r.json()).then(t=>{ const a=Party.aufgaben(Party.lesen('dino'), t, Party.plan('dino')).filter(x=>x.id==='partytag')[0]; return [a.text, a.teile.filter(x=>x.id==='urkunden')[0].text]; }));
      ok(/an der letzten Station/.test(u[1]) && !/Zu Hause: Schatz/.test(u[1]) && /baut unterwegs auf/.test(u[0]), 'Partytag: Schatz an der letzten Station, Urkunden zu Hause, Vorausgeher baut unterwegs auf');
      ok(!/Einsprechen ist frei/.test(fs.readFileSync(path.join(R,'app/namen.js'),'utf8')), 'Einsprechen: kein Satz, der nach späteren Kosten klingt'); await p.context().close(); },
    async()=>{   // UNICORN-544: neue Party mit drei Erwachsenen, Entwurf von vorher, Obergrenze, Urkunden packen und drucken
      const p=await auf({'sj.plan.einhorn':plan('einhorn',{kartenDa:1})}, {hoch:664}); await p.goto(B+'party.html?thema=einhorn'); await p.waitForSelector('#name');
      const hinweis=()=>p.locator('.erw-hinweis:not([hidden])').count(), erw=()=>p.innerText('#z-erwachsene .vw');
      ok(await erw()==='3, einer geht voraus' && !(await hinweis()), 'Neue Party mit Tablet: drei Erwachsene, einer geht voraus, kein Warnhinweis');
      await p.click('[data-womit="papier"]'); ok(await erw()==='3' && !(await hinweis()) && !/Vorausgeher/.test(await p.innerText('#anlegen')), 'Auf Papier: drei Erwachsene, niemand geht voraus, der Satz passt'); await p.click('[data-womit="tablet"]');
      await p.click('#z-erwachsene summary'); await p.click('[data-z="helfer"][data-d="-1"]'); ok(await erw()==='2, einer geht voraus' && await hinweis()===1, 'Zwei Erwachsene gewählt: Der Hinweis kommt weiter');
      await p.reload(); await p.waitForSelector('#name'); ok(await erw()==='2, einer geht voraus', 'Ein angefangener Entwurf behält seine Zahl');
      await p.click('#z-material summary'); const preis=await p.innerText('[data-material="kauf"] .betrag'); ok(/^bis rund \d+ €$/.test(preis) && !/(^|\s)ab \d+ €/.test(await p.innerText('#z-material')), '„Alles kaufen“ kostet „'+preis+'“, eine Obergrenze wie auf der Landingpage');
      await p.click('[data-material="kauf"]'); ok((await p.innerText('#z-material .vw')).endsWith(preis), 'Zeile „Material“ nennt denselben Preis');
      await p.fill('#name','Mia'); await p.fill('#alter','6'); await p.fill('#datum',tag(20)); await p.click('#weiter'); await p.waitForSelector('.held');
      await p.click('[data-oeffne="partytag"]'); await p.waitForSelector('#packliste'); const teil=await p.innerText('.teile'); ok(/Zu Hause bekommt jedes Kind seine Urkunde/.test(teil), 'Der Plan verspricht Urkunden');
      const z=p.locator('.pack-gruppe', {hasText:'Zu Hause bereitlegen'}), link=z.locator('a'), vorher=await p.innerText('#pack-zahl'), lage=await link.evaluate(e=>{ const r=e.getBoundingClientRect(); return [r.height, document.documentElement.scrollWidth-innerWidth]; });
      ok(await z.count()===1 && /Urkunden, für jedes Kind eine/.test(await z.innerText()) && lage[0]>=44 && lage[1]<=0, 'Packliste: Urkunden unter „Zu Hause bereitlegen“, der Link ist groß genug, nichts ragt heraus');
      // UNICORN-561: Unter „Rote Bögen“ steht, wohin sie kommen. Die Zeile selbst und ihr Haken bleiben, nichts ragt heraus.
      const rot=p.locator('#packliste .pack-ding', {hasText:'Rote Bögen'}), rotWo=await rot.locator('.pack-wo').innerText(), breit=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      ok(/^Neben etwas Rotes legen/.test(rotWo) && await rot.locator('input').getAttribute('data-pack')==='a|Rote Bögen' && breit<=0, 'Packliste: Unter „Rote Bögen“ steht das Versteck („'+rotWo.slice(0,40)+'…“), der Haken hängt weiter an der Zeile');
      await z.locator('input').check(); await p.waitForFunction(()=>[...document.querySelectorAll('.pack-mit input')].some(x=>x.checked)); ok(await p.innerText('#pack-zahl')===vorher, 'Abgehakt, die Zahl der nötigen Dinge bleibt („'+vorher+'“)');
      await p.locator('.pack-mit a').click(); await p.waitForURL(/druck\.html\?thema=einhorn#urkunden/); await p.waitForSelector('.urkunde'); ok(await p.locator('.urkunde').count()>=8, '„Drucken“ öffnet die Urkunden, für jedes Kind eine');
      await p.goto(B+'spiel.html?thema=einhorn#einrichten'); await p.waitForSelector('#liste [data-vb="packen"]', {state:'attached'}); await p.evaluate(()=>{ document.getElementById('k-vorbereitung').open=true; document.querySelector('[data-vb="packen"]').click(); });
      ok(await p.innerText('#liste-note')===vorher && await p.locator('#liste .haken.extra', {hasText:'Urkunden'}).locator('input:checked').count()===1, 'Im Spiel unter „Einrichten“: dieselbe Zahl, derselbe Haken');
      ok(/^Neben etwas Rotes legen/.test(await p.locator('#liste .haken', {hasText:'Rote Bögen'}).locator('.wofuer').textContent()), 'Im Spiel unter „Packen“ steht dasselbe Versteck');
      await p.goto(B+'party.html?thema=einhorn#so-spielt-ihr'); await p.waitForSelector('.mweg'); await p.click('[data-material="digital"]'); await p.goto(B+'party.html?thema=einhorn#s-partytag'); await p.reload(); await p.waitForSelector('#packliste');
      ok(!/Urkunden/.test(await p.textContent('#packliste')) && !(await p.locator('#packliste a').count()), '„Ganz digital“: nichts zum Drucken in der Packliste'); await p.context().close(); },
    async()=>{   // UNICORN-544: Einladung ansehen ohne Anmeldung
      const p=await auf({'sj.plan.dino':plan('dino',{kartenDa:1}), 'sj.party.dino':party('dino')}, {konto:true, hoch:664}); await p.goto(B+'party.html?thema=dino#einladung'); await p.waitForSelector('#ansehen');
      await p.evaluate(()=>{ document.getElementById('gh').value='Gummistiefel mitbringen'; }); const netz=[]; p.on('request', r=>netz.push(r.url()+' '+(r.postData()||'')));   // Text steht im Feld, ist aber noch nicht gespeichert
      await p.click('#ansehen'); await p.waitForURL(/einladung\.html/); await p.waitForSelector('#antwort button'); const t=await p.innerText('#seite');
      ok(/So sehen es die Gast-Eltern/.test(t) && /Mia wird 6!/.test(t) && /Musterweg 1, Musterstadt/.test(t) && /Gummistiefel/.test(t), 'Einladung ansehen: gleich da, ohne E-Mail, mit allen Angaben');
      ok(!/Mia|Muster|[?&][ek]=/.test(p.url()), 'In der Adresse stehen weder Name noch Ort');
      await p.fill('#kind','Tom'); for(const x of ['1','0']){ await p.click('[data-sag="'+x+'"]'); await p.waitForSelector('#toast:not([hidden])'); }
      const nach=await p.evaluate(()=>({toast:document.getElementById('toast').innerText, danke:!!document.querySelector('.danke'), gemerkt:Object.keys(localStorage).filter(k=>/antwort|gesehen|sj\.einladung/.test(k)).length, raus:document.documentElement.scrollWidth-innerWidth, h:document.getElementById('vorschau-zurueck').getBoundingClientRect().height}));
      ok(/nichts verschickt/.test(nach.toast) && !nach.danke && !nach.gemerkt, 'Zusage-Knöpfe in der Vorschau senden und merken nichts'); ok(nach.raus<=0 && nach.h>=44, 'Vorschau am Handy: nichts ragt heraus, „Zurück“ ist groß genug');
      const fremd=netz.filter(u=>/test\.supabase\.co/.test(u) || /Mia|Musterweg|Tom\b/.test(decodeURIComponent(u))); ok(netz.length>3 && !fremd.length, 'Nichts geht auf den Server'+(fremd.length?': '+fremd[0].slice(0,120):''));
      await p.click('#vorschau-zurueck'); await p.waitForSelector('#gast-link'); ok(/party\.html\?thema=dino#einladung$/.test(p.url()) && await p.inputValue('#gh')==='Gummistiefel mitbringen', '„Zurück“ führt in den Schritt „Gäste einladen“');
      await p.click('#gast-link'); await p.waitForSelector('#kd-mail'); ok(true, 'Teilen verlangt weiter die Anmeldung');
      await p.goto('about:blank'); await p.goto(B+'einladung.html?vorschau=dino'); await p.click('#vorschau-zurueck'); await p.waitForSelector('#gast-link'); ok(true, 'Direkt geöffnet: „Zurück“ führt trotzdem zur Party');
      for(const [was,x] of [['keine Party auf dem Gerät',null],['fremde Party',party('dino',{fremd:true})],['Party ohne Datum',party('dino',{datum:''})]]){ await p.evaluate(x=>{ if(x) localStorage.setItem('sj.party.dino', x); else localStorage.removeItem('sj.party.dino'); }, x && JSON.stringify(x)); await p.goto('about:blank'); await p.goto(B+'einladung.html?vorschau=dino'); await p.waitForSelector('h1'); ok(/nicht gefunden/.test(await p.innerText('h1')) && !/Mia/.test(await p.innerText('body')), 'Vorschau, '+was+': klarer Satz'); }
      await p.context().close(); },
    async()=>{   // UNICORN-533 und 534: Station 1 testen, Druckseite, Vorlesen
      const p=await auf({'sj.plan.einhorn':plan('einhorn',{weg:'schnell'})}); await p.goto(B+'papier.html?thema=einhorn&schnell=1&ort=draussen'); await p.waitForSelector('#pp-liste a, #pp-liste button');
      ok(await p.isVisible('#pp-kinder-wahl') && !(await p.evaluate(()=>document.getElementById('pp-einst').open)) && /Wie viele Kinder\?\s*Je Kind eine Urkunde/.test(await p.innerText('#pp-kinder-wahl')), 'Druckseite: „Wie viele Kinder?“ steht offen da');
      const l=await p.innerText('#pp-liste'); ok(['zuerst lesen','für euch: alle Stationen','für die Kinder: der Weg','zum Vorlesen','zum Zeigen','je Kind eine'].every(x=>l.includes(x)), 'Zum Ausdrucken: Jede Karte sagt, wofür sie ist');
      const karten=await p.evaluate(()=>[...document.querySelectorAll('#vorschau [data-teil="stationen"] .pp-wo')].map(x=>x.textContent)); ok(karten[3]==='Zaun an der Lindenallee' && karten[0]==='An der Haustür', 'Stationskarte 4 nennt die Stelle aus der Route: „'+karten[3]+'“');
      await p.goto(B+'vorlesen.html?thema=einhorn&schnell=1&ort=draussen'); await p.waitForSelector('#vl-weiter:visible'); await p.click('#vl-weiter'); await p.click('.vl-nav [data-n="4"]');
      ok(/Zaun an der Lindenallee/.test(await p.innerText('#vl-station .pp-wo')) && await p.evaluate(()=>[...document.querySelectorAll('a,button')].filter(x=>x.offsetParent && /Zurück/.test(x.innerText)).length)===1, 'Vorlesen: Stelle aus der Route, nur ein „Zurück“');
      await p.click('#vl-karte'); await p.waitForURL(/papier\.html.*teil=karte/); await p.goBack(); await p.waitForSelector('.vl-nav [aria-current]'); ok(await p.getAttribute('.vl-nav [aria-current]','data-n')==='4', 'Karte ansehen und zurück: wieder Station 4');
      await p.goto(B+'vorlesen.html?thema=piraten&schnell=1&ort=drinnen'); await p.waitForSelector('.vl-vorher'); ok(!/behaltet ihr in der Hand\./.test(await p.innerText('.vl-vorher')), 'Drinnen: kein Satz, der der Stationskarte 1 widerspricht'); await p.click('#vl-weiter'); ok(!(await p.locator('#vl-karte').count()), 'Drinnen gibt es keinen Knopf zur Karte'); await p.context().close(); },
  ];
  await Promise.all([0,1,2,3].map(async()=>{ for(let x; x=faelle.shift();) try{ await x(); }catch(e){ ok(false, 'Abbruch: '+String(e.message).slice(0,300)); } }));
  ok(!err.length, 'Keine Skriptfehler'+(err.length?': '+err.slice(0,3).join(' | '):'')); await b.close(); console.log(f ? '\n'+f+' FEHLER' : '\nalles ok'); process.exit(f?1:0);
})();
