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
ok(mitWahl.includes('einhorn'), 'Einhorn (öffentlich): Schalter ist an (UNICORN-311)');
// Schon angelegte Party ohne Wahl: Material, Basteln, Packliste und Schritte sind dieselben wie mit ausgeschaltetem Schalter
for(const ort of ['draussen','drinnen']) for(const ausdrucke of [true,false]){
  const aus=tourVon('einhorn'); delete aus.material.an;
  const alt=()=>Object.assign(party('einhorn'),{ort, ausdrucke}), p=alt();
  ok(bild(p, tourVon('einhorn'))===bild(alt(), aus) && Party.materialWege(p, tourVon('einhorn')).every(w=>!w.an) && !p.material, 'Alte Einhorn-Party ohne Wahl, '+ort+(ausdrucke?'':' mit Extra')+': Listen und Schritte wie bisher, keine Karte vorgewählt');
}

// 1b. „Packen“ bei „Gemischt“ (zweiter Teil): Zeilen einer digitalen Station fallen weg, der Satz zum Aufbau nennt nur die gekauften Stationen
for(const id of mitWahl){
  const K=(tourVon(id).material.kauf||{}); if(!K.packen) continue;
  const G=tourVon(id).material.gemischt.stationen, kaufbar=G.filter(g=>(g.kauf||[]).length).map(g=>g.s);
  for(const ort of ['draussen','drinnen']){
    const pack=(m,je)=>{ const t=tourVon(id), p=Object.assign(party(id,m,je),{ort}); Party.materialListen(p,t); const v=Party.variante(p), vb=t.vorbereitung; return {zeilen:vb.gemeinsam.concat(vb.variante[v]||[]).flatMap(g=>g.items), gruppen:vb.gemeinsam.concat(vb.variante[v]||[]), vorher:((vb.liste[v]||vb.liste.a).vorher||[]).map(x=>x.x)}; };
    const alle=pack('kauf'), keine=pack('gemischt', Object.fromEntries(G.map(g=>[g.s-1,'digital']))), eine=kaufbar[kaufbar.length-1], nur=pack('gemischt', Object.fromEntries(G.map(g=>[g.s-1, g.s===eine?'kauf':'digital'])));
    ok(alle.zeilen.every(x=>typeof x==='string' && !/\{stationen\}/.test(x)) && alle.gruppen.every(g=>g.items.length), id+' '+ort+': „Alles kaufen“ packt nur Text-Zeilen, kein Platzhalter bleibt stehen');
    ok(!keine.zeilen.some(x=>/Vorausgeher|\(Station/.test(x)) && !keine.vorher.some(x=>/Vorausgeher/.test(x)) && keine.zeilen.includes('Tablet'), id+' '+ort+': „Gemischt“, alles digital: nichts für Stationen zu packen, kein Vorausgeher, das Tablet bleibt');
    const fremd=nur.zeilen.filter(x=>{ const q=/\(Station (\d+)\)/.exec(x); return q && +q[1]!==eine; });
    ok(nur.zeilen.length<alle.zeilen.length && !fremd.length && !nur.zeilen.some(x=>/\{stationen\}/.test(x)) && (ort!=='draussen' || eine===1 || nur.zeilen.some(x=>new RegExp('die Station '+eine+'( |$)').test(x))), id+' '+ort+': „Gemischt“, nur Station '+eine+' gekauft: Packliste nennt nur diese Station'+(fremd.length?' (bleibt: '+fremd[0]+')':''));
  }
}
// 1c. Dritter Teil: Eine Zeile für mehrere Stationen nennt bei „Gemischt“ nur die gekauften („Zutaten 2 und 4: blau, rot“), bei einer die Einzahl
{
  const reihe=(id,ort,kauf)=>{ const t=tourVon(id), G=t.material.gemischt.stationen, p=Object.assign(party(id,'gemischt', Object.fromEntries(G.map(g=>[g.s-1, kauf.includes(g.s)?'kauf':'digital']))),{ort}); Party.materialListen(p,t); const v=Party.variante(p), vb=t.vorbereitung; return vb.gemeinsam.concat(vb.variante[v]||[]).flatMap(g=>g.items); };
  const alleR=id=>{ const t=tourVon(id), p=party(id,'kauf'); Party.materialListen(p,t); const vb=t.vorbereitung; return vb.gemeinsam.concat(vb.variante[Party.variante(p)]||[]).flatMap(g=>g.items); };
  if(mitWahl.includes('ritter')) for(const ort of ['draussen','drinnen']){
    const zwei=reihe('ritter',ort,[2,4]), eine=reihe('ritter',ort,[3]);
    ok(zwei.includes('Zutaten 2 und 4: blau, rot (Stationen 2 und 4)') && !zwei.some(x=>/2 bis 6/.test(x)), 'Drache '+ort+': Stationen 2 und 4 gekauft, Packliste nennt nur diese Zutaten');
    ok(eine.includes('Zutat 3: lila (Station 3)') && !eine.some(x=>/Zutaten/.test(x)), 'Drache '+ort+': nur Station 3 gekauft, eine Zutat in der Einzahl');
  }
  if(mitWahl.includes('ritter')) ok(alleR('ritter').includes('Zutaten 2 bis 6: blau, lila, rot, grün, orange (Stationen 2 bis 6)'), 'Drache: „Alles kaufen“ nennt die Zutaten wie bisher');
  if(mitWahl.includes('dino')){
    const zwei=reihe('dino','draussen',[2,5]), eine=reihe('dino','draussen',[4]);
    ok(zwei.includes('Farnblätter 2 und 5 (Stationen 2 und 5)') && eine.includes('Farnblatt 4 (Station 4)') && alleR('dino').includes('Farnblätter 2 bis 6 (Stationen 2 bis 6)'), 'Dino: Farnblätter je gekaufter Station, „Alles kaufen“ wie bisher');
  }
  for(const id of mitWahl) for(const ort of ['draussen','drinnen']) ok(!reihe(id,ort,[2]).concat(reihe(id,ort,[3,6])).some(x=>typeof x!=='string' || /\{(nummern|teile|stationen)\}/.test(x)), id+' '+ort+': kein Platzhalter bleibt in der Packliste stehen');
}
// 1d. Einhorn (UNICORN-311): eigene Packliste und eigene Geschenke je Weg, nichts mehr zu basteln, nichts von einer digitalen Station
{
  const alt=/bekleb|anmalen|Karton|Zettel|Krepp/;
  for(const ort of ['draussen','drinnen']) for(const ausdrucke of [true,false]){
    const st=(m,je)=>{ const t=tourVon('einhorn'), p=Object.assign(party('einhorn',m,je),{ort, ausdrucke}); const l=Party.packStand(p,t).liste; const vb=t.vorbereitung; return {l, gaben:t.gaben.map(g=>g.i+':'+g.was), text:JSON.stringify([l, vb.gemeinsam, vb.variante[Party.variante(p)]||vb.variante.a])}; };
    const wo=ort+(ausdrucke?'':' mit Extra'), k=st('kauf'), d=st('digital'), nur3=st('gemischt',{0:'digital',1:'digital',2:'kauf',3:'digital',4:'digital',5:'digital',6:'digital'}), nur7=st('gemischt',{0:'digital',1:'digital',2:'digital',3:'digital',4:'digital',5:'digital',6:'kauf'});
    ok(!alt.test(k.text) && /Graue Box mit Fridolin/.test(k.text) && k.l.gruppen.filter(g=>g.art==='station').length===7 && !/ohne Kauf/.test(k.text), 'Einhorn '+wo+': „Alles kaufen“ packt alle sieben Stationen, nichts Gebasteltes');
    ok(d.gaben.join()==='ende:Urkunde im Spiegel' && !/Haarreif|Kreide|Karton|Seil/.test(d.text), 'Einhorn '+wo+': „Ganz digital“ nennt nur Tablet, Pause und Urkunde');
    ok(nur3.l.gruppen.filter(g=>g.art==='station').map(g=>g.s).join()==='3' && !/Kreide|Haarreif|Fridolin/.test(nur3.text) && nur3.gaben.join()==='ende:Urkunde im Spiegel', 'Einhorn '+wo+': „Gemischt“, nur Station 3 gekauft: nur das Seil, zum Schluss die Urkunde');
    ok(/Bögen der Stationen ohne Kauf/.test(nur7.text) && nur7.gaben.join('|')==='6:Sticker|ende:Schatzkiste', 'Einhorn '+wo+': „Gemischt“, nur Station 7 gekauft: alle Bögen kommen mit, Sticker und Schatzkiste bleiben');
  }
}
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
  ok(w[0].preis==='0 €' && w.every(x=>x.preis && x.kurz) && !/voll digital|Mischung|Komplett-Kauf|\bkauf\b|\becht\b/.test(JSON.stringify(w.map(x=>[x.name,x.kurz,x.preis]))), id+': jede Karte hat Preis und Satz, keine Code-Namen');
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

// 3. Preise: eine Quelle. Die Summe der gekauften Stationen ist der Preis der Karte (am Einhorn mit Preisen)
{
  const t=tourVon('einhorn');
  const p=party('einhorn','gemischt'); p.materialJe=Party.materialJeVoll(p,t);
  const w=Party.materialWege(p,t), st=Party.materialStationen(p,t), summe=st.filter(s=>s.wahl==='kauf').reduce((a,s)=>a+s.plus,0);
  ok(Math.abs(summe-w[1].summe)<0.01 && w[1].summe>0 && w[1].an, 'Preis der Karte „Gemischt“ ist die Summe der gekauften Stationen ('+Math.round(w[1].summe)+' €)');
  // UNICORN-293: Steht jede Station auf „Kaufen“, zeigt „Gemischt“ die Spanne statt desselben Preises wie „Alles kaufen“
  ok(w[1].preis==='0 bis '+Math.round(w[2].summe)+' €' && w[1].preis!==w[2].preis && /^ab \d+ €$/.test(w[2].preis), 'Alle Stationen auf „Kaufen“: „Gemischt“ zeigt die Spanne ('+w[1].preis+'), „Alles kaufen“ den Preis ('+w[2].preis+')');
  const ek=Party.einkauf(p,t), eigen=ek.filter(x=>!x.zuHause).reduce((a,x)=>a+(x.summe!=null?x.summe:x.schaetz||0),0);
  ok(Math.abs(eigen-w[1].summe)<0.01, 'Preis der Karte kommt aus derselben Rechnung wie die Material-Liste');
  p.materialJe[2]='digital'; const w2=Party.materialWege(p,t);
  ok(w2[1].summe<w[1].summe && w2[2].summe===w[2].summe && w2[0].summe===0 && /^ab \d+ €$/.test(w2[1].preis) && w2[1].preis!==w2[2].preis, 'Eine Station auf „Digital“ senkt nur den Preis von „Gemischt“, die Karte zeigt wieder den genauen Preis ('+w2[1].preis+')');
  for(const id of mitWahl){ const tt=tourVon(id), pp=party(id,'gemischt'), ww=Party.materialWege(pp,tt);
    ok(ww[1].preis!==ww[2].preis || ww[2].summe===0, id+': „Gemischt“ ('+ww[1].preis+') zeigt einen anderen Preis als „Alles kaufen“ ('+ww[2].preis+')'); }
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
  await c2.close();

  // Planer (zweiter Teil): Die Auswahl steht schon dort, die Party übernimmt sie und fragt nicht noch einmal
  const c3=await br.newContext({viewport:{width:390,height:844}});
  const r=await c3.newPage(); const fehlerPlaner=[]; r.on('pageerror', e=>fehlerPlaner.push(String(e)));
  await r.goto(B+'planer.html?thema='+thema+'&probe=1'); await r.waitForSelector('#variante [data-spielart]', {timeout:8000}).catch(()=>{}); await r.waitForTimeout(300);
  ok(!(await r.isVisible('#sek-material')), 'Planer: vor „Wo spielt ihr?“ noch keine Auswahl');
  await r.click('#variante [data-spielart="drinnen"]'); await r.waitForTimeout(250);
  const pk=await r.$$eval('#material [data-material]', l=>l.map(b=>({name:b.querySelector('b').textContent, an:b.getAttribute('aria-pressed'), h:b.getBoundingClientRect().height, preis:b.querySelector('.betrag').textContent})));
  ok(pk.map(k=>k.name).join('|')==='Ganz digital|Gemischt|Alles kaufen' && pk[1].an==='true' && pk[0].preis==='0 €' && pk.every(k=>k.h>=44 && k.preis), 'Planer: drei Karten mit Preis, „Gemischt“ vorgewählt, „Ganz digital“ kostet „0 €“');
  ok(/Preise für \d+ Kinder/.test(await r.innerText('#material-kurz')) && await r.evaluate(()=>document.documentElement.scrollWidth<=390), 'Planer: Satz zur Kinderzahl, nichts ragt seitlich heraus');
  // UNICORN-293: „Gemischt“ zeigt nicht denselben Preis wie „Alles kaufen“, und „Dazu braucht ihr“ folgt dem Material-Weg
  ok(pk[1].preis!==pk[2].preis && /^\d+ bis \d+ €$|^ab \d+ €$/.test(pk[1].preis), 'Planer: „Gemischt“ ('+pk[1].preis+') zeigt einen anderen Preis als „Alles kaufen“ ('+pk[2].preis+')');
  const vt=tourVon(thema).varianten, brauchtText=()=>r.$$eval('#variante [data-spielart] small', l=>l.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
  ok((await brauchtText()).join('|')==='Dazu braucht ihr: '+vt.a.braucht+'|Dazu braucht ihr: '+vt.c.braucht, 'Planer, „Gemischt“: „Dazu braucht ihr“ nennt die Dinge der Spielart');
  await r.click('#material [data-material="digital"]'); await r.waitForTimeout(200);
  ok((await brauchtText()).join('|')==='Dazu braucht ihr: das Tablet|Dazu braucht ihr: das Tablet' && await r.getAttribute('#variante [data-spielart="drinnen"]','aria-pressed')==='true', 'Planer, „Ganz digital“: „Dazu braucht ihr“ nennt nur das Tablet, die Spielart bleibt gewählt');
  ok(await r.evaluate(()=>document.documentElement.scrollWidth<=390), 'Planer, „Ganz digital“: nichts ragt seitlich heraus');
  if(process.env.BILD) await r.screenshot({path:process.env.BILD.replace('.png','-planer.png'), fullPage:true});
  await r.click('#material [data-material="kauf"]'); await r.waitForTimeout(200);
  ok(await r.getAttribute('#material [data-material="kauf"]','aria-pressed')==='true', 'Planer: Wahl lässt sich ändern');
  await r.click('#planen'); await r.waitForTimeout(900);
  const pl=await r.evaluate(t=>JSON.parse(localStorage.getItem('sj.plan.'+t)||'null'), thema);
  ok(pl && pl.material==='kauf', 'Planer: Die Wahl steht im gespeicherten Plan');
  await r.goto(B+'party.html?thema='+thema+'&probe=1'); await r.waitForTimeout(700);
  let zeile=false;
  for(let i=0;i<6 && !zeile;i++){ zeile=!!(await r.$('#material-aendern')); if(!zeile){ const w=await r.$('#weiter'); if(!w) break;
    for(const e of await r.$$('#seite input[type="text"]')) if(!(await e.inputValue())) await e.fill('Emma');
    for(const e of await r.$$('#seite input[type="number"]')) if(!(await e.inputValue())) await e.fill('6');
    for(const e of await r.$$('#seite input[type="date"]')) if(!(await e.inputValue())) await e.fill(tag);
    await w.click(); await r.waitForTimeout(350); } }
  ok(zeile && /Alles kaufen/.test(await r.innerText('.spielart-zeile:has(#material-aendern)')) && !(await r.$('.mweg [data-material]')), 'Assistent: Material-Weg kommt aus dem Planer, eine Zeile mit „ändern“ statt der Karten');
  if(zeile){ await r.click('#material-aendern'); await r.waitForTimeout(250); ok(await r.getAttribute('.mweg [data-material="kauf"]','aria-pressed')==='true', 'Assistent: „ändern“ zeigt die drei Karten, die Wahl aus dem Planer ist markiert'); }
  // Einhorn (öffentlich, UNICORN-311): Der Planer zeigt allen die drei Karten, ohne „vorschau=material“
  await r.evaluate(()=>localStorage.clear());
  await r.goto(B+'planer.html?thema=einhorn'); await r.waitForSelector('#variante [data-spielart]', {timeout:8000}).catch(()=>{}); await r.click('#variante [data-spielart="drinnen"]'); await r.waitForTimeout(250);
  ok(await r.isVisible('#sek-material') && (await r.$$('#material [data-material]')).length===3 && await r.getAttribute('#material [data-material="gemischt"]','aria-pressed')==='true', 'Planer Einhorn: drei Karten, „Gemischt“ ist vorgewählt');
  await r.click('#material [data-material="digital"]'); await r.waitForTimeout(250);
  ok(/0 €/.test(await r.innerText('#material [data-material="digital"]')) && await r.getAttribute('#material [data-material="digital"]','aria-pressed')==='true' && !(await r.innerText('#variante [data-spielart="drinnen"] small')).includes(tourVon('einhorn').varianten.c.braucht), 'Planer Einhorn: „Ganz digital“ für 0 €, „Dazu braucht ihr“ folgt der Wahl');
  ok(!fehlerPlaner.length, 'Planer: kein Fehler auf der Seite'+(fehlerPlaner.length?': '+fehlerPlaner[0]:''));
  await c3.close(); await br.close();
  console.log(fehler?fehler+' FEHLER':'Alles ok'); process.exit(fehler?1:0);
})();
