// „Zurück“ führt genau dorthin, woher man kam (UNICORN-496, Felix 28.12.; HPM-2 A5, A9 Punkt 4, A13, E4).
// Spielt die Wege im Browser nach, immer von der Startseite aus, je einmal ohne alles, mit Route und mit Party auf dem Gerät:
//   Startseite → Geschichte → Planer → Zurück = dieselbe Geschichte auf der Startseite, nie der Party-Bereich (UNICORN-540)
//   durch bis zur Tour und mit „Zurück“ Schritt für Schritt wieder heraus; „Ganze Party planen“ genauso
// „Alle Abenteuer“ und das Haus-Zeichen (UNICORN-546): von jeder Seite zur Liste #/alle (an dieselbe Stelle, wenn man von dort kam) und zum Start der App.
// Dazu: Adressen ohne Vorgeschichte (Link aus einer Nachricht), die Zurück-Taste in der Tour und schnelles Zurücktippen vor dem Laden.
const fs=require('fs'), path=require('path'), { chromium } = require('playwright');
const W=(process.env.BASIS||'http://localhost:8765')+'/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const ST=Array.from({length:7},(_,i)=>({lat:53.55+i*0.0006,lng:9.99+i*0.0005}));
const PLAN=t=>({format:1, thema:t, variante:'a', kinder:4, distanz:500, start:{lat:53.55,lng:9.99}, stationen:ST, route:ST.map(s=>[s.lat,s.lng]), strecke:900, adresse:'Musterweg 1'});
const PARTY=t=>({format:1, thema:t, kind:{name:'Mia', alter:5}, datum:'2030-06-01', start:'15:00', kinder:4, helfer:2, ort:'draussen', material:'papier', erledigt:{}, einkauf:{}});
const kurz=u=>{ const x=new URL(u); return x.pathname.replace(/index\.html$/,'')+x.search+x.hash; };
(async()=>{
  const b=await chromium.launch();
  async function neu(daten){
    const c=await b.newContext({viewport:{width:390,height:844}}); await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.addInitScript(d=>{ window.print=()=>{}; if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1'); localStorage.clear(); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, daten||{});
    const p=await c.newPage(); p.fehler=[]; p.on('pageerror', e=>p.fehler.push(e.message)); return p;
  }
  const da=(p, muster)=>p.waitForURL(u=>muster.test(kurz(u.href)), {timeout:12000}).then(()=>true, ()=>false);
  const geladen=p=>p.waitForFunction(()=>!!(history.state && history.state.planer), null, {timeout:12000}).catch(()=>{});
  const pfeil=async p=>{ await geladen(p); await p.locator('#zurueck-karte:visible, #zurueck-eingabe:visible').first().click(); };
  const ansicht=p=>p.evaluate(()=>document.getElementById('ergebnis').hidden ? 'Adresse' : 'Karte');
  // Startseite → Karte → Szene (#dino) → „Route planen“ → Planer (UNICORN-540)
  async function auswahl(p, thema){ await p.goto(W); await p.click('.karte-wahl[data-geschichte="'+thema+'"]'); await da(p, new RegExp('^/#'+thema+'$')); await p.click('#l-knopf[data-geschichte="'+thema+'"]'); await da(p, /planer\.html.*ziel=wahl/); }
  // Schnellstart, wie ihn Landingpages und die App öffnen, hier von der Startseite aus
  async function schnellstart(p, thema){ await p.goto(W); await p.evaluate(t=>{ location.href='/app/planer.html?thema='+t+'&ziel=karten'; }, thema); await da(p, /planer\.html.*ziel=karten/); }
  const LAGE={'ohne alles':()=>({}), 'mit Route':t=>({['sj.plan.'+t]:PLAN(t)}), 'mit Party':t=>({['sj.plan.'+t]:PLAN(t), ['sj.party.'+t]:PARTY(t)})};

  const faelle=[];
  // 1. Ein Schritt hinein, ein Schritt zurück
  for(const [lage, d] of Object.entries(LAGE)) faelle.push(async()=>{
    const p=await neu(d('piraten')); await auswahl(p, 'piraten'); await pfeil(p);
    ok(await da(p, /^\/#piraten$/), lage+': Startseite → Geschichte → Planer → Zurück = wieder in der Geschichte ('+kurz(p.url())+')');
    await p.waitForTimeout(400);
    ok(await p.evaluate(()=>Math.abs(document.getElementById('piraten').getBoundingClientRect().top)<innerHeight && document.getElementById('l-knopf').dataset.geschichte==='piraten'), lage+': dieselbe Szene ist im Bild, die Leiste nennt sie');
    await p.goBack(); await p.waitForTimeout(300); ok(kurz(p.url())==='/' && await p.evaluate(()=>scrollY)===0, lage+': noch einmal Zurück = oben bei der Wahl');
    ok(!p.fehler.length, lage+': keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close(); });

  // 2. Schnellstart ganz durch und wieder heraus. Eine Party auf dem Gerät spielt keine Rolle.
  for(const lage of ['mit Route','mit Party']) faelle.push(async()=>{
    const p=await neu(LAGE[lage]('dino')), weg=[], hier=()=>{ weg.push(kurz(p.url())); return kurz(p.url()); };
    await schnellstart(p, 'dino'); await geladen(p);
    ok(/Schritt 1 von 3/.test(await p.evaluate(()=>document.getElementById('wegweiser').textContent)) && !/Mia/.test(await p.textContent('#titel')), lage+': Planer zeigt Schritt 1 von 3, keinen Namen aus der Party');
    await p.click('#speichern'); await da(p, /papier\.html/); await p.waitForSelector('#vorschau .pp-blatt'); hier();
    ok(/Schritt 2 von 3/.test(await p.textContent('#pp-wegweiser')) && !/party\.html|druck\.html/.test(await p.evaluate(()=>[...document.querySelectorAll('#pp-liste a, #zurueck, .heim-link')].map(a=>a.getAttribute('href')).join(' '))), lage+': Ausdrucken ohne Weg in den Party-Bereich');
    await p.click('#pp-los'); await da(p, /vorlesen\.html/); await p.waitForSelector('.vl-start');
    ok(/schnell=1/.test(hier()) && /Schritt 3 von 3/.test(await p.textContent('#vl-weg')), lage+': Tour starten ist Schritt 3 von 3');
    await p.click('#vl-weiter'); await p.click('#vl-weiter'); const station=()=>p.evaluate(()=>{ const a=document.querySelector('.vl-nav [aria-current]'); return a ? +a.dataset.n : 0; });
    ok(await station()===2, lage+': Station 2 offen');
    await p.goBack(); await p.waitForTimeout(150); ok(await station()===1 && /vorlesen/.test(p.url()), lage+': Zurück-Taste in der Tour → Station 1, die Tour bleibt offen');
    await p.click('#zurueck'); await p.waitForSelector('.vl-start'); ok(true, lage+': „← Zurück“ → Anfang der Tour');
    await p.click('#zurueck'); ok(await da(p, /papier\.html.*schnell=1/), lage+': dann → Ausdrucken');
    await p.waitForSelector('#vorschau .pp-blatt'); await p.click('#zurueck'); ok(await da(p, /planer\.html.*ziel=karten/), lage+': dann → Route planen');
    await pfeil(p); ok(await da(p, /^\/$/), lage+': dann → Startseite ('+kurz(p.url())+')');
    ok(!p.fehler.length, lage+': Schnellstart ohne JS-Fehler '+p.fehler.join(' | ')); await p.context().close(); });

  // 3. Schrittzeile: „1. Route planen“ ist ein Schritt zurück, danach geht es weiter hinaus und nicht im Kreis
  faelle.push(async()=>{ const p=await neu(LAGE['mit Route']('ritter')); await schnellstart(p, 'ritter'); await geladen(p); await p.click('#speichern'); await da(p, /papier\.html/); await p.waitForSelector('.schnell a');
    await p.click('.schnell a >> nth=0'); await da(p, /planer\.html/); await pfeil(p); ok(await da(p, /^\/$/), 'Schrittzeile „1. Route planen“, dann Zurück = Auswahl, kein Kreis ('+kurz(p.url())+')'); await p.context().close(); });

  // 4. Planer: Karte → „Start ändern“ → Zurück = Karte → Zurück = hinaus
  faelle.push(async()=>{ const p=await neu(LAGE['mit Party']('einhorn')); await schnellstart(p, 'einhorn'); await geladen(p); await p.waitForSelector('#start-pille', {state:'visible'}); await p.click('#start-pille');
    ok(await ansicht(p)==='Adresse', 'Planer: Start-Pille öffnet die Adresse'); await pfeil(p); await p.waitForTimeout(250); ok(await ansicht(p)==='Karte', 'Planer: Zurück von der Adresse → Karte');
    await pfeil(p); ok(await da(p, /^\/$/), 'Planer: Zurück von der Karte → Startseite ('+kurz(p.url())+')'); await p.context().close(); });

  // 5. Ohne Vorgeschichte: Schnellstart bleibt Schnellstart, auch mit Party
  for(const [von, sel, nach] of [['app/planer.html?thema=piraten&ziel=karten','pfeil',/^\/#geschichten$/], ['app/planer.html?thema=piraten&ziel=wahl','pfeil',/party\.html\?thema=piraten/], ['app/papier.html?thema=piraten&schnell=1','#zurueck',/planer\.html\?thema=piraten&ziel=karten/], ['app/vorlesen.html?thema=piraten&schnell=1','#zurueck',/papier\.html\?thema=piraten&schnell=1/], ['app/planer.html?thema=piraten','pfeil',/party\.html\?thema=piraten/]]) faelle.push(async()=>{
    const p=await neu(LAGE['mit Party']('piraten')); await p.goto(W+von); if(sel==='pfeil') await pfeil(p); else { await p.waitForSelector('#vorschau .pp-blatt, .vl-start'); await p.click(sel); }
    ok(await da(p, nach), 'Ohne Vorgeschichte, mit Party: '+von.replace('app/','')+' → Zurück = '+kurz(p.url())); await p.context().close(); });

  // 6. Wer zurücktippt, bevor die Tour geladen ist, landet am selben Ort
  faelle.push(async()=>{ const p=await neu(); await p.route('**/tour.json', async r=>{ await new Promise(x=>setTimeout(x,3000)); r.continue().catch(()=>{}); }); await auswahl(p, 'piraten'); await p.locator('#zurueck-eingabe').click();
    ok(await da(p, /^\/#piraten$/), 'Zurück vor dem Laden der Tour → Geschichte ('+kurz(p.url())+')'); await p.context().close(); });

  // 7. „Alle Abenteuer“ und das Haus (UNICORN-546): auf jeder Seite der App dasselbe Ziel, auch im Quelltext
  const APP=path.join(__dirname,'../app'), seiten=fs.readdirSync(APP).filter(f=>/\.html$/.test(f) && f!=='landing.html').map(f=>[f, fs.readFileSync(path.join(APP,f),'utf8')]);
  const falsch=(muster, gut)=>seiten.flatMap(([f,s])=>(s.match(muster)||[]).filter(x=>!gut.test(x)).map(x=>f+': '+x.slice(0,90)));
  const kopf=seiten.filter(([,s])=>/class="kopf-link"/.test(s)).length, haus=seiten.filter(([,s])=>/heim-link/.test(s)).length;
  let l=falsch(/<a [^>]*>Alle Abenteuer<\/a>|\{text:'Alle Abenteuer[^}]*\}/g, /(href="|href:')(\.\/)?#\/alle["']/); ok(kopf>=15 && !l.length, '„Alle Abenteuer“ führt auf '+kopf+' Seiten zur Liste #/alle '+l.join(' | '));
  l=falsch(/<a [^>]*heim-link[^>]*>/g, /href="\.\/" aria-label="Zum Start"/); ok(haus===4 && !l.length, 'Haus-Zeichen auf '+haus+' Seiten: zum Start der App, heißt „Zum Start“ '+l.join(' | '));
  const liste=p=>p.waitForFunction(()=>/\/app\/(index\.html)?$/.test(location.pathname) && location.hash==='#/alle' && document.querySelectorAll('.kacheln .kachel').length>3, null, {timeout:12000}).then(()=>true, ()=>false);
  const y=p=>p.evaluate(()=>Math.round(scrollY)), tipp=(p, s)=>p.evaluate(s=>document.querySelector(s).click(), s), eintrag=p=>p.evaluate(()=>navigation.currentEntry.index);
  // Aus der Liste über Steckbrief und Seite des Abenteuers in die App und heim: dieselbe Stelle, danach ist „Zurück“ genau ein Schritt
  for(const [seite, name] of [['Steckbrief','direkt aus dem Steckbrief'], ['Seite','über die Seite des Abenteuers']]) faelle.push(async()=>{
    const p=await neu(); await p.goto(W+'app/impressum.html'); await p.click('.kopfzeile .kopf-link'); ok(await liste(p), name+': vom Impressum ohne Vorgeschichte → Liste');
    await p.evaluate(()=>scrollTo(0,420)); await p.waitForTimeout(150); const vor=await y(p);
    await tipp(p, '.kachel[data-kachel="dino"]'); await p.waitForSelector('.sb-mehr');
    if(seite==='Seite'){ await tipp(p, '.sb-mehr'); await p.waitForSelector('.aktion a.voll'); await p.evaluate(()=>scrollTo(0,90)); await p.waitForTimeout(150); await tipp(p, '.aktion a.voll'); } else await tipp(p, '.sb-fuss a.voll');
    await da(p, /planer\.html/); await geladen(p); await tipp(p, '.kopfzeile .kopf-link');
    ok(await liste(p) && vor>300, name+': „Alle Abenteuer“ im Planer → Liste'); await p.waitForFunction(v=>Math.abs(scrollY-v)<=10, vor, {timeout:4000}).catch(()=>{});
    ok(Math.abs(await y(p)-vor)<=10 && await eintrag(p)===1 && !(await p.$('.mit-steckbrief')), name+': an derselben Stelle ('+vor+' → '+await y(p)+'), Steckbrief zu');
    await p.goBack(); ok(await da(p, /impressum\.html$/), name+': danach ist Zurück ein Schritt ('+kurz(p.url())+')'); ok(!p.fehler.length, name+': keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close(); });
  // Von der Seite des Abenteuers in der Übersicht selbst: auch an dieselbe Stelle. Aus „Meine Abenteuer“ bleibt der Wechsel im Menü ein eigener Schritt.
  faelle.push(async()=>{ const p=await neu(); await p.goto(W+'app/#/alle'); await liste(p); await p.evaluate(()=>scrollTo(0,420)); await p.waitForTimeout(150); const vor=await y(p); await p.evaluate(()=>{ location.hash='#/abenteuer/ritter'; }); await p.waitForSelector('.aktion'); await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(150);
    await tipp(p, '.kopfzeile .kopf-link'); await liste(p); await p.waitForFunction(v=>Math.abs(scrollY-v)<=10, vor, {timeout:4000}).catch(()=>{}); ok(Math.abs(await y(p)-vor)<=10, 'Seite des Abenteuers → „Alle Abenteuer“ = dieselbe Stelle ('+vor+' → '+await y(p)+')');
    await p.evaluate(()=>{ location.hash='#/meine'; }); await p.waitForFunction(()=>document.querySelector('.menue [data-m="meine"][aria-current]')); await tipp(p, '.menue [data-m="alle"]'); await liste(p); await p.goBack(); ok(await da(p, /#\/meine$/), 'Menü: „Meine“ → „Alle Abenteuer“ → Zurück = „Meine“'); await p.context().close(); });
  // Nach „Geschafft!“ zur Liste; das Haus im Schnellstart führt zum Start der App, nie auf die Landingpage oder in den Party-Bereich
  faelle.push(async()=>{ const p=await neu(Object.assign(LAGE['mit Party']('piraten'), {'sj.vorlesen.piraten':{n:7, zeit:Date.now(), los:Date.now()-36e5}})); await p.goto(W+'app/vorlesen.html?thema=piraten&schnell=1'); await p.waitForSelector('.vl-nav');
    for(let i=0;i<4 && await p.textContent('#vl-weiter')!=='Alle Abenteuer';i++) await p.click('#vl-weiter');
    ok(/Geschafft!/.test(await p.innerText('.vl-ende')), 'Tour zu Ende: „Geschafft!“'); await p.click('#vl-weiter'); ok(await liste(p), '„Alle Abenteuer“ nach „Geschafft!“ → Liste ('+kurz(p.url())+')');
    for(const s of ['papier.html?thema=piraten&schnell=1','vorlesen.html?thema=piraten&schnell=1','druck.html?thema=piraten','bereit.html?thema=piraten']){ await p.goto(W+'app/'+s); await p.waitForSelector('.heim-link'); await p.click('.heim-link'); ok(await da(p, /^\/app\/$/), 'Haus auf '+s.split('?')[0]+' → Start der App ('+kurz(p.url())+')'); }
    ok(!p.fehler.length, 'Haus und „Geschafft!“: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close(); });

  for(let i=0;i<faelle.length;i+=4) await Promise.all(faelle.slice(i,i+4).map(f=>f().catch(e=>ok(false, 'Weg bricht ab: '+String(e.message).split('\n')[0]))));
  await b.close(); console.log(fehler ? '\n'+fehler+' FEHLER' : '\nZurück-Wege: alles grün'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
