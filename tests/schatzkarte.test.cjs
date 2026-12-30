// Gedruckte Schatzkarte in A3 mit der echten Umgebung (UNICORN-434).
// Ohne Browser: Jede Schatzsuche mit „druckkarte“ hat ihre Welt, alle Bilder und Schriften liegen im Repo, Kacheln werden gelesen
// (erfundene Gegend), die Karte zeigt Häuser, Straßen, Wasser, Stationen und die Quelle, verrät nichts und nimmt Namen nur als Text.
// Mit Browser: A3 quer, zwei Blätter A4, PDF zum Sichern, Kacheln nur über den eigenen Worker, klare Meldung ohne Netz, Wege dorthin
// aus Planer und Party, Einladung und Urkunde laufen auch mit langem Text nicht über.
const fs=require('fs'), path=require('path');
const APP=path.join(__dirname,'..','app');
const SK=require('../app/schatzkarte-kern.js'), SW=require('../app/schatzkarte-welten.js'), UM=require('../app/umgebung.js'), PK=require('../app/papier-kern.js'), KP=require('../app/karte-pdf.js');
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const lies=n=>fs.readFileSync(path.join(APP,n),'utf8'), json=n=>JSON.parse(lies(n)), da=n=>fs.existsSync(path.join(APP,n));

// ---------- Erfundene Gegend als Vektorkachel (Schema OpenMapTiles) ----------
const vi=n=>{ const b=[]; do{ let x=n&0x7f; n=Math.floor(n/128); if(n) x|=0x80; b.push(x); }while(n); return b; };
const fld=(nr,typ,b)=>[...vi(nr*8+typ), ...(typ===2?vi(b.length):[]), ...b], str=(nr,s)=>fld(nr,2,[...Buffer.from(s)]), zz=n=>n<0?-2*n-1:2*n;
function geom(teile, typ){ const g=[]; let x=0, y=0; for(const t of teile){ g.push(1|(1<<3), zz(t[0][0]-x), zz(t[0][1]-y)); [x,y]=t[0]; if(typ===1) continue; g.push(2|((t.length-1)<<3)); for(let i=1;i<t.length;i++){ g.push(zz(t[i][0]-x), zz(t[i][1]-y)); [x,y]=t[i]; } if(typ===3) g.push(15); } return g; }
function ebene(name, feats){ const keys=[], werte=[], idx=(l,v)=>{ let i=l.indexOf(v); if(i<0){ l.push(v); i=l.length-1; } return i; };
  const fs2=feats.map(([typ,p,teile])=>fld(2,2,[...fld(2,2,Object.entries(p).flatMap(([k,v])=>[idx(keys,k), idx(werte,v)]).flatMap(vi)), ...fld(3,0,vi(typ)), ...fld(4,2,geom(teile,typ).flatMap(vi))]));
  return fld(3,2,[...fld(15,0,vi(2)), ...str(1,name), ...fs2.flat(), ...keys.flatMap(k=>str(3,k)), ...werte.flatMap(w=>fld(4,2,str(1,w))), ...fld(5,0,vi(4096))]); }
const kasten=(x,y,b,h)=>[[x,y],[x+b,y],[x+b,y+h],[x,y+h]];
const haeuser=[]; for(let i=0;i<24;i++) for(let j=0;j<24;j++) haeuser.push([3,{class:'x'},[kasten(40+i*170, 60+j*170, 34, 26)]]);
const boeser='<img src=x onerror=alert(1)>';
const strassen=[]; for(let i=0;i<12;i++){ strassen.push([2,{class:i%3?'minor':'secondary', name:i===5?boeser:'Musterweg '+i},[[[0,130+i*340],[2048,130+i*340],[4096,130+i*340]]]]); strassen.push([2,{class:'minor', name:'Probeallee '+i},[[[130+i*340,0],[130+i*340,2048],[130+i*340,4096]]]]); }
const KACHEL=Buffer.from([...ebene('water',[[3,{class:'lake'},[kasten(1500,1500,500,340)]]]), ...ebene('landcover',[[3,{class:'wood'},[kasten(2300,900,900,800)]],[3,{class:'grass'},[kasten(-80,-80,4256,4256)]]]), ...ebene('building',haeuser), ...ebene('transportation',strassen.map(s=>[2,{class:s[1].class},s[2]])), ...ebene('transportation_name',strassen),
  ...ebene('poi',[600,1700,2800,3900].flatMap(x=>[600,1700,2800,3900].map(y=>(x+y)%3 ? [1,{class:'playground',subclass:'playground',name:'Spielplatz '+x},[[[x,y]]]] : [1,{class:'place_of_worship',subclass:'christian',name:'Musterkirche '+x},[[[x,y]]]])))]);
const pk=[[53.5500,10.0000],[53.5502,10.0015],[53.5506,10.0031],[53.5501,10.0046],[53.5507,10.0060],[53.5503,10.0075],[53.5508,10.0090]];   // erfunden, gleiche Punkte wie in papier.test.cjs
const plan=t=>({format:1, thema:t, variante:'a', kinder:6, stationen:pk.map((s,i)=>({lat:s[0], lng:s[1], name:'Geheimweg '+(i+1)})), route:pk, strecke:700});

// ---------- Welten, Bilder, Schriften ----------
const katalog=json('themen/index.json').themen, mitKarte=katalog.filter(t=>t.druckkarte), sw=lies('sw.js');
ok(['einhorn','piraten','dino','ritter','detektiv'].every(id=>mitKarte.some(t=>t.id===id)), 'Schatzsuchen mit gedruckter Karte: '+mitKarte.map(t=>t.id+' („'+t.druckkarte+'“)').join(', '));
for(const t of mitKarte){
  const k=json('themen/'+t.id+'/papier.json').karte||{}, W=SW.holen(k.welt);
  ok(SW.namen.includes(k.welt) && k.welt!=='pergament' && KP.FONTS[W.schrift] && da(KP.FONTS[W.schrift]) && (k.name||'Schatzkarte')===t.druckkarte, t.id+': eigene Welt „'+k.welt+'“ mit Schrift, Name wie im Katalog');
  const bilder=[k.figur].concat(k.begleiter||[]).filter(Boolean).map(b=>b.datei).filter(Boolean);
  ok(bilder.length>=1 && bilder.every(da), t.id+': '+bilder.length+' Figuren liegen im Ordner');
}
ok(new Set(mitKarte.map(t=>json('themen/'+t.id+'/papier.json').karte.welt)).size===mitKarte.length, 'Jede Geschichte sieht anders aus');
ok(['schatzkarte-welten.js','schatzkarte-kern.js','umgebung.js','karte-pdf.js','druckschmuck.js','pergament/papier.webp','pergament/aquarell.webp'].every(d=>sw.includes("'./"+d+"'") && da(d)), 'Service Worker hält die neuen Dateien vor');
ok(['OFL.txt','APACHE-SpecialElite.txt'].every(d=>da('pergament/schrift/'+d)), 'Lizenzen der Schriften liegen dabei');

// ---------- Umgebung lesen ----------
const b=SK.ausschnitt(plan('piraten'), 7);
ok(b && b.s<53.55 && b.n>53.5508 && b.w<10 && b.o>10.009, 'Ausschnitt umfasst die ganze Route mit Rand');
const kl=UM.kacheln(b), u=UM.ausKacheln(kl.map(k=>({x:k.x, y:k.y, buf:new Uint8Array(KACHEL)})), b);
ok(kl.length>=1 && kl.length<=12 && u.haus.length>50 && u.wasser.length>=1 && u.wald.length>=1 && u.wege.length>5 && u.namen.some(n=>/Musterweg/.test(n.n)) && u.orte.some(o=>o.k==='spielplatz') && u.orte.some(o=>o.k==='kirche'),
  'Kacheln gelesen: '+u.haus.length+' Häuser, '+u.wege.length+' Wege, Wasser, Wald, Spielplatz und Kirche ('+kl.length+' Kacheln)');
{ const h=u.haus[0][0], lat=b.s+h[0]/1e6, lng=b.w+h[1]/1e6; ok(Math.abs(lat-53.55)<.02 && Math.abs(lng-10.005)<.03, 'Häuser liegen am richtigen Ort ('+lat.toFixed(3)+', '+lng.toFixed(3)+')'); }

// Kacheln überlappen sich am Rand (wie bei OpenFreeMap): Nichts darf dort doppelt stehen oder sich auslöschen
{ const n=Math.pow(2,14), rand=(buf)=>UM.ausKacheln([{x:8647,y:5294,buf},{x:8648,y:5294,buf}], (()=>{ const g=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI; return {s:g(5294.8), n:g(5294.2), w:8647.6/n*360-180, o:8648.4/n*360-180}; })());
  const zwei=rand(new Uint8Array(Buffer.from([...ebene('building',[[3,{class:'x'},[kasten(4090,2000,40,30)]],[3,{class:'x'},[kasten(-6,2000,40,30)]]]), ...ebene('landcover',[[3,{class:'grass'},[kasten(-80,-80,4256,4256)]]]), ...ebene('transportation',[[2,{class:'minor'},[[[-80,2100],[4176,2100]]]]])])));
  const naht=(8648/n*360-180-zwei.b[1])*1e6, enden=zwei.wege.map(w=>[Math.min(w.p[1],w.p[w.p.length-1]), Math.max(w.p[1],w.p[w.p.length-1])]).sort((a,b)=>a[0]-b[0]);
  ok(zwei.haus.length===1, 'Haus auf der Kachelnaht steht nur einmal da ('+zwei.haus.length+')');
  ok(zwei.gruen.length===2 && enden.length===2 && Math.abs(enden[0][1]-naht)<=2 && Math.abs(enden[1][0]-naht)<=2, 'Weg über die Kachelnaht: zwei Stücke, die sich genau treffen'); }

// ---------- Karte zeichnen ----------
const VERRAT={einhorn:/Fuchs|Fridolin/i, piraten:/Krabbe|Kniffel/i, dino:/Mama Langhals|\bNest/i, ritter:/Lachen/i, detektiv:/Schlaf|selbst/i};
for(const t of mitKarte){
  const tour=json('themen/'+t.id+'/tour.json'), pa=json('themen/'+t.id+'/papier.json'), w={}; new Function('window', lies('themen/'+t.id+'/bilder.js'))(w);
  const m=(fo, mehr)=>PK.blaetter(tour, pa, Object.assign({bilder:w.THEMA_BILDER, ort:'a', plan:plan(t.id), umgebung:u, strassen:true, teil:'karte', karteFormat:fo, thema:t.id}, mehr||{}));
  const a3=m('a3'), h=a3[0].html, text=PK.klartext(h);
  ok(a3.length===1 && a3[0].format==='A3' && a3[0].art==='route' && a3[0].umgebung && (h.match(/class="pp-halt"/g)||[]).length===7 && /class="sk-weg"/.test(h) && /class="pp-nord"/.test(h) && /class="pp-massstab"/.test(h), t.id+': A3-Karte mit 7 Stationen, Weg, Kompass und Maßstab');
  ok(/Musterweg/.test(text) && /Kartendaten © OpenStreetMap/.test(text) && /OpenMapTiles/.test(text) && (h.match(/<path/g)||[]).length>300, t.id+': echte Umgebung mit Straßennamen und Quelle');
  { const W=SW.holen(pa.karte.welt), g=(h.match(new RegExp('<g fill="'+W.gruen+'" fill-rule="evenodd">([\\s\\S]*?)</g>'))||[])[1]||''; ok((g.match(/<path/g)||[]).length===u.gruen.length && u.gruen.length>=2, t.id+': jede Wiese ein eigener Pfad, kein heller Streifen an der Kachelnaht'); }
  ok(!/<img src=x/.test(h) && !/undefined|NaN|\[object/.test(h) && !/Geheimweg/.test(text), t.id+': Namen aus der Karte sind nur Text, kein „undefined“');
  // Mit Route ist die Karte für Erwachsene, dort heißen die Stationen wie im Planer („Die schlafende Krabbe“, UNICORN-547). Sonst verrät sie nichts, die Karte der Kinder (ohne Route, drinnen) gar nichts.
  const namen=tour.stationen.map(s=>s.title||s.name), ohneNamen=namen.reduce((x,n)=>x.split(n).join(' '), text), kinder=[m('a3',{plan:null}), m('a3',{ort:'c'})].map(k=>PK.klartext(k[0].html));
  ok(namen.every(n=>text.includes(n)) && !VERRAT[t.id].test(ohneNamen), t.id+': Die Karte für Erwachsene nennt die Stationen wie im Planer, sonst verrät sie nichts');
  ok(kinder.every(k=>!VERRAT[t.id].test(k)), t.id+': Die Karte der Kinder verrät die Auflösung nicht, ohne Route und drinnen');
  ok(!/Musterweg/.test(PK.klartext(m('a3',{strassen:false})[0].html)), t.id+': ohne Straßennamen, wenn gewünscht');
  const zwei=m('2a4'), eins=m('a4'); ok(zwei.length===2 && zwei.every(x=>x.format==='A4' && /class="pp-halt"/.test(x.html)) && eins.length===1 && eins[0].format==='A4', t.id+': auch als zwei Blätter A4 oder ein Blatt A4');
  const s=m('a3',{sw:true})[0].html; ok(!/pergament\/papier\.webp/.test(s) && !s.includes(SW.holen(pa.karte.welt).land), t.id+': Schwarz-Weiß zum Ausmalen ohne Papier und Farbflächen');
}

// ---------- PDF aus Bildern ----------
(async()=>{
  { const pdf=Buffer.from(await KP.pdf([{b:420,h:297,px:2,py:2,jpg:new Uint8Array([255,216,255,217])},{b:210,h:297,px:2,py:2,jpg:new Uint8Array([255,216,255,217])}],'Schätze').arrayBuffer()).toString('latin1');
    ok(/^%PDF-1\.4/.test(pdf) && /MediaBox\[0 0 1190\.55 841\.89\]/.test(pdf) && /MediaBox\[0 0 595\.28 841\.89\]/.test(pdf) && /Count 2/.test(pdf) && pdf.endsWith('%%EOF'), 'PDF: A3 quer und A4 in echter Größe');
    const start=+pdf.match(/startxref\n(\d+)/)[1]; ok(pdf.slice(start, start+4)==='xref' && [...pdf.slice(start).matchAll(/(\d{10}) 00000 n/g)].every((m,i)=>pdf.slice(+m[1]).startsWith((i+1)+' 0 obj')), 'PDF: Verzeichnis zeigt auf die richtigen Stellen'); }

  let chromium; try{ ({chromium}=require('playwright')); }catch(e){ console.log('ohne Playwright: Browser-Teil übersprungen'); return ende(); }
  const br=await chromium.launch(), errs=[], karten=new URL(json('config.json').kartenUrl).host;
  const neu=async(vp, dienst)=>{ const c=await br.newContext({viewport:vp, acceptDownloads:true}), rufe=[];
    await c.route(x=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(x.toString()) && !/^(data|blob):/.test(x.toString()), r=>{ const x=r.request().url(); rufe.push(x);
      if(dienst.an && new URL(x).host===karten && /\/kachel\/14\/\d+\/\d+$/.test(x)) return r.fulfill({status:200, contentType:'application/x-protobuf', headers:{'Access-Control-Allow-Origin':'*'}, body:KACHEL}); return r.abort(); });
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; window.print=()=>{ window.__druck=(window.__druck||0)+1; }; });
    const p=await c.newPage(); p.on('pageerror', e=>errs.push(e.message)); return [c, p, rufe]; };
  const speichern=(p, t)=>p.evaluate(([t, pl])=>{ localStorage.setItem('sj.plan.'+t, JSON.stringify(pl)); localStorage.setItem('sj.party.'+t, JSON.stringify({format:1,thema:t,kind:{name:'Mia',alter:6},datum:'2030-06-15',start:'15:00',kinder:6,helfer:2,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}})); }, [t, plan(t)]);
  const box=pdf=>[...pdf.toString('latin1').matchAll(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/g)].map(m=>Math.round(m[3])+'x'+Math.round(m[4])).join();

  for(const [name, vp] of [['Handy',{width:390,height:844}],['Tablet quer',{width:1180,height:820}]]){
    const dienst={an:true}, [c, p, rufe]=await neu(vp, dienst);
    await p.goto(B+'/app/impressum.html'); await speichern(p, 'piraten');
    await p.goto(B+'/app/papier.html?thema=piraten&teil=karte'); await p.waitForSelector('#vorschau .sk-quelle', {state:'attached', timeout:15000}).catch(()=>{});
    // Größe, Straßennamen und Druckart stehen seit UNICORN-457 in einer Zeile mit „ändern“: für die Prüfung aller Knöpfe aufklappen
    ok(!(await p.locator('[data-groesse="a3"]').isVisible()) && /A3 · mit Straßennamen · in Farbe/.test(await p.locator('#pp-einst-kurz').innerText()), name+': Einstellungen als eine Zeile „A3 · mit Straßennamen · in Farbe“');
    await p.evaluate(()=>{ const d=document.getElementById('pp-einst'); if(d && !d.open) d.querySelector('summary').click(); });
    const s=await p.evaluate(()=>({h1:document.querySelector('h1').innerText, n:document.querySelectorAll('#vorschau .pp-blatt').length, a3:!!document.querySelector('#vorschau .pp-blatt.a3k'), halt:document.querySelectorAll('#vorschau .pp-halt').length, quelle:!!document.querySelector('#vorschau .sk-quelle'), strassen:/Musterweg/.test(document.querySelector('#vorschau').textContent), fuer:/Mias 6\. Geburtstag/.test(document.querySelector('#vorschau').textContent),
      frei:document.documentElement.scrollWidth<=innerWidth, kn:[...document.querySelectorAll('.pp-steuer button')].filter(k=>k.offsetParent).map(k=>{ const r=k.getBoundingClientRect(); return r.width>=44 && r.height>=44; }), umg:document.getElementById('pp-umg').hidden}));
    ok(s.h1==='Eure Seekarte' && s.n===1 && s.a3 && s.halt===7 && s.quelle && s.strassen && s.fuer && s.umg, name+': Seekarte in A3 mit Route, echter Gegend und „Mias 6. Geburtstag“');
    ok(s.frei && s.kn.length>=8 && s.kn.every(Boolean), name+': nichts ragt heraus, '+s.kn.length+' Knöpfe mindestens 44 × 44 px (C4, C7)');
    const fremd=rufe.filter(x=>/openfreemap|openstreetmap|overpass/.test(x)); ok(rufe.some(x=>x.includes(karten+'/kachel/14/')) && !fremd.length, name+': Kacheln nur über den eigenen Karten-Dienst, nie direkt');
    await p.click('#pp-alles'); ok(await p.evaluate(()=>window.__druck)===1, name+': „Seekarte drucken“ öffnet das Druckfenster');
    if(name==='Tablet quer'){
      let d=null; try{ d=box(await p.pdf({preferCSSPageSize:true, printBackground:true})); }catch(e){} if(d) ok(d==='1191x842', 'Druck: eine Seite A3 quer ('+d+')');
      const [dl]=await Promise.all([p.waitForEvent('download', {timeout:60000}), p.click('#pp-pdf')]), roh=fs.readFileSync(await dl.path());
      ok(dl.suggestedFilename()==='Seekarte-und-Wegkarten.pdf' && box(roh)==='1191x842,842x595,842x595,842x595' && roh.length>300000, '„Als PDF sichern“: '+dl.suggestedFilename()+', Karte A3 quer und Wegkarten ('+box(roh)+', '+Math.round(roh.length/1024)+' KB)');
      await p.click('[data-groesse="2a4"]'); ok(await p.locator('#vorschau .pp-blatt').count()===2, 'Wahl „Zwei Blätter A4“: zwei Blätter');
      { const [dl]=await Promise.all([p.waitForEvent('download', {timeout:60000}), p.click('#pp-pdf')]), roh=fs.readFileSync(await dl.path()); ok(box(roh)==='595x842,595x842,842x595,842x595,842x595', 'PDF mit „Zwei Blätter A4“: zwei A4 hochkant, dann die Wegkarten ('+box(roh)+')'); }
      try{ d=box(await p.pdf({preferCSSPageSize:true, printBackground:true})); }catch(e){ d=null; } if(d) ok(d==='595x842,595x842', 'Druck: zwei Seiten A4 hochkant ('+d+')');
      await p.click('[data-namen="ohne"]'); ok(!(await p.evaluate(()=>/Musterweg/.test(document.querySelector('#vorschau').textContent))), 'Wahl „Straßennamen: Ohne“ wirkt');
      await p.reload(); await p.waitForSelector('#vorschau .sk-quelle', {state:'attached', timeout:15000}).catch(()=>{}); ok(await p.locator('#vorschau .pp-blatt').count()===2 && await p.locator('[data-namen="ohne"]').getAttribute('aria-pressed')==='true', 'Wahl bleibt nach dem Neuladen');
    }
    // Karten-Dienst weg: Die Karte ist trotzdem da, mit klarem Satz und einem zweiten Versuch
    dienst.an=false; await p.evaluate(()=>localStorage.removeItem('sj.papier.piraten')); await p.reload(); await p.waitForSelector('#pp-umg-nochmal:not([hidden])', {timeout:20000}).catch(()=>{});
    ok(/ließen sich gerade nicht laden/.test(await p.locator('#pp-umg').innerText()) && await p.locator('#vorschau .pp-halt').count()===7, name+': ohne Karten-Dienst klarer Satz, der Weg ist trotzdem da');
    dienst.an=true; await p.click('#pp-umg-nochmal'); ok(await p.waitForSelector('#vorschau .sk-quelle', {state:'attached', timeout:15000}).then(()=>true, ()=>false), name+': „Noch einmal versuchen“ holt die Gegend nach');

    // Wege dorthin: Party und Planer
    await p.goto(B+'/app/party.html?thema=piraten'); await p.click('[data-oeffne="route"]'); await p.waitForSelector('#route-schatzkarte', {state:'attached', timeout:8000}).catch(()=>{});
    ok(await p.locator('#route-schatzkarte').getAttribute('href').catch(()=>'')==='papier.html?thema=piraten&teil=karte', name+': Party, Karte „Route“: Link „Seekarte in A3 drucken“');
    await p.goto(B+'/app/planer.html?thema=piraten'); await p.locator('#speichern').waitFor({state:'visible', timeout:10000}); await p.click('#speichern'); await p.waitForURL('**/papier.html**');
    ok(/teil=route/.test(p.url()) && await p.waitForSelector('#pr-karte > svg', {timeout:15000}).then(()=>true, ()=>false), name+': „Route übernehmen“ zeigt zuerst die Karte (UNICORN-478)');
    await c.close();
  }

  // Einladung und Urkunde: auch mit langen Angaben und QR-Code läuft nichts über
  { const [c, p]=await neu({width:1200,height:900}, {an:false});
    for(const t of mitKarte.map(x=>x.id)){
      await p.goto(B+'/app/impressum.html'); await speichern(p, t);
      await p.evaluate(t=>{ const k='sj.party.'+t, x=JSON.parse(localStorage.getItem(k)); Object.assign(x, {kind:{name:'Maximilian-Alexander',alter:10}, treffpunkt:'Großer Spielplatz am Musterteich, Eingang an der langen Musterallee 123', telefon:'0151 23456789', hinweis:'Feste Schuhe, Regenjacke, Matschhose, eine kleine Trinkflasche und gute Laune. Bitte Allergien vorher sagen.', urkundeMitNamen:true, urkundeNamen:['Maximilian-Alexander','Ida']}); localStorage.setItem(k, JSON.stringify(x)); }, t);
      await p.addInitScript(()=>{ document.addEventListener('DOMContentLoaded', ()=>{ if(window.Party) Party.einladungsLink=()=>'https://schatzweg.de/app/einladung.html?k=abcdefghijklmnopqrstuvwxyz012345'; }); });
      await p.goto(B+'/app/druck.html?thema='+t); await p.waitForSelector('.urkunde'); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(500); await p.emulateMedia({media:'print'});
      const m=await p.evaluate(()=>{ const r=e=>e.getBoundingClientRect(), z=[...document.querySelectorAll('.einladung')].map(e=>{ const k=r(e), t=r(e.querySelector('.dw-zettel')), i=e.querySelector('.dw-zettel').lastElementChild, b=r(e.querySelector('.dw-band text')); return {unten:t.bottom<=k.bottom-20, innen:r(i).bottom<=t.bottom+1, band:b.left>=k.left+20 && b.right<=k.right-20, qr:!!e.querySelector('.qr svg')}; });
        const u=document.querySelector('.urkunde'), n=u.querySelector('.linie span'), s=u.querySelector('.dw-text'), g=u.querySelector('.dw-tag'), x=u.querySelector('.unterschrift');
        return {z, name:!!n && r(n).width<=r(u.querySelector('.linie')).width+1, ab:r(s).bottom<=r(g).top+1 && r(g).bottom<=r(x).top+2}; });
      await p.emulateMedia({media:'screen'});
      ok(m.z.length===2 && m.z.every(x=>x.unten && x.innen && x.band && x.qr) && m.name && m.ab, t+': Einladung mit QR-Code und Urkunde passen auch mit langen Namen und Texten'+(m.z.every(x=>x.unten && x.innen && x.band && x.qr) && m.name && m.ab ? '' : ' '+JSON.stringify(m)));
    }
    await c.close(); }

  ok(!errs.length, 'Keine Skriptfehler'+(errs.length?' ('+errs.slice(0,3).join(' | ')+')':''));
  await br.close(); ende();
})();
function ende(){ console.log(f?f+' Fehler':'Alles ok'); process.exit(f?1:0); }
