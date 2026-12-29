// Wegkarten (UNICORN-438): an jeder Station eine neue Karte mit dem Weg zur nächsten, aus der geplanten Route.
// Ohne Browser: Die Route wird richtig zerlegt (auch Rundkurs, Hin- und Rückweg, zwei Stationen am selben Fleck, nur Luftlinie), links ist
// links, Orte am Weg stehen auf der richtigen Seite, jede Geschichte hat sechs eigene Sätze ohne Tablet-Wörter und ohne Verrat, fremde
// Namen bleiben Text. Mit Browser: Wahl „Je Station eine“, Größen, PDF, Hinweise ohne Route und drinnen, Weg aus der Party.
const fs=require('fs'), path=require('path'), APP=path.join(__dirname,'..','app');
const SK=require('../app/schatzkarte-kern.js'), WK=require('../app/wegkarte-kern.js'), PK=require('../app/papier-kern.js');
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const lies=n=>fs.readFileSync(path.join(APP,n),'utf8'), json=n=>JSON.parse(lies(n));

// Erfundene Gegend: Punkte in Metern um 53.55, 10.0 (x nach Osten, y nach Norden)
const LAT=53.55, LNG=10, KY=110540, KX=111320*Math.cos(LAT*Math.PI/180), g=([x,y])=>[LAT+y/KY, LNG+x/KX];
const planAus=(stationen, route, mehr)=>Object.assign({format:1, thema:'einhorn', variante:'a', stationen:stationen.map((s,i)=>({lat:g(s)[0], lng:g(s)[1], name:'Geheimweg '+(i+1), nachMeter:s[2]})), route:route && route.map(g)}, mehr||{});
const arten=s=>s.schritte.map(x=>x.pfeil).join(' ');

// ---------- Route zerlegen ----------
{ // 60 m nach Norden, links 50 m nach Westen, rechts 40 m nach Norden
  const p=planAus([[0,0,0],[-50,100,150]], [[0,0],[0,60],[-50,60],[-50,100]]), E=SK.etappe(p,2,0), s=WK.schritte(E, null, {schritt:'Riesen-Schritte'});
  ok(Math.round(E.laenge)===150 && arten(s)==='gerade links rechts ziel', 'Geradeaus, links, rechts, Ziel ('+arten(s)+', '+Math.round(E.laenge)+' m)');
  ok(E.stationen[1][1]<E.stationen[0][1] && E.stationen[1][0]<E.stationen[0][0] && Math.abs(E.nord)<1, 'Oben ist, wohin es zuerst geht; links auf der Karte ist links auf der Straße');
  const z=E.zurueck(...E.stationen[1]); ok(Math.abs(z[0]-g([-50,100])[0])<1e-6 && Math.abs(z[1]-g([-50,100])[1])<1e-6, 'Karte und Welt lassen sich hin und zurück rechnen'); }
{ // dieselbe Form, nach Süden gelaufen: Abbiegen bleibt gleich, Norden zeigt nach unten
  const p=planAus([[0,0,0],[50,-100,150]], [[0,0],[0,-60],[50,-60],[50,-100]]), E=SK.etappe(p,2,0);
  ok(arten(WK.schritte(E,null,{}))==='gerade links rechts ziel' && Math.abs(Math.abs(E.nord)-180)<1, 'Nach Süden gelaufen: Karte dreht sich mit, Norden zeigt nach unten'); }
{ // Hin- und Rückweg auf derselben Straße: Station 2 und 3 liegen am selben Weg, „nachMeter“ entscheidet
  const R=[[0,0],[0,100],[0,0],[80,0]], p=planAus([[0,0,0],[3,50,150],[80,0,280]], R), E1=SK.etappe(p,3,0), E2=SK.etappe(p,3,1);
  ok(Math.abs(E1.laenge-153)<3 && /um/.test(arten(WK.schritte(E1,null,{}))) && Math.abs(E2.laenge-133)<3, 'Hin und zurück auf derselben Straße: Umdrehen steht da ('+Math.round(E1.laenge)+' und '+Math.round(E2.laenge)+' m)'); }
{ const p=planAus([[0,0,0],[2,1,0],[40,0,40]], [[0,0],[40,0]]), s=WK.schritte(SK.etappe(p,3,0), null, {}); ok(arten(s)==='umschauen ziel' && WK.svg({plan:p,n:3,i:0,welt:'see'}).svg.includes('Schaut euch um!'), 'Zwei Stationen am selben Fleck: „Schaut euch um!“'); }
{ const p=planAus([[0,0,0],[70,40,80]], null, {luft:true}), s=WK.schritte(SK.etappe(p,2,0), null, {}); ok(arten(s)==='spur ziel' && !/links|rechts/i.test(JSON.stringify(s)), 'Nur Luftlinie: „Den Spuren nach!“, kein erfundenes Abbiegen'); }
{ // viele Ecken: höchstens sechs Kästen, das Ende steht immer da
  const R=[[0,0]]; for(let i=0;i<8;i++){ const [x,y]=R[R.length-1]; R.push(i%2 ? [x+40,y] : [x,y+40]); } const p=planAus([[0,0,0],[...R[8],320]], R), s=WK.schritte(SK.etappe(p,2,0), null, {});
  ok(s.schritte.length===6 && s.schritte[4].pfeil==='spur' && s.schritte[5].pfeil==='ziel', 'Viele Ecken: vier Schritte, dann „immer den Spuren nach“, dann das Ziel'); }
{ const p=planAus([[0,0,0],[4,120,120]], [[0,0],[0,30],[4,60],[2,90],[4,120]]); ok(arten(WK.schritte(SK.etappe(p,2,0), null, {}))==='gerade ziel', 'Kleine Zacken in der Route sind kein Abbiegen'); }
ok(SK.etappe(null,7,0)===null && WK.svg({plan:null,n:7,i:0,welt:'see'})===null && SK.etappe(planAus([[0,0,0],[9,9,9]],null),2,1)===null && !WK.moeglich(planAus([[0,0,0]],null),7), 'Ohne Route oder mit zu wenig Stationen gibt es keine Wegkarte');

// ---------- Was am Weg liegt ----------
{ const p=planAus([[0,0,0],[-60,100,160]], [[0,0],[0,100],[-60,100]]), E=SK.etappe(p,2,0), mm=q=>E.mm(...g(q));
  const u={orte:[{k:'kirche',p:mm([15,40])},{k:'spielplatz',p:mm([-14,50])},{k:'eis',p:mm([8,106])},{k:'laden',p:mm([200,40])}], wasser:[], bach:[{k:'river',p:[mm([-30,80]),mm([30,80])]}], wald:[], namen:[{n:'Musterweg',p:[mm([0,0]),mm([0,100])]},{n:'<img src=x>',p:[mm([0,100]),mm([-90,100])]}]};
  const s=WK.schritte(E,u,{}), t=s.unterwegs.map(x=>x.t).join(' | ');
  ok(s.schritte[0].t2==='bis zur Eisdiele' && s.schritte[1].pfeil==='links', 'An der Ecke liegt eine Eisdiele: „bis zur Eisdiele“, dann links');
  ok(/über eine Brücke/.test(t) && /Links ist ein Spielplatz/.test(t) && !/Laden/.test(t), 'Unterwegs: Brücke und Spielplatz auf der richtigen Seite, nichts Fernes ('+t+')');
  const ohne=WK.schritte(E, Object.assign({},u,{orte:[]}), {}), nie=WK.schritte(E, Object.assign({},u,{orte:[]}), {strassen:false}); ok(ohne.schritte[0].t2==='bis „<img src=x>“' && !/img|Musterweg/.test(JSON.stringify(nie)), 'Straßenname der nächsten Straße, ohne Straßennamen keiner'); }

{ // UNICORN-464: zwei Gasthäuser hintereinander. Ohne Namen nur einmal „bis zum Gasthaus“, mit Namen beide beim Namen
  const p=planAus([[0,0,0],[0,120,160]], [[0,0],[0,60],[-50,60],[-50,120],[0,120]]), E=SK.etappe(p,2,0), mm=q=>E.mm(...g(q));
  const zwei=n=>({orte:[{k:'gasthaus',n:n[0],p:mm([5,57])},{k:'gasthaus',n:n[1],p:mm([-55,63])}], wasser:[], bach:[], wald:[], namen:[]});
  const ohne=WK.schritte(E, zwei(['','']), {}).schritte.map(x=>x.t2), mit=WK.schritte(E, zwei(['Zur Linde','Gasthaus Krone']), {}).schritte.map(x=>x.t2);
  ok(ohne[0]==='bis zum Gasthaus' && ohne.filter(t=>t==='bis zum Gasthaus').length===1 && ohne[1]!==ohne[0], 'Zwei Gasthäuser ohne Namen: nur einmal „bis zum Gasthaus“ ('+ohne.join(' | ')+')');
  ok(mit[0]==='bis zum Gasthaus Zur Linde' && mit[1]==='bis zum Gasthaus Krone', 'Mit Namen: „bis zum Gasthaus Zur Linde“, dann „bis zum Gasthaus Krone“ ('+mit.join(' | ')+')');
  const lang=WK.schritte(E, zwei(['Gasthaus zum goldenen Hirschen am Markt','<img src=x onerror=1>']), {}).schritte.map(x=>x.t2);
  ok(lang[0]==='bis zum Gasthaus zum goldenen…' && lang[1]==='bis zum Gasthaus <img src=x onerror=1>', 'Lange Namen gekürzt, steckt die Art im Namen, steht sie nicht doppelt ('+lang.join(' | ')+')');
  ok(lies('wegkarte-kern.js').split('\n').some(z=>/function saetze/.test(z)) && /esc\(l\)/.test(lies('wegkarte-kern.js')), 'Namen aus der Karte bleiben Text: jede Zeile geht durch esc()'); }

// ---------- Jede Geschichte ----------
const TABLET=/tipp|Tablet|Spiegel|Fernrohr|\bLupe|Zauberbuch|Bildschirm|Handy|\bApp\b|Knopf|GPS/i, VERRAT={einhorn:/Fuchs|Fridolin/i, piraten:/Krabbe|Kniffel/i, dino:/Mama Langhals|\bNest/i, ritter:/Lachen/i, detektiv:/Schlaf|selbst/i};
const pk=[[53.5500,10.0000],[53.5502,10.0015],[53.5506,10.0031],[53.5501,10.0046],[53.5507,10.0060],[53.5503,10.0075],[53.5508,10.0090]], plan=t=>({format:1, thema:t, variante:'a', kinder:6, stationen:pk.map((s,i)=>({lat:s[0], lng:s[1], name:'Geheimweg '+(i+1)})), route:pk, strecke:700});
const mitKarte=json('themen/index.json').themen.filter(t=>t.druckkarte).map(t=>t.id), sw=lies('sw.js');
for(const t of mitKarte){
  const tour=json('themen/'+t+'/tour.json'), pa=json('themen/'+t+'/papier.json'), W=(pa.karte||{}).wege||{}, n=tour.stationen.length, w={}; new Function('window', lies('themen/'+t+'/bilder.js'))(w);
  ok((W.saetze||[]).length===n-1 && new Set(W.saetze).size===n-1 && W.schritt && W.sagt && W.saetze.every(s=>s.length<=90) && !W.saetze.some(s=>TABLET.test(s) || VERRAT[t].test(s) || /\brenn/i.test(s)), t+': sechs eigene Sätze, ohne Tablet, ohne Verrat, niemand soll rennen');
  ok((W.suche||[]).length===n-1 && W.suche.every(s=>s.wen && s.b>0 && s.h>0 && fs.existsSync(path.join(APP,s.datei)) && !VERRAT[t].test(s.wen)), t+': auf jeder Karte versteckt sich etwas, Bilder liegen im Ordner');
  const m=(teil,mehr)=>PK.blaetter(tour, pa, Object.assign({bilder:w.THEMA_BILDER, ort:'a', plan:plan(t), strassen:true, teil, thema:t}, mehr||{})), a5=m('wege'), a4=m('wege',{wegeFormat:'a4'}), h=a5.map(b=>b.html).join(''), text=PK.klartext(h);
  ok(a5.length===3 && a5.every(b=>b.quer && b.format==='A4') && a4.length===6 && a4.every(b=>!b.quer) && [1,2,3,4,5,6].every(i=>text.includes('Von Station '+i+' zu Station '+(i+1))), t+': sechs Wegkarten, zwei je Blatt (3 Blätter) oder eine je Blatt');
  ok(W.saetze.every(s=>s.split(' ').every(wort=>text.includes(wort))) && (text.match(/An jeder Straße: stehen bleiben/g)||[]).length===6 && !/undefined|NaN|\[object|Geheimweg/.test(h) && !VERRAT[t].test(text) && !TABLET.test(text), t+': Satz der Figur und Hinweis für Straßen auf jeder Karte, nichts verraten');
  const ids=[...h.matchAll(/ id="([^"]+)"/g)].map(x=>x[1]); ok(ids.length===new Set(ids).size, t+': keine Kennung doppelt ('+ids.length+')');
  ok(!m('wege',{ort:'c'}).length && !m('wege',{plan:null}).length && !m('wege',{partner:true}).length, t+': drinnen, ohne Route und für den Druckpartner keine Wegkarten');
  ok(!m('wege',{sw:true})[0].html.includes('pergament/papier.webp'), t+': zum Ausmalen ohne Pergament');
  if(pa.erwachsene){ const alles=m(''), ohne=m('',{plan:null}), st=alles.filter(b=>b.teil==='stationen').map(b=>PK.klartext(b.html));
    ok(alles.filter(b=>b.teil==='wege').length===3 && st.slice(0,6).every((x,i)=>new RegExp('Wegkarte '+(i+1)+' ?\\.').test(x)) && !/Wegkarte/.test(st.slice(6).join(' ')) && !/Wegkarte/.test(ohne.map(b=>PK.klartext(b.html)).join(' ')), t+': Schatzsuche auf Papier sagt an jeder Station, welche Wegkarte dran ist; ohne Route bleibt alles wie vorher'); }
}
ok(sw.includes("'./wegkarte-kern.js'"), 'Service Worker hält wegkarte-kern.js vor');

(async()=>{
  let chromium; try{ ({chromium}=require('playwright')); }catch(e){ console.log('ohne Playwright: Browser-Teil übersprungen'); return ende(); }
  const br=await chromium.launch(), errs=[];
  for(const [name, vp] of [['Handy',{width:390,height:844}],['Tablet quer',{width:1180,height:820}]]){
    const c=await br.newContext({viewport:vp, acceptDownloads:true});
    await c.route(x=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(x.toString()) && !/^(data|blob):/.test(x.toString()), r=>r.abort());
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; window.print=()=>{ window.__druck=(window.__druck||0)+1; }; });
    const p=await c.newPage(); p.on('pageerror', e=>errs.push(e.message));
    await p.goto(B+'/app/impressum.html');
    await p.evaluate(pl=>{ for(const t of ['piraten','ritter']){ localStorage.setItem('sj.plan.'+t, JSON.stringify(Object.assign({}, pl, {thema:t}))); localStorage.setItem('sj.party.'+t, JSON.stringify({format:1,thema:t,kind:{name:'Mia',alter:6},datum:'2030-06-15',start:'15:00',kinder:6,helfer:2,ort:'draussen',erledigt:{}})); } }, plan('piraten'));
    await p.goto(B+'/app/party.html?thema=piraten'); await p.click('[data-oeffne="karten"]'); await p.waitForSelector('#karten-kachel', {state:'attached', timeout:10000}).catch(()=>{});
    const ziel=await p.evaluate(()=>{ const a=document.getElementById('karten-kachel'); return a && /Von Station zu Station/.test(a.innerText) && /Wegkarten/.test(a.innerText) ? a.getAttribute('href') : ''; }); ok(ziel==='papier.html?thema=piraten&teil=route', name+': Party, Schritt „Eure Karten“: große Kachel „Von Station zu Station“ ('+ziel+')');
    await p.goto(B+'/app/papier.html?thema=piraten&teil=karte'); await p.waitForSelector('#vorschau .pp-halt', {state:'attached'}); await p.click('[data-art="wege"]');
    await p.evaluate(()=>{ const d=document.getElementById('pp-einst'); if(d && !d.open) d.querySelector('summary').click(); });   // Größe und Druckart: eine Zeile mit „ändern“ (UNICORN-457)
    const lage=()=>p.evaluate(()=>({h1:document.querySelector('h1').innerText, n:document.querySelectorAll('#vorschau .pp-blatt').length, k:document.querySelectorAll('#vorschau .sk-karte').length, frei:document.documentElement.scrollWidth<=innerWidth, kn:[...document.querySelectorAll('.pp-steuer button')].filter(k=>k.offsetParent).map(k=>{ const r=k.getBoundingClientRect(); return [k.innerText, r.width>=44 && r.height>=44]; })}));
    let s=await lage(); ok(s.h1==='Eure Wegkarten' && s.n===3 && s.k===6 && s.frei && s.kn.every(x=>x[1]) && s.kn.some(x=>x[0]==='Zwei je Blatt') && !s.kn.some(x=>x[0]==='A3'), name+': „Je Station eine“: sechs Karten auf drei Blättern, Knöpfe groß genug');
    await p.click('#pp-alles'); ok(await p.evaluate(()=>window.__druck)===1, name+': „Wegkarten drucken“ öffnet das Druckfenster');
    if(name==='Tablet quer'){
      const [dl]=await Promise.all([p.waitForEvent('download', {timeout:90000}), p.click('#pp-pdf')]), roh=fs.readFileSync(await dl.path()).toString('latin1'); ok(dl.suggestedFilename()==='Seekarte-und-Wegkarten.pdf' && seiten(roh)==='1191x842,842x595,842x595,842x595' && /Count 4/.test(roh), '„Als PDF sichern“ (UNICORN-461): '+dl.suggestedFilename()+', Karte A3 quer und drei Blätter A4 quer ('+seiten(roh)+')');
      await p.click('[data-wegmass="a4"]'); s=await lage(); ok(s.n===6, 'Wahl „Eine je Blatt“: sechs Blätter');
      { const [dl]=await Promise.all([p.waitForEvent('download', {timeout:90000}), p.click('#pp-pdf')]), roh=fs.readFileSync(await dl.path()).toString('latin1'); ok(seiten(roh)==='1191x842,'+Array(6).fill('595x842').join(), 'PDF mit „Eine je Blatt“: Karte und sechs Blätter A4 hochkant ('+seiten(roh)+')'); }
      // Text bleibt in seinen Kästen
      const raus=await p.evaluate(()=>{ const r=e=>e.getBoundingClientRect(), l=[]; document.querySelectorAll('#vorschau .sk-karte').forEach((k,i)=>{ const K=r(k), kas=[...k.querySelectorAll('.wk-schritt,.wk-tipp')].map(r); k.querySelectorAll('text').forEach(t=>{ const b=r(t); if(!b.width) return; if(b.left<K.left || b.right>K.right || b.bottom>K.bottom) l.push(i+1+': '+t.textContent); const d=kas.find(q=>b.left+b.width/2>q.left && b.left+b.width/2<q.right && b.top+b.height/2>q.top && b.top+b.height/2<q.bottom); if(d && (b.left<d.left-1 || b.right>d.right+1)) l.push(i+1+': '+t.textContent); }); }); return l; }); ok(!raus.length, 'Kein Text ragt aus seinem Kasten'+(raus.length ? ' ('+raus.slice(0,3).join(' | ')+')' : ''));
      await p.goto(B+'/app/papier.html?thema=ritter'); await p.waitForSelector('#vorschau .pp-blatt[data-passt]', {state:'attached'}); await p.waitForTimeout(600);
      const pp=await p.evaluate(()=>({nein:document.querySelectorAll('[data-passt="nein"]').length, w:document.querySelectorAll('.pp-blatt[data-teil="wege"]').length, z:document.getElementById('pp-liste').innerText})); ok(pp.nein===0 && pp.w===3 && /Wegkarten/.test(pp.z), 'Schatzsuche auf Papier mit Route: Wegkarten dabei, jede Stationskarte passt auf ihr Blatt');
    }
    await p.goto(B+'/app/papier.html?thema=piraten&teil=karte&art=wege&ort=drinnen'); await p.waitForSelector('#pp-da:not([hidden])'); await p.waitForTimeout(200);
    ok(/nur für draußen/.test(await p.locator('#pp-route').innerText()) && !(await p.locator('#pp-alles').isVisible()) && !(await p.locator('#pp-pdf').isVisible()), name+': drinnen: klarer Satz, kein Knopf ins Leere');
    await p.evaluate(()=>{ localStorage.removeItem('sj.plan.piraten'); localStorage.removeItem('sj.papier.piraten'); }); await p.goto(B+'/app/papier.html?thema=piraten&teil=karte&art=wege&ort=draussen'); await p.waitForSelector('#pp-da:not([hidden])'); await p.waitForTimeout(200);
    ok(/Plant sie zuerst/.test(await p.locator('#pp-route').innerText()) && await p.locator('#pp-planen').isVisible() && !(await p.locator('#pp-alles').isVisible()), name+': ohne Route: Satz und Weg zum Planer');
    await c.close();
  }
  // Teilen am Handy (UNICORN-461): erster Tipp baut, der zweite schickt die PDF-Datei ins Teilen-Menü. Leiste bleibt einzeilig.
  { const c=await br.newContext({viewport:{width:390,height:664}, acceptDownloads:true});
    await c.route(x=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(x.toString()) && !/^(data|blob):/.test(x.toString()), r=>r.abort());
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; window.__mk=[]; navigator.canShare=d=>!!(d && d.files && d.files.length); navigator.share=d=>{ window.__geteilt=(d.files||[]).map(f=>f.name+'|'+f.type+'|'+(f.size>100000)); return Promise.resolve(); }; });
    const p=await c.newPage(); p.on('pageerror', e=>errs.push(e.message)); let lade=0; p.on('download', ()=>lade++);
    await p.goto(B+'/app/impressum.html'); await p.evaluate(pl=>{ localStorage.setItem('sj.plan.piraten', JSON.stringify(pl)); localStorage.setItem('sj.party.piraten', JSON.stringify({format:1,thema:'piraten',kind:{name:'Mia',alter:6},datum:'2030-06-15',start:'15:00',kinder:6,helfer:2,ort:'draussen',erledigt:{}})); }, plan('piraten'));
    await p.goto(B+'/app/papier.html?thema=piraten&teil=karte'); await p.waitForSelector('#vorschau .pp-halt', {state:'attached'});
    const leiste=()=>p.evaluate(()=>{ const r=document.querySelector('.pp-leiste-reihe'), k=[...r.querySelectorAll('button,a')].filter(x=>x.offsetParent).map(x=>x.getBoundingClientRect()); return {eine:k.every(b=>Math.abs(b.top-k[0].top)<30), frei:document.documentElement.scrollWidth<=innerWidth && k.every(b=>b.right<=innerWidth && b.left>=0)}; });
    let l=await leiste(); ok(l.eine && l.frei, 'Handy 390 × 664: Leiste unten einzeilig, nichts ragt heraus');
    await p.click('#pp-pdf'); await p.waitForFunction(()=>document.getElementById('pp-pdf').textContent==='PDF teilen', null, {timeout:90000}).catch(()=>{});
    ok(await p.locator('#pp-pdf').innerText()==='PDF teilen' && /PDF teilen/.test(await p.locator('#pp-pdf-text').innerText()) && lade===0, 'Handy: erster Tipp baut das PDF, der Knopf heißt dann „PDF teilen“');
    l=await leiste(); ok(l.eine && l.frei, 'Handy: mit „PDF teilen“ bleibt die Leiste einzeilig');
    await p.click('#pp-pdf'); const g=await p.evaluate(()=>window.__geteilt);
    ok(Array.isArray(g) && g.length===1 && g[0]==='Seekarte-und-Wegkarten.pdf|application/pdf|true', 'Handy: zweiter Tipp teilt eine PDF-Datei ('+g+')');
    await p.evaluate(()=>{ navigator.share=()=>Promise.reject(Object.assign(new Error('weg'), {name:'AbortError'})); }); await p.click('#pp-pdf'); await p.waitForTimeout(300);
    ok(lade===0 && await p.locator('#pp-pdf').innerText()==='PDF teilen', 'Handy: Teilen abgebrochen: kein Download, „PDF teilen“ bleibt');
    await p.evaluate(()=>{ navigator.share=()=>Promise.reject(Object.assign(new Error('kaputt'), {name:'NotAllowedError'})); }); await p.click('#pp-pdf'); await p.waitForTimeout(1500);
    ok(lade===1, 'Handy: Teilen klappt nicht: Das PDF wird stattdessen gespeichert');
    await p.click('[data-art="wege"]'); ok(await p.locator('#pp-pdf').innerText()==='Als PDF sichern', 'Andere Wahl: Das PDF wird neu gebaut');
    await c.close(); }
  ok(!errs.length, 'Keine Skriptfehler'+(errs.length?' ('+errs.slice(0,3).join(' | ')+')':''));
  await br.close(); ende();
})();
function seiten(pdf){ return [...pdf.matchAll(/\/MediaBox\[0 0 ([\d.]+) ([\d.]+)\]/g)].map(m=>Math.round(m[1])+'x'+Math.round(m[2])).join(); }
function ende(){ console.log(f?f+' Fehler':'Alles ok'); process.exit(f?1:0); }
