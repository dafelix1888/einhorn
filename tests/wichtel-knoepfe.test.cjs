// Ein Hauptknopf je Schritt wie bei der Schnitzeljagd (UNICORN-164, HPM-1): in jedem `.unten` der Eltern-Seite höchstens
// ein gefüllter Knopf und höchstens zwei Knöpfe; im Zeitplan „Material besorgen“ und „Plan ausdrucken“ als Textknöpfe darüber.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const s=fs.readFileSync(path.join(__dirname,'..','app/wichtel.html'),'utf8');
const unten=[...s.matchAll(/<div class="unten">([\s\S]*?)<\/div>/g)].map(m=>m[1]);
ok(unten.length>=6, 'wichtel.html: '+unten.length+' Knopfleisten gefunden');
unten.forEach((u,i)=>{
  const k=[...u.matchAll(/class="knopf( leer)?"/g)];
  ok(k.length<=2 && k.filter(m=>!m[1]).length<=1, 'Knopfleiste '+(i+1)+': '+k.length+' Knöpfe, höchstens ein gefüllter');
});
(async()=>{
  const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:390,height:844}});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  const p=await c.newPage();
  await p.goto(B+'/app/wichtel.html'); await p.waitForSelector('#los');
  await p.click('#los'); await p.click('#s-auswahl [data-weiter]'); await p.click('#s-szenario [data-weiter]');
  await p.waitForSelector('#s-plan:not([hidden])');
  const boxen=await p.locator('#s-plan .unten .knopf').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().top));
  ok(boxen.length===2 && Math.abs(boxen[0]-boxen[1])<2, 'Zeitplan, 390 px: unten eine Zeile mit „Zurück“ und „Vorbereiten“');
  ok(await p.locator('#s-plan .unten .knopf:not(.leer)').innerText()==='Vorbereiten', 'Hauptknopf ist „Vorbereiten“');
  for(const id of ['material','drucken']){
    const h=await p.locator('#'+id).evaluate(e=>e.getBoundingClientRect().height);
    ok(await p.locator('#s-plan .neben #'+id).isVisible() && h>=44, '#'+id+' als Textknopf über der Leiste, '+Math.round(h)+' px hoch');
  }
  await p.click('#material'); await p.waitForSelector('#s-material:not([hidden])');
  ok(true, '„Material besorgen“ führt weiter');
  await b.close();
  if(f){ console.log(f+' Fehler'); process.exit(1); } else console.log('alles ok');
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
