// Alle Schatzsuchen sind für 3 bis 6 Jahre (UNICORN-538, Felix 30.12.2026): Daten, Seiten, Start-Trailer, Übersicht und Planer sagen dasselbe.
// Wichtel Bommi ist keine Schatzsuche und behält 3 bis 8 Jahre. Lern-Schatzsuchen sind für Ältere (Felix, UNICORN-540): heute nur der Teaser „Mission Mondkäse“.
// Aufruf: python3 -m http.server 8765 im Repo, dann node tests/alter-einheitlich.test.cjs
const fs=require('fs'), path=require('path');
const {chromium}=(()=>{ try{ return require('playwright'); }catch(e){ return require('/opt/node22/lib/node_modules/playwright'); } })();
const R=path.join(__dirname,'..'), lies=f=>fs.readFileSync(path.join(R,f),'utf8'), B='http://localhost:8765/app/';
let f=0; const ok=(b,t)=>{ console.log((b?'ok    ':'FEHLER ')+t); if(!b) f++; };
const ALTER='3 bis 6 Jahre', LERNEN={weltraum:'5 bis 9 Jahre'};
const katalog=JSON.parse(lies('app/themen/index.json')).themen, suchen=katalog.filter(t=>t.art!=='geschichten');
ok(suchen.length>=7 && suchen.every(t=>LERNEN[t.id] ? t.alter===LERNEN[t.id] && t.altersgruppen.join()==='6-10' && t.status==='bald' : t.alter===ALTER && t.altersgruppen.join()==='3-6'), 'Katalog: jede Schatzsuche und jeder Teaser „'+ALTER+'“ ('+suchen.map(t=>t.id).join(', ')+')');
for(const d of fs.readdirSync(path.join(R,'app/themen'))){ const t='app/themen/'+d+'/tour.json'; if(fs.existsSync(path.join(R,t))) ok(JSON.parse(lies(t)).alter===ALTER, t+': „'+ALTER+'“'); }
ok(katalog.find(t=>t.id==='wichtel').alter==='3 bis 8 Jahre', 'Wichtel Bommi: bleibt bei 3 bis 8 Jahren');
// Seiten: jede Altersspanne im Text, auch in den Angaben für Suchmaschinen. „4 bis 6 Gäste“ ist kein Alter.
const SEITEN=['index.html','start/index.html'].concat(['einhorn','piraten','dino','ritter'].map(x=>x+'/index.html'), fs.readdirSync(path.join(R,'ideen')).filter(x=>/\.html$/.test(x)).map(x=>'ideen/'+x));
for(const s of SEITEN){ const da=lies(s).match(/\d+(?:-)? bis \d+(?: Jahren?\b|-Jährige)/g)||[], falsch=da.filter(x=>!/^3-? bis 6/.test(x)); ok(!falsch.length, s+': nur 3 bis 6 Jahre'+(falsch.length?' · '+falsch.join(' | '):' ('+da.length+' Stellen)')); }
{ const t=JSON.stringify(JSON.parse(lies('start/trailer.json')).tafeln).match(/\d+ bis \d+ Jahre/g)||[]; ok(t.length===1 && t[0]===ALTER, 'Start-Trailer: „'+ALTER+'“ im Bild'); }

(async()=>{
  const br=await chromium.launch(), fehler=[];
  const auf=async(g,u)=>{ const c=await br.newContext({viewport:g, locale:'de-DE'}), p=await c.newPage(); p.on('pageerror',e=>fehler.push(e.message)); await p.route(/^https?:\/\/(?!localhost)/, r=>r.abort()); await p.goto(B+u); return p; };
  await Promise.all([
    (async()=>{ const p=await auf({width:390,height:664}, '#/alle'); await p.waitForSelector('#alle-kacheln .kachel');
      const x=await p.evaluate(()=>({chips:[...document.querySelectorAll('#haupt [data-f]')].map(e=>e.textContent), zeilen:[...document.querySelectorAll('#alle-kacheln .kachel p:not(.k-satz):not(.stand)')].map(e=>e.textContent)}));
      ok(x.chips.join()==='Alle,Draußen,Drinnen', 'Alle Abenteuer: kein Filter nach Alter ('+x.chips.join(', ')+')');
      ok(x.zeilen.length>=7 && x.zeilen.filter(z=>!z.startsWith(ALTER)).join()===LERNEN.weltraum, 'Alle Abenteuer: jede Kachel „'+ALTER+'“, nur die Lern-Schatzsuche für Ältere nicht');
      // Kommt später eine Schatzsuche für Ältere dazu, ist die Wahl von selbst wieder da
      await p.route('**/themen/index.json*', async r=>{ const a=await r.fetch(), j=await a.json(); j.themen.find(t=>t.id==='ritter').altersgruppen=['6-10']; await r.fulfill({response:a, json:j}); });
      await p.reload(); await p.waitForSelector('#alle-kacheln .kachel'); const y=await p.$$eval('#haupt [data-f]', l=>l.map(e=>e.textContent));
      ok(y.join()==='Alle,Draußen,Drinnen,3–6 Jahre,6–10 Jahre', 'Mit einer spielbaren Schatzsuche für Ältere: Filter nach Alter ist da ('+y.join(', ')+')');
      if(y.length===5){ await p.click('#haupt [data-f="6-10"]'); ok((await p.$$eval('#alle-kacheln .kachel', l=>l.map(e=>e.dataset.kachel))).join()==='ritter,weltraum', 'und zeigt nur die für Ältere'); }
      await p.context().close(); })(),
    ...['einhorn','piraten','dino','ritter'].map(async t=>{ const p=await auf({width:390,height:664}, 'planer.html?thema='+t+'&ort=draussen'); await p.waitForSelector('#strecke-kurz:not(:empty)');
      const std=JSON.parse(lies('app/themen/'+t+'/tour.json')).strecke.standard, rat=await p.textContent('#distanz-hinweis');
      ok(rat===(std>500 ? 'Ab 4 Jahren gehen gut 700 m. Mit Kleineren lieber 500 m.' : 'Kleine Kinder schaffen gut 500 m.'), t+': Rat zur Länge passt zu voreingestellten '+std+' m („'+rat+'“)'); await p.context().close(); })
  ]);
  ok(!fehler.length, 'Keine Seitenfehler'+(fehler.length?': '+fehler.join(' | '):''));
  await br.close(); console.log(f?f+' FEHLER':'ALLES OK'); process.exit(f?1:0);
})();
