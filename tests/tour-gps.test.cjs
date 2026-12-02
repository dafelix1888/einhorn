// Ganze Tour mit gespieltem GPS bis zum Ende (UNICORN-130, Gate 1 aus STRAT-12):
// Party und Route liegen wie nach Assistent und Planer auf dem Gerät. Die Kinder laufen von der Haustür
// zu jeder Station (GPS in kleinen Schritten, Kinder-Tempo), der Spiegel öffnet die Station selbst,
// jede Aufgabe wird gelöst, nach dem Schatz geht es heim. Ende: „Zu Hause“, Abschlusskarte, genau ein `completed`.
// Uhr läuft künstlich (page.clock), damit Schonfrist, 4 s im Radius und Blinken nicht echt gewartet werden.
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHL ')+t); if(!b) fehler++; };
(async()=>{
  const HAUS={lat:53.55, lng:10.0}, ABST=0.00054;   // rund 60 m je Station, nach Norden
  const STATIONEN=[0,1,2,3,4,5,6].map(i=>({lat:HAUS.lat+i*ABST, lng:HAUS.lng, name:i?'Ort '+i:'Haustür'}));
  const b=await chromium.launch(), pf=[];
  const c=await b.newContext({viewport:{width:393,height:852}, geolocation:{latitude:HAUS.lat, longitude:HAUS.lng, accuracy:5}, permissions:['geolocation']});
  await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; window.__ev=[]; window.marketer={track:(n,p)=>window.__ev.push({n,p})}; });
  await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
  const p=await c.newPage(); p.on('pageerror', e=>pf.push(e.message));
  await p.clock.install();

  // 1. Party und Route anlegen (wie nach Assistent und Planer)
  await p.goto(B);
  const morgen=new Date(Date.now()+864e5).toISOString().slice(0,10);
  await p.evaluate(([st,d])=>{ localStorage.clear();
    localStorage.setItem('sj.party.einhorn', JSON.stringify({format:1,thema:'einhorn',kind:{name:'Mia',alter:5},datum:d,start:'15:00',kinder:6,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}}));
    localStorage.setItem('sj.plan.einhorn', JSON.stringify({format:1,thema:'einhorn',variante:'a',kinder:6,adresse:'Teststraße 1',strecke:360,stand:'2026-12-02T10:00:00Z',stationen:st})); }, [STATIONEN, morgen]);
  await p.goto(B+'spiel.html?thema=einhorn'); await p.waitForFunction(()=>window.__zs && __zs.state(), null, {timeout:10000});
  const z=()=>p.evaluate(()=>{ const s=__zs.state(); return {phase:s.phase, idx:s.idx, step:s.step, spur:s.spur||'', punkte:s.points.filter(Boolean).length, heim:s.heim, wartet:__zs.kompass().wartet}; });
  ok((await z()).punkte===6, 'Spiel übernimmt die Stationen 2 bis 7 aus dem Plan (Station 1 ist die Haustür)');

  const haupt=()=>p.evaluate(()=>document.getElementById('btn-main').click());
  const lauf=async ms=>{ await p.clock.fastForward(ms); await p.waitForTimeout(20); };   // springt, ohne jedes Bild einzeln zu zeichnen
  let hier={...HAUS}, n=0;
  async function setze(pos){ n++; const j=(n%3-1)*0.000004; hier=pos; await c.setGeolocation({latitude:pos.lat+j, longitude:pos.lng, accuracy:5}); await p.waitForTimeout(30); }
  async function gehe(ziel){   // 1,5 m/s, alle 2 s eine Messung
    const d=Math.hypot((ziel.lat-hier.lat)*111320, (ziel.lng-hier.lng)*66000), k=Math.max(1, Math.ceil(d/3)), von={...hier};
    for(let s=1;s<=k;s++){ await setze({lat:von.lat+(ziel.lat-von.lat)*s/k, lng:von.lng+(ziel.lng-von.lng)*s/k}); await lauf(2000); }
  }
  async function warteBis(f, max){ for(let s=0;s<max;s++){ if(await f(await z())) return true; await setze(hier); await lauf(1000); } return f(await z()); }

  // 2. Spiegel aufwecken an der Haustür, Station 1 spielt sofort
  await setze(HAUS); await haupt(); await lauf(500);
  for(let s=0;s<3;s++){ await setze(HAUS); await lauf(1000); }
  let s0=await z();
  ok(s0.phase==='scene' && s0.idx===0, 'Aufgeweckt: Station 1 an der Haustür');
  ok(s0.heim && Math.abs(s0.heim.lat-HAUS.lat)<0.0001, 'Haustür für den Heimweg gemerkt');

  async function aufgabe(i){   // Aufgabe der Station lösen, bis die nächste Suche (oder das Ende) beginnt
    for(let t=0;t<16;t++){
      const s=await z(); if(s.phase!=='scene' || s.idx!==i) return true;
      const st=await p.evaluate(i=>{ const S=window.__TOUR.stationen[i]; return {kind:S.kind, ja:(S.optionen||[]).filter(o=>o.ja).map(o=>o.id)[0]||''}; }, i);
      if(st.kind==='wahl' && s.step===0 && st.ja && await p.locator('.choice[data-id="'+st.ja+'"]').isVisible().catch(()=>false)){
        await p.evaluate(id=>document.querySelector('.choice[data-id="'+id+'"]').click(), st.ja);
      } else if(s.spur==='zeigen'){ await lauf(7000); continue; }
      else await haupt();
      await lauf(800);
    }
    return false;
  }
  ok(await aufgabe(0), 'Station 1 gelöst');

  // 3. Stationen 2 bis 7: hinlaufen, Spiegel öffnet von selbst, „Weiter“, Aufgabe lösen
  for(let i=1;i<7;i++){
    let s=await z();
    ok(s.phase==='seek' && s.idx===i, 'Suche nach Station '+(i+1));
    await gehe(STATIONEN[i]);
    const da=await warteBis(s=>s.wartet, 20);
    ok(da, 'Station '+(i+1)+': GPS öffnet von selbst');
    const proto=await p.evaluate(i=>{ const pr=__zs.proto(); return (pr.length?pr[pr.length-1].eintraege:[]).filter(e=>e.i===i).pop(); }, i);
    ok(proto && proto.modus==='gps', 'Station '+(i+1)+': per GPS angekommen, nicht von Hand');
    await haupt(); await lauf(500);
    s=await z(); ok(s.phase==='scene' && s.idx===i, 'Station '+(i+1)+' geöffnet');
    ok(await aufgabe(i), 'Station '+(i+1)+' gelöst');
  }
  ok((await z()).phase==='end', 'Schatz gefunden: Tour-Ende');
  ok(!(await p.evaluate(()=>__ev.some(e=>e.n==='completed'))), 'Noch kein completed vor dem Heimweg');

  // 4. Heimweg mit GPS bis zur Haustür
  await haupt(); await lauf(500);
  ok((await z()).phase==='heim', 'Heimweg gestartet');
  await gehe(HAUS);
  const heim=await warteBis(s=>s.phase==='heim' && s.step===1, 20);
  ok(heim, 'Zu Hause: GPS beendet die Tour von selbst');
  await lauf(1000);
  ok(await p.locator('#abschluss').isVisible(), 'Abschlusskarte sichtbar');
  const ev=await p.evaluate(()=>__ev);
  ok(ev.filter(e=>e.n==='activated').length===1, 'activated genau einmal');
  ok(ev.filter(e=>e.n==='completed').length===1, 'completed genau einmal');
  const pa=await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.party.einhorn')));
  ok(pa && pa.tourEnde, 'Party merkt sich das Tour-Ende');

  ok(!pf.length, 'Keine Seitenfehler'+(pf.length?': '+pf.join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})();
