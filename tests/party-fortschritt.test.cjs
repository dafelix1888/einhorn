// Satz zum Fortschritt in der Party-Übersicht (UNICORN-280): Einhorn bleibt beim Regenbogen, jedes andere Thema bringt
// seinen Satz mit (tour.fortschritt), ohne Angabe steht ein neutraler Satz. Seite: party.html.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
let f=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHLER ')+t); if(!b) f++; };
const R=path.join(__dirname,'..'), B='http://localhost:8765/app/';
const d=new Date(Date.now()+10*86400000).toISOString().slice(0,10);
const party=t=>({format:1,thema:t,kind:{name:'emma',alter:5},datum:d,start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}});
for(const t of ['piraten','dino','ritter']){
  const F=(JSON.parse(fs.readFileSync(path.join(R,'app','themen',t,'tour.json'),'utf8'))).fortschritt||{};
  ok(['wegFett','wegSatz','neu','teil','teile','stand','dann','da','alle'].every(k=>typeof F[k]==='string' && F[k]) && /\{f\}/.test(F.stand) && /\{l\}/.test(F.stand) && !/Regenbogen|Bogen|Bögen/.test(JSON.stringify(F)), t+': eigener Satz zum Fortschritt, vollständig, ohne Regenbogen');
}
(async()=>{
  const br=await chromium.launch();
  const kopf=async(thema, ohne, erledigt)=>{
    const c=await br.newContext({viewport:{width:390,height:844}});
    await c.addInitScript(x=>{ localStorage.clear(); localStorage.setItem('sj.party.'+x.thema, JSON.stringify(x.p)); }, {thema, p:Object.assign(party(thema), {erledigt:erledigt||{}})});
    const p=await c.newPage();
    if(ohne) await p.route(new RegExp('themen/'+thema+'/tour\\.json'), r=>{ const x=JSON.parse(fs.readFileSync(path.join(R,'app','themen',thema,'tour.json'),'utf8')); delete x.fortschritt; r.fulfill({status:200, contentType:'application/json', body:JSON.stringify(x)}); });
    await p.goto(B+'party.html?thema='+thema+(thema==='einhorn'?'':'&probe=1')); await p.waitForSelector('.held', {timeout:8000}).catch(()=>{});
    const t=await p.evaluate(()=>document.body.innerText); await c.close(); return t;
  };
  const [e0, e1, p1, d0]=await Promise.all([kopf('einhorn'), kopf('einhorn', false, {'schritt.einladen':true}), kopf('piraten', false, {'schritt.einladen':true}), kopf('dino', true)]);   // gleichzeitig, die Reihe steht an der Zeitgrenze (UNICORN-544)
  let t=e0;
  ok(/Funkels Regenbogen ist weg!/.test(t) && /Mit jedem Schritt holt ihr einen Bogen zurück\./.test(t), 'Einhorn: Wort für Wort wie bisher');
  t=e1;
  ok(/2 von 10 Schritten erledigt/.test(t) && !/1 von 7|Noch \d/.test(t) && /Nach dem Partytag ist Funkels Regenbogen wieder da\./.test(t), 'Einhorn mit einem Schritt, ohne Route: „2 von 10 Schritten erledigt“, dazu der Regenbogen (UNICORN-532, UNICORN-544)');
  t=p1;
  ok(/2 von 10 Schritten erledigt/.test(t) && !/1 von 7|Noch \d/.test(t) && /Nach dem Partytag ist die Schatzkarte wieder ganz\./.test(t) && !/Regenbogen|Bögen/.test(t), 'Piraten mit einem Schritt: Schritte gezählt, dahinter die Schatzkarte');
  t=d0;
  ok(/Noch 6 Schritte bis zur Party\./.test(t) && !/Regenbogen|Bögen|\bBogen\b/.test(t), 'Thema ohne eigenen Satz: neutraler Satz, kein Regenbogen');
  // Eine Zählung (UNICORN-544, HPM-2 G1): Überblick, jeder Schritt und die Startkarte nennen dieselben Zahlen, und die Häkchen auf der Seite ergeben sie.
  const st7=[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*7e-4, lng:9.95, name:'Ort '+i})), route=th=>({format:1, thema:th, variante:'a', kinder:8, kartenDa:1, adresse:'Musterweg 1, Musterstadt', strecke:412, stand:'x', stationen:st7});
  const zahlen=async(name, th, p0, pl, soll)=>{
    const c=await br.newContext({viewport:{width:390,height:664}, reducedMotion:'reduce'}), p=await c.newPage(); await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.addInitScript(x=>{ window.KONTO_TEST={url:'',key:''}; localStorage.setItem('sj.party.'+x.th, JSON.stringify(x.p)); if(x.pl) localStorage.setItem('sj.plan.'+x.th, JSON.stringify(x.pl)); }, {th, p:Object.assign(party(th), {material:'gemischt'}, p0), pl});
    await p.goto(B+'party.html?thema='+th); await p.waitForSelector('.weg .station');
    const u=await p.evaluate(()=>{ const z=document.getElementById('schritte-zahl'), k=[...document.querySelectorAll('.weg-schon')];
      return {zahl:z ? z.innerText : '', haken:document.querySelectorAll('.weg-schon.an, .station.fertig, #schritt-abschluss.an').length, zeilen:document.querySelectorAll('.weg-schon, .station, #schritt-abschluss').length, klein:k.map(x=>x.getAttribute('aria-label')).join(), schluss:(document.getElementById('schritt-abschluss')||{innerText:''}).innerText,
        satz:document.querySelector('.sprech').innerText, held:document.querySelector('.held').getAttribute('aria-label'), alt:!!document.getElementById('schritte-alle'), raus:document.documentElement.scrollWidth-innerWidth, extra:k.length ? document.getElementById('schritt-abschluss').getBoundingClientRect().height+document.querySelector('.weg-kopf').getBoundingClientRect().height : 0}; });
    ok(u.zahl===soll[0]+' von '+soll[1]+' Schritten erledigt' && u.haken===soll[0] && u.zeilen===soll[1], name+': „'+u.zahl+'“, und genau so viele Häkchen ('+u.haken+' von '+u.zeilen+' Zeilen)');
    ok(!u.alt && !/\d+ von \d+|Noch \d/.test(u.satz) && u.held.startsWith(u.zahl) && /Route: .*Party: erledigt/.test(u.klein) && /^Abschluss/.test(u.schluss), name+': keine zweite Zahl, Route, Party und Abschluss stehen dabei');
    ok(u.raus<=0 && u.extra<64, name+': 390 px, nichts ragt heraus, die Zeilen dafür bleiben klein ('+Math.round(u.extra)+' px)');
    if(soll[2]){ await p.click('.station.dran button'); await p.waitForSelector('.schritt-kopf .marke'); ok((await p.textContent('.schritt-kopf .marke')).startsWith('Schritt '+soll[2]+' von '+soll[1]), name+': Der nächste Schritt heißt „Schritt '+soll[2]+' von '+soll[1]+'“'); }
    await p.goto(B); await p.waitForFunction(()=>/Schritt \d+ von \d+/.test(document.body.innerText)); const s=await p.evaluate(()=>[document.body.innerText.match(/Schritt \d+ von \d+/)[0], (document.body.textContent.match(/\d+ von \d+ Schritten erledigt/)||[''])[0], document.querySelectorAll('.handy .fahrplan .fertig').length]);
    ok((!soll[2] || s[0]==='Schritt '+soll[2]+' von '+soll[1]) && (!s[1] || s[1]===u.zahl) && s[2]===soll[0], name+', Startkarte: „'+s[0]+'“'+(s[1] ? ', „'+s[1]+'“' : '')+', '+s[2]+' Häkchen');
    await c.close(); };
  await Promise.all([
    zahlen('Einhorn, Route und Karten da', 'einhorn', {}, route('einhorn'), [3, 9, 4]),
    zahlen('Ritter, zwei Schritte weiter', 'ritter', {erledigt:{bestellen:true, einladen:true}}, route('ritter'), [5, 9, 6]),
    zahlen('Dino „Ganz digital“', 'dino', {material:'digital'}, route('dino'), [3, 8, 4]),
    zahlen('Piraten ohne Route', 'piraten', {}, null, [1, 9, 0]),
    zahlen('Dino „Auf Papier“, drinnen', 'dino', {material:'papier', ort:'drinnen'}, null, [2, 7, 2])]);
  await br.close();
  console.log(f?f+' FEHLER':'ALLES OK'); process.exit(f?1:0);
})();
