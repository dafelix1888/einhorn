// Fahrplan in der Übersicht (UNICORN-287, HPM-2 A0/A2/C4/C7): Ganz neu stehen unter jedem spielbaren Abenteuer seine Schritte.
// Seit UNICORN-430 (A7 neu): Mit Party hat nur die nächste Party die volle Leiste (große Karte), alle anderen begonnenen nur „Schritt n von m“.
// Haken = erledigt, hervorgehoben = jetzt dran, jeder Schritt ein Direktlink. Gleich für angemeldet und abgemeldet:
// Der Stand kommt vom Gerät. Ohne Party sind die Party-Schritte nur Vorschau. Seiten: index.html, wichtel.html, party.html, planer.html.
const { chromium } = require('playwright');
let f=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHLER ')+t); if(!b) f++; };
const B='http://localhost:8765/app/';
const d=new Date(Date.now()+10*86400000).toISOString().slice(0,10);
// Zeitplan immer in der Zukunft (ab in 10 Tagen): Mit festen Tagen im Dezember 2026 hing die „nächste Geschichte“ vom Tag des Testlaufs ab
// (ab 12.12.2026 Geschichte 5 statt 4, Test rot auf jedem PR).
const tagIso=n=>{ const d=new Date(Date.now()+n*864e5); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const wahl={schritt:5,paket:'ganz',nr:[1,2,3,4,5,6,7,8],erster:tagIso(10),letzter:tagIso(33),eigene:{}};
const party={format:1,thema:'einhorn',kind:{name:'emma',alter:5},datum:d,start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}, material:'gemischt'};
const plan={format:1,thema:'einhorn',variante:'a',kinder:8,adresse:'Teststraße 1',strecke:1200,stand:'x',stationen:[{lat:53.5,lng:9.9,name:'Haustür'},{lat:53.501,lng:9.901,name:'Ecke'}]};

(async()=>{
  const br=await chromium.launch(), fehler=[];
  const neu=async(vp, daten)=>{
    const c=await br.newContext({viewport:vp});
    await c.route(/themen\/index\.json/, async r=>{ const a=await r.fetch(), x=await a.json(); x.themen.forEach(t=>{ delete t.nurBegonnen; }); if(x.saison) x.saison.bis='2099-01-01'; r.fulfill({response:a, json:x}); });   // Wichtel auch unbegonnen prüfen, im echten Katalog steht er nur begonnen; Saison offen halten, sonst hängt der Test am Datum (Ende saison.bis)
    await c.addInitScript(x=>{ if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1'); localStorage.clear(); for(const k in x) localStorage.setItem(k, JSON.stringify(x[k])); }, daten||{});
    const p=await c.newPage(); p.on('pageerror', e=>fehler.push(e.message));
    await p.goto(B+'index.html#/'); await p.waitForSelector('#haupt .inhalt', {state:'attached'}); await p.waitForTimeout(400);
    return p;
  };
  const leiste=(p, wo, welt)=>p.evaluate(a=>{ const n=document.querySelector(a.wo+' .fahrplan[data-welt="'+a.welt+'"]'); if(!n) return null;
    return [...n.querySelectorAll('.fp')].map(e=>({t:e.childNodes[1] ? e.childNodes[1].textContent : '', link:e.getAttribute('href')||'', fertig:e.classList.contains('fertig'), dran:e.classList.contains('dran'), h:Math.round(e.getBoundingClientRect().height)})); }, {wo, welt});
  const HANDY={width:390,height:844}, RECHNER={width:1440,height:900};

  // 1. Neu und abgemeldet: beide Abenteuer zeigen ihre Schritte, der erste ist dran
  for(const [name, vp, wo] of [['Handy',HANDY,'.handy'],['Rechner',RECHNER,'.desk']]){
    const p=await neu(vp, {});
    const w=await leiste(p, wo, 'wichtel'), e=await leiste(p, wo, 'einhorn');
    ok(w && w.map(x=>x.t).join(',')==='Auswahl,Material-Weg,Zeitplan,Material,Vorbereiten,Geschichten,Abschluss', name+', neu: Wichtel mit sieben Schritten in fester Reihenfolge, am Ende „Abschluss“ (HPM-2 A2)');
    ok(w && w[0].link==='wichtel.html#auswahl' && w[0].dran && w.slice(1).every(x=>!x.link) && !w.some(x=>x.fertig), name+', neu: ohne Auswahl ist nur „Auswahl“ tippbar, der Rest ist Vorschau (HPM-8)');
    ok(e && e.map(x=>x.t).join(',')==='Route,Ausdrucken,Tour starten' && await p.getAttribute(wo+' .fahrplan[data-welt="einhorn"] [data-ganze-party]','href')==='planer.html?thema=einhorn', name+', neu: Schatzsuche mit den drei Schritten des Schnellstarts, darunter „Ganze Party planen“ (UNICORN-492)');
    ok(await p.evaluate(a=>[...document.querySelectorAll(a+' .fp-stand')].map(x=>x.textContent).join('|'), wo)==='Schritt 1 von 7|Schritt 1 von 3'+(wo==='.desk'?'|Schritt 1 von 3|Schritt 1 von 3|Schritt 1 von 3':''), name+', neu: „Schritt 1 von n“ steht an jeder Leiste, Wichtel 7, Schatzsuchen 3');   // am Rechner je Schatzsuche eine Karte, also auch Piraten (UNICORN-267) , Dino (UNICORN-283) und Drache (UNICORN-286)
    ok(await p.evaluate(a=>{ const x=document.querySelector(a+' .fp-stand'); return !!x && (getComputedStyle(x).display!=='none')===(window.innerWidth<=640); }, wo), name+': „Schritt n von m“ ist nur am Handy zu sehen');
    ok(e && e[0].link==='planer.html?thema=einhorn&ziel=karten' && e[0].dran && e.slice(1).every(x=>!x.link), name+', neu: nur „Route“ ist tippbar, der Rest ist Vorschau');
    ok(w && e && w.concat(e).every(x=>x.h>=44), name+': jeder Schritt mindestens 44 px hoch');
    ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), name+': kein seitliches Scrollen der Seite');
    await p.close();
  }

  // 2. Route geplant, Wichtel fertig gespielt, keine Party: „Wer feiert als Nächstes?“, keine Leiste. Das Einhorn klein unter „Auch angefangen“ (UNICORN-430), der Wichtel ist geschafft (UNICORN-495)
  let p=await neu(RECHNER, {'sj.wichtel':wahl, 'sj.wichtel.gespielt':[1,2,3,4,5,6,7,8], 'sj.plan.einhorn':plan});
  let w, e;
  ok(await p.locator('.desk .fahrplan').count()===0, 'Ohne Party: keine Leiste, auch nicht bei Begonnenen (A7 neu)');
  ok(await p.evaluate(()=>{ const k=document.querySelector('.desk .auch .klein-karte[data-welt="einhorn"]'); return !!k && /Party anlegen/.test(k.textContent) && /Entwurf, [\d,]+ k?m bis zum Ziel/.test(k.textContent); }), 'Rechner: kleine Karte „Entwurf, … bis zum Ziel“ mit Knopf „Party anlegen“ (UNICORN-432, UNICORN-430)');
  ok(await p.evaluate(()=>{ const k=document.querySelector('.desk .geschafft .g-zeile[data-welt="wichtel"]'); return !!k && k.getAttribute('href')==='wichtel.html' && !document.querySelector('.desk .auch [data-welt="wichtel"], .desk .saison'); }), 'Wichtel alles gespielt: Zeile unter „Geschafft“, nicht mehr angefangen und keine Saison-Kachel');
  ok(await p.locator('.desk .noch-mehr-neu a.sn-alle[href="#/alle"]').count()===1, 'Rechner: „Alle ansehen“ führt zu allen Abenteuern');
  await p.close();

  // 3. Mitten drin: Party angelegt, drei Geschichten gespielt
  const mitte={'sj.wichtel':wahl, 'sj.wichtel.gespielt':[1,2,3], 'sj.party.einhorn':party, 'sj.plan.einhorn':plan};
  p=await neu(HANDY, mitte);
  w=await leiste(p, '.handy', 'wichtel'); e=await leiste(p, '.handy .wm[data-welt="einhorn"]', 'einhorn');
  ok(w===null && await p.locator('.handy .auch .klein-karte[data-welt="wichtel"]').count()===1, 'Wichtel mitten drin: klein unter „Auch angefangen“, ohne Leiste (A7 neu)');
  ok(e && e.length===9 && e.map(x=>x.t).join(',')==='Route,Karten,Party,Material,Einladung,Generalprobe,Tablet,Partytag,Abschluss' && e.slice(3,8).every(x=>/^party\.html\?thema=einhorn#/.test(x.link)) && !e[8].link, 'Party mit Tablet („Gemischt“): neun Schritte, „Material“ und „Tablet“ kommen dazu, „Karten“ gleich nach der Route, fünf Party-Schritte als Link, „Abschluss“ vor dem Partytag nur Vorschau');
  ok(e[0].fertig && e[2].fertig && e[0].link==='planer.html?thema=einhorn' && e[1].link==='party.html?thema=einhorn#s-karten' && e[2].link==='party.html?thema=einhorn' && e[1].dran && !e[1].fertig, 'Mit Party: „Route“ und „Party“ zählen als erledigt mit, dran sind zuerst die Karten (UNICORN-478)');
  ok(/Schritt 2 von 9/.test(await p.locator('.handy .wm[data-welt="einhorn"] .wm-stand').textContent()) && /Schritt 2 von 9/.test(await p.locator('.handy .weg[data-welt="einhorn"] .fp-stand').innerText()), 'Mit Party: große Karte und Weg nennen „Schritt 2 von 9“');
  ok(e.filter(x=>x.dran).length===1 && await p.locator('.handy .wm[data-welt="einhorn"] .fahrplan [aria-current="step"]').count()===1, 'Mit Party: genau ein Schritt ist dran (aria-current)');
  ok(await p.evaluate(()=>{ const ol=document.querySelector('.handy .fahrplan[data-welt="einhorn"] ol'), dr=ol.querySelector('.dran').getBoundingClientRect(), r=ol.getBoundingClientRect(); return dr.left>=r.left-1 && dr.right<=r.right+1; }), 'Handy: Der Schritt, der dran ist, steht im Bild');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), 'Handy, mitten drin: kein seitliches Scrollen der Seite');
  const links=e.map((x,i)=>({l:x.link, t:x.t, n:i+1, von:e.length})).filter(x=>x.l);
  await p.close();

  // 3b. Nach dem Partytag führt „Abschluss“ zum Danke auf der Party-Seite (#nach-der-party, UNICORN-353)
  const gestern=new Date(Date.now()-3*86400000).toISOString().slice(0,10);
  p=await neu(HANDY, {'sj.party.einhorn':Object.assign({}, party, {datum:gestern}), 'sj.plan.einhorn':plan});
  e=await leiste(p, '.handy .wm[data-welt="einhorn"]', 'einhorn');
  ok(e[8].link==='party.html?thema=einhorn#nach-der-party' && e[8].dran && e.filter(x=>x.dran).length===1, 'Nach dem Partytag: „Abschluss“ ist dran und führt zum Danke (UNICORN-353)');
  ok(e.slice(0,8).every(x=>x.fertig), 'Nach dem Partytag: alle Schritte vor „Abschluss“ mit Haken (G2)');
  await p.close();
  // 3c. Wichtel begonnen (Schritt 2, noch kein Zeitplan): alle Schritte bis „Geschichten“ tippbar
  p=await neu(HANDY, {'sj.wichtel':{schritt:2}});
  ok(await p.evaluate(()=>{ const a=document.querySelector('.handy .auch .klein-karte[data-welt="wichtel"] a.knopf'); return !!a && /^wichtel\.html/.test(a.getAttribute('href')); }) && await p.locator('.handy .fahrplan').count()===0, 'Wichtel begonnen: kleine Karte, ein Tipp in den Wichtel, keine Leiste (A7 neu)');
  await p.close();

  // 4. Jeder Link landet im richtigen Schritt (ein Tipp von der Übersicht, HPM-2 A0). Die Seite nennt den Schritt wie der Fahrplan
  //    und zählt, wenn sie zählt, genauso „n von m“ (UNICORN-290, HPM-2 A7).
  const SOLL={'#auswahl':/Wie viele Geschichten/, '#material-weg':/./, '#zeitplan':/Zeitplan/, '#material':/Material besorgen/, '#vorbereiten':/Vorbereiten/, '#geschichte-4':/^4\./,
    '#einkauf':/Material besorgen/, '#einladung':/./, '#s-route':/Generalprobe/, '#s-karten':/Eure Karten/, '#s-basteln':/Basteln und drucken/, '#s-geraet':/Tablet/, '#s-partytag':/Partytag/, '':/./};
  let gezaehlt=0;
  for(const {l, t, n, von} of links){
    const c=await br.newContext({viewport:HANDY});
    await c.addInitScript(x=>{ if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1'); localStorage.clear(); for(const k in x) localStorage.setItem(k, JSON.stringify(x[k])); }, mitte);
    const q=await c.newPage(); q.on('pageerror', x=>fehler.push(l+': '+x.message));
    await q.goto(B+l); await q.waitForTimeout(900);
    const hash=l.indexOf('#')<0 ? '' : l.slice(l.indexOf('#'));
    const da=await q.evaluate(()=>({hash:location.hash, seite:location.pathname.split('/').pop(), h:[...document.querySelectorAll('h1,h2')].filter(x=>x.offsetParent).map(x=>x.textContent.trim()).slice(0,3).join(' | '),
      zahl:[...document.querySelectorAll('.schritt-kopf .marke, #fortschritt.fortschritt-schritte, .wegweiser')].filter(x=>x.offsetParent).map(x=>(/Schritt \d+ von \d+/.exec(x.textContent)||[''])[0]).filter(Boolean).join('|')}));
    ok(da.seite===l.split(/[?#]/)[0] && da.hash===hash && SOLL[hash] && SOLL[hash].test(da.h) && !/Für wen und wann/.test(da.h), 'Direktlink '+l+' → „'+da.h.slice(0,50)+'“');
    if(da.zahl){ gezaehlt++; ok(da.zahl==='Schritt '+n+' von '+von, '„'+t+'“: Seite zählt wie der Fahrplan, „Schritt '+n+' von '+von+'“ (Seite: „'+da.zahl+'“)'); }
    if(hash==='#s-route') ok(t==='Generalprobe' && /Generalprobe/.test(da.h), 'Schritt 5 heißt im Fahrplan und auf der Seite „Generalprobe“');
    await c.close();
  }
  ok(gezaehlt>=6, 'Mindestens sechs Zielseiten (Weg der großen Karte, UNICORN-430) zeigen einen Zähler, alle wie der Fahrplan ('+gezaehlt+')');

  // 5. Erster Weg ohne Party: Planer und „Party anlegen“ nennen Schritt und Zahl des Fahrplans, die Fragen der Party zählen als „Teil“
  {
    const c=await br.newContext({viewport:HANDY}); const q=await c.newPage(); q.on('pageerror', x=>fehler.push('erster Weg: '+x.message));
    await q.goto(B+'planer.html?thema=einhorn'); await q.evaluate(()=>localStorage.clear()); await q.reload(); await q.waitForSelector('.wegweiser');
    ok((await q.locator('.wegweiser').innerText()).trim()==='Schritt 1 von 9 · Route', 'Planer: „Schritt 1 von 9 · Route“ statt eigener Leiste');
    await q.evaluate(x=>localStorage.setItem('sj.plan.einhorn', JSON.stringify(x)), plan);
    await q.goto(B+'party.html?thema=einhorn'); await q.waitForSelector('.wegweiser');
    const t=await q.locator('#seite').innerText();
    ok((await q.locator('.wegweiser').innerText()).trim()==='Schritt 3 von 9 · Party' && !/Teil \d von/.test(t) && (t.match(/Schritt \d+ von/g)||[]).length===1, 'Party anlegen: „Schritt 3 von 9 · Party“, eine Seite ohne eigene Teile (nur ein Schrittzähler, UNICORN-446)');
    await c.close();
  }
  // 6. Schritt ohne Route: heißt trotzdem „Generalprobe“ (ein Name je Schritt)
  {
    const c=await br.newContext({viewport:HANDY});
    await c.addInitScript(x=>{ if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1'); localStorage.clear(); for(const k in x) localStorage.setItem(k, JSON.stringify(x[k])); }, {'sj.party.einhorn':party});
    const q=await c.newPage(); await q.goto(B+'party.html?thema=einhorn#s-route'); await q.waitForTimeout(900);
    ok(/Generalprobe/.test(await q.locator('.schritt-kopf h1').innerText()) && /Schritt 6 von 9/.test(await q.locator('.schritt-kopf .marke').textContent()), 'Party ohne Route: Schritt 6 heißt „Generalprobe“ und zählt „6 von 9“');
    await c.close();
  }
  ok(!fehler.length, 'Keine Skriptfehler'+(fehler.length?': '+fehler.slice(0,2).join(' / '):''));
  await br.close();
  console.log(f?f+' FEHLER':'ALLES OK'); process.exit(f?1:0);
})();
