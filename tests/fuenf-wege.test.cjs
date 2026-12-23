// Fünf Wege in der Wahl (UNICORN-359, HPM-2 F3 bis F6, HPM-17): „Ganz digital“, „Alles selbst machen“, „Gemischt“, „Alles kaufen“, „Auf Papier“.
// Teil 1 ohne Browser (app/party.js, app/steckbrief.js, app/themen/einhorn/tour.json):
//   Reihenfolge und Gruppen, jede Karte mit Kosten und Zeit, Karten = Party.wegZahlen = Steckbrief (eine Stelle, F6),
//   „Alles selbst machen“ ohne Kauf-Artikel in Material, Basteln, Packliste, Aufbau-Liste und Fahrplan (F4),
//   im Spiel dieselbe Fassung wie „Alles kaufen“ (F2), „Gemischt“ mit drei Möglichkeiten je Station mit einem Ding.
// Teil 2 im Browser in Handy-Größe (app/party.html, app/planer.js, app/spiel.html): wählen, durchklicken bis zum Partytag, spielen ohne Fehler.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path'), vm=require('vm');
const R=path.join(__dirname,'..'), B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');
const tourVon=id=>JSON.parse(lies('app/themen/'+id+'/tour.json'));
const box={localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console, TextEncoder, TextDecoder, btoa, atob};
vm.runInNewContext(lies('app/party.js'), box);
const Party=box.Party, Steckbrief=require(path.join(R,'app/steckbrief.js'));
const katalog=JSON.parse(lies('app/themen/index.json')).themen, eintrag=id=>katalog.find(t=>t.id===id)||{};
const geladen=id=>Party.papierMerken(tourVon(id), eintrag(id));
const tag=new Date(Date.now()+10*86400000).toISOString().slice(0,10);
const party=(m,o)=>Object.assign({format:1,thema:'einhorn',kind:{name:'emma',alter:5},datum:tag,start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}}, m?{material:m}:{}, o||{});
const T=geladen('einhorn'), S=T.material.selbst;
// Kauf-Artikel als ganze Wörter (sonst träfe „Holz“ die „Abholzeit“)
const SPERR=S.woerter.kaufArtikel.map(w=>new RegExp('(^|[^A-Za-zÄÖÜäöüß])'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'), 'i'));
const treffer=l=>l.filter(t=>SPERR.some(r=>r.test(t)));

// ---------- 1. Die Wahl: Reihenfolge, Gruppen, Kosten und Zeit ----------
{
  const w=Party.materialWege(party(), T), g=Party.wegGruppen(w);
  ok(w.map(x=>x.id).join(',')==='digital,selbst,gemischt,kauf,papier' && w.map(x=>x.name).join('|')==='Ganz digital|Alles selbst machen|Gemischt|Alles kaufen|Auf Papier', 'Einhorn: fünf Wege in der Reihenfolge aus F3');
  ok(g.map(x=>x.titel+':'+x.wege.map(y=>y.id).join('+')).join('|')==='Mit Tablet:digital+selbst+gemischt+kauf|Ohne Tablet:papier', 'Gruppen „Mit Tablet“ und „Ohne Tablet“');
  ok(w.every(x=>x.kurz && /€/.test(x.preis) && /^ca\. \d+( bis \d+)? Min\. vorbereiten$/.test(x.zeit)), 'Jede Karte: Name, ein Satz, Kosten, Zeit fürs Vorbereiten ('+w.map(x=>x.name+' '+x.preis+', '+x.zeit).join('; ')+')');
  const s=w.find(x=>x.id==='selbst'), k=w.find(x=>x.id==='kauf');
  ok(s.preis==='0 €' && s.min[0]>k.min[0], '„Alles selbst machen“ kostet 0 € und braucht mehr Zeit als „Alles kaufen“ ('+s.zeit+' statt '+k.zeit+')');
  for(const kinder of [4, 8, 20]){
    const z=Party.wegZahlen(party(null,{kinder}), T), wk=Party.materialWege(party(null,{kinder}), T);
    ok(wk.every(x=>z[x.id] && z[x.id].euro===Math.round(x.summe) && JSON.stringify(z[x.id].min)===JSON.stringify(x.min)), kinder+' Kinder: Karten und Party.wegZahlen nennen dieselben Kosten und Minuten (F6)');
  }
  const z4=Party.wegZahlen(party(null,{kinder:4}), T).selbst.min[0], z20=Party.wegZahlen(party(null,{kinder:20}), T).selbst.min[0];
  ok(z20>z4, 'Mehr Kinder, mehr Zeit beim Selbermachen ('+z4+' Min. für 4, '+z20+' Min. für 20 Kinder)');
  ok(Party.material(party('selbst'), T)==='selbst' && Party.materialName('selbst')==='Alles selbst machen', 'Die Wahl „selbst“ gilt und heißt „Alles selbst machen“');
  const ohne=tourVon('einhorn'); delete ohne.material.selbst;
  ok(!Party.materialWege(party(), ohne).some(x=>x.id==='selbst') && Party.material(party('selbst'), ohne)==='kauf', 'Thema ohne Daten zum Selbermachen: keine Karte, eine alte Wahl „selbst“ spielt wie „Alles kaufen“');
}

// ---------- 1b. Zeiten (UNICORN-375): „Auf Papier“ mit Drucken und Ausschneiden, nie „70 bis 70“, „Gemischt“ zählt geteilte Dinge einmal ----------
for(const id of ['einhorn','piraten','dino','ritter']){
  const t=geladen(id), pap=JSON.parse(fs.readFileSync(path.join(R,'app/themen/'+id+'/papier.json'),'utf8')).erwachsene.minuten, p=party(null,{thema:id});
  ok(t.material.papier && t.material.papier.min.join()===[+pap.farbe,+pap.sw].join(), id+': Minuten für „Auf Papier“ in tour.json wie auf dem Blatt für Erwachsene ('+t.material.papier.min.join(' / ')+')');
  const w=Party.materialWege(p, t).find(x=>x.id==='papier');
  ok(w && w.min[0]===20+(+pap.farbe) && w.min[1]===20+(+pap.sw), id+': Karte „Auf Papier“ '+(w&&w.zeit)+' (Einladung 5, Generalprobe 15, dazu Drucken und Ausschneiden)');
  const doppelt=[]; for(const m of ['digital','selbst','gemischt','kauf','papier']) Party.aufgaben(party(m,{thema:id}), geladen(id), null).forEach(a=>{ const z=/(\d+) bis (\d+)/.exec(a.dauer||''); if(z && z[1]===z[2]) doppelt.push(m+' '+a.id+': '+a.dauer); });
  ok(!doppelt.length, id+': keine Spanne mit zweimal derselben Zahl'+(doppelt.length?' – '+doppelt.join(', '):''));
}
{
  const t=geladen('dino'), wert=(je)=>Party.materialStationen(party('gemischt',{thema:'dino', materialJe:je}), t).filter(s=>s.selbst).map(s=>s.wahlen[1].wert);
  const alle={}; for(let i=0;i<7;i++) alle[i]='selbst';
  const min=Party.materialStationen(party('gemischt',{thema:'dino', materialJe:alle}), t).map(s=>s.selbstMin), farn=Party.selbstDinge(party(null,{thema:'dino'}), t).find(d=>d.vorlage==='farn').minuten;
  ok(!wert({}).slice(1).some(x=>x===farn+' Min.'), 'Dino „Gemischt“: Farnblätter kosten nicht an jeder Station wieder '+farn+' Min. ('+wert({}).join(' | ')+')');
  ok(min.reduce((a,b)=>a+b,0)===Party.selbstDinge(party(null,{thema:'dino'}), t).reduce((a,d)=>a+d.minuten,0), 'Dino, überall „Selbst machen“: Summe der Stationen = Summe der Dinge ('+min.join('+')+' Min.)');
}

// ---------- 2. Steckbrief liest dieselbe Stelle (F6) ----------
{
  const sb=Steckbrief.schatzsuche(Party, tourVon('einhorn'), eintrag('einhorn'));
  const z=Party.wegZahlen({thema:'einhorn', ort:'draussen', kinder:Steckbrief.KINDER, datum:'2027-06-12'}, tourVon('einhorn'));
  ok(JSON.stringify(sb.aufwand.vorbereitenMin.selbst.draussen)===JSON.stringify(z.selbst.min) && sb.aufwand.vorbereiten[1]>=z.selbst.min[1], 'Steckbrief: Vorbereiten je Weg aus Party.wegZahlen, die Spanne reicht bis „Alles selbst machen“ ('+sb.zeilen.aufwand+')');
  ok(sb.kosten.spanne[0]===0, 'Steckbrief: Material ab 0 €');
}

// ---------- 3. „Alles selbst machen“: kein Kauf-Artikel in den Listen (F4) ----------
for(const ort of ['draussen','drinnen']) for(const mehr of [{}, {ausdrucke:false}, {vorausgeher:false}]){
  const p=party('selbst', Object.assign({ort}, mehr)), t=geladen('einhorn'), wo=ort+(mehr.ausdrucke===false?', mit Extra':'')+(mehr.vorausgeher===false?', ohne Vorausgeher':'');
  const ek=Party.einkauf(p, t), haus=Party.vonZuHause(p, t), bast=Party.basteln(p, t), pack=Party.packStand(p, t).liste.gruppen;
  ok(ek.length===0, wo+': Material ohne Artikel zum Kaufen');
  ok(haus.length>=5 && bast.length>=4 && bast.every(x=>x.noetig && x.min>0 && x.wie), wo+': '+haus.length+' Dinge von zu Hause, '+bast.length+' Dinge zum Drucken und Basteln, jedes mit Minuten und einem Satz, wie es geht');
  const texte=[].concat(haus.map(x=>x.x+' '+x.wofuer), bast.map(x=>x.x+' '+x.wie), pack.flatMap(g=>g.items.map(i=>i.x)),
    (t.vorbereitung.gemeinsam||[]).concat(...Object.values(t.vorbereitung.variante||{})).flatMap(g=>g.items),
    (t.gaben||[]).map(x=>x.was+' '+x.wie),
    Party.aufgaben(p, t, null).filter(a=>a.id!=='einladen').flatMap(a=>[a.titel, a.kurz, a.text].concat(a.teile.map(x=>x.titel+' '+(x.text||'')))));
  const tr=treffer(texte);
  ok(!tr.length, wo+': Material, Basteln, Packliste, Aufbau-Liste, Gaben und Fahrplan nennen keinen Kauf-Artikel'+(tr.length?' – '+tr.join(' | '):''));
  const pl=Party.aufgaben(p, t, null), be=pl.find(a=>a.id==='bestellen'), ba=pl.find(a=>a.id==='basteln');
  ok(be && /nichts/.test(be.text) && ba && ba.link===S.druck && ba.knopf==='Vorlagen drucken', wo+': Fahrplan: „Material besorgen“ sagt „nichts kaufen“, „Basteln und drucken“ führt zu den Vorlagen');
}

// Jedes andere Thema mit Daten zum Selbermachen (Piraten, Dino, Ritter …): Karte da, Listen ohne seine Kauf-Artikel
const themen=fs.readdirSync(path.join(R,'app/themen')).filter(d=>d!=='einhorn' && fs.existsSync(path.join(R,'app/themen',d,'tour.json')) && ((tourVon(d).material||{}).selbst||{}).dinge);
for(const id of themen){
  const t=geladen(id), sp=((t.material.selbst.woerter||{}).kaufArtikel||[]).map(w=>new RegExp('(^|[^A-Za-zÄÖÜäöüß])'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'), 'i'));
  ok(Party.materialWege(party(null,{thema:id}), t).map(x=>x.id).slice(0,4).join(',')==='digital,selbst,gemischt,kauf', id+': Karte „Alles selbst machen“ an zweiter Stelle');
  for(const ort of ['draussen','drinnen']){
    const p=party('selbst',{thema:id, ort}), tx=[].concat(Party.einkauf(p, t).map(x=>x.name), Party.vonZuHause(p, t).map(x=>x.x+' '+x.wofuer), Party.basteln(p, t).map(x=>x.x+' '+x.wie),
      Party.packStand(p, t).liste.gruppen.flatMap(g=>g.items.map(i=>i.x)), (t.vorbereitung.gemeinsam||[]).concat(...Object.values(t.vorbereitung.variante||{})).flatMap(g=>g.items), (t.gaben||[]).map(x=>x.was+' '+x.wie));
    const tr=tx.filter(x=>sp.some(r=>r.test(x)));
    ok(sp.length>0 && Party.einkauf(p, t).length===0 && !tr.length, id+' '+ort+': „Alles selbst machen“ ohne Artikel zum Kaufen, Listen ohne Kauf-Artikel'+(tr.length?' – '+tr.join(' | '):''));
  }
}

// ---------- 4. Im Spiel dieselbe Fassung wie „Alles kaufen“ (F2) ----------
{
  const t=geladen('einhorn'), ps=party('selbst'), pk=party('kauf');
  ok(Party.spielMaterial(ps, t)==='kauf', 'Spiel: „Alles selbst machen“ spielt die Fassung „kauf“');
  const gleich=t.stationen.every((_, i)=>JSON.stringify(Party.fassung(ps, t, i, 'a'))===JSON.stringify(Party.fassung(pk, t, i, 'a')) && Party.materialStation(ps, t, i)==='kauf');
  ok(gleich, 'Spiel: jede Station hat dieselben Texte und Aufgaben wie bei „Alles kaufen“');
  const a=tourVon('einhorn'), b=tourVon('einhorn');
  ok(JSON.stringify(Party.materialFest(ps, a))===JSON.stringify(Party.materialFest(pk, b)) && JSON.stringify(a.spiel)===JSON.stringify(b.spiel), 'Spiel: feste Texte zum Schluss wie bei „Alles kaufen“');
  ok(Party.aufbau(ps, t).text===Party.aufbau(pk, t).text, 'Aufbau am Partytag wie bei „Alles kaufen“ ('+Party.aufbau(ps, t).text+')');
}

// ---------- 5. „Gemischt“: drei Möglichkeiten je Station mit einem Ding ----------
{
  const t=geladen('einhorn'), p=party('gemischt'); p.materialJe=Party.materialJeVoll(p, t);
  const st=Party.materialStationen(p, t), mit=st.filter(s=>s.waehlbar);
  ok(mit.length>=5 && mit.every(s=>s.wahlen.map(o=>o.id).join(',')==='kauf,selbst,digital' && s.wahlen.every(o=>o.wert)), 'Jede Station mit einem Ding ('+mit.length+'): „Kaufen“, „Selbst machen“, „Digital“, jede mit Preis oder Minuten');
  ok(mit.every(s=>/€|schon dabei/.test(s.wahlen[0].wert) && /Min\.|von zu Hause|schon dabei/.test(s.wahlen[1].wert) && s.wahlen[2].wert==='0 €'), 'Kaufen mit Preis, Selbst machen mit Minuten, Digital 0 € ('+mit.map(s=>s.s+': '+s.wahlen.map(o=>o.wert).join('/')).join(', ')+')');
  p.materialJe[0]='selbst';
  ok(Party.materialJeVoll(p, t)[0]==='selbst' && Party.stationWeg(p, t, 0)==='selbst' && Party.materialStation(p, t, 0)==='kauf', 'Station 1 auf „Selbst machen“: gespeichert, spielt wie „Kaufen“');
  const ek=Party.einkauf(p, t).map(x=>x.id), bast=Party.basteln(p, t).map(x=>x.selbst), w=Party.materialWege(p, t).find(x=>x.id==='gemischt');
  ok(!ek.includes('u0') && !ek.includes('u1') && ek.includes('u8') && bast.includes('s1'), 'Station 1 selbst: Haarreif und Tattoos fallen aus dem Material, die Hörner kommen zum Basteln');
  const st1=Party.packStand(p, t).liste.gruppen.find(g=>g.s===1), st7=Party.packStand(p, t).liste.gruppen.find(g=>g.s===7);
  ok(st1 && !treffer(st1.items.map(i=>i.x)).length && /Papier/.test(st1.items.map(i=>i.x).join(' ')) && st7 && /Graue Box/.test(st7.items.map(i=>i.x).join(' ')), 'Packliste: Station 1 nennt die Dinge zum Selbermachen, Station 7 (gekauft) bleibt bei der grauen Box');
  const vorher=Party.materialWege(party('gemischt',{materialJe:Party.materialJeVoll(party('gemischt'), t)}), t).find(x=>x.id==='gemischt');
  ok(w.summe<vorher.summe && w.min[0]>vorher.min[0], '„Gemischt“ mit Station 1 selbst: weniger Kosten, mehr Zeit ('+w.preis+', '+w.zeit+')');
  ok(Party.materialWechsel(party('kauf'), party('selbst'), t).some(x=>/kauft nichts/.test(x)), 'Wechsel zu „Alles selbst machen“ sagt, dass nichts gekauft wird');
}

// ---------- 6. Im Browser, Handy-Größe ----------
(async()=>{
  const br=await chromium.launch();
  const c=await br.newContext({viewport:{width:390,height:844}});
  await c.addInitScript(x=>{ if(!sessionStorage.getItem('gesetzt')){ localStorage.clear(); localStorage.setItem('sj.party.einhorn', JSON.stringify(x)); sessionStorage.setItem('gesetzt','1'); } }, party('gemischt'));
  await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
  const p=await c.newPage(); const fe=[]; p.on('pageerror', e=>fe.push(String(e)));
  const gesp=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sj.party.einhorn')));
  await p.goto(B+'party.html?thema=einhorn#so-spielt-ihr'); await p.waitForSelector('.mweg [data-material]', {timeout:8000}).catch(()=>{}); await p.waitForTimeout(300);
  const karten=await p.$$eval('.mweg [data-material]', l=>l.map(b=>({id:b.dataset.material, zeit:(b.querySelector('.zeit')||{}).textContent||'', h:b.getBoundingClientRect().height})));
  ok(karten.map(k=>k.id).join(',')==='digital,selbst,gemischt,kauf,papier' && karten.every(k=>/Min\. vorbereiten/.test(k.zeit) && k.h>=44), 'Party: fünf Karten mit Zeit, mindestens 44 px hoch');
  const st=await p.$$eval('.mweg-st li', l=>l.map(li=>[...li.querySelectorAll('button')].map(b=>({w:b.textContent, h:b.getBoundingClientRect().height, r:b.getBoundingClientRect().right}))));
  ok(st.filter(x=>x.length).every(x=>x.length===3 && x.every(b=>b.h>=44 && b.r<=390)), '„Gemischt“: drei Knöpfe je Station, mindestens 44 px, passen auf 390 px');
  await p.click('.mweg-st [data-mstation="0"][data-wahl="selbst"]'); await p.waitForTimeout(250);
  ok((await gesp()).materialJe[0]==='selbst' && await p.getAttribute('.mweg-st [data-mstation="0"][data-wahl="selbst"]','aria-pressed')==='true', 'Station 1 auf „Selbst machen“: gespeichert und markiert');
  await p.click('[data-material="selbst"]'); await p.waitForTimeout(300);
  ok((await gesp()).material==='selbst' && /kauft nichts/.test(await p.innerText('#material-wechsel')), '„Alles selbst machen“ gewählt: gespeichert, Hinweis sagt, dass nichts gekauft wird');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390), 'Handy 390 px: nichts ragt seitlich heraus');
  const seite=async h=>{ await p.goto(B+'party.html?thema=einhorn'+h); await p.waitForSelector('#seite .schritt-ansicht', {timeout:8000}).catch(()=>{}); await p.waitForTimeout(300); return p.innerText('#seite'); };
  let t=await seite('#s-bestellen');
  ok(/Ihr kauft nichts/.test(t) && /Von zu Hause/.test(t) && !/Warenkorb|amazon/i.test(t) && !treffer([t]).length, 'Material besorgen: nichts zu kaufen, Liste „Von zu Hause“, kein Kauf-Artikel'+(treffer(t.split('\n')).length?' – '+treffer(t.split('\n')).join(' | '):''));
  t=await seite('#s-basteln');
  ok(/Haarreifen aus Papier/.test(t) && /Vorlagen/.test(t) && !treffer([t]).length && await p.$('a[href*="teil=selbst"]'), 'Basteln und drucken: Dinge zum Selbermachen mit Link zu den Vorlagen, kein Kauf-Artikel');
  t=await seite('#s-partytag');
  ok(!treffer([t]).length && /Packliste|packen/i.test(t), 'Partytag mit Packliste, kein Kauf-Artikel');
  await p.goto(B+'vorausgeher.html?thema=einhorn'); await p.waitForTimeout(600);
  t=await p.innerText('body');
  ok(/Station 7|7 von 7|Stationen/.test(t) && !treffer(t.split('\n')).length, 'Aufbau-Liste (Vorausgeher): kein Kauf-Artikel'+(treffer(t.split('\n')).length?' – '+treffer(t.split('\n')).join(' | '):''));
  await p.goto(B+'spiel.html?thema=einhorn'); await p.waitForTimeout(1200);
  ok(await p.evaluate(async()=>{ const t=await (await fetch('themen/einhorn/tour.json')).json(); return Party.material(Party.lesen('einhorn'), t)==='selbst' && Party.spielMaterial(Party.lesen('einhorn'), t)==='kauf'; }), 'Spiel lädt mit „Alles selbst machen“ und spielt die Fassung „kauf“');
  await p.goto(B+'papier.html?thema=einhorn&teil=selbst'); await p.waitForTimeout(800);
  ok(/Selbermachen/.test(await p.innerText('body')), 'Vorlagen zum Selbermachen öffnen sich');
  // Planer: dieselben Karten mit Zeit
  const r=await c.newPage(); r.on('pageerror', e=>fe.push(String(e)));
  await r.evaluate(()=>{}).catch(()=>{});
  await r.goto(B+'planer.html?thema=einhorn'); await r.evaluate(()=>localStorage.removeItem('sj.party.einhorn')); await r.reload();
  await r.waitForSelector('#variante [data-spielart]', {timeout:8000}).catch(()=>{}); await r.click('#variante [data-spielart="draussen"]'); await r.waitForTimeout(300);
  const pk=await r.$$eval('#material [data-material]', l=>l.map(b=>b.dataset.material+':'+((b.querySelector('.zeit')||{}).textContent||'')));
  ok(pk.length===5 && pk[1].startsWith('selbst:') && pk.every(x=>/Min\. vorbereiten/.test(x)), 'Planer: dieselben fünf Karten mit Zeit');
  ok(!fe.length, 'Keine Skriptfehler'+(fe.length?' – '+fe.join(' | '):''));
  await br.close();
  console.log(fehler ? fehler+' FEHLER' : 'ALLES OK');
  process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
