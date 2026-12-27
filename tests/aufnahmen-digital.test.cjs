// Aufnahmen für die Fassung „digital“ der Einhorn-Tour (UNICORN-270, Liste in UNICORN-266).
// Geprüft: Solange „digital“ in stimmen/rollen.json leer ist, erzeugt der Generator nichts Neues (kostet kein Guthaben).
// Mit Funkel und Kakapups sind es genau 16 Sätze, keiner nennt ein Utensil. Das Spiel nutzt dieselben Schlüssel:
// Funkel spricht ihren digitalen Satz unter „….digital“, der Erzähler seinen erst, wenn die Aufnahme da ist.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const tour=JSON.parse(fs.readFileSync(path.join(R,'app/themen/einhorn/tour.json'),'utf8'));
const gen=(...a)=>execFileSync('node', ['stimmen/erzeugen.mjs', ...a], {cwd:R, encoding:'utf8'});
const zeilen=t=>t.split('\n').filter(z=>/^\S+\.digital\s/.test(z)).map(z=>({key:z.split(/\s+/)[0], text:z.replace(/^\S+\s+/,'')}));

// 1. Schalter für die Erzeugung
const figuren=JSON.parse(fs.readFileSync(path.join(R,'stimmen/rollen.json'),'utf8')).digital;
ok(Array.isArray(figuren) && figuren.every(f=>['funkel','kakapups','rudi','alfonso','bruno','charly','dagobert'].includes(f)), '„digital“ in stimmen/rollen.json nennt nur bekannte Figuren · '+JSON.stringify(figuren));
const jetzt=zeilen(gen('--digital'));
ok(jetzt.length===(figuren.length ? jetzt.length : 0), 'Ohne Figur in „digital“ erzeugt der Generator keinen digitalen Satz');
ok(figuren.length>0 || !/\.digital/.test(gen('--liste')), 'Liste des Generators ohne digitale Sätze, solange „digital“ leer ist');

// 2. Funkel und Kakapups: genau die 16 Sätze aus UNICORN-266
const alle=zeilen(gen('--digital','--digital-alle')), keys=alle.map(s=>s.key);
ok(keys.join(' ')==='s0.a.digital s2.frage.digital s3.antwort.digital s4.vergleich.digital s4.antwort.digital s6.f0.digital s6.f1.digital s6.f2.digital ende.b.digital k.s0.0.digital k.s2.0.digital k.s3.1.digital k.s4.1.digital k.s6.0.digital k.s6.1.digital k.s6.2.digital', 'Funkel neun, Kakapups sieben Sätze · '+keys.join(' '));
const zeichen=alle.reduce((n,s)=>n+s.text.length,0);
ok(zeichen<2600, 'Zusammen unter 2.600 Zeichen ('+zeichen+')');
const UT=new RegExp('('+tour.material.woerter.utensil.join('|')+')','i'), u=alle.filter(s=>UT.test(s.text));
ok(!u.length, 'Kein digitaler Satz nennt ein Utensil'+(u.length?' · '+u.map(s=>s.key).join(', '):''));
ok(tour.erzaehler.nenntUtensil.every(is=>keys.includes('k.s'+is+'.digital')), 'Kakapups hat für jede Stelle aus „nenntUtensil“ einen digitalen Satz');

// 2b. Rudi liest beim Einhorn vor, wenn niemand wählt (UNICORN-478): Auch er hat für jede Stelle einen digitalen Satz
ok(figuren.includes('rudi') && tour.erzaehler.nenntUtensil.every(is=>jetzt.some(s=>s.key==='e.rudi.s'+is+'.digital')) && !jetzt.some(s=>/^e\.rudi/.test(s.key) && UT.test(s.text.replace('irgendwo einen Zettel', ''))), 'Rudi: digitaler Satz für jede Stelle, keiner nennt ein Utensil (sein eigener Zettel zählt nicht)');

// 3. Im Spiel
(async()=>{
  const b=await chromium.launch(), pf=[];
  const PUNKTE=[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}));
  async function spiel(party, zustand){
    const c=await b.newContext({viewport:{width:393,height:852}});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    // Ohne die echten Aufnahmen aus stimmen/pakete (seit 10.12. gibt es die digitalen Sätze dort, UNICORN-270):
    // Welche Aufnahme da ist, legt dieser Test selbst fest (clipDa, clipsImport).
    await c.route(/stimmen\/pakete\/einhorn-index\.json/, r=>r.fulfill({contentType:'application/json', body:'{}'}));
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(e.message));
    await p.goto(B+'recht.js');
    await p.evaluate(([party, zustand, punkte, speicher])=>{
      localStorage.clear();
      localStorage.setItem('sj.plan.einhorn', JSON.stringify({format:1,thema:'einhorn',variante:'a',kinder:6,stationen:punkte,strecke:800,erz:'kakapups',erzSelbst:true,stand:'2026-12-05T10:00:00Z'}));
      localStorage.setItem('sj.party.einhorn', JSON.stringify(Object.assign({thema:'einhorn', kind:{name:'Mia', alter:6}, erz:'kakapups', erzSelbst:true, kinder:6, datum:'2027-03-01', start:'15:00'}, party)));
      localStorage.setItem(speicher+'.v1', JSON.stringify(Object.assign({points:punkte.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', step:0, erz:'kakapups', erzSelbst:true}, zustand)));
    }, [party, zustand, PUNKTE, tour.speicher]);
    await p.goto(B+'spiel.html?thema=einhorn'); await p.waitForSelector('#scene-say', {state:'attached'}); await p.waitForTimeout(1200);
    return p;
  }
  const sagen=async p=>{ await p.evaluate(()=>{ window.LOG=[]; window.__hoer=function(w,k,t){ LOG.push({k:k,t:t}); return true; }; document.getElementById('btn-speak').click(); }); await p.waitForTimeout(500); return (await p.evaluate(()=>window.LOG))[0]||{}; };
  const text=k=>(alle.find(s=>s.key===k)||{}).text;

  // Funkel: Schlüssel und Text im Spiel sind die des Generators
  for(const [idx, key] of [[0,'s0.a.digital'],[2,'s2.frage.digital']]){
    const p=await spiel({material:'digital'}, {idx, phase:'scene'}), a=await sagen(p);
    ok(a.k===key && a.t===text(key), 'Spiel digital, Station '+(idx+1)+': Funkel spricht „'+key+'“ mit dem Satz des Generators · '+a.k);
    await p.context().close();
  }
  {
    const p=await spiel({material:'digital'}, {idx:2, phase:'scene'});
    // Erzähler: ohne Aufnahme still, mit Aufnahme der digitale Satz
    let k=await p.evaluate(()=>__zs.erzaehler());
    ok(k===null, 'Erzähler digital ohne Aufnahme: schweigt an der Stelle mit Utensil (wie bisher)');
    k=await p.evaluate(()=>{ __zs.clipDa('k.s2.0.digital'); return __zs.erzaehler(); });
    ok(k && k.key==='k.s2.0.digital' && k.text===text('k.s2.0.digital') && k.fig==='kakapups', 'Erzähler digital mit Aufnahme: Kakapups sagt seinen Satz ohne Utensil');
    ok(k && !UT.test(k.text), 'Dieser Satz nennt kein Utensil');
    // andere Erzähler: eigener Satz aus Witz und „Also nochmal“
    k=await p.evaluate(()=>__zs.erzDigital('bruno', 3, 1));
    ok(k && k.key==='e.bruno.s3.1.digital' && /^Brumm\. Bögen im Spiegel\..*Also nochmal: In den Spiegel schauen/.test(k.text), 'Andere Erzähler: Satz aus eigenem Witz und Kern der digitalen Fassung (für später)');
    // Aufnahmen aus dem Paket: digitale Schlüssel werden angenommen, Unbekanntes nicht
    const n=await p.evaluate(()=>{ const c={type:'audio/mpeg', b64:'AAAA', h:'x'}; return __zs.clipsImport({clips:{'s2.frage.digital':c, 'quatsch.digital':c}}); });
    ok(n[0]===1 && n[1].join()==='s2.frage.digital', 'Paket: „s2.frage.digital“ wird übernommen, ein unbekannter Schlüssel nicht');
    await p.context().close();
  }
  {
    // gekaufte Station: alles wie bisher, auch wenn digitale Aufnahmen auf dem Gerät liegen
    const p=await spiel({material:'kauf'}, {idx:2, phase:'scene'});
    const k=await p.evaluate(()=>{ __zs.clipDa('k.s2.0.digital'); return __zs.erzaehler(); });
    ok(k && k.key==='k.s2.0', 'Alles kaufen: Erzähler bleibt beim heutigen Satz · '+(k&&k.key));
    await p.context().close();
  }
  {
    // Liste „Eigene Aufnahmen“ unter „Einrichten“: zeigt den Satz, den das Spiel bei diesem Material-Weg wirklich spricht
    const liste=p=>p.evaluate(()=>{ __zs.clips().length; const z0=JSON.stringify(__zs.state()); document.getElementById('tab-setup').click();
      const r=[].map.call(document.querySelectorAll('#clips li'), li=>({key:li.querySelector('[data-rec]').getAttribute('data-rec'), play:li.querySelector('[data-play]').getAttribute('data-play'), text:li.querySelector('.wo').textContent}));
      return {r, gleich:z0===JSON.stringify(__zs.state()), summe:document.getElementById('sum-stimme').textContent}; });
    let p=await spiel({material:'digital'}, {idx:2, phase:'scene'}), l=await liste(p);
    const funkel=alle.filter(s=>!/^k\./.test(s.key));
    ok(funkel.every(s=>l.r.some(z=>z.key===s.key && z.play===s.key && z.text===s.text)), 'Ganz digital: Die Liste zeigt alle neun digitalen Sätze von Funkel mit Schlüssel „….digital“');
    ok(!l.r.some(z=>funkel.some(s=>s.key===z.key+'.digital')), 'Ganz digital: Der ersetzte Satz steht nicht mehr daneben');
    ok(!l.r.some(z=>z.key.indexOf('s')===0 && UT.test(z.text) && /\.digital$/.test(z.key)), 'Ganz digital: Kein digitaler Satz der Liste nennt ein Utensil');
    ok(l.gleich, 'Die Liste ändert den Stand der Tour nicht');
    const hoer=await p.evaluate(()=>{ window.LOG=[]; window.__hoer=function(w,k,t){ LOG.push({k:k,t:t}); return true; }; document.querySelector('#clips [data-play="s2.frage.digital"]').click(); return new Promise(r=>setTimeout(()=>r(LOG[0]||{}), 400)); });
    ok(hoer.k==='s2.frage.digital' && hoer.t===text('s2.frage.digital'), '„Anhören“ spricht den digitalen Satz · '+hoer.k);
    const zahl=l.r.length; await p.context().close();
    p=await spiel({material:'gemischt', materialJe:{2:'digital'}}, {idx:0, phase:'scene'}); l=await liste(p);
    const gem=l.r.filter(z=>/\.digital$/.test(z.key)).map(z=>z.key);
    ok(gem.length>0 && gem.every(k=>/^s2\./.test(k)), 'Gemischt, nur Station 3 digital: digitale Sätze nur an Station 3 · '+gem.join(' '));
    await p.context().close();
    p=await spiel({material:'kauf'}, {idx:2, phase:'scene'}); l=await liste(p);
    ok(!l.r.some(z=>/\.digital$/.test(z.key)) && l.r.length===zahl, 'Alles kaufen: Liste ohne digitale Sätze, gleich viele Zeilen ('+l.r.length+')');
    await p.context().close();
  }
  ok(pf.length===0, 'Keine Seitenfehler'+(pf.length?' · '+pf.join(' | '):''));
  await b.close();
  console.log(fehler ? '\n'+fehler+' Fehler' : '\nAlles grün');
  process.exit(fehler?1:0);
})();
