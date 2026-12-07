// Drachen-Schatzsuche „Der Drache ohne Feuer“, Teil 1 (UNICORN-279): Tour mit 7 Stationen nur aus Inhalten.
// app/themen/ritter/: Texte aus docs/ritter/drehbuch-skizze.md (Fassung 2), Platzhalter-Bilder, Computerstimme, noch nicht öffentlich.
// Geprüft: nicht freigeschaltet; feste Sätze von Dodo; Vorgaben von Strategist (Burg-Katze, kein Kitzeln, Kochtopf als Kessel,
// nur „Tablet“); je Station „echt“ (Grundfassung, Block „kauf“) und „digital“; das Gerät heißt „Zauberbuch“; Planer, Party,
// Startklar, Generalprobe und Tour (draußen echt und digital, drinnen echt; drinnen digital nur am Text) bis „zu Hause“.
// Muster: tests/dino.test.cjs. In tests/abenteuer-regeln.test.cjs (ABENTEUER) kommt das Thema erst mit dem Freischalten.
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
const tour=JSON.parse(lies('app/themen/ritter/tour.json'));
const katalog=JSON.parse(lies('app/themen/index.json'));
const eintrag=katalog.themen.find(t=>t.id==='ritter');
ok(eintrag && eintrag.status==='bald' && !eintrag.tour, 'Ritter ist nicht freigeschaltet: Themenliste „bald“, ohne Tour-Link');
ok(eintrag.alter==='4 bis 8 Jahre' && tour.alter==='4 bis 8 Jahre', 'Alter 4 bis 8 in Tour und Themenliste (Strategist, UNICORN-271)');
ok(tour.id==='ritter' && tour.stationen.length===7 && tour.stationenAnzahl===7 && tour.speicher==='sj.ritter', 'tour.json: 7 Stationen, eigener Speicher');
ok(tour.stationen.map(s=>s.kind).join(',')==='plain,plain,plain,plain,plain,plain,finale', 'Teil 1: Station 7 finale, sonst plain (Merken kommt im Teil-Ticket)');
ok(tour.spiel.geraet==='Zauberbuch' && tour.spiel.geraetDer==='Das Zauberbuch' && /Zauberbuch/.test(tour.appName), 'Das Tablet heißt in der Geschichte „Zauberbuch“');
ok(!tour.stimmen.pakete && !tour.stimmen.datei && !tour.namenSaetze, 'Keine Aufnahmen: Computerstimme');
ok(tour.figuren.filter(f=>f.rolle==='Hauptfigur').length===1 && tour.figuren.every(f=>fs.existsSync(path.join(R,'app',f.bild))), 'Figuren: eine Hauptfigur, jedes Bild ist da');
const bilder=lies('app/themen/ritter/bilder.js');
const pics=[].concat(...tour.stationen.map(s=>s.steps?s.steps.map(x=>x.pic):[s.pic]));
ok(pics.length===11 && pics.every(p=>new RegExp('\\b'+p+':form\\(').test(bilder)), 'Jedes Stationsbild steht in bilder.js');
ok(['draussen','drinnen'].every(n=>fs.existsSync(path.join(R,'app/themen/ritter/spielart/'+n+'.svg'))), 'Bilder für „Wo spielt ihr?“ sind da');
ok(/^Hallo, tapfere Ritter! Ich bin’s, Dodo!/.test(tour.stationen[0].say), 'Begrüßung mit festem Satz');
const alles=JSON.stringify(tour);
ok((alles.match(/Achtung, Feuer! … Pfff\. Wieder nichts\./g)||[]).length>=2, 'Feuer-Satz „Achtung, Feuer! … Pfff. Wieder nichts.“ mehr als einmal');
ok(tour.stationen.filter(s=>/Flügel hoch, Schwanz gerade, weiter geht’s!/.test(s.seek||'')).length>=2, 'Satz zum Weitergehen „Flügel hoch, Schwanz gerade, weiter geht’s!“');
ok(/Wer zusammen lacht, dem wird warm\.$/.test(tour.texte.ende), 'Schlusssatz „Wer zusammen lacht, dem wird warm.“');
ok(/Krah\. Die letzte Seite fehlt\./.test(tour.stationen[6].steps[2].say) && /lachen\.$/.test(tour.stationen[6].steps[2].say), 'Wendung: Die letzte Seite fehlt, die siebte Zutat ist ein Lachen');
ok(!/Schnitzeljagd|\bJagd\b|(?<!Ritter-)\bRunde\b|Helfer|iPad|Funkel|Einhorn|Regenbogen|Kringel|Pirat|Fernrohr|Spiegel|Lupe|Knochenfeld|Einkaufsliste|Bastelliste/.test(alles), 'Keine alten Wörter, nichts aus anderen Themen („Ritter-Runde“ ist der Name der Kinder, Skizze)');
ok(!/Tablet oder Handy|\bHandy\b/.test(alles), 'Nur „Tablet“, nie „Tablet oder Handy“ (Strategist, UNICORN-271)');
ok(!/\b(der|die|den|ihn|sie) Zauberbuch\b|\b(meine|meinen|einen|eine) Zauberbuch\b/.test(alles), '„Zauberbuch“ ist sächlich: kein falscher Artikel im Text');
ok(/Burg-Katze/.test(tour.stationen[5].title) && !/Rumpel|Riese\b|schnarch/.test(alles) && /schnurren/.test(tour.stationen[5].seek), 'Station 6: die schlafende Burg-Katze schnurrt, kein Riese (Strategist)');
ok(!/kitzel/i.test(JSON.stringify([tour.stationen, tour.info, tour.material.digital])) && /Grimassen/.test(tour.stationen[6].steps[3].say) && /Quatsch-Tanz/.test(tour.stationen[6].steps[3].say) && /Tiergeräusche/.test(tour.stationen[6].steps[3].say), 'Finale: Grimassen, Quatsch-Tanz, Tiergeräusche, kein Kitzeln (Strategist)');
ok(!tour.utensilien.some(u=>/Kessel|Kochtopf|Kochlöffel/.test(u.name)) && tour.vorbereitung.noetig.some(x=>x.x==='Kochtopf als Kessel' && x.haus), 'Der Kessel ist der Kochtopf von zu Hause, kein Kauf-Artikel (Strategist)');
ok(!/\b(gruselig|Angst|böse|tot|stirbt|frisst)\b/i.test(alles), 'Ton: nichts Gruseliges');
const gesprochenAlle=tour.stationen.flatMap(s=>[s.seek, s.say, s.say2].concat((s.steps||[]).map(x=>x.say))).concat(Object.values(tour.texte)).filter(Boolean).join(' ');
ok(!/\d/.test(gesprochenAlle), 'Keine Ziffer in den gesprochenen Sätzen');

// 1b. Material in Teil 1: Dinge und Packen sind da, noch ohne Links und Preise; nichts zum Basteln oder Drucken
const vb=tour.vorbereitung, uIds=new Set(tour.utensilien.map(u=>u.id));
ok(tour.utensilien.length===5 && tour.utensilien.every(u=>u.id && u.name && u.menge && !u.asin && u.preis===undefined), 'Material: 5 Dinge mit Namen und Menge, noch ohne Links und Preise');
ok([...vb.noetig, ...vb.extras].every(x=>(x.u||[]).every(id=>uIds.has(id))) && vb.noetig.every(x=>x.notfalls), 'Nötig: jedes „u“ zeigt auf Material, jedes Ding hat eine Notlösung');
ok(vb.basteln.length===0 && !tour.druckvorlagen, 'Keine Bastel-Fassung: nichts zu basteln, keine Druckvorlagen');

// 1c. Zwei Fassungen je Station: „echt“ (Grundfassung, „kauf“) und „digital“, draußen und drinnen
{
  const m=tour.material||{}, w=m.woerter||{};
  const text=(mat, ort)=>tour.stationen.map((s,i)=>{ const e=Object.assign({}, Party.fassung({thema:'ritter', material:mat}, tour, i, ort)); ['digital','kauf','planer','ort','pic','arc','kind','material','ohne'].forEach(k=>delete e[k]); return JSON.stringify(e); }).join('\n');
  ok(m.an===true && m.digital && m.kauf && m.gemischt, 'Varianten: digital, kauf und gemischt beschrieben, Schalter an (Entwurf wie Piraten)');
  ok(tour.stationen.every(s=>s.digital && s.kauf), 'Varianten: jede Station hat „digital“ und „kauf“');
  const ding=new RegExp(w.utensil.join('|'), 'i'), basteln=new RegExp(w.basteln.join('|'), 'i'), nichtKauf=new RegExp(w.nichtKauf.join('|'), 'i');
  const liegt=/\b(liegt|steckt) Zutat|Zutat \d (liegt|steckt)|ist Zutat \d versteckt|kommt sie in den Kessel|sie kommt in den Kessel/;
  for(const ort of ['a','c']){
    const d=text('digital', ort), k=text('kauf', ort), g=text('', ort);
    const dm=d.match(ding)||d.match(basteln)||d.match(liegt), km=k.match(basteln)||k.match(nichtKauf);
    ok(!dm, 'digital ('+ort+'): kein Utensil, kein Basteln, keine Zutat zum Hinlegen'+(dm?' · gefunden: '+dm[0]:''));
    ok(!km, 'echt ('+ort+'): kein Basteln, nichts Gedrucktes'+(km?' · gefunden: '+km[0]:''));
    ok([1,2,3,4,5,6].every(n=>new RegExp('Zutat '+n+' (fliegt )?in den Kessel im Zauberbuch').test(d)), 'digital ('+ort+'): Zutat 1 bis 6 fliegen in den Kessel im Zauberbuch');
    ok([1,2,3,4,5,6].every(n=>new RegExp('Zutat '+n).test(k)) && liegt.test(k), 'echt ('+ort+'): an den Stationen 1 bis 6 gibt es eine Zutat für den Kessel');
    ok(k===g, 'echt ('+ort+'): „kauf“ ist die Grundfassung, es gibt keine dritte Fassung');
  }
  ok(text('digital','a')!==text('digital','c'), 'digital: drinnen eigene Aufgabe am Burggraben');
  const fest=JSON.stringify([m.digital.spiel, m.digital.texte, m.digital.haus, m.digital.info]);
  ok(!ding.test(fest) && !basteln.test(fest) && m.digital.utensilien.length===0 && m.digital.basteln.length===0, 'digital: Material leer, feste Texte und Stichpunkte ohne Utensil');
  ok(Object.keys(m.digital.info).every(k=>tour.info[k]), 'digital: Stichpunkte haben dieselben Schlüssel wie „info“');
  ok(m.kauf.utensilien.every(id=>uIds.has(id)) && m.kauf.basteln.length===0 && m.kauf.utensilien.every(id=>!tour.utensilien.find(u=>u.id===id).zuHause), 'echt: jeder Artikel ist bekannt, nichts davon „von zu Hause“, kein Basteln');
  ok(m.gemischt.stationen.map(g=>g.s).join(',')==='1,2,3,4,5,6,7' && m.gemischt.stationen.every(g=>g.kauf.every(id=>m.kauf.utensilien.includes(id))), 'gemischt: je Station die Artikel aus „kauf“');
  // Gesprochene Sätze sind in beiden Fassungen gleich (eine Aufnahme je Satz, Skizze „Für den Bau später“)
  const gesprochen=s=>JSON.stringify([s.seek, s.say, s.say2, (s.steps||[]).map(x=>x.say)]);
  ok(tour.stationen.every((s,i)=>gesprochen(Party.fassung({thema:'ritter', material:'digital'}, tour, i, 'a'))===gesprochen(s)), 'Dodo spricht in „echt“ und „digital“ dieselben Sätze');
}

// 1d. Wortliste in CLAUDE.md kennt das Zauberbuch
ok(/Tablet \(in der Geschichte: [^)]*Zauberbuch[,)]/.test(lies('CLAUDE.md')), 'Wortliste: Tablet, in der Geschichte auch Zauberbuch');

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
  const PLAN={format:1,thema:'ritter',variante:'a',kinder:6,adresse:'Teststraße 1',strecke:800,stand:'2026-12-07T10:00:00Z',stationen:PUNKTE};
  const FREMD=/Funkel|Einhorn|Regenbogen|Kringel|Pirat|Fernrohr|Spiegel|Lupe|Knochenfeld/;
  const FALSCH=/\b(der|die|den|Der|Die) Zauberbuch\b/;

  // 2. Planer
  let p=await neu();
  await p.goto(B+'planer.html?thema=ritter'); await p.evaluate(()=>localStorage.clear()); await p.reload();
  await p.waitForSelector('.wegweiser'); await p.waitForTimeout(800);
  const pt=await p.evaluate(()=>document.body.innerText);
  ok(/Dodo|Drache/.test(pt) && !FREMD.test(pt), 'Planer zeigt die Drachen-Schatzsuche, nichts aus anderen Themen');

  // 3. Party
  await p.evaluate(pl=>localStorage.setItem('sj.plan.ritter', JSON.stringify(pl)), PLAN);
  await p.goto(B+'party.html?thema=ritter'); await p.waitForSelector('#name');
  await p.fill('#name','Mia'); await p.fill('#alter','6'); await p.fill('#datum', new Date(Date.now()+12*864e5).toISOString().slice(0,10));
  for(let i=0;i<4 && await p.locator('#weiter').count();i++){ await p.click('#weiter'); await p.waitForTimeout(400); }
  await p.waitForSelector('.held', {timeout:8000}).catch(()=>{});
  const party=await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.party.ritter')||'null'));
  ok(party && party.thema==='ritter' && party.kind && party.kind.name==='Mia', 'Party gespeichert');
  const pat=await p.evaluate(()=>document.body.innerText);
  // Die Kopf-Karte der Party nimmt ihren Satz aus dem Thema (UNICORN-280).
  ok(!FREMD.test(pat) && !/\bB[oö]gen\b/.test(pat) && !FALSCH.test(pat) && pat.includes('Der Kessel ist noch leer!'), 'Party-Übersicht: eigener Satz zum Fortschritt, nichts aus anderen Themen, kein Regenbogen, „Zauberbuch“ mit richtigem Artikel');
  await p.goto(B+'party.html?thema=ritter#s-bestellen'); await p.waitForSelector('.held', {timeout:8000}).catch(()=>{}); await p.waitForTimeout(500);
  const mt=await p.evaluate(()=>document.body.innerText);
  ok(/Ritter-Sticker/.test(mt) && /Goldtaler/.test(mt), 'Party, Material besorgen: Ritter-Material');

  // 4. Startklar und Druck
  await p.goto(B+'bereit.html?thema=ritter'); await p.waitForTimeout(1500);
  const bt=await p.evaluate(()=>document.body.innerText);
  ok(!/lässt sich nicht laden/.test(bt) && !FREMD.test(bt) && !FALSCH.test(bt), 'Startklar lädt das Thema, „Zauberbuch“ mit richtigem Artikel');
  await p.goto(B+'druck.html?thema=ritter'); await p.waitForSelector('.urkunde', {timeout:8000}).catch(()=>{});
  const dt=await p.evaluate(()=>document.getElementById('vorschau').innerText);
  ok(/Dodo/.test(dt) && /Ritter-Runde/.test(dt) && !FREMD.test(dt), 'Druck: Einladung und Urkunde mit Dodo');
  await p.context().close();

  // 5. Generalprobe und Tour bis „zu Hause“, echt und digital
  async function tour_(variante, probe, material){
    const q=await neu();
    await q.goto(B+'impressum.html');
    await q.evaluate(([pl,v,mat])=>{ localStorage.clear(); pl.variante=v; localStorage.setItem('sj.plan.ritter', JSON.stringify(pl));
      if(mat) localStorage.setItem('sj.party.ritter', JSON.stringify({thema:'ritter', kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00', material:mat})); }, [PLAN, variante, material||'']);
    await q.goto(B+'spiel.html?thema=ritter'+(probe?'&probe=1':'')+(variante==='c'?'&ort=drinnen':'')); await q.waitForSelector('#btn-main'); await q.waitForTimeout(800);
    const s0=await q.evaluate(()=>({titel:document.title, fig:(document.querySelector('#funkel3d .figur-bild')||{}).src||'', knopf:document.getElementById('btn-main').textContent.trim(), text:document.body.innerText}));
    const stationen=new Set(), worte=new Set(), bilderLeer=[], texte=[]; let phase='', zuHause=false;
    for(let g=0; g<120; g++){
      const s=await q.evaluate(()=>{ const s=__zs.state(); return {ph:s.phase, i:s.idx, st:s.step}; }); phase=s.ph;
      if(s.ph==='scene'){ stationen.add(s.i); if(!(await q.evaluate(()=>!!document.querySelector('#mirror-pic svg, #mirror-pic img')))) bilderLeer.push(s.i+'.'+s.st); }
      const sicht=await q.evaluate(()=>{ const r=[]; document.querySelectorAll('body *').forEach(e=>{ if(e.closest('script,style')||!e.getClientRects().length) return; [...e.childNodes].forEach(n=>{ if(n.nodeType===3) r.push(n.textContent); }); ['aria-label','title','alt'].forEach(a=>{ if(e.getAttribute(a)) r.push(e.getAttribute(a)); }); }); return r.join(' \n '); });
      texte.push(sicht);
      (sicht.match(/Funkel|Einhorn|Regenbogen|Kringel|Pirat|Fernrohr|Spiegel|Lupe|\b(der|die|den) Zauberbuch\b/g)||[]).forEach(x=>worte.add(x));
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
    ok(r.s0.titel==='Dodos Zauberbuch' && /dodo\.svg$/.test(r.s0.fig), name+': Zauberbuch mit Namen und Figur von Dodo');
    ok(r.s0.knopf==='Zauberbuch aufwecken' && r.s0.text.includes('Das Zauberbuch schläft'), name+': „Zauberbuch aufwecken“ und „Das Zauberbuch schläft“ ('+r.s0.knopf+')');
    ok(r.stationen.join(',')==='0,1,2,3,4,5,6', name+': alle 7 Stationen gespielt ('+r.stationen.join(',')+')');
    ok(r.zuHause, name+': bis „zu Hause“ (zuletzt '+r.phase+')');
    ok(!r.bilderLeer.length, name+': jede Station zeigt ein Bild'+(r.bilderLeer.length?' (fehlt: '+r.bilderLeer.join(', ')+')':''));
    ok(!r.worte.length, name+': nichts aus anderen Themen, kein falscher Artikel vor „Zauberbuch“'+(r.worte.length?' ('+r.worte.join(', ')+')':''));
    if(mat==='digital'){
      ok(/fliegt Zutat 2 in den Kessel im Zauberbuch/.test(r.text) && !/Kreide|Kochlöffel|Sticker|Handtuch|Goldtaler/.test(r.text.replace(/Draußen[^\n]*|Drinnen[^\n]*/g,'')), name+': Aufgaben ohne Utensil, die Zutaten fliegen in den Kessel im Zauberbuch');
      ok(/Blasen aus Luft/.test(r.text) && /halten die Hände davor/.test(r.text), name+': am Ende Blasen aus Luft und Dodos Feuer im Zauberbuch');
    } else {
      ok(/\bliegt Zutat 2/.test(r.text) && (v==='c' ? /blaue Handtuch/.test(r.text) : /Kreide-Strichen/.test(r.text)) && /mit dem Kochlöffel/.test(r.text), name+': Aufgaben mit den echten Dingen');
    }
  }

  // 6. Texte für Erwachsene im Spiel („Einrichten“) nennen das Zauberbuch
  {
    const q=await neu();
    await q.goto(B+'spiel.html?thema=ritter'); await q.waitForFunction(()=>window.__BILDER, null, {timeout:8000}); await q.waitForTimeout(400);
    const t=await q.evaluate(()=>({kamera:document.querySelector('label[for=kamera-an]').textContent, nom:[...document.querySelectorAll('[data-t=geraetNom]')].map(e=>e.textContent)}));
    ok(t.nom.length>=4 && t.nom.every(x=>x==='das Zauberbuch'), 'Einrichten: überall „das Zauberbuch“ ('+[...new Set(t.nom)].join(', ')+')');
    ok(t.kamera.includes('das Zauberbuch zeigt nur'), 'Einrichten: Kamera-Zauber nennt das Zauberbuch');
    await q.context().close();
  }

  ok(!pf.length, 'Keine Seitenfehler und keine fehlenden Dateien'+(pf.length?': '+[...new Set(pf)].join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
