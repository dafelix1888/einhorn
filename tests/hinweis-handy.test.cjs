// „Für Erwachsene: …“ auf dem Handy (UNICORN-340): Neben dem Vorlese-Knopf bleibt in jedem Abenteuer Platz für den Hinweis,
// auch wenn die Figur einen langen Namen hat. Gemessen wird, was ohne Tippen wirklich zu sehen ist.
// Themen kommen aus dem Ordner app/themen/, ein neues Abenteuer wird also von selbst mitgeprüft.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..'), B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const THEMEN=fs.readdirSync(path.join(R,'app/themen')).filter(t=>{ try{ return (JSON.parse(fs.readFileSync(path.join(R,'app/themen',t,'tour.json'),'utf8')).stationen||[]).length===7; }catch(e){ return false; } });
const PUNKTE=[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}));
const MINDEST=20;   // so viele Zeichen vom Hinweis sind ab 390 px ohne Tippen zu lesen

(async()=>{
  ok(THEMEN.length>=5, 'Abenteuer gefunden: '+THEMEN.join(', '));
  const b=await chromium.launch();
  // Je Abenteuer ein eigener Kontext, drei gleichzeitig: dieselben Prüfungen in weniger Zeit (Grenze der Reihe, UNICORN-534)
  const einThema=async thema=>{
    const tour=JSON.parse(fs.readFileSync(path.join(R,'app/themen',thema,'tour.json'),'utf8'));
    const c=await b.newContext({viewport:{width:390,height:844}, hasTouch:true});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(), pf=[]; p.on('pageerror', e=>pf.push(e.message));
    const oeffne=async idx=>{
      await p.goto(B+'recht.js');
      await p.evaluate(([thema, sp, punkte, idx])=>{
        localStorage.clear();
        localStorage.setItem('sj.plan.'+thema, JSON.stringify({format:1,thema:thema,variante:'a',kinder:6,stationen:punkte,strecke:800,stand:'2026-12-05T10:00:00Z'}));
        localStorage.setItem('sj.party.'+thema, JSON.stringify({thema:thema, kind:{name:'Mia', alter:6}, kinder:6, datum:'2027-03-01', start:'15:00', material:'digital'}));
        localStorage.setItem(sp+'.v1', JSON.stringify({points:punkte.map(s=>({lat:s.lat,lng:s.lng})), radius:15, showTest:true, autoSag:false, variante:'a', idx:idx, phase:'scene', step:0}));
      }, [thema, tour.speicher, PUNKTE, idx]);
      await p.goto(B+'spiel.html?thema='+thema); await p.waitForSelector('#btn-aufgabe', {state:'visible', timeout:10000}); await p.waitForTimeout(400);
    };
    const miss=()=>p.evaluate(()=>{
      const zeile=document.getElementById('jetzt-zeile'), zr=zeile.getBoundingClientRect();
      const sichtbar=el=>{ const k=el.firstChild, t=k.textContent; let aus='';
        for(let i=0;i<t.length;i++){ const r=document.createRange(); r.setStart(k,i); r.setEnd(k,i+1); const q=r.getBoundingClientRect();
          if(q.bottom>zr.bottom+3 || q.right>zr.right+1) break; aus+=t[i]; }
        return aus.trim(); };
      const mass=id=>{ const e=document.getElementById(id), q=e.getBoundingClientRect(); return e.hidden ? null : {b:Math.round(q.width), h:Math.round(q.height)}; };
      const was=document.getElementById('jetzt-was'), lab=zeile.querySelector('.lab'), k=document.getElementById('btn-aufgabe');
      return {lab:sichtbar(lab), was:sichtbar(was), ganz:was.textContent.trim(), breite:Math.round(zr.width), knopf:mass('btn-aufgabe'), info:mass('btn-info'),
        text:k.innerText.trim(), name:k.getAttribute('aria-label')||'', quer:document.documentElement.scrollWidth-innerWidth};
    });
    let kurz=[], gesehen='';
    for(const idx of [0,2,4]){   // drei Stationen reichen: Der Platz hängt am Knopf, nicht an der Station
      await oeffne(idx);
      for(const w of (idx===4 ? [360,390,430] : [390])){
        await p.setViewportSize({width:w,height:844}); await p.waitForTimeout(120);
        const m=await miss(), soll=w<390 ? 0 : Math.min(MINDEST, m.ganz.length), wo='Station '+(idx+1)+' bei '+w+' px';
        if(m.lab!=='Für Erwachsene:') kurz.push(wo+': nur „'+m.lab+'“');
        if(m.was.length<soll) kurz.push(wo+': vom Hinweis nur „'+m.was+'“ ('+m.breite+' px)');
        if(m.quer>0) kurz.push(wo+': Seite ragt '+m.quer+' px hinaus');
        if(m.knopf.h<44 || m.knopf.b<44 || (m.info && (m.info.h<44 || m.info.b<44))) kurz.push(wo+': Knopf unter 44 px '+JSON.stringify([m.knopf,m.info]));
        if(idx===4) gesehen+=' | '+w+': „'+m.was+'“';
        if(idx===4 && w===390) ok(m.text==='Vorlesen' && /^Vorlesen: .+ liest vor$/.test(m.name), thema+': Knopf zeigt „'+m.text+'“ und heißt „'+m.name+'“');
      }
    }
    ok(!kurz.length, thema+': Hinweis auf dem Handy lesbar'+(kurz.length ? ': '+kurz.join('; ') : gesehen));
    // Antippen klappt den ganzen Hinweis auf, der Knopf liest weiter vor
    await p.setViewportSize({width:390,height:844}); await p.waitForTimeout(120);
    await p.tap('#jetzt-zeile'); await p.waitForTimeout(200);
    const auf=await miss(); ok(auf.was===auf.ganz && auf.ganz.length>0, thema+': Antippen zeigt den ganzen Hinweis');
    await p.evaluate(()=>{ window.LOG=[]; window.__hoer=function(w,k,t){ LOG.push(t); return true; }; });
    await p.tap('#btn-aufgabe'); await p.waitForTimeout(2200);
    ok((await p.evaluate(()=>LOG.length))>0, thema+': Knopf liest vor');
    // Tablet: voller Name wie bisher
    await p.setViewportSize({width:820,height:1180}); await p.waitForTimeout(120);
    const t=await miss(); ok(/ liest vor$/.test(t.text), thema+': Auf dem Tablet steht weiter „'+t.text+'“');
    ok(!pf.length, thema+': keine Skriptfehler'+(pf.length?': '+pf.join(' | '):''));
    await c.close();
  };
  const offen=THEMEN.slice(); await Promise.all([0,1,2].map(async()=>{ for(let t; t=offen.shift();) await einThema(t); }));
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Alles grün'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
