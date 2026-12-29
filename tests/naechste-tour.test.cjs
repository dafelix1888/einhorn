// Block „Eure nächste Tour“ unter der Seite des Abenteuers und der Übersicht (UNICORN-511, Felix 29. Dezember; bis 1180 px Breite sichtbar).
//   1. Das Bild bleibt klein und ganz im Bild. Vorher war es überall 600 × 600 px groß und am Handy rechts abgeschnitten.
//   2. Abenteuer, die erst kommen: kein Vorschlag für ein anderes (dort stand Funkel).
//   3. Schnellstart: ohne Tablet, ohne Einkauf, also keine Checkliste ins Tablet-Spiel und keine Kinderzahl. Die ganze Party behält beides.
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const alle=JSON.parse(fs.readFileSync(path.join(__dirname,'../app/themen/index.json'),'utf8')).themen;
const themen=alle.filter(t=>t.status==='verfuegbar' && t.tour).map(t=>t.id), bald=alle.filter(t=>t.status!=='verfuegbar' && !t.nurBegonnen).map(t=>t.id);
const iso=n=>{ const d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const plan=(th,x)=>Object.assign({format:1, thema:th, variante:'a', kinder:7, adresse:'Musterweg 1', strecke:800, stand:'x', mitKarte:1, stationen:Array.from({length:7},(_,i)=>({lat:53.55+i*.0006, lng:9.95, name:i?'Platz '+i:'Haustür'}))}, x);
const party=(th,x)=>Object.assign({format:1, thema:th, kind:{name:'Maximiliane', alter:6}, datum:iso(9), start:'15:00', kinder:7, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, material:'gemischt', erledigt:{}, einkauf:{}}, x);
(async()=>{
  const b=await chromium.launch(), err=[];
  const auf=async(adresse, daten, breit, hoch)=>{
    const c=await b.newContext({viewport:{width:breit||390, height:hoch||844}}); await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>r.abort());
    await c.addInitScript(d=>{ window.KONTO_TEST={url:'',key:''}; for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, daten||{});
    c.setDefaultTimeout(20000); const p=await c.newPage(); p.on('pageerror', e=>err.push(adresse+': '+e.message)); await p.goto(B+adresse, {waitUntil:'domcontentloaded'}); await p.waitForSelector('#haupt .mobil-jetzt, #haupt .aktion', {state:'attached'}); return p; };
  const lage=p=>p.evaluate(()=>{ const m=[...document.querySelectorAll('.mobil-jetzt')].filter(e=>e.offsetParent)[0]; if(!m) return null; const i=m.querySelector('img').getBoundingClientRect(), t=m.querySelector('h3').getBoundingClientRect();
    return {bw:Math.round(i.width), bh:Math.round(i.height), rechts:Math.round(i.right), neben:t.left>=i.right && t.top<i.bottom, breit:innerWidth, raus:document.documentElement.scrollWidth>innerWidth, kn:[...m.querySelectorAll('a.voll,a.pille')].map(a=>a.innerText.trim()), text:m.innerText.replace(/\s+/g,' ')}; });
  const klein=l=>l && l.bw<=140 && l.bw===l.bh && l.rechts<=l.breit && l.neben && !l.raus;

  const liste=[
    ...[[320,640],[390,844],[820,1180],[1180,820]].map(([w,h])=>async()=>{   // 1. Bild
      const p=await auf('#/abenteuer/piraten', {}, w, h), l=await lage(p); ok(klein(l) && /Käpt’n Kringels Schatz Noch nicht geplant/.test(l.text) && l.kn.join()==='Route planen', w+' px, noch nichts geplant: Bild '+(l&&l.bw)+' × '+(l&&l.bh)+' px neben dem Titel, ganz zu sehen'); await p.context().close(); }),
    async()=>{ const p=await auf('#/abenteuer/einhorn', {'sj.plan.einhorn':plan('einhorn'), 'sj.party.einhorn':party('einhorn')}), l=await lage(p);
      ok(klein(l) && /^Eure nächste Party Maximilianes Einhorn-Party/.test(l.text), 'Mit Party, langer Name: Bild klein, der Name steht ganz da'); await p.context().close(); },
    async()=>{ const p=await auf('#/', {}, 1100, 800), l=await lage(p); ok(klein(l), 'Übersicht, schmaler Rechner (1100 px): derselbe kleine Block'); await p.context().close(); },
    async()=>{ // 2. Kommt bald
      ok(bald.length>0, bald.length+' Abenteuer kommen erst ('+bald.join(', ')+')');
      for(const th of bald){ const p=await auf('#/abenteuer/'+th), n=await p.locator('.mobil-jetzt').count(), t=await p.innerText('#haupt'); ok(n===0 && !/Eure nächste Tour|Funkels Regenbogen/.test(t), th+': kein Vorschlag für ein anderes Abenteuer'); await p.context().close(); }
      const p=await auf('#/abenteuer/'+bald[0], {'sj.plan.einhorn':plan('einhorn'), 'sj.party.einhorn':party('einhorn')}), l=await lage(p); ok(l && /Eure nächste Party/.test(l.text), bald[0]+' mit eigener Party: Die eigene Party steht weiter da'); await p.context().close(); },
    ...themen.map(th=>async()=>{ // 3. Schnellstart und ganze Party
      const s=await auf('#/abenteuer/'+th, {['sj.plan.'+th]:plan(th,{weg:'schnell'})}), l=await lage(s);
      ok(klein(l) && !/Vorbereitung|nötigen Dingen|Checkliste|Kinder/.test(l.text) && /Bis zum Ziel 800 m/.test(l.text) && l.kn.join()==='Route ändern' && !(await s.locator('.mobil-jetzt a[href*="spiel.html"]').count()), th+' Schnellstart: Strecke und „Route ändern“, „Weiter“ steht schon oben (UNICORN-530), keine Checkliste, kein Weg ins Tablet-Spiel'); await s.context().close();
      const g=await auf('#/abenteuer/'+th, {['sj.plan.'+th]:plan(th)}), m=await lage(g);
      ok(klein(m) && /Vorbereitung 0 von \d+ nötigen Dingen erledigt Checkliste/.test(m.text) && /Kinder 7/.test(m.text), th+' Route für die ganze Party: Checkliste und Kinderzahl bleiben'); await g.context().close(); })
  ]; await Promise.all(Array.from({length:4}, async()=>{ while(liste.length) await liste.shift()(); }));   // vier Seiten gleichzeitig, sonst reicht die Zeit unter Last nicht
  ok(!err.length, 'keine JS-Fehler '+err.slice(0,3).join(' | '));
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
