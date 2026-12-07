// Dino-Schatzsuche „Das verlorene Dino-Ei“, Teil 1 (UNICORN-278): Tour mit 7 Stationen nur aus Inhalten.
// app/themen/dino/: Texte aus docs/dino/drehbuch-skizze.md, Platzhalter-Bilder, Computerstimme, noch nicht öffentlich.
// Geprüft: nicht freigeschaltet; feste Sätze der Professorin; je Station „echt“ (Grundfassung, Block „kauf“) und „digital“;
// das Gerät heißt „Lupe“ (weiblich: Artikel und Fürwort stimmen); Planer, Party, Startklar, Generalprobe und Tour
// (draußen echt und digital, drinnen echt; drinnen digital nur am Text, sonst läuft der Test zu lang) bis „zu Hause“ ohne Seitenfehler und ohne Wörter aus anderen Themen.
// Muster: tests/piraten.test.cjs. In tests/abenteuer-regeln.test.cjs (ABENTEUER) kommt Dino erst mit dem Freischalten.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');
const box={localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console};
require('vm').runInNewContext(lies('app/party.js'), box);   // party.js ohne Browser laden
const Party=box.Party;

// 1. Inhalte
const tour=JSON.parse(lies('app/themen/dino/tour.json'));
const katalog=JSON.parse(lies('app/themen/index.json'));
const eintrag=katalog.themen.find(t=>t.id==='dino');
ok(eintrag && eintrag.status==='bald' && !eintrag.tour, 'Dino ist nicht freigeschaltet: Themenliste „bald“, ohne Tour-Link');
ok(eintrag.alter==='4 bis 8 Jahre' && tour.alter==='4 bis 8 Jahre', 'Alter 4 bis 8 in Tour und Themenliste (Strategist, UNICORN-271)');
ok(!/bevor es schlüpft/.test(eintrag.kurz) && /schlüpft/.test(eintrag.kurz), 'Themenliste: Das Schlüpfen ist das gute Ende');
ok(tour.id==='dino' && tour.stationen.length===7 && tour.stationenAnzahl===7 && tour.speicher==='sj.dino', 'tour.json: 7 Stationen, eigener Speicher');
ok(tour.stationen.map(s=>s.kind).join(',')==='plain,plain,plain,plain,plain,plain,finale', 'Teil 1: Station 7 finale, sonst plain (Merken und Wahl kommen im Teil-Ticket)');
ok(tour.spiel.geraet==='Lupe' && tour.spiel.geraetDer==='Die Lupe' && /Lupe/.test(tour.appName), 'Das Tablet heißt in der Geschichte „Lupe“');
ok(!tour.stimmen.pakete && !tour.stimmen.datei && !tour.namenSaetze, 'Keine Aufnahmen: Computerstimme');
ok(tour.figuren.filter(f=>f.rolle==='Hauptfigur').length===1 && tour.figuren.every(f=>fs.existsSync(path.join(R,'app',f.bild))), 'Figuren: eine Hauptfigur, jedes Bild ist da');
const bilder=lies('app/themen/dino/bilder.js');
const pics=[].concat(...tour.stationen.map(s=>s.steps?s.steps.map(x=>x.pic):[s.pic]));
ok(pics.length===9 && pics.every(p=>new RegExp('\\b'+p+':form\\(').test(bilder)), 'Jedes Stationsbild steht in bilder.js');
ok(['draussen','drinnen'].every(n=>fs.existsSync(path.join(R,'app/themen/dino/spielart/'+n+'.svg'))), 'Bilder für „Wo spielt ihr?“ sind da');
ok(/^Hallo, Forscher-Team! Hier ist Professorin Knochenfeld!/.test(tour.stationen[0].say), 'Begrüßung mit festem Satz');
ok(/Donnerknochen, seht euch das an/.test(tour.stationen[0].say), 'Staun-Satz „Donnerknochen, seht euch das an“');
ok(tour.stationen.filter(s=>/Hut auf, Lupe hoch, weiter geht’s!/.test(s.seek||'')).length>=2, 'Satz zum Weitergehen „Hut auf, Lupe hoch, weiter geht’s!“');
ok(/Zusammen ist es am wärmsten\.$/.test(tour.texte.ende), 'Schlusssatz „Zusammen ist es am wärmsten.“');
ok(/Pieps! Ist das warm hier!/.test(tour.stationen[6].steps[2].say), 'Pieps sagt seinen einen Satz');
const alles=JSON.stringify(tour);
ok(!/Schnitzeljagd|\bJagd\b|\bRunde\b|Helfer|iPad|Funkel|Einhorn|Regenbogen|Kringel|Pirat|Fernrohr|Spiegel|Einkaufsliste|Bastelliste/.test(alles), 'Keine alten Wörter, nichts aus anderen Themen');
ok(!/Tablet oder Handy|\bHandy\b/.test(alles), 'Nur „Tablet“, nie „Tablet oder Handy“ (Strategist, UNICORN-271)');
ok(!/\b(dem|den|das|ein|einem|einen|mein|meinem|meinen|ihn|ihm) Lupe\b/.test(alles) && !/Lupe[^.!?]{0,40}\b(er|ihn|ihm) (zeigt|führt|schläft)/.test(alles), '„Lupe“ ist weiblich: kein falscher Artikel im Text');
ok(!/\b(gruselig|Angst|böse|tot|stirbt|frisst)\b/i.test(alles), 'Ton: nichts Gruseliges');

// 1b. Material in Teil 1: Dinge und Packen sind da, noch ohne Links und Preise; nichts zum Basteln oder Drucken
const vb=tour.vorbereitung, uIds=new Set(tour.utensilien.map(u=>u.id));
ok(tour.utensilien.length===5 && tour.utensilien.every(u=>u.id && u.name && u.menge && !u.asin && u.preis===undefined), 'Material: 5 Dinge mit Namen und Menge, noch ohne Links und Preise');
ok([...vb.noetig, ...vb.extras].every(x=>(x.u||[]).every(id=>uIds.has(id))) && vb.noetig.every(x=>x.notfalls), 'Nötig: jedes „u“ zeigt auf Material, jedes Ding hat eine Notlösung');
ok(vb.basteln.length===0 && !tour.druckvorlagen, 'Keine Bastel-Fassung: nichts zu basteln, keine Druckvorlagen');

// 1c. Zwei Fassungen je Station: „echt“ (Grundfassung, „kauf“) und „digital“, draußen und drinnen
{
  const m=tour.material||{}, w=m.woerter||{};
  const text=(mat, ort)=>tour.stationen.map((s,i)=>{ const e=Object.assign({}, Party.fassung({thema:'dino', material:mat}, tour, i, ort)); ['digital','kauf','planer','ort','pic','arc','kind','material','ohne'].forEach(k=>delete e[k]); return JSON.stringify(e); }).join('\n');
  ok(m.an===true && m.digital && m.kauf && m.gemischt, 'Varianten: digital, kauf und gemischt beschrieben, Schalter an (Entwurf wie Piraten)');
  ok(tour.stationen.every(s=>s.digital && s.kauf), 'Varianten: jede Station hat „digital“ und „kauf“');
  const ding=new RegExp(w.utensil.join('|'), 'i'), basteln=new RegExp(w.basteln.join('|'), 'i'), nichtKauf=new RegExp(w.nichtKauf.join('|'), 'i');
  const liegt=/(liegt|steckt) Farnblatt|Farnblatt \d (liegt|steckt)/;
  for(const ort of ['a','c']){
    const d=text('digital', ort), k=text('kauf', ort), g=text('', ort);
    const dm=d.match(ding)||d.match(basteln)||d.match(liegt), km=k.match(basteln)||k.match(nichtKauf);
    ok(!dm, 'digital ('+ort+'): kein Utensil, kein Basteln, kein Farnblatt zum Hinlegen'+(dm?' · gefunden: '+dm[0]:''));
    ok(!km, 'echt ('+ort+'): kein Basteln, nichts Gedrucktes'+(km?' · gefunden: '+km[0]:''));
    ok([1,2,3,4,5,6].every(n=>new RegExp('Farnblatt '+n+' kommt in die Lupe|Farnblatt '+n+' in die Lupe').test(d)), 'digital ('+ort+'): Farnblatt 1 bis 6 kommen in die Lupe');
    ok([1,2,3,4,5,6].every(n=>new RegExp('Farnblatt '+n).test(k)) && liegt.test(k), 'echt ('+ort+'): an den Stationen 1 bis 6 liegt ein Farnblatt');
    ok(k===g, 'echt ('+ort+'): „kauf“ ist die Grundfassung, es gibt keine dritte Fassung');
  }
  ok(text('digital','a')!==text('digital','c'), 'digital: drinnen eigene Aufgabe an der Lava');
  const fest=JSON.stringify([m.digital.spiel, m.digital.texte, m.digital.haus, m.digital.info]);
  ok(!ding.test(fest) && !basteln.test(fest) && m.digital.utensilien.length===0 && m.digital.basteln.length===0, 'digital: Material leer, feste Texte und Stichpunkte ohne Utensil');
  ok(Object.keys(m.digital.info).every(k=>tour.info[k]), 'digital: Stichpunkte haben dieselben Schlüssel wie „info“');
  ok(m.kauf.utensilien.every(id=>uIds.has(id)) && m.kauf.basteln.length===0 && m.kauf.utensilien.every(id=>!tour.utensilien.find(u=>u.id===id).zuHause), 'echt: jeder Artikel ist bekannt, nichts davon „von zu Hause“, kein Basteln');
  ok(m.gemischt.stationen.map(g=>g.s).join(',')==='1,2,3,4,5,6,7' && m.gemischt.stationen.every(g=>g.kauf.every(id=>m.kauf.utensilien.includes(id))), 'gemischt: je Station die Artikel aus „kauf“');
  // Gesprochene Sätze sind in beiden Fassungen gleich (eine Aufnahme je Satz, Skizze „Für den Bau später“)
  const gesprochen=s=>JSON.stringify([s.seek, s.say, s.say2, (s.steps||[]).map(x=>x.say)]);
  ok(tour.stationen.every((s,i)=>gesprochen(Party.fassung({thema:'dino', material:'digital'}, tour, i, 'a'))===gesprochen(s)), 'Die Professorin spricht in „echt“ und „digital“ dieselben Sätze');
}

// 1d. Wortliste in CLAUDE.md kennt die Lupe
ok(/Tablet \(in der Geschichte: Spiegel, Fernrohr, Lupe[,)]/.test(lies('CLAUDE.md')), 'Wortliste: Tablet, in der Geschichte Spiegel, Fernrohr, Lupe');

(async()=>{
  const b=await chromium.launch(), pf=[];
  async function neu(opt){
    const c=await b.newContext(Object.assign({viewport:{width:393,height:852}}, opt||{}));
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(p.url().split('/').pop()+': '+e.message));
    p.on('response', r=>{ if(r.status()===404 && /\/app\//.test(r.url())) pf.push('404 '+r.url()); });
    return p;
  }
  const PUNKTE=[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}));
  const PLAN={format:1,thema:'dino',variante:'a',kinder:6,adresse:'Teststraße 1',strecke:800,stand:'2026-12-07T10:00:00Z',stationen:PUNKTE};
  const FREMD=/Funkel|Einhorn|Regenbogen|Kringel|Pirat|Fernrohr|Spiegel/;
  const FALSCH=/\b(dem|den|das|Der|der neue|ihn) Lupe\b|Lupe (schläft|wacht auf)[^.]*\b(er|ihn)\b/;

  // 2. Planer
  let p=await neu();
  await p.goto(B+'planer.html?thema=dino'); await p.evaluate(()=>localStorage.clear()); await p.reload();
  await p.waitForSelector('.wegweiser'); await p.waitForTimeout(800);
  const pt=await p.evaluate(()=>document.body.innerText);
  ok(/Knochenfeld|Dino-Ei/.test(pt) && !FREMD.test(pt), 'Planer zeigt die Dino-Schatzsuche, nichts aus anderen Themen');

  // 3. Party
  await p.evaluate(pl=>localStorage.setItem('sj.plan.dino', JSON.stringify(pl)), PLAN);
  await p.goto(B+'party.html?thema=dino'); await p.waitForSelector('#name');
  await p.fill('#name','Mia'); await p.fill('#alter','6'); await p.fill('#datum', new Date(Date.now()+12*864e5).toISOString().slice(0,10));
  for(let i=0;i<4 && await p.locator('#weiter').count();i++){ await p.click('#weiter'); await p.waitForTimeout(400); }
  await p.waitForSelector('.held', {timeout:8000}).catch(()=>{});
  const party=await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.party.dino')||'null'));
  ok(party && party.thema==='dino' && party.kind && party.kind.name==='Mia', 'Party gespeichert');
  const pat=await p.evaluate(()=>document.body.innerText);
  // Die Kopf-Karte der Party nimmt ihren Satz aus dem Thema (UNICORN-280).
  ok(!FREMD.test(pat) && !/\bB[oö]gen\b/.test(pat) && !FALSCH.test(pat) && pat.includes('Das Nest ist noch leer!'), 'Party-Übersicht: eigener Satz zum Fortschritt, nichts aus anderen Themen, kein Regenbogen, „Lupe“ mit richtigem Artikel');
  await p.goto(B+'party.html?thema=dino#s-bestellen'); await p.waitForSelector('.held', {timeout:8000}).catch(()=>{}); await p.waitForTimeout(500);
  const mt=await p.evaluate(()=>document.body.innerText);
  ok(/Forscher-Sticker/.test(mt) && /Dino-Ei/.test(mt), 'Party, Material besorgen: Dino-Material');

  // 4. Startklar und Druck
  await p.goto(B+'bereit.html?thema=dino'); await p.waitForTimeout(1500);
  const bt=await p.evaluate(()=>document.body.innerText);
  ok(!/lässt sich nicht laden/.test(bt) && !FREMD.test(bt) && !FALSCH.test(bt), 'Startklar lädt das Thema, „Lupe“ mit richtigem Artikel');
  await p.goto(B+'druck.html?thema=dino'); await p.waitForSelector('.urkunde', {timeout:8000}).catch(()=>{});
  const dt=await p.evaluate(()=>document.getElementById('vorschau').innerText);
  ok(/Knochenfeld/.test(dt) && /Forscher-Team/.test(dt) && !FREMD.test(dt), 'Druck: Einladung und Urkunde mit der Professorin');
  await p.context().close();

  // 5. Generalprobe und Tour bis „zu Hause“, echt und digital
  async function tour_(variante, probe, material){
    const q=await neu();
    await q.goto(B+'impressum.html');
    await q.evaluate(([pl,v,mat])=>{ localStorage.clear(); pl.variante=v; localStorage.setItem('sj.plan.dino', JSON.stringify(pl));
      if(mat) localStorage.setItem('sj.party.dino', JSON.stringify({thema:'dino', kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00', material:mat})); }, [PLAN, variante, material||'']);
    await q.goto(B+'spiel.html?thema=dino'+(probe?'&probe=1':'')+(variante==='c'?'&ort=drinnen':'')); await q.waitForSelector('#btn-main'); await q.waitForTimeout(800);
    const s0=await q.evaluate(()=>({titel:document.title, fig:(document.querySelector('#funkel3d .figur-bild')||{}).src||'', knopf:document.getElementById('btn-main').textContent.trim(), text:document.body.innerText}));
    const stationen=new Set(), worte=new Set(), bilderLeer=[], texte=[]; let phase='', zuHause=false;
    for(let g=0; g<120; g++){
      const s=await q.evaluate(()=>{ const s=__zs.state(); return {ph:s.phase, i:s.idx, st:s.step}; }); phase=s.ph;
      if(s.ph==='scene'){ stationen.add(s.i); if(!(await q.evaluate(()=>!!document.querySelector('#mirror-pic svg, #mirror-pic img')))) bilderLeer.push(s.i+'.'+s.st); }
      const sicht=await q.evaluate(()=>{ const r=[]; document.querySelectorAll('body *').forEach(e=>{ if(e.closest('script,style')||!e.getClientRects().length) return; [...e.childNodes].forEach(n=>{ if(n.nodeType===3) r.push(n.textContent); }); ['aria-label','title','alt'].forEach(a=>{ if(e.getAttribute(a)) r.push(e.getAttribute(a)); }); }); return r.join(' \n '); });
      texte.push(sicht);
      (sicht.match(/Funkel|Einhorn|Regenbogen|Kringel|Pirat|Fernrohr|Spiegel|\b(dem|den|das) Lupe\b/g)||[]).forEach(x=>worte.add(x));
      if(s.ph==='heim' && s.st>=1){ zuHause=true; break; }
      await q.evaluate(()=>{ const t=document.getElementById('einf-tipp-zu'); if(t) t.click(); });
      const sichtbar=sel=>q.locator(sel).first().isVisible().catch(()=>false);
      if(await sichtbar('#btn-pop')){ await q.click('#btn-pop'); }
      else if(s.ph==='seek'){ await q.evaluate(()=>{ const b=document.getElementById('btn-hand')||document.getElementById('btn-test'); if(b) b.click(); }); }
      else if(await sichtbar('#btn-main')){ await q.click('#btn-main'); }
      else break;
      await q.waitForTimeout(300);
    }
    await q.context().close();
    return {s0, stationen:[...stationen].sort(), phase, zuHause, worte:[...worte], bilderLeer, text:texte.join('\n')};
  }
  for(const [v,probe,mat,name] of [['a',true,'','Generalprobe draußen, echt'],['c',false,'','Tour drinnen, echt'],['a',false,'digital','Tour draußen, digital']]){
    const r=await tour_(v, probe, mat);
    ok(r.s0.titel==='Knochenfelds Lupe' && /knochenfeld\.svg$/.test(r.s0.fig), name+': Lupe mit Namen und Figur der Professorin');
    ok(r.s0.knopf==='Lupe aufwecken' && r.s0.text.includes('Die Lupe schläft'), name+': „Lupe aufwecken“ und „Die Lupe schläft“ ('+r.s0.knopf+')');
    ok(r.stationen.join(',')==='0,1,2,3,4,5,6', name+': alle 7 Stationen gespielt ('+r.stationen.join(',')+')');
    ok(r.zuHause, name+': bis „zu Hause“ (zuletzt '+r.phase+')');
    ok(!r.bilderLeer.length, name+': jede Station zeigt ein Bild'+(r.bilderLeer.length?' (fehlt: '+r.bilderLeer.join(', ')+')':''));
    ok(!r.worte.length, name+': nichts aus anderen Themen, kein falscher Artikel vor „Lupe“'+(r.worte.length?' ('+r.worte.join(', ')+')':''));
    if(mat==='digital'){
      ok(/kommt Farnblatt 2 in die Lupe/.test(r.text) && !/Kreide|Kissen|Sticker|Handt/.test(r.text.replace(/Draußen[^\n]*|Drinnen[^\n]*/g,'')), name+': Aufgaben ohne Utensil, die Farnblätter kommen in die Lupe');
      ok(/über die Lupe halten|halten sie über die Lupe/.test(r.text), name+': am Ende wärmen die Kinder das Ei in der Lupe');
    } else {
      ok(/liegt Farnblatt 2/.test(r.text) && (v==='c' ? /Kissen zu Kissen/.test(r.text) : /Spur zu Spur/.test(r.text)), name+': Aufgaben mit den echten Dingen');
    }
  }

  // 6. Das Gerät ist weiblich: Texte für Erwachsene im Spiel („Einrichten“) mit „die Lupe“
  {
    const q=await neu();
    await q.goto(B+'spiel.html?thema=dino'); await q.waitForFunction(()=>window.__BILDER, null, {timeout:8000}); await q.waitForTimeout(400);
    const t=await q.evaluate(()=>({alle:document.body.textContent, kamera:document.querySelector('label[for=kamera-an]').textContent, nom:[...document.querySelectorAll('[data-t=geraetNom]')].map(e=>e.textContent)}));
    ok(t.nom.length>=4 && t.nom.every(x=>x==='die Lupe'), 'Einrichten: überall „die Lupe“ ('+[...new Set(t.nom)].join(', ')+')');
    ok(t.kamera.includes('die Lupe zeigt nur'), 'Einrichten: Kamera-Zauber nennt die Lupe');
    await q.context().close();
  }

  ok(!pf.length, 'Keine Seitenfehler und keine fehlenden Dateien'+(pf.length?': '+[...new Set(pf)].join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
