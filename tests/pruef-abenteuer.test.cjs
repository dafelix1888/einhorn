// Prüf-Abenteuer (UNICORN-251, Teil 5 von UNICORN-16): Ein neues Thema läuft nur aus Inhalten.
// app/themen/probe/ hat 2 Stationen, Platzhalter-Bilder, keine Aufnahmen (Computerstimme), keine Erzähler, kein Extra.
// Geprüft: nicht im Katalog; Planer, Party, Startklar, Druck, Einladung, Danke, Generalprobe und Tour (draußen und drinnen) bis „zu Hause“ ohne Seitenfehler.
// Anleitung für neue Abenteuer: docs/neues-abenteuer.md.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');

// 1. Dateien: nur Inhalte, nicht öffentlich
const tour=JSON.parse(lies('app/themen/probe/tour.json'));
const katalog=JSON.parse(lies('app/themen/index.json'));
ok(!katalog.themen.some(t=>t.id==='probe'), 'Prüf-Abenteuer steht nicht im Katalog');
ok(tour.id==='probe' && tour.stationen.length===2 && tour.stationenAnzahl===2, 'tour.json: 2 Stationen');
ok(!tour.stimmen.pakete && !tour.stimmen.datei, 'Keine Aufnahmen: Computerstimme');
ok(!tour.extra && !tour.erzaehler.reihe.length, 'Kein Extra, keine Erzähler');
ok(!/einhorn|funkel/i.test(lies('app/themen/probe/bilder.js')), 'bilder.js kennt kein Einhorn');
ok(fs.existsSync(path.join(R,'docs/neues-abenteuer.md')), 'Anleitung docs/neues-abenteuer.md da');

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
  const PUNKTE=[{lat:53.5,lng:9.9,name:'Haustür'},{lat:53.5006,lng:9.9,name:'Bank'}];
  const PLAN={format:1,thema:'probe',variante:'a',kinder:4,adresse:'Teststraße 1',strecke:300,stand:'2026-12-01T10:00:00Z',stationen:PUNKTE};

  // 2. Planer: Titel und Stationen aus dem Thema
  let p=await neu();
  await p.goto(B+'planer.html?thema=probe'); await p.evaluate(()=>localStorage.clear()); await p.reload();
  await p.waitForSelector('.wegweiser'); await p.waitForTimeout(800);
  const pt=await p.evaluate(()=>document.body.innerText);
  ok(/Prüf-Abenteuer/.test(pt) && !/Funkel|Einhorn/.test(pt), 'Planer zeigt das Prüf-Abenteuer, nichts vom Einhorn');

  // 3. Party: Assistent ohne Erzähler-Schritt
  await p.evaluate(pl=>localStorage.setItem('sj.plan.probe', JSON.stringify(pl)), PLAN);
  await p.goto(B+'party.html?thema=probe'); await p.waitForSelector('#name');
  ok(await p.locator('#z-spielart').count()===1 && await p.locator('#z-erz').count()===0, 'Party anlegen ohne Zeile „Liest vor“ (kein Erzähler)');
  await p.fill('#name','Mia'); await p.fill('#alter','5'); await p.fill('#datum', new Date(Date.now()+12*864e5).toISOString().slice(0,10));
  for(let i=0;i<4 && await p.locator('#weiter').count();i++){ await p.click('#weiter'); await p.waitForTimeout(400); }
  await p.waitForSelector('.held', {timeout:8000}).catch(()=>{});
  const party=await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.party.probe')||'null'));
  ok(party && party.thema==='probe' && party.kind && party.kind.name==='Mia', 'Party gespeichert');
  const ut=await p.evaluate(()=>document.body.innerText);
  ok(!/Funkel|Einhorn|Kakapups/.test(ut), 'Party-Übersicht nennt nichts vom Einhorn');

  // 4. Startklar: nichts zu laden außer dem Spiel
  await p.goto(B+'bereit.html?thema=probe'); await p.waitForTimeout(1500);
  ok(!/lässt sich nicht laden/.test(await p.evaluate(()=>document.body.innerText)), 'Startklar lädt das Thema');

  // 4b. Druck, Einladung, Danke (UNICORN-256): Figur, Party-Wort und Urkunde aus dem Thema
  await p.goto(B+'druck.html?thema=probe'); await p.waitForSelector('.urkunde', {timeout:8000}).catch(()=>{});
  const dt=await p.evaluate(()=>document.getElementById('vorschau').innerText);
  ok(/Prüfi/.test(dt) && /Prüfung bestanden/.test(dt) && !/Funkel|Einhorn|Regenbogen/.test(dt), 'Druck: Einladung und Urkunde mit Prüfi, nichts vom Einhorn');
  const link=await p.evaluate(()=>Party.einladungsLink(Party.lesen('probe'), Party.plan('probe')));
  await p.goto(link); await p.waitForSelector('.von', {timeout:8000}).catch(()=>{});
  const et=await p.evaluate(()=>document.body.innerText+' '+document.querySelector('.spiegel img').alt+' '+document.getElementById('probe').getAttribute('aria-label'));
  ok(/Prüfi lädt ein/.test(et) && /Prüfis Gruß/.test(et) && !/Funkel|Einhorn/.test(et), 'Einladung: Prüfi lädt ein, nichts vom Einhorn');
  await p.goto(link.replace('/einladung.html?','/danke.html?')); await p.waitForSelector('#urkunde', {timeout:8000}).catch(()=>{});
  const dk=await p.evaluate(()=>document.body.innerText);
  ok(/Prüfi sagt Danke|und Prüfi sagen Danke/.test(dk) && /Prüfis Urkunde/.test(dk) && !/Funkel|Einhorn/.test(dk), 'Danke: Prüfi sagt Danke, nichts vom Einhorn');
  // Einhorn bleibt gleich
  await p.goto(link.replace(/e=[^&]+/, 'e='+await p.evaluate(()=>{ const d=Party.einladungsDaten(Party.lesen('probe'), Party.plan('probe')); d.t='einhorn'; return Party.code(d); })));
  await p.waitForSelector('.von', {timeout:8000}).catch(()=>{});
  const eh=await p.evaluate(()=>document.body.innerText);
  ok(/Funkel lädt ein/.test(eh) && /Eine Einhorn-Schatzsuche mit sprechendem Zauberspiegel/.test(eh) && /Funkels Regenbogen plant/.test(eh), 'Einladung Einhorn: Texte wie vorher');
  await p.context().close();

  // 5. Generalprobe und Tour: Knöpfe drücken bis „zu Hause“
  async function tour_(variante, probe){
    const q=await neu();
    await q.goto(B+'impressum.html');
    await q.evaluate(([pl,v])=>{ localStorage.clear(); pl.variante=v; localStorage.setItem('sj.plan.probe', JSON.stringify(pl)); }, [PLAN, variante]);
    await q.goto(B+'spiel.html?thema=probe'+(probe?'&probe=1':'')+(variante==='c'?'&ort=drinnen':'')); await q.waitForSelector('#btn-main'); await q.waitForTimeout(800);
    const s0=await q.evaluate(()=>({titel:document.title, fig:(document.querySelector('#funkel3d .figur-bild')||{}).src||'', kompass:document.getElementById('kompass').innerHTML.length, foto:__zs.fotoRahmenSVG(1000,1500)}));
    const stationen=new Set(), worte=new Set(); let phase='', zuHause=false;
    for(let g=0; g<40; g++){
      const s=await q.evaluate(()=>{ const s=__zs.state(); return {ph:s.phase, i:s.idx, st:s.step}; }); phase=s.ph;
      if(s.ph==='scene') stationen.add(s.i);
      (await q.evaluate(()=>{ const r=[]; document.querySelectorAll('body *').forEach(e=>{ if(e.closest('script,style')||!e.getClientRects().length) return; [...e.childNodes].forEach(n=>{ if(n.nodeType===3) r.push(n.textContent); }); ['aria-label','title','alt'].forEach(a=>{ if(e.getAttribute(a)) r.push(e.getAttribute(a)); }); }); return r.join(' ').match(/Funkel|Einhorn|Regenbogen/g)||[]; })).forEach(w=>worte.add(w));   // UNICORN-256
      if(s.ph==='heim' && s.st>=1){ zuHause=true; break; }
      await q.evaluate(()=>{ const t=document.getElementById('einf-tipp-zu'); if(t) t.click(); });
      const sichtbar=sel=>q.locator(sel).first().isVisible().catch(()=>false);
      if(await sichtbar('#btn-pop')){ await q.click('#btn-pop'); }
      else if(s.ph==='seek'){ await q.evaluate(()=>{ const b=document.getElementById('btn-hand')||document.getElementById('btn-test'); if(b) b.click(); }); }
      else if(await sichtbar('#btn-main')){ await q.click('#btn-main'); }
      else break;
      await q.waitForTimeout(350);
    }
    await q.context().close();
    return {s0, stationen:[...stationen].sort(), phase, zuHause, worte:[...worte]};
  }
  for(const [v,probe,name] of [['a',true,'Generalprobe draußen'],['a',false,'Tour draußen'],['c',false,'Tour drinnen']]){
    const r=await tour_(v, probe);
    ok(r.s0.titel==='Prüf-Spiegel' && /pruefi\.svg$/.test(r.s0.fig), name+': Spiegel mit Namen und Figur des Themas');
    ok(r.s0.kompass>0, name+': Kompass zeigt die Figur des Themas');
    ok(r.stationen.join(',')==='0,1', name+': beide Stationen gespielt ('+r.stationen.join(',')+')');
    ok(r.zuHause, name+': bis „zu Hause“ (zuletzt '+r.phase+')');
    ok(!r.worte.length, name+': kein „Funkel“, „Einhorn“ oder „Regenbogen“ auf dem Bildschirm'+(r.worte.length?' ('+r.worte.join(', ')+')':''));
    ok(!/<path /.test(r.s0.foto) && /pruefi\.svg/.test(r.s0.foto), name+': Foto-Rahmen ohne Regenbogen, mit der Figur des Themas');
  }

  ok(!pf.length, 'Keine Seitenfehler und keine fehlenden Dateien'+(pf.length?': '+[...new Set(pf)].join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
