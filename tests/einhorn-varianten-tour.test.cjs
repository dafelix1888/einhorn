// Einhorn-Tour je Material-Weg von Station 1 bis zum Schluss durchgespielt (UNICORN-270, Sammelticket; Punkt 3 im Ticket).
// „Ganz digital“, „Gemischt“ (Stationen abwechselnd) und „Alles kaufen“, je draußen und drinnen, in Handy-Größe und
// ohne Kamera. Der Schalter ist an (UNICORN-311); ohne Wahl gilt die Fassung wie bisher.
// Geprüft: Jede Station wird erreicht und die Tour endet (niemand bleibt hängen); an digitalen Stationen nennt kein
// Text ein Utensil oder eine Bastel-Anweisung; in „Alles kaufen“ steht keine Bastel-Anweisung; bei „Gemischt“ folgt
// jede Station ihrer Wahl, und der Schluss folgt der letzten Station (für jedes Thema, party.js); ohne Wahl spielt sich
// die Tour wie bisher.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path'), vm=require('vm');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const tour=JSON.parse(fs.readFileSync(path.join(R,'app/themen/einhorn/tour.json'),'utf8'));
const W=tour.material.woerter, re=l=>new RegExp(l.join('|'),'i');
const UTENSIL=re(W.utensil), BASTELN=re(W.basteln), BASTELN_KAUF=re(W.bastelnKauf);
const PUNKTE=[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}));
const JE={0:'digital',1:'kauf',2:'digital',3:'kauf',4:'digital',5:'kauf',6:'digital'};

// Ohne Browser: „Gemischt“ nimmt für den Schluss die Fassung der letzten Station, sonst nichts
{
  const box={localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console};
  vm.runInNewContext(fs.readFileSync(path.join(R,'app/party.js'),'utf8'), box);
  const fest=(p, extra)=>{ const t=JSON.parse(JSON.stringify(tour)); t.material.an=true; Object.assign(t.material.digital.spiel, extra||{}); const anders=box.Party.materialFest(p, t); return {t, anders}; };
  const D=tour.material.digital;
  let x=fest({thema:'einhorn', material:'gemischt', materialJe:{0:'kauf', 6:'digital'}}, {farbeGo:'Nur ganz digital'});
  ok(x.t.spiel.ende===D.spiel.ende && !!x.t.spiel.bunt && x.t.texte.ende2===D.texte.ende2 && x.anders.ende2===true, 'Gemischt, letzte Station digital: Schluss wie „Ganz digital“ (Bau bunt tippen statt Sticker)');
  ok(x.t.spiel.farbeGo===tour.spiel.farbeGo, 'Gemischt: Texte, die nicht zum Schluss gehören, bleiben wie bisher');
  x=fest({thema:'einhorn', material:'gemischt', materialJe:{0:'digital', 6:'kauf'}});
  ok(x.t.spiel.ende===tour.spiel.ende && !x.t.spiel.bunt && x.t.texte.ende2===tour.texte.ende2, 'Gemischt, letzte Station gekauft: Schluss mit den gekauften Dingen');
  x=fest({thema:'einhorn', material:'digital'}, {farbeGo:'Nur ganz digital'});
  ok(x.t.spiel.farbeGo==='Nur ganz digital' && !!x.t.spiel.bunt, 'Ganz digital: alle festen Texte der Fassung, wie bisher');
}

(async()=>{
  const b=await chromium.launch(), pf=[];
  // Spielt die Tour durch und merkt sich je Station alle Texte, die auf dem Bildschirm standen.
  async function lauf(party, ort, an){
    const c=await b.newContext({viewport:{width:393,height:852}});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''};
      try{ SpeechSynthesis.prototype.speak=function(u){ setTimeout(()=>{ if(u.onend) u.onend(); }, 30); }; SpeechSynthesis.prototype.cancel=function(){}; }catch(e){} });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    if(!an) await c.route(/themen\/einhorn\/tour\.json/, r=>{ const t=JSON.parse(JSON.stringify(tour)); delete t.material.an; r.fulfill({contentType:'application/json', body:JSON.stringify(t)}); });
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(e.message));
    await p.goto(B+'recht.js');
    await p.evaluate(([party, ort, punkte, speicher])=>{
      localStorage.clear();
      localStorage.setItem('sj.einfuehrung','fertig');
      localStorage.setItem('sj.plan.einhorn', JSON.stringify({format:1,thema:'einhorn',variante:ort,kinder:6,stationen:punkte,strecke:800,stand:'2026-12-05T10:00:00Z'}));
      localStorage.setItem('sj.party.einhorn', JSON.stringify(Object.assign({format:1,thema:'einhorn', kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00', ort:ort==='c'?'drinnen':'draussen'}, party||{})));
      localStorage.setItem(speicher+'.v1', JSON.stringify({points:punkte.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:ort, step:0, idx:0, phase:'seek'}));
    }, [party, ort, PUNKTE, tour.speicher]);
    await p.goto(B+'spiel.html?thema=einhorn'); await p.waitForSelector('#scene-say', {state:'attached'}); await p.waitForTimeout(1000);
    const texte={}, da=new Set(); let ende=false, still=0, letzter='';
    for(let n=0; n<400 && !ende; n++){
      const s=await p.evaluate(()=>{
        const st=__zs.state(), sicht=e=>!!e && !e.hidden && e.getClientRects().length>0, t=id=>{ const e=document.getElementById(id); return sicht(e) ? e.innerText : ''; };
        const jetzt=document.querySelector('.jetzt');
        return {idx:st.idx, phase:st.phase, step:st.step, spur:st.spur||'', bunt:st.bunt||0, fang:st.fang||0, fund:st.fund||'', tipp:st.tipp||'',
          text:[t('scene-title'), t('scene-say'), t('scene-task'), t('btn-main'), t('choices'), sicht(jetzt) ? jetzt.innerText : '', typeof __zs.jetzt==='function' ? String(__zs.jetzt()||'') : ''].join('\n'),
          haupt:sicht(document.getElementById('btn-main')), pop:sicht(document.getElementById('btn-pop')), test:sicht(document.getElementById('btn-test')),
          wahl:[].filter.call(document.querySelectorAll('#choices .choice'), sicht).length, schluss:sicht(document.getElementById('abschluss'))};
      });
      if(s.phase==='heim' || s.schluss){ ende=true; break; }
      if(s.phase==='scene' || s.phase==='end') da.add(s.idx);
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
    const stand=await p.evaluate(()=>{ const st=__zs.state(); return st.phase+' '+st.idx+'.'+st.step; });
    await c.close();
    return {ende, da:[...da].sort(), texte, stand};
  }
  const alle=r=>Object.keys(r.texte).map(i=>r.texte[i].join('\n')).join('\n');
  const zeilen=r=>[...new Set(alle(r).split('\n').map(z=>z.trim()).filter(Boolean))].sort();   // jede Zeile einmal: unabhängig davon, wie oft sie beim Warten gelesen wurde
  const fund=(txt, rx)=>{ const m=txt.match(rx); return m ? ' („'+m[0]+'“ in: '+(txt.split('\n').find(z=>rx.test(z))||'').slice(0,90)+')' : ''; };

  // Alle Läufe zugleich (je eigenes Fenster), das spart Minuten bei den Tests
  const WEGE={wie:null, digital:{material:'digital'}, kauf:{material:'kauf'}, gemischt:{material:'gemischt', materialJe:JE}};
  const L={}, warten=[];
  for(const ort of ['a','c']) for(const w of Object.keys(WEGE)) warten.push(lauf(WEGE[w], ort, w!=='wie').then(r=>{ L[ort+'.'+w]=r; }));
  warten.push(lauf({material:'digital'}, 'a', false).then(r=>{ L.live=r; }));
  await Promise.all(warten);

  for(const ort of ['a','c']){
    const wo=ort==='a' ? 'draußen' : 'drinnen';

    // Ohne Wahl: die Fassung wie bisher
    const g=L[ort+'.wie'];
    ok(g.ende && g.da.length===7, 'Wie bisher, '+wo+': alle sieben Stationen, Tour endet ('+g.stand+')');

    // Ganz digital
    let r=L[ort+'.digital'];
    ok(r.ende && r.da.length===7, 'Ganz digital, '+wo+': alle sieben Stationen, Tour endet ohne Kamera ('+r.stand+')');
    let t=alle(r);
    ok(!UTENSIL.test(t), 'Ganz digital, '+wo+': kein Text nennt ein Utensil'+fund(t, UTENSIL));
    ok(!BASTELN.test(t), 'Ganz digital, '+wo+': keine Bastel-Anweisung'+fund(t, BASTELN));
    ok(zeilen(r).join('\n')!==zeilen(g).join('\n'), 'Ganz digital, '+wo+': die Texte sind andere als heute');

    // Alles kaufen
    r=L[ort+'.kauf'];
    ok(r.ende && r.da.length===7, 'Alles kaufen, '+wo+': alle sieben Stationen, Tour endet ('+r.stand+')');
    t=alle(r);
    ok(!BASTELN_KAUF.test(t), 'Alles kaufen, '+wo+': keine Bastel-Anweisung'+fund(t, BASTELN_KAUF));

    // Gemischt: Stationen 1, 3, 5, 7 digital, 2, 4, 6 gekauft
    r=L[ort+'.gemischt'];
    ok(r.ende && r.da.length===7, 'Gemischt, '+wo+': alle sieben Stationen, Tour endet ('+r.stand+')');
    const dig=[0,2,4,6].map(i=>(r.texte[i]||[]).join('\n')).join('\n'), kauf=[1,3,5].map(i=>(r.texte[i]||[]).join('\n')).join('\n');
    ok(!UTENSIL.test(dig) && !BASTELN.test(dig), 'Gemischt, '+wo+': digitale Stationen und Schluss ohne Utensil und ohne Basteln'+fund(dig, UTENSIL)+fund(dig, BASTELN));
    ok(!BASTELN_KAUF.test(kauf), 'Gemischt, '+wo+': gekaufte Stationen ohne Bastel-Anweisung'+fund(kauf, BASTELN_KAUF));
  }

  // Wahl in der Party, aber Schalter aus (Ersatzweg, falls wir zurück müssen): Die Tour spielt sich wie ohne Wahl
  const live=L.live, grund={a:L['a.wie']};
  const nurLive=zeilen(live).filter(z=>!zeilen(grund.a).includes(z)), nurGrund=zeilen(grund.a).filter(z=>!zeilen(live).includes(z));
  ok(live.ende && !nurLive.length && !nurGrund.length, 'Schalter aus: Auch mit einer Wahl in der Party bleiben alle Texte wie heute'+(nurLive.length||nurGrund.length ? ' · nur mit Wahl: '+nurLive.slice(0,3).join(' | ')+' · nur ohne: '+nurGrund.slice(0,3).join(' | ') : ''));

  ok(!pf.length, 'Keine Fehler in der Seite'+(pf.length?' · '+pf.slice(0,3).join(' | '):''));
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Alles grün');
  process.exit(fehler?1:0);
})();
