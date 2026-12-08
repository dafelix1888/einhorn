// Material-Weg (UNICORN-276, Teil E von UNICORN-270; HPM-2 B3, F3, F4): Auswahl mit drei Karten in der Party,
// „Gemischt“ je Station, und die Listen (Material, „Basteln und drucken“, Packliste) folgen der Wahl.
// Teil 1 ohne Browser (party.js), Teil 2 mit Browser in Handy-Größe (party.html, Thema mit eingeschalteten Varianten).
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path'), vm=require('vm');
const R=path.join(__dirname,'..'), B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');
const tourVon=id=>JSON.parse(lies('app/themen/'+id+'/tour.json'));
const box={localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console, TextEncoder, btoa, atob};
vm.runInNewContext(lies('app/party.js'), box);
const Party=box.Party;
const tag=new Date(Date.now()+10*86400000).toISOString().slice(0,10);
const party=(t,m,je)=>Object.assign({format:1,thema:t,kind:{name:'emma',alter:5},datum:tag,start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}}, m?{material:m}:{}, je?{materialJe:je}:{});
const themen=fs.readdirSync(path.join(R,'app/themen')).filter(d=>fs.existsSync(path.join(R,'app/themen',d,'tour.json'))).filter(d=>Array.isArray(tourVon(d).stationen));
const mitWahl=themen.filter(id=>Party.materialAn(tourVon(id)));
const ids=l=>l.map(x=>x.id).join(',');
const katalog=JSON.parse(lies('app/themen/index.json')).themen, oeffentlich=id=>(katalog.find(t=>t.id===id)||{}).status==='verfuegbar';
// Ein Thema, das noch nicht öffentlich ist, meldet nur; ein öffentliches Thema scheitert (wie material-variante.test.cjs)
const okOderHinweis=(id,c,t)=>{ if(c || oeffentlich(id)) ok(c,t); else console.log('Hinweis '+t+' (noch nicht öffentlich, zählt nicht)'); };
const bild=(p,t)=>JSON.stringify([Party.einkauf(p,t), Party.basteln(p,t), Party.packStand(p,t).liste, Party.vonZuHause(p,t), Party.aufgaben(p,t,null).map(a=>[a.id,a.kurz,a.text,a.teile.length])]);

// 1. Schalter aus: nichts ändert sich, auch wenn die Party eine Wahl trägt (live bleibt gleich)
for(const id of themen.filter(x=>!mitWahl.includes(x))){
  const t=tourVon(id), vorher=JSON.stringify(t), ohne=bild(party(id), t);
  ok(['digital','gemischt','kauf'].every(m=>bild(party(id,m,{0:'digital'}), t)===ohne) && Party.materialWege(party(id), t).length===0 && Party.materialStationen(party(id,'gemischt'), t).length===0 && JSON.stringify(t)===vorher,
    id+': Schalter aus, Listen und Schritte wie bisher, keine Karten');
}
ok(!mitWahl.includes('einhorn'), 'Einhorn (öffentlich): Schalter ist aus');
ok(mitWahl.length>0, 'Mindestens ein Thema hat die Varianten eingeschaltet: '+mitWahl.join(', '));

// 2. Themen mit Schalter: vollständig, und die Listen folgen der Wahl
for(const id of mitWahl){
  const t=tourVon(id), M=t.material, n=t.stationen.length, alle=new Set(t.utensilien.map((u,i)=>u.id||'u'+i).concat((M.kauf.neu||[]).map(u=>u.id)));
  ok(M.digital && M.kauf && M.gemischt && Array.isArray(M.kauf.utensilien) && Array.isArray(M.digital.haus) && (M.gemischt.stationen||[]).length===n, id+': „digital“, „kauf“ und „gemischt“ sind da, „gemischt“ nennt jede Station');
  okOderHinweis(id, !!(M.digital.liste && M.kauf.liste && Array.isArray(M.kauf.dinge)),
    id+': „digital“ und „kauf“ bringen eigene Packliste und Dinge mit');
  ok(M.kauf.utensilien.every(x=>alle.has(x)) && M.gemischt.stationen.every(g=>(g.kauf||[]).every(x=>M.kauf.utensilien.includes(x))), id+': Jeder Artikel der Wege ist bekannt, „gemischt“ nimmt nur Artikel aus „kauf“');
  const w=Party.materialWege(party(id), t);
  ok(ids(w)==='digital,gemischt,kauf' && w.map(x=>x.name).join('|')==='Ganz digital|Gemischt|Alles kaufen' && w.every(x=>!x.an), id+': drei Karten in fester Reihenfolge mit den Namen aus HPM-2 B3');
  ok(w[0].preis==='ohne Kauf' && w.every(x=>x.preis && x.kurz) && !/voll digital|Mischung|Komplett-Kauf|\bkauf\b|\becht\b/.test(JSON.stringify(w.map(x=>[x.name,x.kurz,x.preis]))), id+': jede Karte hat Preis und Satz, keine Code-Namen');
  const ohne=party(id), dig=party(id,'digital'), kauf=party(id,'kauf'), jeVoll=Party.materialJeVoll(party(id), t);
  const sch=p=>Party.aufgaben(p,t,null).map(a=>a.id).join(',');
  ok(Party.einkauf(dig,t).length===0 && Party.basteln(dig,t).length===0 && !/bestellen/.test(sch(dig)) && /bestellen/.test(sch(kauf)) && /bestellen/.test(sch(ohne)), id+': „Ganz digital“ hat kein Material, kein Basteln und keinen Schritt „Material besorgen“');
  ok(Party.packStand(dig,t).liste.gruppen.every(g=>g.art!=='station'), id+': „Ganz digital“: Packliste ohne Stationen');
  ok(ids(Party.einkauf(kauf,t))===M.kauf.utensilien.filter(x=>Party.einkauf(kauf,t).some(e=>e.id===x)).join(',') || Party.einkauf(kauf,t).every(e=>M.kauf.utensilien.includes(e.id)), id+': „Alles kaufen“ zeigt nur Artikel des Wegs');
  ok(Party.einkauf(kauf,t).length>0 && Party.basteln(kauf,t).length===0 && Party.aufgaben(kauf,t,null).find(a=>a.id==='basteln').teile.length===1, id+': „Alles kaufen“: Material ja, nichts zu basteln');
  const wo=jeVoll, erste=Object.keys(wo).find(i=>wo[i]==='kauf'), je2=Object.assign({}, wo, {[erste]:'digital'});
  const gem=party(id,'gemischt',wo), gem2=party(id,'gemischt',je2), st=Party.materialStationen(gem,t), st2=Party.materialStationen(gem2,t);
  ok(st.length===n && st.every(s=>s.waehlbar===((M.gemischt.stationen[s.i].kauf||[]).length>0)) && st.filter(s=>!s.waehlbar).every(s=>s.wahl==='digital'), id+': „Gemischt“ zeigt jede Station; ohne Ding zum Kaufen ist sie digital');
  ok(Party.einkauf(gem2,t).length<=Party.einkauf(gem,t).length && st2[erste].wahl==='digital' && !Party.packStand(gem2,t).liste.gruppen.some(g=>g.art==='station' && g.s===(+erste+1)) && Party.basteln(gem2,t).length===0,
    id+': „Gemischt“: Station '+(+erste+1)+' auf „Digital“, ihre Dinge fehlen in der Packliste');
  const hin=Party.materialWechsel(kauf, dig, t), zur=Party.materialWechsel(dig, kauf, t);
  ok(hin.some(x=>/^Fällt weg: /.test(x)) && hin.some(x=>/„Material besorgen“ entfällt/.test(x)) && zur.some(x=>/^Kommt dazu: /.test(x)) && Party.materialWechsel(kauf, kauf, t).length===0, id+': Wechsel nennt, was dazukommt und wegfällt; ohne Änderung kein Hinweis');
  ok(bild(ohne,t)===bild(party(id),tourVon(id)), id+': Nach allem steht ohne Wahl wieder die Grundfassung da (bestehende Partys bleiben, wie sie sind)');
}

// 3. Preise: eine Quelle. Die Summe der gekauften Stationen ist der Preis der Karte (am Einhorn mit Preisen, Schalter nur im Test an)
{
  const t=tourVon('einhorn'); t.material.an=true;
  const p=party('einhorn','gemischt'); p.materialJe=Party.materialJeVoll(p,t);
  const w=Party.materialWege(p,t), st=Party.materialStationen(p,t), summe=st.filter(s=>s.wahl==='kauf').reduce((a,s)=>a+s.plus,0);
  ok(Math.abs(summe-w[1].summe)<0.01 && w[1].summe>0 && /^ab \d+ €$/.test(w[1].preis) && w[1].an, 'Preis der Karte „Gemischt“ ist die Summe der gekauften Stationen ('+w[1].preis+')');
  const ek=Party.einkauf(p,t), eigen=ek.filter(x=>!x.zuHause).reduce((a,x)=>a+(x.summe!=null?x.summe:x.schaetz||0),0);
  ok(Math.abs(eigen-w[1].summe)<0.01, 'Preis der Karte kommt aus derselben Rechnung wie die Material-Liste');
  p.materialJe[2]='digital'; const w2=Party.materialWege(p,t);
  ok(w2[1].summe<w[1].summe && w2[2].summe===w[2].summe && w2[0].summe===0, 'Eine Station auf „Digital“ senkt nur den Preis von „Gemischt“');
  ok(Party.einkauf(party('einhorn','digital'),t).length===0 && Party.basteln(party('einhorn','kauf'),t).length===0, 'Einhorn-Entwurf: „Ganz digital“ ohne Material, „Alles kaufen“ ohne Basteln');
}

// 4. Im Browser, Handy-Größe: wählen, wechseln, je Station
(async()=>{
  const thema=mitWahl.find(id=>tourVon(id).material.kauf.liste) || mitWahl[0]; if(!thema){ process.exit(fehler?1:0); }
  const br=await chromium.launch();
  const c=await br.newContext({viewport:{width:390,height:844}});
  await c.addInitScript(x=>{ if(!sessionStorage.getItem('gesetzt')){ localStorage.clear(); localStorage.setItem('sj.party.'+x.thema, JSON.stringify(x.p)); sessionStorage.setItem('gesetzt','1'); } }, {thema, p:party(thema)});
  const p=await c.newPage(); const fehlerSeite=[]; p.on('pageerror', e=>fehlerSeite.push(String(e)));
  const auf=async()=>{ await p.goto(B+'party.html?thema='+thema+'&probe=1#so-spielt-ihr'); await p.waitForSelector('.mweg [data-material]', {timeout:8000}).catch(()=>{}); await p.waitForTimeout(300); };
  const gesp=()=>p.evaluate(t=>JSON.parse(localStorage.getItem('sj.party.'+t)), thema);
  await auf();
  const karten=await p.$$eval('.mweg [data-material]', l=>l.map(b=>({id:b.dataset.material, name:b.querySelector('b').textContent, an:b.getAttribute('aria-pressed'), h:b.getBoundingClientRect().height, preis:b.querySelector('.betrag').textContent})));
  ok(karten.map(k=>k.name).join('|')==='Ganz digital|Gemischt|Alles kaufen' && karten.every(k=>k.h>=44 && k.preis), 'Party: drei Karten „Ganz digital“, „Gemischt“, „Alles kaufen“ mit Preis, mindestens 44 px hoch');
  ok(karten.every(k=>k.an==='false') && /Noch nicht gewählt/.test(await p.innerText('.mweg-satz')), 'Bestehende Party ohne Wahl: nichts vorgewählt, die Tour läuft wie bisher');
  await p.click('[data-material="digital"]'); await p.waitForTimeout(250);
  let g=await gesp();
  ok(g.material==='digital' && await p.getAttribute('[data-material="digital"]','aria-pressed')==='true' && /Fällt weg|entfällt/.test(await p.innerText('#material-wechsel')), '„Ganz digital“ gewählt: gespeichert, Hinweis zeigt, was wegfällt');
  await p.click('#zum-ueberblick'); await p.waitForTimeout(400);
  let t=await p.evaluate(()=>document.body.innerText);
  ok(!/Material besorgen/.test(t), '„Ganz digital“: kein Schritt „Material besorgen“ im Überblick');
  await auf();
  await p.click('[data-material="gemischt"]'); await p.waitForTimeout(250);
  const zeilen=await p.$$eval('.mweg-st li', l=>l.map(li=>({t:li.innerText, knoepfe:[...li.querySelectorAll('button')].map(b=>({w:b.textContent, an:b.getAttribute('aria-pressed'), h:b.getBoundingClientRect().height}))})));
  const nSt=tourVon(thema).stationen.length;
  ok(zeilen.length===nSt && zeilen.filter(z=>z.knoepfe.length).every(z=>z.knoepfe.map(k=>k.w).join('|')==='Kaufen|Digital' && z.knoepfe.every(k=>k.h>=44) && z.knoepfe[0].an==='true'), '„Gemischt“: je Station „Kaufen“ oder „Digital“, „Kaufen“ vorgewählt, Knöpfe mindestens 44 px');
  const knopf=await p.$('.mweg-st [data-wahl="digital"]'), nr=await knopf.getAttribute('data-mstation');
  await knopf.click(); await p.waitForTimeout(250); g=await gesp();
  ok(g.material==='gemischt' && g.materialJe[nr]==='digital' && await p.getAttribute('.mweg-st [data-mstation="'+nr+'"][data-wahl="digital"]','aria-pressed')==='true', 'Station '+(+nr+1)+' auf „Digital“: gespeichert und markiert');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390), 'Handy 390 px: nichts ragt seitlich heraus');
  t=await p.evaluate(()=>document.querySelector('#so-spielt-ihr').innerText);
  ok(!/voll digital|Mischung|Komplett-Kauf|Preis undefined|NaN/.test(t), 'Keine Code-Namen und keine kaputten Preise auf dem Bildschirm');
  if(process.env.BILD) await p.screenshot({path:process.env.BILD, fullPage:true});
  await p.click('[data-material="kauf"]'); await p.waitForTimeout(250);
  await p.click('#zum-ueberblick'); await p.waitForTimeout(400);
  await p.goto(B+'party.html?thema='+thema+'&probe=1#einkauf'); await p.waitForTimeout(700);
  t=await p.evaluate(()=>document.body.innerText);
  ok(/Material-Weg: Alles kaufen/.test(t) && !/Nur Nötiges/.test(t) && !/Nichts kaufen/.test(t), '„Material besorgen“: nennt den Material-Weg, die alten drei Wege sind darin aufgegangen');
  if(process.env.BILD) await p.screenshot({path:process.env.BILD.replace('.png','-material.png'), fullPage:true});
  ok(!fehlerSeite.length, 'Kein Fehler auf der Seite'+(fehlerSeite.length?': '+fehlerSeite[0]:''));
  await c.close();

  // Neue Party: „Gemischt“ ist vorgewählt (HPM-2 F3)
  const c2=await br.newContext({viewport:{width:390,height:844}});
  await c2.addInitScript(t=>{ if(!sessionStorage.getItem('gesetzt')){ localStorage.clear(); sessionStorage.setItem('gesetzt','1');
    localStorage.setItem('sj.plan.'+t, JSON.stringify({format:1,thema:t,variante:'a',kinder:8,adresse:'Teststraße 1',strecke:1200,stationen:[{lat:53.5,lng:9.9,name:'Haustür'},{lat:53.501,lng:9.901,name:'Ecke'}]})); } }, thema);   // mit Route und ohne Party beginnt der Assistent
  const q=await c2.newPage();
  await q.goto(B+'party.html?thema='+thema+'&probe=1'); await q.waitForTimeout(700);
  let da=false;
  for(let i=0;i<6 && !da;i++){ da=!!(await q.$('.mweg [data-material]')); if(!da){ const w=await q.$('#weiter'); if(!w) break;
    for(const e of await q.$$('#seite input[type="text"]')) if(!(await e.inputValue())) await e.fill('Emma');
    for(const e of await q.$$('#seite input[type="number"]')) if(!(await e.inputValue())) await e.fill('6');
    for(const e of await q.$$('#seite input[type="date"]')) if(!(await e.inputValue())) await e.fill(tag);
    await w.click(); await q.waitForTimeout(350); } }
  ok(da && await q.getAttribute('[data-material="gemischt"]','aria-pressed')==='true', 'Neue Party: Die Auswahl steht im Assistenten, „Gemischt“ ist vorgewählt');
  if(da && process.env.BILD) await q.screenshot({path:process.env.BILD.replace('.png','-assistent.png'), fullPage:true});
  if(da){ await q.click('[data-material="kauf"]'); await q.waitForTimeout(250); ok(await q.getAttribute('[data-material="kauf"]','aria-pressed')==='true', 'Assistent: Wahl lässt sich ändern'); }
  await c2.close(); await br.close();
  console.log(fehler?fehler+' FEHLER':'Alles ok'); process.exit(fehler?1:0);
})();
