// Baustein „Zum Ausdrucken“ und Stand „Ohne Internet“ auf der Kachel (UNICORN-181, Teil 2).
// Gleiche Zeilen in beiden Abenteuern (Name, Seitenzahl, „Öffnen“ oder „Drucken“), Knöpfe 44 px, Seitenzahl der
// Wichtel-Druckvorlagen passt zum PDF, die Übersicht zeigt „Ohne Internet bereit“ nur nach einer fertigen Prüfung.
const fs=require('fs'), path=require('path');
const APP=path.join(__dirname,'..','app');
const ZD=require('../app/zum-drucken.js'), ON=require('../app/ohne-netz.js');
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const lies=n=>fs.readFileSync(path.join(APP,n),'utf8');

// ---------- Baustein ----------
const h=ZD.html([{id:'a', name:'Vorlagen <x>', seiten:8, href:'v.pdf', aktion:'oeffnen'}, {id:'b', name:'Plan', seiten:1, aktion:'drucken'}, {name:'Urkunden', seitenText:'1 Seite je Kind', href:'druck.html', aktion:'oeffnen', neu:false}]);
ok(/^<ul class="zum-drucken">/.test(h) && (h.match(/class="zd-zeile"/g)||[]).length===3, 'Eine Liste, eine Zeile je Ausdruck');
ok(h.includes('<small>8 Seiten</small>') && h.includes('<small>1 Seite</small>') && h.includes('<small>1 Seite je Kind</small>'), 'Seitenzahl: „1 Seite“, „8 Seiten“, eigener Text');
ok(/<a class="knopf leer klein zd-knopf" id="a" aria-label="Öffnen: Vorlagen &lt;x&gt;" href="v.pdf" target="_blank" rel="noopener">Öffnen<\/a>/.test(h), 'Öffnen: Link, PDF im neuen Tab, Name maskiert');
ok(/<button class="knopf leer klein zd-knopf" type="button" id="b" aria-label="Drucken: Plan">Drucken<\/button>/.test(h), 'Drucken: Knopf');
ok(/href="druck.html">Öffnen/.test(h), 'Druckseite der App im selben Tab (neu:false)');

// ---------- Beide Abenteuer nutzen ihn ----------
const w=lies('wichtel.html'), pa=lies('party.html');
for(const [n, t] of [['wichtel.html', w], ['party.html', pa]]) ok(t.includes('<script src="zum-drucken.js"></script>') && /ZumDrucken\.html\(/.test(t), n+': Zeilen aus zum-drucken.js');
ok(!/Alle Druckvorlagen \(PDF\)|>Brief drucken</.test(w), 'Wichtel: keine eigenen Druck-Knöpfe mehr');
ok(!/titel:'Urkunden drucken'/.test(pa), 'Schatzsuche: Urkunden als Zeile statt als Kachel');
const pdf=fs.readFileSync(path.join(APP,'themen/wichtel/druckvorlagen.pdf')).toString('latin1');
const seiten=(pdf.match(/\/Type\s*\/Page(?![s\w])/g)||[]).length, steht=+(w.match(/VORLAGEN_SEITEN=(\d+)/)||[])[1];
ok(seiten>0 && steht===seiten, 'Wichtel: Seitenzahl der Druckvorlagen passt zum PDF ('+steht+' / '+seiten+')');
ok(/'\.\/zum-drucken\.js'/.test(lies('sw.js')) && require('../app/wichtel-laden.js').SEITEN.includes('zum-drucken.js'), 'Service Worker und Wichtel-Lade-Liste halten zum-drucken.js vor');
ok(/\.zum-drucken\{/.test(lies('basis.css')) && /\.on-stand\{/.test(lies('basis.css')), 'Stil in basis.css');

// ---------- Stand auf der Kachel ----------
ok(ON.bereit('wichtel')===false && ON.KACHEL==='Ohne Internet bereit', 'Ohne Speicher: kein Stand, Wort aus ohne-netz.js');
ok(/ON\.merken\('wichtel'/.test(w) && /ON\.merken\(thema/.test(lies('bereit.html')), 'Wichtel und Startklar merken die letzte Prüfung');
ok(lies('index.html').includes('<script src="ohne-netz.js"></script>'), 'Übersicht liest den Stand über ohne-netz.js');

(async()=>{
  let chromium; try{ ({chromium}=require('playwright')); }catch(e){ console.log('ohne Playwright: Browser-Teil übersprungen'); return ende(); }
  const b=await chromium.launch(), errs=[];
  for(const [name, vp] of [['Handy',{width:390,height:844}],['Tablet quer',{width:1180,height:820}]]){
    const c=await b.newContext({viewport:vp});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    const p=await c.newPage(); p.on('pageerror', e=>errs.push(name+': '+e.message));
    await p.addInitScript(()=>{ window.print=()=>{ window.__gedruckt=(window.__gedruckt||0)+1; }; });

    // Wichtel: Material besorgen und Vorbereiten
    await p.goto(B+'/app/wichtel.html#material'); await p.waitForSelector('#zd-material .zd-zeile');
    if(!(await p.locator('#s-material').isVisible())){ await p.goto(B+'/app/wichtel.html'); await p.evaluate(()=>{ location.hash='#material'; }); }
    const zw=await p.locator('#zd-material .zd-zeile').allInnerTexts();
    ok(zw.length===2 && /Druckvorlagen/.test(zw[0]) && /8 Seiten/.test(zw[0]) && /Öffnen/.test(zw[0]) && /Zeitplan/.test(zw[1]) && /Drucken/.test(zw[1]), name+': Wichtel „Basteln und drucken“: Druckvorlagen (8 Seiten, Öffnen) und Zeitplan (Drucken)');
    ok(await p.locator('#vorlagen').getAttribute('href')==='themen/wichtel/druckvorlagen.pdf', name+': #vorlagen führt weiter zum PDF');
    await p.evaluate(()=>document.getElementById('drucken-plan').click());
    ok(await p.evaluate(()=>window.__gedruckt)===1, name+': „Drucken“ beim Zeitplan druckt den Plan');
    ok((await p.locator('#zd-brief .zd-zeile').innerText()).includes('Brief von Oma Mooswinkel') && await p.locator('#vg-drucken').count()===1, name+': Brief als Zeile mit „Drucken“');

    // Maße der Knöpfe auf der sichtbaren Liste
    await p.evaluate(()=>{ const s=document.getElementById('s-material'); if(s) s.hidden=false; });
    const m=await p.locator('#zd-material').evaluate(el=>{ const r=el.getBoundingClientRect(); return { ks:[...el.querySelectorAll('.zd-knopf')].map(k=>{ const x=k.getBoundingClientRect(); return [x.width, x.height, x.right]; }), rechts:r.right, breite:document.documentElement.scrollWidth, vw:innerWidth }; });
    ok(m.ks.length===2 && m.ks.every(k=>k[0]>=44 && k[1]>=44 && k[2]<=m.rechts+0.5) && m.breite<=m.vw, name+': Knöpfe mindestens 44 × 44 px, in der Liste, kein seitliches Scrollen');

    // Schatzsuche: Party, Schritt Basteln
    await p.goto(B+'/app/party.html?thema=einhorn');
    await p.evaluate(()=>{
      const st=[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*0.001, lng:10.0+i*0.001, name:'Ort '+i}));
      localStorage.setItem('sj.plan.einhorn', JSON.stringify({format:1,thema:'einhorn',variante:'a',kinder:6,stationen:st,strecke:900}));
      localStorage.setItem('sj.party.einhorn', JSON.stringify({format:1,thema:'einhorn',kind:{name:'Mia',alter:5},datum:'2030-06-15',start:'15:00',kinder:6,helfer:2,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}}));
    });
    await p.goto(B+'/app/party.html?thema=einhorn'); await p.click('[data-oeffne="basteln"]');
    const da=await p.waitForSelector('#seite .zum-drucken', {timeout:8000}).then(()=>true, ()=>false);
    if(da){
      const ze=await p.locator('.zum-drucken .zd-zeile').allInnerTexts();
      // dritte Zeile seit UNICORN-349: die Schatzsuche auf Papier (papier.html), nur bei Abenteuern mit „papier“ im Katalog
      // ganz oben seit UNICORN-434: die Schatzkarte in A3, darunter die Wegkarten (UNICORN-438), nur mit geplanter Route
      ok(ze.length===5 && /Schatzkarte in A3/.test(ze[0]) && /echten Gegend/.test(ze[0]) && /Wegkarten/.test(ze[1]) && /an jeder Station eine neue Karte/.test(ze[1]) && /Urkunden/.test(ze[2]) && /1 Seite je Kind/.test(ze[2]) && /Einladung/.test(ze[3]) && /Schatzsuche auf Papier/.test(ze[4]) && /ohne Tablet spielen/.test(ze[4]) && ze.every(z=>/Öffnen/.test(z)), name+': Schatzsuche „Zum Ausdrucken“: Schatzkarte in A3, Urkunden, Einladung und Schatzsuche auf Papier mit „Öffnen“');
      ok(await p.locator('.zum-drucken a[href*="#urkunden"]').getAttribute('target')===null, name+': Druckseite öffnet im selben Tab');
    } else ok(false, name+': Schatzsuche zeigt „Zum Ausdrucken“ im Schritt Basteln');

    // Übersicht: Stand „Ohne Internet bereit“ nur nach fertiger Prüfung
    await p.goto(B+'/app/?vorschau=1'); await p.waitForSelector('.kachel, .saison', {timeout:8000, state:'attached'});
    const vorher=await p.locator('.on-stand').count();
    await p.evaluate(()=>{ localStorage.setItem('sj.ohneNetz.wichtel', JSON.stringify({fertig:true, am:Date.now()})); localStorage.setItem('sj.wichtel', JSON.stringify({schritt:3})); });
    await p.reload(); await p.waitForSelector('.kachel, .saison', {timeout:8000, state:'attached'});
    const st=await p.locator('.on-stand').allTextContents(); const sichtbar=await p.locator('.on-stand:visible').count();
    ok(vorher===0 && sichtbar>=1 && st.every(t=>t.trim()==='Ohne Internet bereit'), name+': Übersicht zeigt „Ohne Internet bereit“ erst nach fertiger Prüfung ('+vorher+' → '+st.length+')');
    if(name==='Handy') await p.screenshot({path:path.join(process.env.BILDER||require('os').tmpdir(),'zum-drucken-uebersicht.png')}).catch(()=>{});
    await c.close();
  }
  ok(!errs.length, 'Keine Skriptfehler'+(errs.length?' ('+errs.join(' | ')+')':''));
  await b.close(); ende();
})();
function ende(){ console.log(f?f+' Fehler':'Alles ok'); process.exit(f?1:0); }
