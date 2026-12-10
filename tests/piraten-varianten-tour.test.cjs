// Piraten-Tour je Material-Weg von Station 1 bis zum Schluss durchgespielt (UNICORN-267, Vorarbeit für die Generalprobe;
// Vorbild: einhorn-varianten-tour.test.cjs). „Ganz digital“, „Gemischt“ (Stationen abwechselnd) und „Alles kaufen“ und
// ohne Wahl, je draußen und drinnen, in Handy-Größe und ohne Kamera. Bei den Piraten ist der Schalter schon an.
// Geprüft: Jede Station wird erreicht und die Tour endet (niemand bleibt hängen); an jeder Station steht ein Bild im
// Fernrohr; an digitalen Stationen nennt kein Text ein Utensil oder eine Bastel-Anweisung; in „Alles kaufen“ steht keine
// Bastel-Anweisung und nichts Gedrucktes; bei „Gemischt“ folgt jede Station ihrer Wahl; nirgends „Spiegel“, „Funkel“,
// „Einhorn“ oder „Regenbogen“.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const tour=JSON.parse(fs.readFileSync(path.join(R,'app/themen/piraten/tour.json'),'utf8'));
const W=tour.material.woerter, re=l=>new RegExp(l.join('|'),'i');
const UTENSIL=re(W.utensil), BASTELN=re(W.basteln), NICHT_KAUF=re(W.nichtKauf), FREMD=/Spiegel|Funkel|Einhorn|Regenbogen/;
const PUNKTE=[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}));
// Antworten zum Antippen an Station 3 und 4 gehören zur Geschichte („Schneiden kann er nicht!“), sie sind keine
// Bastel-Anweisung. Wie in piraten.test.cjs zählen sie bei der Bastel-Prüfung nicht mit.
const GESCHICHTE=new Set(); (function sammeln(x){ if(typeof x==='string') GESCHICHTE.add(x.trim()); else if(x && typeof x==='object') Object.values(x).forEach(sammeln); })(tour.stationen.map(s=>s.optionen||[]));
const ohneWahl=txt=>txt.split('\n').filter(z=>!GESCHICHTE.has(z.trim())).join('\n');
const JE={0:'digital',1:'kauf',2:'digital',3:'kauf',4:'digital',5:'kauf',6:'digital'};

(async()=>{
  const b=await chromium.launch(), pf=[];
  // Spielt die Tour durch und merkt sich je Station alle Texte, die auf dem Bildschirm standen.
  async function lauf(party, ort){
    const c=await b.newContext({viewport:{width:393,height:852}});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''};
      try{ SpeechSynthesis.prototype.speak=function(u){ setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){} });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(e.message));
    await p.goto(B+'recht.js');
    await p.evaluate(([party, ort, punkte, speicher])=>{
      localStorage.clear();
      localStorage.setItem('sj.einfuehrung','fertig');
      localStorage.setItem('sj.plan.piraten', JSON.stringify({format:1,thema:'piraten',variante:ort,kinder:6,stationen:punkte,strecke:800,stand:'2026-12-05T10:00:00Z'}));
      localStorage.setItem('sj.party.piraten', JSON.stringify(Object.assign({format:1,thema:'piraten', kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00', ort:ort==='c'?'drinnen':'draussen'}, party||{})));
      localStorage.setItem(speicher+'.v1', JSON.stringify({points:punkte.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:ort, step:0, idx:0, phase:'seek'}));
    }, [party, ort, PUNKTE, tour.speicher]);
    await p.goto(B+'spiel.html?thema=piraten'); await p.waitForSelector('#scene-say', {state:'attached'}); await p.waitForTimeout(1000);
    const texte={}, da=new Set(), ohneBild=new Set(); let ende=false, still=0, letzter='';
    for(let n=0; n<400 && !ende; n++){
      const s=await p.evaluate(()=>{
        const st=__zs.state(), sicht=e=>!!e && !e.hidden && e.getClientRects().length>0, t=id=>{ const e=document.getElementById(id); return sicht(e) ? e.innerText : ''; };
        const jetzt=document.querySelector('.jetzt');
        return {idx:st.idx, phase:st.phase, step:st.step, spur:st.spur||'', bunt:st.bunt||0, fang:st.fang||0, fund:st.fund||'', tipp:st.tipp||'',
          text:[t('scene-title'), t('scene-say'), t('scene-task'), t('btn-main'), t('choices'), sicht(jetzt) ? jetzt.innerText : '', typeof __zs.jetzt==='function' ? String(__zs.jetzt()||'') : ''].join('\n'),
          bild:!!document.querySelector('#mirror-pic svg, #mirror-pic img'),
          haupt:sicht(document.getElementById('btn-main')), pop:sicht(document.getElementById('btn-pop')), test:sicht(document.getElementById('btn-test')),
          wahl:[].filter.call(document.querySelectorAll('#choices .choice'), sicht).length, schluss:sicht(document.getElementById('abschluss'))};
      });
      if(s.phase==='heim' || s.schluss){ ende=true; break; }
      if(s.phase==='scene' || s.phase==='end'){ da.add(s.idx); if(s.phase==='scene' && !s.bild) ohneBild.add((s.idx+1)+'.'+s.step); }
      (texte[s.idx]=texte[s.idx]||[]).push(s.text);
      const marke=JSON.stringify([s.idx,s.phase,s.step,s.spur,s.bunt,s.fang,s.fund,s.tipp,s.wahl,s.haupt]);
      still = marke===letzter ? still+1 : 0; letzter=marke;
      if(still>60) break;                                        // hängt: 60 Versuche (rund 20 Sekunden) ohne Fortschritt
      const waehlen=s.wahl && (!s.haupt || still%2===1);         // Knopf und Auswahl zugleich: abwechselnd probieren
      if(s.pop) await p.evaluate(()=>document.getElementById('btn-pop').click());
      else if(s.phase==='seek') await p.evaluate(()=>{ const st=__zs.state(); st.phase='scene'; st.step=0; __zs.zeigen(); });   // Ankommen ist in sprecher-ablauf und tour-gps geprüft
      else if(waehlen) await p.evaluate(k=>{ const l=[].filter.call(document.querySelectorAll('#choices .choice'), e=>!e.hidden && e.getClientRects().length>0); l[k%l.length].click(); }, s.haupt ? (still-1)/2 : still);
      else if(s.haupt) await p.evaluate(()=>document.getElementById('btn-main').click());
      await p.waitForTimeout(s.phase==='seek' ? 120 : s.haupt && !waehlen ? 200 : 350);
    }
    const stand=await p.evaluate(()=>{ const st=__zs.state(); return st.phase+' '+(st.idx+1)+'.'+st.step; });
    await c.close();
    return {ende, da:[...da].sort(), texte, stand, ohneBild:[...ohneBild]};
  }
  const alle=r=>Object.keys(r.texte).map(i=>r.texte[i].join('\n')).join('\n');
  const zeilen=r=>[...new Set(alle(r).split('\n').map(z=>z.trim()).filter(Boolean))].sort();   // jede Zeile einmal
  const fund=(txt, rx)=>{ const m=txt.match(rx); return m ? ' („'+m[0]+'“ in: '+(txt.split('\n').find(z=>rx.test(z))||'').slice(0,90)+')' : ''; };
  const ganz=(r, name)=>{
    ok(r.ende && r.da.length===7, name+': alle sieben Stationen, Tour endet (zuletzt '+r.stand+', gespielt '+r.da.map(i=>i+1).join(',')+')');
    ok(!r.ohneBild.length, name+': an jeder Station steht ein Bild im Fernrohr'+(r.ohneBild.length ? ' (fehlt: '+r.ohneBild.join(', ')+')' : ''));
    const t=alle(r); ok(!FREMD.test(t), name+': kein „Spiegel“, „Funkel“, „Einhorn“ oder „Regenbogen“'+fund(t, FREMD));
  };

  // Alle Läufe zugleich (je eigenes Fenster), das spart Minuten bei den Tests
  const WEGE={wie:null, digital:{material:'digital'}, kauf:{material:'kauf'}, gemischt:{material:'gemischt', materialJe:JE}};
  const L={}, warten=[];
  for(const ort of ['a','c']) for(const w of Object.keys(WEGE)) warten.push(lauf(WEGE[w], ort).then(r=>{ L[ort+'.'+w]=r; }));
  await Promise.all(warten);

  for(const ort of ['a','c']){
    const wo=ort==='a' ? 'draußen' : 'drinnen';

    // Ohne Wahl: die Grundfassung
    const g=L[ort+'.wie'];
    ganz(g, 'Ohne Wahl, '+wo);

    // Ganz digital
    let r=L[ort+'.digital'];
    ganz(r, 'Ganz digital, '+wo);
    let t=alle(r);
    ok(!UTENSIL.test(t), 'Ganz digital, '+wo+': kein Text nennt ein Utensil'+fund(t, UTENSIL));
    ok(!BASTELN.test(ohneWahl(t)), 'Ganz digital, '+wo+': keine Bastel-Anweisung'+fund(ohneWahl(t), BASTELN));
    ok(zeilen(r).join('\n')!==zeilen(g).join('\n'), 'Ganz digital, '+wo+': die Texte sind andere als in der Grundfassung');

    // Alles kaufen
    r=L[ort+'.kauf'];
    ganz(r, 'Alles kaufen, '+wo);
    t=alle(r);
    ok(!BASTELN.test(ohneWahl(t)), 'Alles kaufen, '+wo+': keine Bastel-Anweisung'+fund(ohneWahl(t), BASTELN));
    ok(!NICHT_KAUF.test(t), 'Alles kaufen, '+wo+': nichts Gedrucktes oder Gebasteltes'+fund(t, NICHT_KAUF));

    // Gemischt: Stationen 1, 3, 5, 7 digital, 2, 4, 6 gekauft
    r=L[ort+'.gemischt'];
    ganz(r, 'Gemischt, '+wo);
    const dig=ohneWahl([0,2,4,6].map(i=>(r.texte[i]||[]).join('\n')).join('\n')), kauf=ohneWahl([1,3,5].map(i=>(r.texte[i]||[]).join('\n')).join('\n'));
    ok(!UTENSIL.test(dig) && !BASTELN.test(dig), 'Gemischt, '+wo+': digitale Stationen und Schluss ohne Utensil und ohne Basteln'+fund(dig, UTENSIL)+fund(dig, BASTELN));
    ok(!BASTELN.test(kauf) && !NICHT_KAUF.test(kauf), 'Gemischt, '+wo+': gekaufte Stationen ohne Basteln und ohne Gedrucktes'+fund(kauf, BASTELN)+fund(kauf, NICHT_KAUF));
  }

  ok(!pf.length, 'Keine Fehler in der Seite'+(pf.length?' · '+pf.slice(0,3).join(' | '):''));
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Alles grün');
  process.exit(fehler?1:0);
})();
