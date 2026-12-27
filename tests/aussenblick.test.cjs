// Außenblick (UNICORN-455): Was ein Fremder an den Schatzsuchen bemängelt hat, bleibt behoben.
// Ohne Browser: Texte und Bilder passen zusammen. Mit Browser: Ankommen unter dem Gerät, Querformat, Fund, zwei Schritte, drinnen kein Heimweg.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..'), B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=p=>fs.readFileSync(path.join(R,p),'utf8'), tour=id=>JSON.parse(lies('app/themen/'+id+'/tour.json'));
const IDS=['einhorn','piraten','dino','ritter'], T=Object.fromEntries(IDS.map(id=>[id,tour(id)]));
const PUNKTE=[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}));

// 1. Texte und Bilder
{
  const [pi,di,ri,ei]=[T.piraten,T.dino,T.ritter,T.einhorn], s=(t,n)=>t.stationen[n-1];
  ok(JSON.stringify(s(pi,4)).includes('krabbenschritt'), 'Piraten, Station 4: Die Spur ist eine Krabbenspur, keine Pfote');
  ok([pi,di].every(t=>!/Wir laufen wie/.test(JSON.stringify(t))), 'Piraten und Dino: Kein Knopf verrät, wer es war');
  ok(/sieben Fetzen/.test(s(pi,1).say), 'Piraten, Anfang: Kringel sagt, dass die Karte in sieben Fetzen ist');
  ok(!/Kreide-Linie|Eimer/.test([s(pi,2).seek, s(pi,5).say].join()), 'Piraten: Gesprochenes passt drinnen und draußen (Linie am Boden, kein Eimer)');
  ok(!/ein Auto/.test(s(ri,4).say), 'Ritter, Station 4: kein Auto beim Suchen nach Rotem');
  ok(ei.stationen[0].say.length+ei.stationen[0].say2.length<=360, 'Einhorn: Funkel redet am Anfang kurz ('+(ei.stationen[0].say.length+ei.stationen[0].say2.length)+' Zeichen)');
  ok(!/Schleife/.test(JSON.stringify(Object.assign({}, ei, {material:null}))) , 'Einhorn: Es heißt überall „Band“, nie „Schleife“');
  ok(IDS.every(id=>id==='einhorn' || (T[id].spiel.endeTun && !/verteilt wird zu Hause/.test(T[id].spiel.endeTun))), 'Schluss-Satz: jede Schatzsuche hat ihren eigenen');
  ok(!/Mitten auf der Kreuzung|Unten am Hügel|Oben am Berg/.test(lies('app/themen/einhorn/papier.json')+JSON.stringify(ei)), 'Einhorn auf Papier: keine Orte der ersten Feier');
}

(async()=>{
  const b=await chromium.launch(), pf=[];
  async function spiel(id, w, h, zustand, opt){ opt=opt||{};
    const c=await b.newContext({viewport:{width:w,height:h}});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''};
      try{ SpeechSynthesis.prototype.speak=function(u){ setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){} });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(id+': '+e.message)); await p.goto(B+'recht.js');
    await p.evaluate(([id, punkte, sp, zu, v, mat])=>{ localStorage.clear(); localStorage.setItem('sj.einfuehrung','fertig');
      localStorage.setItem('sj.plan.'+id, JSON.stringify({format:1,thema:id,variante:v,kinder:6,stationen:punkte,strecke:800}));
      localStorage.setItem('sj.party.'+id, JSON.stringify({format:1,thema:id,kind:{name:'Mia',alter:6},kinder:6,datum:'2027-03-01',start:'15:00',ort:v==='c'?'drinnen':'draussen',material:mat}));
      localStorage.setItem(sp+'.v1', JSON.stringify(Object.assign({points:punkte.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:v, step:0}, zu)));
    }, [id, PUNKTE, T[id].speicher, zustand, opt.v||'a', opt.mat||'digital']);
    await p.goto(B+'spiel.html?thema='+id+(opt.v==='c'?'&ort=drinnen':'')); await p.waitForFunction(()=>window.__zs); await p.waitForTimeout(1000);
    return {p, zu:()=>c.close()};
  }
  const lage=(p,sel)=>p.evaluate(sel=>{ const e=document.querySelector(sel), r=e.getBoundingClientRect(), m=document.getElementById('mirror').getBoundingClientRect(); return {da:!e.hidden && r.width>0, unten:r.bottom, hoch:innerHeight, breite:r.width, hoehe:r.height, unterGeraet:r.top>=m.bottom-1, daneben:r.left>=m.right-1, quer:document.documentElement.scrollWidth>innerWidth}; }, sel);
  const ankommen=async p=>{ await p.evaluate(()=>{ const k=document.getElementById('btn-hand')||document.getElementById('btn-test'); k.click(); }); await p.waitForSelector('#btn-pop', {state:'visible', timeout:9000}); await p.waitForTimeout(700); };

  // 2. Ankommen: „Alle da, los!“ steht unter dem Gerät (hochkant) oder daneben (quer), nie darin, und ist ohne Scrollen zu sehen
  await Promise.all(IDS.map(async id=>{
    for(const [w,h,wie] of [[390,844,'Handy'],[1180,820,'Tablet quer']]){
      const {p,zu}=await spiel(id, w, h, {idx:1, phase:'seek'}); await ankommen(p); const l=await lage(p,'#btn-pop');
      ok(l.da && !(await p.evaluate(()=>document.getElementById('mirror').contains(document.getElementById('btn-pop')))) && (wie==='Handy'?l.unterGeraet:l.daneben) && l.unten<=l.hoch && l.hoehe>=56 && !l.quer, id+', '+wie+': „Alle da, los!“ steht unter oder neben dem Gerät und ganz im Bild '+JSON.stringify(l));
      await zu();
    }
    // 3. Querformat: Bei jeder Aufgabe ist der Knopf oder die erste Antwort ohne Scrollen zu sehen
    const schlecht=[];
    for(let i=0;i<7;i++){ const {p,zu}=await spiel(id, 1180, 820, {idx:i, phase:'scene'});
      const l=await p.evaluate(()=>{ const da=e=>e && !e.hidden && e.getClientRects().length, m=document.getElementById('btn-main'), a=document.querySelector('#choices .choice'), e=da(m)?m:da(a)?a:null; return e ? {unten:Math.round(e.getBoundingClientRect().bottom), hoch:innerHeight} : null; });
      if(!l || l.unten>l.hoch) schlecht.push((i+1)+': '+JSON.stringify(l)); await zu(); }
    ok(!schlecht.length, id+', Tablet quer: Knopf an allen sieben Stationen im Bild'+(schlecht.length?' · '+schlecht.join(' '):''));
    // 4. Drinnen: kein Heimweg
    const {p,zu}=await spiel(id, 390, 844, {idx:6, phase:'end', bunt:9}, {v:'c', mat:'kauf'});
    const t=await p.evaluate(()=>({knopf:document.getElementById('btn-main').textContent.trim(), alles:document.getElementById('app') ? document.getElementById('app').innerText : document.body.innerText}));
    ok(t.knopf==='Tschüss sagen' && !/Heimweg/.test(t.alles), id+', drinnen: am Schluss „Tschüss sagen“, kein Heimweg ('+t.knopf+')'); await zu();
  }));

  // 5. Fund: Fetzen, Farnblatt und Zutat erscheinen im Zeichen oben, sobald die Station geschafft ist
  for(const id of ['piraten','dino','ritter']){ const {p,zu}=await spiel(id, 390, 844, {idx:1, phase:'scene'});
    const n=()=>p.evaluate(()=>Object.keys(__zs.boegen()).length), v=await n();
    await p.evaluate(()=>document.getElementById('btn-main').click()); await p.waitForTimeout(500);
    ok(v===1 && await n()===2 && await p.evaluate(()=>!!document.querySelector('.kopf svg.zeichen, header svg.zeichen, #kopf svg.zeichen, svg.zeichen')), id+': Mit dem Knopf an Station 2 kommt das zweite Teil dazu und ist zu sehen ('+v+' → '+await n()+')'); await zu(); }

  // 6. Station 6: Die Auflösung kommt erst nach dem Tipp
  for(const id of ['piraten','dino','ritter']){ const {p,zu}=await spiel(id, 390, 844, {idx:5, phase:'scene'}, {mat:'kauf'});
    const l=()=>p.evaluate(()=>({say:document.getElementById('scene-say').innerText, knopf:document.getElementById('btn-main').textContent.trim(), idx:__zs.state().idx, ph:__zs.state().phase})), a=await l();
    await p.waitForTimeout(2500); const a2=await l(); await p.evaluate(()=>document.getElementById('btn-main').click()); await p.waitForTimeout(500); const z=await l();
    ok(a.say===a2.say && z.idx===5 && z.ph==='scene' && z.say!==a.say && z.knopf!==a.knopf, id+', Station 6: erst „'+a.knopf+'“, dann die Auflösung und „'+z.knopf+'“'); await zu(); }

  // 7. Ritter: Hauptknopf kräftig rot, Schrift gut lesbar
  { const {p,zu}=await spiel('ritter', 390, 844, {idx:1, phase:'scene'});
    const k=await p.evaluate(()=>{ const s=getComputedStyle(document.getElementById('btn-main')), z=x=>(x.match(/\d+(\.\d+)?/g)||[]).slice(0,3).map(Number), L=c=>{ const f=c.map(v=>{ v/=255; return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4); }); return .2126*f[0]+.7152*f[1]+.0722*f[2]; };
      const fl=(s.backgroundImage.match(/rgba?\([^)]+\)/g)||[s.backgroundColor]).map(z), t=L(z(s.color)); return Math.min(...fl.map(f=>{ const a=L(f); return (Math.max(a,t)+.05)/(Math.min(a,t)+.05); })); });
    ok(k>=4.5, 'Ritter: Schrift auf dem Hauptknopf gut lesbar (Kontrast '+k.toFixed(2)+')'); await zu(); }

  ok(!pf.length, 'Keine Seitenfehler'+(pf.length?': '+[...new Set(pf)].join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
