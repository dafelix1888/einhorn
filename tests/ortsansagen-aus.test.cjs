// Ortsansagen aus (UNICORN-572, Felix 1.1.2027, Antwort A): Das Spiel holt keine Ortsansagen mehr beim Stimmen-Dienst.
//   Sie wurden je Route erzeugt (Guthaben), aber nie gesprochen.
//   1. app/config.json hat kein "liveUrl", kein Abenteuer trägt eine eigene Adresse.
//   2. Auch ein alter oder geteilter Plan mit "liveUrl" schaltet es nicht wieder ein (Randfall: alte Daten, fremder Link).
//   3. Bleibt: Das Spiel startet ohne Fehler, mit und ohne Party, draußen.
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const app=path.join(__dirname,'../app'), cfg=JSON.parse(fs.readFileSync(path.join(app,'config.json'),'utf8'));
ok(!('liveUrl' in cfg), 'config.json ohne "liveUrl"');
const themen=JSON.parse(fs.readFileSync(path.join(app,'themen/index.json'),'utf8')).themen.filter(t=>t.tour).map(t=>t.id);
for(const th of themen){ const d=path.join(app,'themen',th,'tour.json'); if(!fs.existsSync(d)) continue; const t=JSON.parse(fs.readFileSync(d,'utf8')); ok(!((t.stimmen||{}).live||{}).url, th+': keine eigene Adresse für Ortsansagen'); }
const plan=(th,x)=>Object.assign({format:1, thema:th, variante:'a', kinder:7, stand:'x', liveUrl:'http://localhost:8765/stimmen-attrappe',
  stationen:Array.from({length:7},(_,i)=>({lat:53.55+i*.0006, lng:9.95, name:i?'Platz '+i:'Haustür', an:'an der Bank', zu:'zur Bank'}))}, x);
(async()=>{
  const b=await chromium.launch(), err=[];
  for(const [th,mitParty] of [['piraten',false],['einhorn',true]]){
    const c=await b.newContext({viewport:{width:390,height:844}}), anfragen=[];
    await c.route('**/*', r=>{ const u=r.request().url(); if(/\/sprechen$/.test(u)){ anfragen.push(u); return r.fulfill({status:200, contentType:'audio/mpeg', body:''}); } if(!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u)) return r.abort(); return r.continue(); });
    const daten={['sj.plan.'+th]:plan(th)}; if(mitParty) daten['sj.party.'+th]={format:1, thema:th, kind:{name:'Mia', alter:6}, datum:'2030-06-01', start:'15:00', kinder:7, ort:'draussen', material:'gemischt', erledigt:{}, einkauf:{}};
    await c.addInitScript(d=>{ window.KONTO_TEST={url:'',key:''}; for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, daten);
    const p=await c.newPage(); p.on('pageerror', e=>err.push(th+': '+e.message));
    await p.goto(B+'spiel.html?thema='+th, {waitUntil:'networkidle'});
    const bereit=await p.locator('#station-nr').count();
    ok(bereit>0, th+(mitParty?' mit Party':' ohne Party')+': Spiel geladen');
    ok(anfragen.length===0, th+': keine Ortsansage beim Stimmen-Dienst angefragt ('+anfragen.length+')');
    await c.close();
  }
  ok(!err.length, 'keine JS-Fehler '+err.slice(0,3).join(' | '));
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
