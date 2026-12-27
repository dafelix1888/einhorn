// Stufe „Einfach“ und „Knifflig“ (UNICORN-420, HPM-20 Regel L2): zweiter Textblock je Station für die Lern-Schatzsuchen.
// Geprüft: Vorschlag aus „Wird“, Wahl bleibt nach dem Neuladen, Block „knifflig“ ersetzt Satz, Knopf, Antworten, Bild und Stichpunkte,
// Listen mit „stufe“ stehen nur in ihrer Stufe, Abenteuer ohne Block zeigen keine Wahl. Vorbild: app/themen/probe/.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path'), vm=require('vm');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');
const tour=id=>JSON.parse(lies('app/themen/'+id+'/tour.json'));

// 1. Logik in party.js, ohne Browser
const box={localStorage:{getItem:()=>null, setItem(){}, removeItem(){}}, location:{href:'http://x/app/', search:''}, console};
vm.runInNewContext(lies('app/party.js'), box);
const P=box.Party, probe=tour('probe');
ok(P.stufeDa(probe), 'probe hat einen Block „knifflig“');
const ohne=['einhorn','piraten','dino','ritter','detektiv'].filter(id=>fs.existsSync(path.join(R,'app/themen/'+id+'/tour.json')));
ok(ohne.length===5 && ohne.every(id=>!P.stufeDa(tour(id))), 'Einhorn, Piraten, Dino, Ritter, Detektiv: keine Stufe');
ok(ohne.every(id=>P.stufe({kind:{alter:8}}, tour(id))==='einfach'), 'Ohne Block bleibt es „Einfach“, auch mit „Wird: 8“');
ok(P.stufe({kind:{alter:5}}, probe)==='einfach' && P.stufe({kind:{alter:6}}, probe)==='einfach', '„Wird: 5“ und „Wird: 6“ schlagen „Einfach“ vor');
ok(P.stufe({kind:{alter:7}}, probe)==='knifflig' && P.stufe({kind:{alter:'8'}}, probe)==='knifflig', '„Wird: 7“ und „Wird: 8“ schlagen „Knifflig“ vor');
ok(P.stufe({kind:{}}, probe)==='einfach' && P.stufe(null, probe)==='einfach', 'Ohne Alter „Einfach“');
ok(P.stufe({kind:{alter:8}, stufe:'einfach'}, probe)==='einfach' && P.stufe({kind:{alter:5}, stufe:'knifflig'}, probe)==='knifflig', 'Gewählte Stufe geht vor den Vorschlag');
const fe=P.fassung({stufe:'einfach'}, probe, 0, 'a'), fk=P.fassung({stufe:'knifflig'}, probe, 0, 'a');
ok(fe.say===probe.stationen[0].say && fe.go==="Los geht's", 'Einfach: Satz und Knopf der Grundfassung');
ok(/zwei plus eins/.test(fk.say) && fk.go==="Drei, los geht's" && fk.title===probe.stationen[0].title && !fk.knifflig, 'Knifflig: eigener Satz und Knopf, der Rest bleibt');
ok(P.fassung({stufe:'knifflig'}, probe, 1, 'a')===probe.stationen[1], 'Station ohne Block bleibt gleich');
ok(P.fassung({stufe:'knifflig'}, probe, 0, 'a', true, true).say===probe.stationen[0].say, 'ohneStufe: Fassung ohne Block (für den Vergleich der Sätze)');
// Auswahl-Station: Antworten, Bild und Spielart im Block
const wahl={id:'x', stationen:[{kind:'wahl', say:'Welche Farbe?', pic:'kreis', optionen:[{id:'a', name:'Rot', ja:true}, {id:'b', name:'Blau'}],
  knifflig:{say:'Welche Zahl?', pic:'stern', optionen:[{id:'c', name:'Drei', ja:true}, {id:'d', name:'Vier'}], c:{say:'Welche Zahl im Zimmer?'}}}]};
const wk=P.fassung({stufe:'knifflig'}, wahl, 0, 'a'), wc=P.fassung({stufe:'knifflig'}, wahl, 0, 'c'), we=P.fassung({stufe:'einfach'}, wahl, 0, 'a');
ok(wk.optionen.map(o=>o.name).join()==='Drei,Vier' && wk.pic==='stern' && we.optionen.map(o=>o.name).join()==='Rot,Blau' && we.pic==='kreis', 'Auswahl: Antworten und Bild je Stufe');
ok(wc.say==='Welche Zahl im Zimmer?' && wk.say==='Welche Zahl?', 'Block „knifflig“ mit eigener Spielart (c = drinnen)');
// Listen
function mitBlatt(){ const t=tour('probe'); t.vorbereitung.gemeinsam[0].items.push({x:'Rechenblatt (Station 1)', stufe:'knifflig'}); t.vorbereitung.basteln=[{x:'Rechenblatt drucken', stufe:'knifflig'}]; return t; }
{ const t=tour('probe'), vorher=JSON.stringify(t); P.materialListen({thema:'probe', stufe:'knifflig'}, t); ok(JSON.stringify(t)===vorher, 'Ohne Zeilen mit „stufe“ bleibt die Tour, wie sie ist'); }
{ const t=mitBlatt(); P.materialListen({thema:'probe', stufe:'einfach'}, t); ok(!t.vorbereitung.basteln.length, '„Basteln und drucken“ „Einfach“: kein Rechenblatt'); P.materialListen({thema:'probe', stufe:'knifflig'}, t); ok(t.vorbereitung.basteln[0].x==='Rechenblatt drucken' && !('stufe' in t.vorbereitung.basteln[0]), '„Basteln und drucken“ „Knifflig“: Rechenblatt'); }
function packen(st){ const t=mitBlatt(); P.materialListen({thema:'probe', stufe:st}, t); return t.vorbereitung.gemeinsam[0].items; }
ok(packen('knifflig').includes('Rechenblatt (Station 1)'), 'Packliste „Knifflig“: Rechenblatt als Zeile');
ok(!packen('einfach').some(x=>/Rechenblatt/.test(JSON.stringify(x))), 'Packliste „Einfach“: kein Rechenblatt');
{ const t=mitBlatt(); P.materialListen({thema:'probe', stufe:'knifflig'}, t); P.materialListen({thema:'probe', stufe:'einfach'}, t); P.materialListen({thema:'probe', stufe:'knifflig'}, t);
  ok(t.vorbereitung.gemeinsam[0].items.filter(x=>x==='Rechenblatt (Station 1)').length===1, 'Wechsel hin und her: Zeile kommt genau einmal wieder'); }
ok(/Einfach/.test(P.STUFE_SATZ) && /Knifflig/.test(P.STUFE_SATZ), 'Satz unter der Wahl nennt beide Stufen');
// Doku und Wortliste
ok(/knifflig/.test(lies('docs/neues-abenteuer.md')) && /\.knifflig/.test(lies('docs/neues-abenteuer.md')), 'docs/neues-abenteuer.md beschreibt Block und Schlüssel');
ok(/## Wortliste[\s\S]*\| Stufe[^|]*\| „Einfach“, „Knifflig“ \|/.test(lies('CLAUDE.md')), 'Wortliste nennt „Einfach“ und „Knifflig“');

(async()=>{
  const b=await chromium.launch(), pf=[];
  async function neu(){
    const c=await b.newContext({viewport:{width:390,height:844}});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(p.url().split('/').pop()+': '+e.message));
    return p;
  }
  const PLAN={format:1, thema:'probe', variante:'a', kinder:4, adresse:'Teststraße 1', strecke:300, stand:'2026-12-01T10:00:00Z', stationen:[{lat:53.5,lng:9.9,name:'Haustür'},{lat:53.5006,lng:9.9,name:'Bank'}]};
  const party=(thema, alter, stufe)=>Object.assign({format:1, thema:thema, kind:{name:'Mia', alter:alter}, datum:new Date(Date.now()+12*864e5).toISOString().slice(0,10), start:'15:00', kinder:6, helfer:2, ort:'draussen', ausdrucke:true, erledigt:{}, einkauf:{}}, stufe ? {stufe:stufe} : {});

  // 2. „So spielt ihr“: Wahl, Vorschlag, bleibt nach dem Neuladen
  const p=await neu();
  async function soSpielt(thema, pa){
    await p.goto(B+'impressum.html');
    await p.evaluate(([th, pa, pl])=>{ localStorage.clear(); pl.thema=th; localStorage.setItem('sj.plan.'+th, JSON.stringify(pl)); localStorage.setItem('sj.party.'+th, JSON.stringify(pa)); }, [thema, pa, PLAN]);
    await p.goto(B+'party.html?thema='+thema); await p.waitForSelector('[data-oeffne="spiel"]', {timeout:10000});
    await p.click('.spiel-zeile[data-oeffne="spiel"]'); await p.waitForSelector('#so-spielt-ihr');
    return p.evaluate(()=>({n:document.querySelectorAll('[data-stufe]').length, an:(document.querySelector('[data-stufe][aria-pressed="true"]')||{}).getAttribute?.('data-stufe')||'', text:document.getElementById('so-spielt-ihr').innerText,
      breit:[...document.querySelectorAll('.stufen, .stufen button')].every(e=>e.getBoundingClientRect().right<=390), hoch:[...document.querySelectorAll('.stufen button')].every(e=>e.getBoundingClientRect().height>=44)}));
  }
  let s=await soSpielt('probe', party('probe', 5));
  ok(s.n===2 && s.an==='einfach', '„Wird: 5“: Pillen „Einfach“ und „Knifflig“, „Einfach“ gewählt');
  ok(/Einfach: ohne Lesen, für 5 bis 6 Jahre\. Knifflig: mit Rechnen, Lesen und Rätseln, für 7 bis 9 Jahre\./.test(s.text), 'Satz unter der Wahl');
  ok(s.breit && s.hoch, 'Pillen passen auf 390 px und sind mindestens 44 px hoch');
  s=await soSpielt('probe', party('probe', 8));
  ok(s.an==='knifflig', '„Wird: 8“: „Knifflig“ vorgeschlagen');
  await p.click('[data-stufe="einfach"]'); await p.waitForTimeout(200);
  await p.reload(); await p.waitForSelector('#so-spielt-ihr, .spiel-zeile[data-oeffne="spiel"]');
  if(!await p.locator('#so-spielt-ihr').count()){ await p.click('.spiel-zeile[data-oeffne="spiel"]'); await p.waitForSelector('#so-spielt-ihr'); }
  ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.party.probe')).stufe)==='einfach' && await p.getAttribute('[data-stufe="einfach"]', 'aria-pressed')==='true', 'Wahl „Einfach“ bleibt nach dem Neuladen');
  ok(await p.evaluate(()=>Party.planKern(Party.plan('probe'), Party.lesen('probe')).party.stufe)==='einfach', 'Spiel-Link nimmt die Stufe mit');
  for(const id of ['einhorn','piraten','dino','ritter','detektiv']){ s=await soSpielt(id, party(id, 8)); ok(s.n===0 && !/Wie knifflig/.test(s.text), id+': keine Wahl der Stufe'); }

  // 3. Tour: Satz, Knopf und Stichpunkte je Stufe
  async function station1(stufe){
    await p.goto(B+'impressum.html');
    await p.evaluate(([pa, pl])=>{ localStorage.clear(); localStorage.setItem('sj.plan.probe', JSON.stringify(pl)); localStorage.setItem('sj.party.probe', JSON.stringify(pa)); }, [party('probe', 8, stufe), PLAN]);
    await p.goto(B+'spiel.html?thema=probe'); await p.waitForSelector('#btn-main'); await p.waitForTimeout(600);
    await p.evaluate(()=>{ const t=document.getElementById('einf-tipp-zu'); if(t) t.click(); });
    for(let g=0; g<4 && await p.evaluate(()=>__zs.state().phase)!=='scene'; g++){ await p.click('#btn-main'); await p.waitForTimeout(300); }
    await p.evaluate(()=>{ const b=document.getElementById('btn-info'); if(b && b.getAttribute('aria-expanded')!=='true') b.click(); });
    await p.waitForTimeout(200);
    return p.evaluate(()=>({ph:__zs.state().phase, say:document.getElementById('scene-say').textContent, knopf:document.getElementById('btn-main').textContent, info:(document.getElementById('jetzt-info')||{}).innerText||'', jetzt:(document.getElementById('jetzt')||{}).innerText||''}));
  }
  const e=await station1('einfach'), k=await station1('knifflig');
  ok(e.ph==='scene' && /Heute prüfen wir/.test(e.say) && /Los geht/.test(e.knopf) && !/Drei/.test(e.knopf), 'Tour „Einfach“: Satz und Knopf der Grundfassung');
  ok(!/Lösung/.test(e.info) && /Alle winken/.test(e.info), 'Tour „Einfach“: Stichpunkte der Grundfassung');
  ok(k.ph==='scene' && /zwei plus eins/.test(k.say) && /Drei, los geht/.test(k.knopf), 'Tour „Knifflig“: eigener Satz und Knopf');
  ok(/Lösung/.test(k.info) && /Drei/.test(k.info) && /Jüngere Geschwister/.test(k.info), 'Tour „Knifflig“: Stichpunkte mit Lösung und „Jüngere Geschwister“');
  ok(/Alle rufen die Zahl/.test(k.jetzt+k.info) || /Alle rufen die Zahl/.test(await p.evaluate(()=>document.body.innerText)), 'Tour „Knifflig“: Aufgabe des Blocks');

  ok(!pf.length, 'Keine Seitenfehler'+(pf.length?': '+[...new Set(pf)].join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
