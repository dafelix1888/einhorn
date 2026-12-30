// Übersicht mit „Weitermachen“ oben (UNICORN-347, HPM-2 A9 Punkt 2 und 6, Muster HPM-11 und HPM-14).
// Stand: Wichtel 1, 4, 6, 8 gewählt, 1 gesehen; Einhorn-Party bei Schritt 3. Wichtel zuletzt benutzt.
// Prüft: (a) erste Karte = zuletzt benutzt, (b) Ziel von „Weiter“ = Stelle der Stand-Zeile, (c) jede Geschichte und jeder
// Schritt als Link in der Übersicht (1 Tipp), (d) 390 px ohne seitliches Scrollen, alle Links mindestens 44 × 44 px.
// Dazu: ohne Begonnenes keine Reihe, Geschafftes nie unter „Weitermachen“ und nie als „Eure nächste Tour“.
const { chromium } = require('playwright');
const B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const tag=n=>{ const d=new Date(Date.now()+n*864e5); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); };
const PARTY={format:1, thema:'einhorn', kind:{name:'Mia', alter:5}, datum:tag(20), start:'15:00', kinder:6, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, erledigt:{}, einkauf:{}};
const ROUTE={format:1, thema:'einhorn', variante:'a', kinder:6, strecke:800, stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*.0006, lng:9.95}))};
const WICHTEL={schritt:6, paket:'eigen', nr:[1,4,6,8], erster:tag(-10), letzter:tag(10), eigene:{}};
(async()=>{
  const b=await chromium.launch(), errs=[];
  async function seite(daten, vp){
    const c=await b.newContext({viewport:vp||{width:390,height:844}});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.addInitScript(d=>{ if(sessionStorage.getItem('__init')) return; sessionStorage.setItem('__init','1'); localStorage.clear(); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, daten||{});
    const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message));
    await p.goto(B); await p.waitForSelector('#haupt .inhalt', {timeout:10000}); await p.waitForTimeout(400); return p;
  }
  // Seit UNICORN-430: zuerst die große Karte der nächsten Party (.sn-held), dann die kleinen Karten unter „Auch angefangen“
  const karten=(p, wo)=>p.evaluate(w=>[...document.querySelectorAll(w+' .sn-held, '+w+' .auch .klein-karte')].map(k=>({
    welt:k.dataset.welt, stand:(k.querySelector('.wm-stand')||k.querySelector('.kk-stand')).textContent, knopf:k.querySelector('a.knopf').textContent, ziel:k.querySelector('a.knopf').getAttribute('href'),
    links:[...k.querySelectorAll('a')].map(a=>a.getAttribute('href')) })), wo);

  // Zwei begonnene Abenteuer, Wichtel zuletzt benutzt
  const jetzt=Date.now(), beide={'sj.wichtel':WICHTEL, 'sj.wichtel.gespielt':[1], 'sj.party.einhorn':PARTY, 'sj.plan.einhorn':ROUTE, 'sj.zuletzt':{wichtel:jetzt, einhorn:jetzt-6e4}};
  let p=await seite(beide), k=await karten(p, '.handy');
  ok(k.length===2 && k[0].welt==='einhorn' && k[1].welt==='wichtel', '(a) Groß steht die nächste Party, auch wenn der Wichtel zuletzt benutzt war; der Wichtel klein darunter ('+k.map(x=>x.welt).join(', ')+')');
  const w=k.find(x=>x.welt==='wichtel'), e=k.find(x=>x.welt==='einhorn');
  const nr=w && (/Geschichte (\d)/.exec(w.stand)||[])[1];
  ok(nr && w.ziel==='wichtel-kind.html?nr='+nr && w.knopf==='Weiter: Geschichte '+nr+' ansehen', '(b) Wichtel: „Weiter“ öffnet die Geschichte aus der Stand-Zeile ('+(w&&w.stand)+' → '+(w&&w.ziel)+')');
  const naechster=e && (/als Nächstes: (.+)$/.exec(e.stand)||[])[1];
  ok(naechster && e.knopf==='Weiter: '+naechster && /^party\.html\?thema=einhorn#/.test(e.ziel), '(b) Einhorn: „Weiter“ nennt den Schritt aus der Stand-Zeile und springt hin ('+(e&&e.stand)+' → '+(e&&e.ziel)+')');
  ok(w && w.links.every(l=>/^wichtel(-kind)?\.html/.test(l)), '(c) Die kleine Wichtel-Karte führt in den Wichtel (jede Geschichte dort in einem weiteren Tipp, A9 Punkt 2)');
  const fp=await p.evaluate(()=>[...document.querySelectorAll('.handy .wm[data-welt="einhorn"] .fahrplan .fp')].map(a=>({link:a.tagName==='A', t:a.textContent})));
  ok(fp.length===10 && fp.slice(0,9).every(x=>x.link) && !fp[9].link, '(c) Jeder Schritt der Party, der schon geht, ist ein Link im Fahrplan; „Abschluss“ erst nach der Party (A7) ('+fp.filter(x=>x.link).length+' von '+fp.length+')');
  ok(await p.locator('.handy .fahrplan[data-welt="wichtel"]').count()===0, 'A7 neu: der Wichtel hat auf der Startseite keine Leiste, nur die nächste Party');
  const mass=await p.evaluate(()=>({sw:document.documentElement.scrollWidth, klein:[...document.querySelectorAll('.handy .start-neu a')].filter(a=>{ const r=a.getBoundingClientRect(); return r.width && (r.width<44 || r.height<44); }).map(a=>a.textContent.trim().slice(0,20))}));
  ok(mass.sw<=390 && !mass.klein.length, '(d) 390 px: nichts ragt heraus, alle Links mindestens 44 × 44 px ('+mass.sw+(mass.klein.length?'; zu klein: '+mass.klein.join(', '):'')+')');
  ok(await p.evaluate(()=>![...document.querySelectorAll('.handy .noch-mehr-neu .kachel')].some(x=>/wichtel|einhorn/.test(x.dataset.welt))), 'Begonnene stehen nicht noch einmal unter „Noch mehr Abenteuer“');
  // 1 Tipp: die Geschichte aus der Stand-Zeile
  await Promise.all([p.waitForURL(/wichtel-kind\.html\?nr=/, {timeout:8000}).catch(()=>{}), p.locator('.handy .auch .klein-karte[data-welt="wichtel"] a.knopf').click()]);
  ok(new RegExp('wichtel-kind\\.html\\?nr='+nr+'$').test(p.url()), '1 Tipp von der Übersicht in Geschichte '+nr);
  await p.close();

  // Einhorn zuletzt benutzt: steht oben
  p=await seite(Object.assign({}, beide, {'sj.zuletzt':{wichtel:jetzt-6e4, einhorn:jetzt}})); k=await karten(p, '.handy');
  ok(k.length===2 && k[0].welt==='einhorn', 'Einhorn zuletzt benutzt: Einhorn-Karte oben (groß)');
  await p.close();

  // Rechner: dieselben Karten, rechts nie die geschaffte Schatzsuche
  p=await seite(beide, {width:1280,height:900}); k=await karten(p, '.desk');
  ok(k.length===2 && k[0].welt==='einhorn' && k[0].ziel===e.ziel && k[1].ziel===w.ziel, 'Rechner: dieselben Karten, dasselbe „Weiter“');
  await p.close();

  // Nichts begonnen: keine Reihe „Weitermachen“
  p=await seite({});
  ok(await p.locator('.weitermachen, .auch').count()===0 && await p.locator('.handy .sn-wer').count()===1, 'Nichts begonnen: keine Reihe „Weitermachen“, „Wer feiert als Nächstes?“ (UNICORN-541)');
  await p.close();

  // Party geschafft, Wichtel läuft: Party nur unter „Geschafft“, nie als nächste Tour oder neu unter „Noch mehr“
  const alt=Object.assign({}, PARTY, {datum:tag(-30), erledigt:{danke:true}});
  for(const vp of [{width:390,height:844},{width:1280,height:900}]){
    p=await seite({'sj.wichtel':WICHTEL, 'sj.wichtel.gespielt':[1], 'sj.party.einhorn':alt}, vp);
    const r=await p.evaluate(()=>{ const v=document.querySelector(innerWidth<641 ? '.handy' : '.desk');
      return { wm:[...v.querySelectorAll('.sn-held, .auch .klein-karte')].map(x=>x.dataset.welt), neu:[...v.querySelectorAll('.noch-mehr-neu .kachel')].map(x=>x.dataset.welt),
        geschafft:[...v.querySelectorAll('.geschafft .g-zeile')].map(x=>x.dataset.welt), jetzt:[...v.querySelectorAll('.mobil-jetzt')].map(x=>x.textContent).join(' ') }; });   // „Eure nächste Tour“ steht seit UNICORN-431 unter der Mitte
    ok(r.wm.join()==='wichtel' && r.geschafft.includes('einhorn') && !r.neu.includes('einhorn'), vp.width+' px: geschaffte Party nur unter „Geschafft“ ('+JSON.stringify(r.wm)+', '+JSON.stringify(r.geschafft)+')');
    if(vp.width>641) ok(!/Funkels Regenbogen/.test(r.jetzt), 'Rechner: „Eure nächste Tour“ nennt nicht die geschaffte Schatzsuche');
    await p.close();
  }

  // UNICORN-380: Karten nennen Kind und Schatzsuche wie die Party-Seite, Namen ganz, ohne Route zählt die Route nicht mit
  const zwei={'sj.party.ritter':Object.assign({}, PARTY, {thema:'ritter', kind:{name:'maxi', alter:6}}), 'sj.party.piraten':Object.assign({}, PARTY, {thema:'piraten', kind:{name:'maxi', alter:6}, datum:tag(-30), erledigt:{danke:true}})};
  p=await seite(zwei);
  const hn=await p.evaluate(()=>({wm:[...document.querySelectorAll('.handy .sn-held h2, .handy .auch .kk-kopf b')].map(x=>x.textContent), g:[...document.querySelectorAll('.handy .geschafft .g-zeile b')].map(x=>x.textContent),
    ab:[...document.querySelectorAll('.handy .start-neu h2, .handy .auch b')].filter(b=>b.scrollWidth>b.clientWidth+1 || getComputedStyle(b).whiteSpace==='nowrap').map(b=>b.textContent), n:document.querySelectorAll('.handy .start-neu h2, .handy .auch b').length}));
  ok(hn.wm.join()==='Maxis Ritter-Party' && hn.g.join()==='Maxis Piraten-Party', 'Karten nennen Kind und Schatzsuche ('+hn.wm.concat(hn.g).join(', ')+')');
  ok(hn.n>0 && !hn.ab.length, '390 px: kein Name eines Abenteuers abgeschnitten ('+hn.n+')'+(hn.ab.length?' – '+hn.ab.join(', '):''));
  await p.goto(B+'party.html?thema=ritter'); await p.waitForSelector('h1');
  ok((await p.locator('h1').first().innerText()).trim()==='Maxis Ritter-Party', 'Party-Seite: derselbe Name');
  await p.close();
  const WEG7={format:1, thema:'einhorn', variante:'a', stationen:[1,2,3,4,5,6,7].map(i=>({lat:53.55+i*0.001, lng:10, name:'Punkt '+i})), strecke:800};
  const fertig={bestellen:true, einladen:true};
  for(const [name, mehr, plan] of [['draußen ohne Route',{},null],['draußen mit Route',{},WEG7],['drinnen',{ort:'drinnen'},null]]){
    const daten={'sj.party.einhorn':Object.assign({}, PARTY, {erledigt:fertig}, mehr)}; if(plan) daten['sj.plan.einhorn']=plan;
    p=await seite(daten, {width:1280,height:900});
    const r=await p.evaluate(()=>{ const k=document.querySelector('.desk .wm[data-welt="einhorn"]');
      return {haken:k.querySelectorAll('.fp.fertig').length, dran:[...k.querySelectorAll('.fp.dran')].map(x=>x.lastChild.textContent), dranZiel:(k.querySelector('.fp.dran')||{getAttribute(){}}).getAttribute('href'), stand:k.querySelector('.wm-stand').textContent, knopf:k.querySelector('a.knopf').textContent, ziel:k.querySelector('a.knopf').getAttribute('href'), jetzt:[...document.querySelectorAll('.desk .mobil-jetzt')].map(x=>x.textContent).join(' ')}; });   // rechts steht seit UNICORN-431 der Steckbrief
    // Zählung aus der einen Quelle (G1); die Spalte „Jetzt dran“ steht seit UNICORN-430 nicht mehr auf der Startseite mit Party
    const zahl=await p.evaluate(async()=>{ const tour=await (await fetch('themen/einhorn/tour.json')).json(); return Party.stand(Party.lesen('einhorn'), tour, Party.plan('einhorn')).erledigt; });
    ok(zahl===r.haken, name+': '+zahl+' Schritte erledigt = '+r.haken+' Häkchen');
    ok(r.dran.length===1 && r.ziel===r.dranZiel && r.stand.split('als Nächstes: ')[1]===r.knopf.replace('Weiter: ',''), name+': Stand-Zeile, Knopf und Ziel meinen dieselbe Stelle ('+r.stand+' → '+r.ziel+')');
    if(name==='draußen ohne Route') ok(r.knopf==='Weiter: Route planen' && r.ziel==='planer.html?thema=einhorn' && /^Schritt 1 von 10/.test(r.stand), 'Ohne Route: „Route planen“ führt in den Planer');
    await p.close();
  }

  ok(!errs.length, 'Keine Skriptfehler'+(errs.length?': '+errs.slice(0,2).join(' / '):''));
  await b.close();
  process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
