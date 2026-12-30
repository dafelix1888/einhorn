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
    await p.goto(B+'party.html?thema='+thema+(thema==='einhorn'?'':'&probe=1')); await p.waitForSelector('.held', {timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
    const t=await p.evaluate(()=>document.body.innerText); await c.close(); return t;
  };
  let t=await kopf('einhorn');
  ok(/Funkels Regenbogen ist weg!/.test(t) && /Mit jedem Schritt holt ihr einen Bogen zurück\./.test(t), 'Einhorn: Wort für Wort wie bisher');
  t=await kopf('einhorn', false, {'schritt.einladen':true});
  ok(/1 von 7 Schritten geschafft\. Noch 6,/.test(t) && /dann ist Funkels Regenbogen wieder da\./.test(t), 'Einhorn mit einem Schritt: „1 von 7 Schritten geschafft“, dahinter der Regenbogen (UNICORN-532)');
  t=await kopf('piraten', false, {'schritt.einladen':true});
  ok(/1 von 7 Schritten geschafft\. Noch 6, dann ist die Schatzkarte wieder ganz\./.test(t) && !/Regenbogen|Bögen/.test(t), 'Piraten mit einem Schritt: Schritte gezählt, dahinter die Schatzkarte');
  t=await kopf('dino', true);
  ok(/Noch 6 Schritte bis zur Party\./.test(t) && !/Regenbogen|Bögen|\bBogen\b/.test(t), 'Thema ohne eigenen Satz: neutraler Satz, kein Regenbogen');
  await br.close();
  console.log(f?f+' FEHLER':'ALLES OK'); process.exit(f?1:0);
})();
