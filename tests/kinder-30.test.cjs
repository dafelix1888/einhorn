// Bis zu 30 Kinder (UNICORN-120): Zähler im Assistenten, Mengen und Packungen im Material, Hinweis zu Erwachsenen.
// Dazu (UNICORN-121): schwebender Regenbogen im Stil der Party-Übersicht, „Angekommen!“ mit Stationsnummer.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const S='http://localhost:8765';
let fehler=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHL ')+t); if(!b) fehler++; };
(async()=>{
  const tour=JSON.parse(fs.readFileSync(path.join(__dirname,'..','app/themen/einhorn/tour.json'),'utf8'));
  // UNICORN-341: jede Schatzsuche im Ordner, nicht nur das Einhorn, damit das nächste Abenteuer es gleich richtig hat
  const T=path.join(__dirname,'..','app/themen'), alle=fs.readdirSync(T).filter(d=>fs.existsSync(path.join(T,d,'tour.json'))).map(d=>[d, JSON.parse(fs.readFileSync(path.join(T,d,'tour.json'),'utf8'))]).filter(([,t])=>t.kinder);
  alle.forEach(([d,t])=>ok(t.kinder.min===3 && t.kinder.max===30 && t.kinder.standard>=3 && t.kinder.standard<=30, d+'/tour.json: 3 bis 30 Kinder'));
  const b=await chromium.launch(), c=await b.newContext({viewport:{width:393,height:852}});
  await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
  await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
  const p=await c.newPage(); const pf=[]; p.on('pageerror', e=>pf.push(e.message));
  await p.goto(S+'/app/');
  // Mengen und Packungen
  const ek=await p.evaluate(t=>{ const r={}; [12,13,30].forEach(k=>{ r[k]=Party.einkauf({kinder:k, ort:'draussen', ausdrucke:true}, t).map(x=>({id:x.id, n:x.menge, pk:x.packungen, pa:x.packung, s:x.summe})); }); return r; }, tour);
  const je=tour.utensilien.filter(u=>u.menge==='je Kind').map(u=>u.id);
  const falsch=[]; [12,13,30].forEach(k=>ek[k].forEach(x=>{ if(je.indexOf(x.id)>=0){ if(x.n!==k) falsch.push(k+':'+x.id+' Menge '+x.n); if(x.pa && x.pk!==Math.ceil(k/x.pa)) falsch.push(k+':'+x.id+' Packungen '+x.pk); } }));
  ok(!falsch.length, 'Je-Kind-Artikel: Menge = Kinderzahl, Packungen aufgerundet (12, 13, 30)'+(falsch.length?': '+falsch.join(', '):''));
  const haar=ek[30].find(x=>x.id==='u0'); ok(haar.n===30 && haar.pk===3, 'Haarreifen für 30 Kinder: 3 Packungen à 12');
  const seil=k=>ek[k].find(x=>x.id==='u9').n; ok(seil(12)===1 && seil(30)===2, 'Seil: eins bis 15 Kinder, ab 16 zwei');
  ok(ek[30].reduce((t,x)=>t+(x.s||0),0) > ek[12].reduce((t,x)=>t+(x.s||0),0), 'Summe für 30 Kinder höher als für 12');
  // Assistent: bis 30 hochzählen, Hinweis zu Erwachsenen
  await p.evaluate(()=>{ localStorage.clear(); localStorage.setItem('sj.plan.einhorn', JSON.stringify({format:1,thema:'einhorn',variante:'a',kinder:10,stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*0.001,lng:10,name:'Ort '+i}))})); });
  await p.goto(S+'/app/party.html?thema=einhorn'); await p.waitForSelector('#name');
  await p.fill('#name','Mia'); await p.fill('#alter','5'); await p.fill('#datum','2030-06-01'); await p.waitForSelector('[data-z="kinder"]');
  for(let i=0;i<25;i++) await p.click('[data-z="kinder"][data-d="1"]');
  const zahl=await p.locator('.zaehlzeile').first().innerText();
  ok(/\b30\b/.test(zahl) && !/\b31\b/.test(zahl), 'Assistent zählt bis 30, nicht weiter');
  const mehr=async()=>/mehr als 15 Kindern nehmt lieber drei oder mehr Erwachsene/.test(await p.locator('#seite').innerText());
  ok(!(await mehr()), 'Drei Erwachsene sind voreingestellt (UNICORN-544): kein Hinweis nötig');
  await p.click('#z-erwachsene summary'); await p.click('[data-z="helfer"][data-d="-1"]');
  ok(await mehr(), 'Hinweis mit zwei Erwachsenen: bei mehr als 15 Kindern mehr Erwachsene');
  // UNICORN-121: Stil im Quelltext
  const sp=fs.readFileSync(path.join(__dirname,'..','app/spiel.html'),'utf8');
  ok(/#bogen-wrap\.schwebt \.arc\{stroke:var\(--c\);opacity:\.16/.test(sp) && /schweb-text/.test(sp), 'Schwebender Regenbogen: Farben wie in der Party-Übersicht, mit Satz');
  ok(/id="pop-nr"/.test(sp) && /id="btn-pop">Alle da, los!</.test(sp) && /prefers-reduced-motion:reduce\)\{ \.ankunft/.test(sp), '„Angekommen!“ mit Stationsnummer und Knopf „Alle da, los!“, ohne Bewegung bei reduzierter Bewegung');
  // UNICORN-341: Party-Assistent und Abenteuer-Seite der übrigen öffentlichen Schatzsuchen, Satz zu den Mengen
  const katalog=JSON.parse(fs.readFileSync(path.join(T,'index.json'),'utf8')).themen;
  const vm=require('vm'), box={localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console, TextEncoder, btoa, atob};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','app/party.js'),'utf8'), box);
  for(const [d,t] of alle.filter(([d])=>d!=='einhorn' && (katalog.find(k=>k.id===d)||{}).status==='verfuegbar')){
    await p.goto(S+'/app/party.html?thema='+d+'&neu=1'); await p.waitForSelector('#name');
    await p.fill('#name','Mia'); await p.fill('#alter','5'); await p.fill('#datum','2030-06-01'); await p.waitForSelector('[data-z="kinder"]');
    for(let i=0;i<30;i++) await p.click('[data-z="kinder"][data-d="1"]');
    const z=await p.locator('.zaehlzeile').first().innerText();
    ok(/\b30\b/.test(z) && !/\b31\b/.test(z), d+': Assistent zählt bis 30');
    await p.goto(S+'/app/index.html#/abenteuer/'+d); await p.waitForTimeout(600);
    ok(/3–30 Kinder/.test(await p.locator('body').innerText()), d+': Abenteuer-Seite zeigt „3–30 Kinder“');
    const ohne=box.Party.einkauf({kinder:15, ort:'draussen', material:'kauf', einkauf:{}, erledigt:{}}, t).some(x=>x.jeKind && !x.zuHause && !x.packung);
    const satz=box.Party.aufgaben({thema:d, kinder:15, ort:'draussen', material:'kauf', datum:'2030-06-01', einkauf:{}, erledigt:{}}, t, null).find(a=>a.id==='bestellen').text;
    ok(ohne ? /schaut bitte, ob eine Packung für 15 Kinder reicht/.test(satz) && !/Mengen passen/.test(satz) : /Mengen passen schon zu 15 Kindern/.test(satz), d+': Satz zu den Mengen stimmt ('+(ohne?'Packungsgröße fehlt':'alle Packungsgrößen da')+')');
  }
  ok(!pf.length, 'Keine Seitenfehler'+(pf.length?': '+pf.join(' | '):''));
  await b.close(); process.exit(fehler?1:0);
})();
