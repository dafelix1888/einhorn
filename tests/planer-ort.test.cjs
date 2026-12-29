// Planer mit ?ort=drinnen (UNICORN-460, für die Regen-Seite MAR-190): Die Adresse wählt „Drinnen“ vor, in allen Schatzsuchen.
// Randfälle: letzte Wahl auf dem Gerät war draußen, Party liegt vor, Wegkarten (?ziel=wege), Unsinn in ?ort, Neuladen.
const { chromium } = require('playwright');
const B=process.env.BASIS||'http://localhost:8765/app/';
let fehler=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHL ')+t); if(!b) fehler++; };
(async()=>{
  const b=await chromium.launch(), c=await b.newContext({viewport:{width:390,height:664}});
  await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
  await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
  const p=await c.newPage(); const pf=[]; p.on('pageerror', e=>pf.push(e.message));
  const zeile=async(u)=>{ await p.goto(B+u); await p.waitForSelector('.wahl-zeile'); return (await p.innerText('.wahl-zeile')).replace(/\s+/g,' '); };
  const leer=()=>p.evaluate(()=>{ localStorage.clear(); sessionStorage.clear(); });

  await p.goto(B+'planer.html?thema=einhorn'); await leer();
  for(const t of ['einhorn','piraten','dino','ritter']){
    const z=await zeile('planer.html?thema='+t+'&ort=drinnen');
    ok(/Ihr spielt Drinnen Lieber draußen/.test(z) && await p.locator('#drinnen').isVisible() && !(await p.locator('#draussen').isVisible()) && /Weiter zur Party/.test(await p.innerText('#planen')), t+': ?ort=drinnen wählt „Drinnen“ vor, „Weiter zur Party“');
  }
  ok(/Ihr spielt Draußen Lieber drinnen/.test(await zeile('planer.html?thema=einhorn')) && await p.locator('#adresse').isVisible(), 'Ohne ?ort bleibt „Draußen“ vorgewählt, Adressfeld da');

  // Ein Tipp führt gleich zur Party und merkt „Drinnen“
  await zeile('planer.html?thema=einhorn&ort=drinnen'); await p.click('#planen'); await p.waitForURL('**/party.html**', {timeout:8000}).catch(()=>{});
  const plan=await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.plan.einhorn')||'null'));
  ok(/party\.html/.test(p.url()) && plan && plan.variante==='c', 'Ein Tipp: zur Party, „Drinnen“ gemerkt');

  // Letzte Wahl draußen mit Hinweisen: die Adresse gewinnt; ?ort=draussen behält die Hinweise
  await p.evaluate(()=>localStorage.setItem('sj.plan.einhorn', JSON.stringify({format:1,thema:'einhorn',variante:'b',kinder:6,stationen:[]})));
  ok(/Ihr spielt Drinnen/.test(await zeile('planer.html?thema=einhorn&ort=drinnen')), 'Letzte Wahl draußen: ?ort=drinnen gewinnt');
  await p.evaluate(()=>localStorage.setItem('sj.plan.einhorn', JSON.stringify({format:1,thema:'einhorn',variante:'b',kinder:6,stationen:[]})));
  ok(/Ihr spielt Draußen \+ Hinweise am Weg/.test(await zeile('planer.html?thema=einhorn&ort=draussen')), '?ort=draussen behält „Hinweise am Weg“');

  // Unsinn in ?ort zählt nicht
  await leer();
  ok(/Ihr spielt Draußen/.test(await zeile('planer.html?thema=einhorn&ort=%3Cb%3Ex')), 'Unbekanntes ?ort: „Draußen“ wie immer');

  // Wegkarten gibt es nur draußen
  await p.goto(B+'planer.html?thema=einhorn&ziel=wege&ort=drinnen'); await p.waitForSelector('#adresse');
  ok(await p.locator('#adresse').isVisible() && /Route planen/.test(await p.innerText('#planen')), '?ziel=wege: bleibt draußen, auch mit ?ort=drinnen');

  // Eine Party gibt die Spielart vor
  await leer();
  await p.evaluate(()=>localStorage.setItem('sj.party.einhorn', JSON.stringify({format:1,thema:'einhorn',kind:{name:'Mia',alter:5},datum:'2027-06-01',start:'15:00',kinder:6,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}})));
  await p.goto(B+'planer.html?thema=einhorn&ort=drinnen'); await p.waitForSelector('#planen');
  ok(await p.locator('#adresse').isVisible() && /Route planen/.test(await p.innerText('#planen')), 'Party draußen: ?ort=drinnen ändert sie nicht');

  ok(!pf.length, 'Keine Seitenfehler'+(pf.length?': '+pf.join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})();
