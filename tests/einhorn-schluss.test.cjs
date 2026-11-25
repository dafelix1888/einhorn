// Schluss-Seite der Schatzsuche (UNICORN-186): wie im Wichtel-Buch eine eigene Seite nach dem letzten Schritt.
// Auf Handy, Tablet hoch und quer ganz zu sehen ohne Scrollen; bei „weniger Bewegung“ ploppt nichts.
const { chromium } = require('playwright');
const B='http://localhost:8765/app/';
let fehler=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHL ')+t); if(!b) fehler++; };
(async()=>{
  const b=await chromium.launch(); const pf=[];
  async function schluss(w, h, weniger){
    const c=await b.newContext({viewport:{width:w,height:h}, reducedMotion:weniger?'reduce':'no-preference'});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; try{ localStorage.setItem('sj.einfuehrung','fertig'); }catch(e){} });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(e.message));
    await p.goto(B);
    await p.evaluate(()=>{ localStorage.setItem('sj.party.einhorn', JSON.stringify({format:1,thema:'einhorn',kind:{name:'Mia',alter:5},datum:'2026-12-01',start:'15:00',kinder:6}));
      localStorage.setItem('sj.plan.einhorn', JSON.stringify({format:1,thema:'einhorn',variante:'a',kinder:6,stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*0.001,lng:10+i*0.001,name:'Ort '+i})),strecke:900})); });
    await p.goto(B+'spiel.html?thema=einhorn'); await p.waitForTimeout(700);
    await p.evaluate(()=>{ const s=__zs.state(); s.phase='heim'; s.step=0; s.idx=6; });
    await p.evaluate(()=>document.getElementById('btn-main').click()); await p.waitForTimeout(1200);
    return {p, c};
  }
  for(const [w,h] of [[390,844],[820,1180],[1180,820]]){
    const {p, c}=await schluss(w, h, false);
    const m=await p.evaluate(()=>{ const a=document.getElementById('abschluss'); const r=[...a.querySelectorAll('.ab-oben,.ab-bogen,.ab-satz,.ab-mitmachen,.ab-leiste')].map(e=>e.getBoundingClientRect());
      return { fest:getComputedStyle(a).position==='fixed', scroll:a.scrollHeight-a.clientHeight, drin:r.every(x=>x.top>=0 && x.bottom<=innerHeight+1 && x.left>=0 && x.right<=innerWidth+1), teile:r.length,
        fertig:!!document.getElementById('abschluss-party'), noch:!!document.getElementById('abschluss-nochmal') }; });
    ok(m.fest && m.scroll<=1 && m.drin && m.teile===5, w+' × '+h+': Schluss-Seite ganz zu sehen, ohne Scrollen');
    ok(m.fertig && m.noch, w+' × '+h+': „Noch einmal“ und „Fertig“');
    await c.close();
  }
  // Weniger Bewegung: kein Ploppen
  { const {p, c}=await schluss(390, 844, true);
    const lang=await p.evaluate(()=>[...document.querySelectorAll('#abschluss .arc')].map(e=>parseFloat(getComputedStyle(e).animationDuration)||0).filter(d=>d>0.12).length);
    ok(lang===0, 'Weniger Bewegung: der Regenbogen steht sofort da');
    await c.close(); }
  // „Fertig“ ist nur mit Halten erreichbar, Taste Enter kurz tut nichts
  { const {p, c}=await schluss(390, 844, false);
    await p.focus('#abschluss-party'); await p.keyboard.down('Enter'); await p.waitForTimeout(300); await p.keyboard.up('Enter'); await p.waitForTimeout(300);
    ok(/spiel\.html/.test(p.url()), 'Kurz Enter auf „Fertig“ bleibt im Spiel');
    // Neu laden: eine fertige Tour beginnt von vorn (UNICORN-123), die Schluss-Seite ist weg
    await p.reload(); await p.waitForTimeout(700);
    ok(await p.locator('#abschluss').isHidden() && !(await p.evaluate(()=>document.body.classList.contains('schluss'))), 'Nach Neuladen keine Schluss-Seite, Seite scrollt wieder');
    await c.close(); }
  ok(!pf.length, 'Keine Seitenfehler'+(pf.length?': '+pf.join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})();
