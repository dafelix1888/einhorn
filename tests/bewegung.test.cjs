// Bewegung (UNICORN-174): Eltern-Seiten nutzen für transition und animation nur die festen Dauern aus basis.css,
// bei „weniger Bewegung“ läuft nichts länger als 120 ms, Bewegung.wechsel kommt ohne View Transitions zum gleichen Ende.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765');
const APP=path.join(__dirname,'..','app');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const lies=n=>fs.readFileSync(path.join(APP,n),'utf8');

// Was Eltern-Seiten laden: Seiten, Stile und Skripte, die Stile einsetzen (ohne Spiel und Landingpage)
const SEITEN=['index.html','party.html','planer.html','bereit.html','druck.html','vorausgeher.html','einladung.html','danke.html','impressum.html','datenschutz.html',
  'abbestellen.html','wichtel.html','wichtel-feedback.html','wichtel-beitrag.html','wichtel-kind.html'];
const DATEIEN=[...SEITEN,'basis.css','dunkel.css','stil.css','buch.css','bewegung.js','buch.js','konto.js','einfuehrung.js','erzaehler.js','namen.js','spielart.js','weg.js','recht.js','party.js','planer.js','wichtel-kern.js','wichtel-konto.js','wichtel-laden.js','wichtel-messung.js'];
// Ausnahmen mit Ticket: Schmuck (Schleifen und Zeichnungen der Figuren) und Zeit-Anzeigen. Bei „weniger Bewegung“ aus oder ≤ 120 ms.
const SCHMUCK={
  'bogen-an':'UNICORN-174: Regenbogen zeichnet sich (Schmuck, party.html)',
  'teil-an':'UNICORN-355: neuer Teil des Zeichens für den Fortschritt erscheint (Schmuck wie bogen-an, party.html)',
  'wippen':'UNICORN-174: Figur wippt (Schmuck, party.html)',
  'funke':'UNICORN-174: Funken (Schmuck, party.html)',
  'puls':'UNICORN-174: „Als Nächstes“ pulsiert (Schmuck, party.html)',
  'rg-zeichnen':'UNICORN-174: Route zeichnet sich (Schmuck, party.html)',
  'kd-schweb':'UNICORN-174: Funkel schwebt im Anmeldefenster (Schmuck, konto.js)',
  'einf-puls':'UNICORN-174: Ring pulsiert in der Einführung (Schmuck, einfuehrung.js)',
  'zt-wackel':'UNICORN-174: Hand wackelt im Planer-Tipp (Schmuck, stil.css)',
  'zustand-puls':'UNICORN-182: Platzhalter pulsiert leise, solange etwas lädt (aus bei weniger Bewegung, basis.css)',
  'sw-markiert':'UNICORN-179: Zeile „Statt … zu kaufen“ leuchtet nach dem Sprung kurz auf (Hervorhebung, wichtel.html)',
};
const ZEIT={ '.zustand-laedt':'UNICORN-182: Platzhalter erscheint erst nach 300 ms, damit schnelles Laden nicht blitzt (basis.css)', '.halten .fill':'UNICORN-143/186: „Erwachsene“ und „Fertig“ 2 Sekunden halten, die Füllung zeigt die Zeit (Kinder-Ansicht)' };
const ERLAUBT=/^(0m?s|0)$/;

function text(n){
  let t=lies(n);
  if(n.endsWith('.html')) t=[...t.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n')+'\n'+[...t.matchAll(/style="([^"]*)"/g)].map(m=>'x{'+m[1]+'}').join('\n');
  if(n.endsWith('.js')) t=t.replace(/'\s*\+\s*'/g,'');
  return t.replace(/\/\*[\s\S]*?\*\//g,'');
}
// var(--dauer-…, Ersatz) ist erlaubt; der Ersatz gilt nur im Spiel, das basis.css nicht lädt
function ohneVar(v){ let alt; do{ alt=v; v=v.replace(/var\(--(dauer|kurve)-[a-z]+(,[^()]*(\([^()]*\))?[^()]*)?\)/g,'FEST'); }while(v!==alt); return v; }
let anzahl=0;
for(const n of DATEIEN){
  const t=text(n), schlecht=[];
  for(const m of t.matchAll(/([^{};'"]*)\{([^{}]*)\}/g)){
    const sel=m[1].trim();
    for(const d of m[2].matchAll(/(?:^|;)\s*(transition|transition-duration|transition-delay|animation|animation-duration|animation-delay)\s*:\s*([^;]+)/g)){
      anzahl++;
      const wert=ohneVar(d[2]), name=(d[1].startsWith('animation') && (wert.match(/^\s*([a-z][\w-]*)/i)||[])[1])||'';
      const zeiten=(wert.match(/(^|[\s,])(\d*\.?\d+m?s)\b/g)||[]).map(z=>z.trim().replace(/^,/,''));
      const falsch=zeiten.filter(z=>!ERLAUBT.test(z));
      if(!falsch.length) continue;
      if(SCHMUCK[name] || ZEIT[sel]) continue;
      schlecht.push(sel+' { '+d[1]+':'+d[2].trim()+' }');
    }
  }
  ok(!schlecht.length, n+': nur feste Dauern'+(schlecht.length?' ('+schlecht.join(' · ')+')':''));
}
ok(anzahl>30, anzahl+' Bewegungen geprüft');
ok(Object.keys(SCHMUCK).every(k=>DATEIEN.some(n=>text(n).includes('@keyframes '+k))), 'Ausnahmen-Liste ist aktuell (jede Ausnahme gibt es noch)');
ok(/@media \(prefers-reduced-motion:reduce\)/.test(lies('basis.css')) && /@view-transition\{navigation:auto\}/.test(lies('basis.css')), 'basis.css: ein Block für „weniger Bewegung“ und Seitenwechsel mit Überblenden');
ok(/@media \(prefers-reduced-motion:reduce\)/.test(lies('index.html')), 'Übersicht: eigener Block für „weniger Bewegung“');
ok(/\.ansicht\.neu\{animation:bewegung-hoch var\(--dauer-mittel\) ease\}/.test(lies('party.html')) && /kd-rein var\(--dauer-lang,\.38s\) var\(--kurve-feder,cubic-bezier\(\.2,1\.3,\.4,1\)\)/.test(lies('konto.js')), 'Party-Schritt und Anmeldung nutzen die festen Werte (Verhalten gleich)');

const party={format:1,thema:'einhorn',kind:{name:'Mia',alter:5},datum:'2030-06-01',start:'15:00',kinder:6,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}};
const plan={format:1,thema:'einhorn',variante:'a',kinder:6,strecke:1200,stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*.001,lng:10+i*.001,name:'Ort '+i}))};
const WEGE=[
  ['Übersicht', p=>p.goto(B+'/app/index.html')],
  ['Party Überblick', p=>p.goto(B+'/app/party.html?thema=einhorn').then(()=>p.waitForSelector('.held'))],
  ['Party Schritt', p=>p.click('[data-oeffne="einladen"]').then(()=>p.waitForSelector('#einladung'))],
  ['Startklar', p=>p.goto(B+'/app/bereit.html?thema=einhorn')],
  ['Vorausgeher', p=>p.goto(B+'/app/vorausgeher.html?thema=einhorn').then(()=>p.waitForSelector('.fokus'))],
  ['Planer', p=>p.goto(B+'/app/planer.html?thema=einhorn')],
  ['Wichtel', p=>p.goto(B+'/app/wichtel.html').then(()=>p.waitForSelector('#los')).then(()=>p.click('#los'))],
  ['Wichtel Kinder', p=>p.goto(B+'/app/wichtel-kind.html?nr=1&ab=bilder').then(()=>p.waitForSelector('#s-bilder:not([hidden])'))],
];
// Alles, was gerade läuft oder laufen würde: Animationen und Übergänge aller Elemente
const messen=()=>{
  const zu=[], ms=v=>Math.max(...v.split(',').map(x=>parseFloat(x)*(x.trim().endsWith('ms')?1:1000)));
  for(const e of document.querySelectorAll('*')){
    for(const pe of [null,'::before','::after']){
      const s=getComputedStyle(e,pe);
      if(s.animationName!=='none' && ms(s.animationDuration)>120) zu.push((e.id?'#'+e.id:e.className||e.tagName)+(pe||'')+' animation '+s.animationName+' '+s.animationDuration);
      if(ms(s.transitionDuration)>120 && !e.matches('.halten .fill')) zu.push((e.id?'#'+e.id:e.className||e.tagName)+(pe||'')+' transition '+s.transitionDuration);
    }
  }
  for(const a of document.getAnimations()){ const d=a.effect && a.effect.getTiming().duration; if(typeof d==='number' && d>120 && !(a.effect.target && a.effect.target.matches && a.effect.target.matches('.halten .fill'))) zu.push('läuft '+(a.animationName||a.transitionProperty)+' '+d+' ms'); }
  return zu;
};
(async()=>{
  const b=await chromium.launch(), fehler=[];
  const neu=async opt=>{ const c=await b.newContext({viewport:{width:390,height:844}, ...opt}); await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; }); await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort()); const p=await c.newPage(); p.on('pageerror', e=>fehler.push(e.message)); return p; };
  const fuellen=async p=>{ await p.goto(B+'/app/impressum.html'); await p.evaluate(([a,b])=>{ localStorage.clear(); localStorage.setItem('sj.party.einhorn',JSON.stringify(a)); localStorage.setItem('sj.plan.einhorn',JSON.stringify(b)); }, [party, plan]); };

  // ---------- Weniger Bewegung: nichts länger als 120 ms ----------
  const r=await neu({reducedMotion:'reduce'}); await fuellen(r);
  for(const [name, weg] of WEGE){
    await weg(r); await r.waitForTimeout(50);
    const zu=await r.evaluate(messen);
    ok(!zu.length, 'Weniger Bewegung, '+name+': nichts länger als 120 ms'+(zu.length?' ('+zu.slice(0,4).join(' · ')+')':''));
  }
  ok(await r.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--dauer-seite').trim())==='120ms', 'Weniger Bewegung: --dauer-seite wird 120 ms');
  await r.goto(B+'/app/impressum.html'); await r.addScriptTag({url:B+'/app/bewegung.js'});
  const art=await r.evaluate(async()=>{ let gesehen=''; const alt=document.startViewTransition; await Bewegung.wechsel(()=>{ gesehen=document.documentElement.getAttribute('data-bewegung')||'(ohne)'; }, 'vor'); return gesehen; });
  ok(art==='blenden' || art==='(ohne)', 'Weniger Bewegung: Bewegung.wechsel nur als Überblenden ('+art+')');

  // ---------- Bewegung.wechsel ganz (View Transition) und ohne View Transitions: gleicher Endzustand ----------
  const AUFBAU=()=>{ const m=document.querySelector('main'); m.insertAdjacentHTML('beforeend','<section id="a1"><h2>Eins</h2></section><section id="a2" hidden><h2>Zwei</h2></section>'); };
  const ZUSTAND=()=>({ a1:document.getElementById('a1').hidden, a2:document.getElementById('a2').hidden, attr:document.documentElement.getAttribute('data-bewegung') });
  for(const mit of [true,false]){
    const p=await neu({});
    if(!mit) await p.addInitScript(()=>{ delete Document.prototype.startViewTransition; document.startViewTransition=undefined; });
    await p.goto(B+'/app/impressum.html'); await p.addScriptTag({url:B+'/app/bewegung.js'}); await p.evaluate(AUFBAU);
    const hat=await p.evaluate(()=>typeof document.startViewTransition==='function');
    const unterwegs=await p.evaluate(async()=>{
      const zw=document.getElementById('a2'); let klasse='', attr='';
      const v=Bewegung.wechsel(()=>{ document.getElementById('a1').hidden=true; zw.hidden=false; return zw; }, 'vor', {ganz:true});
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      klasse=zw.className; attr=document.documentElement.getAttribute('data-bewegung')||'';
      const wert=await v; return { klasse, attr, wert:wert && wert.id };
    });
    const ende=await p.evaluate(ZUSTAND);
    ok(hat===mit, (mit?'Mit':'Ohne')+' View Transitions im Test-Browser');
    ok(ende.a1===true && ende.a2===false && ende.attr===null && unterwegs.wert==='a2', (mit?'Mit':'Ohne')+' View Transitions: gleicher Endzustand, Promise liefert den neuen Bereich');
    ok(mit ? unterwegs.attr==='vor' : unterwegs.klasse==='bewegung-vor', (mit?'Mit View Transitions: <html data-bewegung="vor"> während des Wechsels':'Ohne: neuer Bereich bekommt kurz .bewegung-vor ('+unterwegs.klasse+')'));
    await p.waitForTimeout(400);
    ok(await p.evaluate(()=>document.getElementById('a2').className===''), (mit?'Mit':'Ohne')+': danach keine Bewegungs-Klasse mehr');
    // Fehler in aendern(): Promise lehnt ab, kein unbehandelter Fehler, Seite bleibt bedienbar
    const abgelehnt=await p.evaluate(()=>Bewegung.wechsel(()=>{ throw new Error('kaputt'); }, 'zurueck', {ganz:true}).then(()=>false, e=>e.message==='kaputt'));
    ok(abgelehnt, (mit?'Mit':'Ohne')+': Fehler in aendern() kommt als abgelehntes Promise');
    const unbekannt=await p.evaluate(async()=>{ let a=''; await Bewegung.wechsel(()=>{ a=document.documentElement.getAttribute('data-bewegung')||''; }, 'quer', {ganz:true}); return a; });
    ok(mit ? unbekannt==='blenden' : unbekannt==='', (mit?'Mit':'Ohne')+': unbekannte Art wird „blenden“');
    // zwei Wechsel kurz hintereinander: Endzustand vom zweiten
    const zwei=await p.evaluate(async()=>{ const a=document.getElementById('a1'), z=document.getElementById('a2');
      const x=Bewegung.wechsel(()=>{ a.hidden=false; z.hidden=true; }, 'zurueck', {ganz:true}), y=Bewegung.wechsel(()=>{ a.hidden=true; z.hidden=false; }, 'vor', {ganz:true});
      await Promise.all([x,y]); return [a.hidden, z.hidden, document.documentElement.getAttribute('data-bewegung')]; });
    ok(zwei[0]===true && zwei[1]===false && zwei[2]===null, (mit?'Mit':'Ohne')+': zwei Wechsel hintereinander enden im zweiten Zustand');
    // Standard (ohne {ganz:true}): sofort geändert, auch wenn es View Transitions gibt; nur der neue Bereich bewegt sich, nimmt solange keine Tipps an
    const sofort=await p.evaluate(()=>{ const a=document.getElementById('a1'), z=document.getElementById('a2'); a.hidden=false; z.hidden=true;
      const v=Bewegung.wechsel(()=>{ a.hidden=true; z.hidden=false; return z; }, 'vor'); const gleich=[a.hidden, z.hidden].join();
      return Promise.resolve(v).then(()=>({ gleich, klasse:z.className, attr:document.documentElement.getAttribute('data-bewegung'), tipp:getComputedStyle(z).pointerEvents })); });
    ok(sofort.gleich==='true,false' && sofort.klasse==='bewegung-vor' && sofort.attr===null && sofort.tipp==='none', (mit?'Mit':'Ohne')+' View Transitions: Standard ändert sofort, nur der neue Bereich bewegt sich ('+JSON.stringify(sofort)+')');
    await p.context().close();
  }

  // ---------- Seitenwechsel: Überblenden zwischen Seiten mit basis.css, kein Fehler beim Weg ins Spiel oder zur Landingpage ----------
  {
    const s=await neu({}); await s.context().addInitScript(()=>{ addEventListener('pagereveal', e=>{ try{ sessionStorage.setItem('vt', e.viewTransition?'ja':'nein'); }catch(x){} }); });
    const s2=await s.context().newPage(); const fe=[]; s2.on('pageerror', e=>fe.push(s2.url().split('/').pop()+': '+e.message));
    const geh=async (von, nach)=>{ await s2.goto(B+'/app/'+von); await s2.waitForTimeout(200); await s2.evaluate(u=>{ sessionStorage.removeItem('vt'); location.href=u; }, B+nach); await s2.waitForLoadState('load'); await s2.waitForTimeout(600); return s2.evaluate(()=>sessionStorage.getItem('vt')); };
    ok(await geh('impressum.html','/app/datenschutz.html')==='ja', 'Seitenwechsel Impressum → Datenschutz: mit Überblenden');
    ok(await geh('wichtel.html','/app/wichtel-kind.html?nr=1')==='ja', 'Seitenwechsel Wichtel → Kinder-Ansicht: mit Überblenden');
    for(const ziel of ['/app/spiel.html?thema=einhorn','/app/landing.html']) await geh('party.html?thema=einhorn', ziel);
    ok(await geh('party.html?thema=einhorn','/wichtel/')==='ja', 'Seitenwechsel zur Wichtel-Landingpage: mit Überblenden (UNICORN-226)');
    ok(!fe.length, 'Seitenwechsel ins Spiel und zu den Landingpages ohne Fehler'+(fe.length?' ('+fe.join(' | ')+')':''));
    await s2.goto(B+'/app/impressum.html');
    ok(await s2.evaluate(()=>[Bewegung.mitBasis(location.origin+'/app/party.html'), Bewegung.mitBasis(location.origin+'/app/'), Bewegung.mitBasis(location.origin+'/app/spiel.html'), Bewegung.mitBasis(location.origin+'/wichtel/'), Bewegung.mitBasis(location.origin+'/wichtel/kacheln/g1.jpg'), Bewegung.mitBasis('https://www.paypal.com/')].join())==='true,true,false,true,false,false', 'Bewegung.mitBasis kennt die Seiten mit basis.css');
    await s.context().close();
  }

  // ---------- Keine Layout-Verschiebung beim Wechsel (Party-Schritt, Wichtel-Schritt) ----------
  const p=await neu({}); await fuellen(p);
  const cls=async (start, tun)=>{ await start(); await p.evaluate(()=>{ window.__cls=0; new PerformanceObserver(l=>{ for(const e of l.getEntries()) if(!e.hadRecentInput) window.__cls+=e.value; }).observe({type:'layout-shift'}); }); await tun(); await p.waitForTimeout(700); return p.evaluate(()=>window.__cls); };
  const c1=await cls(()=>p.goto(B+'/app/party.html?thema=einhorn').then(()=>p.waitForSelector('.held')), ()=>p.click('[data-oeffne="einladen"]'));
  ok(c1===0, 'Party: Schritt öffnen ohne Layout-Verschiebung ('+c1+')');
  const c2=await cls(()=>p.goto(B+'/app/wichtel.html').then(()=>p.waitForSelector('#los')), ()=>p.click('#los'));
  ok(c2===0, 'Wichtel: Schritt wechseln ohne Layout-Verschiebung ('+c2+')');
  ok(!fehler.length, 'keine Seitenfehler'+(fehler.length?': '+fehler.join(' | '):''));
  await b.close();
  if(f){ console.log(f+' Fehler'); process.exit(1); } else console.log('alles ok');
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
