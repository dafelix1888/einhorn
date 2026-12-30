// Am Ende eines Trailers stehen echte Knöpfe (UNICORN-525, Felix 29. Dezember: „die trailer fordern einen ja ganz zum schluss auf ‚Route für eure
// Straße planen‘ zu klicken“). Vorher war der Knopf nur gemalt, ein Tipp darauf schloss den Film. Baustein: app/film-ende.js.
//  1. Film: Der gemalte Knopf ist in jedem Trailer dort und dann zu sehen, wo der echte darüber liegt (Farbe im Video nachgemessen).
//  2. Startseite, Landingpages, App: am Ende zwei Wege mit richtigem Ziel, alles im Bild, nichts überdeckt sich.
//  3. Tipp auf den gemalten Knopf, Tastatur, „Noch einmal ansehen“, Zurück vom Planer, schon angefangen, Baustein fehlt.
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const W=(process.env.BASIS||'http://localhost:8765')+'/', R=path.join(__dirname,'..'), L=p=>fs.readFileSync(path.join(R,p),'utf8');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const themen=JSON.parse(L('app/themen/index.json')).themen.filter(t=>t.status==='verfuegbar' && t.trailer && fs.existsSync(path.join(R,t.id,'index.html')));
for(const s of ['start/index.html','index.html'].concat(themen.map(t=>t.id+'/index.html'))) ok(L(s).split('<script src="/app/film-ende.js" defer></script>').length===2, s+': film-ende.js einmal eingebunden');
ok(/'\.\/film-ende\.js'/.test(L('app/sw.js')) && /<script src="film-ende\.js"><\/script>/.test(L('app/index.html')), 'App: eingebunden, liegt auch für unterwegs bereit');
const PLAN=(th,mehr)=>Object.assign({format:1, thema:th, variante:'a', kinder:7, adresse:'Musterweg 1', strecke:800, stand:'x', stationen:Array.from({length:7},(_,i)=>({lat:53.55+i*.0006, lng:9.95, name:i?'Platz '+i:'Haustür'}))}, mehr);
const LAND='.trailer-fenster:not([hidden])', APP='#trailer-fenster:not([hidden])';

(async()=>{
  const b=await chromium.launch(), err=[];
  // Film nachgestellt: Länge 30 s, die Uhr stellt der Test (window.uhr), nichts wird geladen
  const auf=async(adresse, {w=390, h=664, stand={}, ohne=false}={})=>{
    const c=await b.newContext({viewport:{width:w,height:h}, hasTouch:true, reducedMotion:'reduce'}); c.setDefaultTimeout(20000);
    await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>r.abort()); await c.route(/\.mp4/, r=>r.abort()); if(ohne) await c.route(/film-ende\.js/, r=>r.abort());
    await c.addInitScript(([stand])=>{ window.KONTO_TEST={url:'',key:''}; for(const k in stand) if(!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(stand[k]));
      window.gemessen=JSON.parse(sessionStorage.getItem('gemessen')||'[]'); Object.defineProperty(window,'marketer',{get:()=>({track:(n,p)=>{ window.gemessen.push([n,p||{}]); sessionStorage.setItem('gemessen',JSON.stringify(window.gemessen)); }}), set(){}});
      const V=HTMLMediaElement.prototype; window.uhr=0; window.spielt=0; V.play=function(){ window.spielt++; return Promise.resolve(); }; V.pause=function(){};
      Object.defineProperty(V,'duration',{get:()=>30}); Object.defineProperty(V,'currentTime',{get:()=>window.uhr, set:x=>{ window.uhr=x; }}); Object.defineProperty(V,'ended',{get:()=>window.uhr>=30});
      window.addEventListener('error', e=>{ if(e.target && e.target.tagName==='VIDEO') e.stopImmediatePropagation(); }, true); }, [stand]);
    const p=await c.newPage(); p.on('pageerror', e=>err.push(adresse+': '+e.message)); await p.goto(W+'app/impressum.html'); await p.goto(W+adresse, {waitUntil:'load'}); return p; };
  const zeit=(p,film,t)=>p.evaluate(([s,t])=>{ window.uhr=t; const v=document.querySelector(s+' video'); v.dispatchEvent(new Event('timeupdate')); if(t>=30) v.dispatchEvent(new Event('ended')); }, [film,t]);
  const oeffnen=async(p,knopf,film)=>{ if(knopf==='#l-film') await p.waitForFunction(()=>location.hash && document.getElementById('l-film').dataset.geschichte===location.hash.slice(1)); const k=p.locator(knopf).first(); await k.waitFor(); await k.scrollIntoViewIfNeeded(); await k.click(); await p.waitForSelector(film); };
  const gemessen=(p,n)=>p.evaluate(n=>window.gemessen.filter(x=>x[0]===n).map(x=>[x[1].ziel||'',x[1].thema||'',x[1].ort||''].join(':')), n);
  const lage=(p,film)=>p.evaluate(s=>{ const k=document.querySelector(s), q=e=>e.getBoundingClientRect(), drin=r=>r.left>=0 && r.top>=0 && r.right<=innerWidth+.5 && r.bottom<=innerHeight+.5;
    const a=[...k.querySelectorAll('.film-ende a')], n=k.querySelector('.film-noch'), z=k.querySelector('.zu,.zu-hinweis'), rn=n&&q(n), rz=z&&q(z), bl=k.querySelector('.film-ende'), v=k.querySelector('video'), rv=q(v), fh=Math.min(rv.height, rv.width*16/9), mitte=rv.top+rv.height/2;
    return {wege:a.map(x=>x.textContent+' > '+new URL(x.href).pathname.split('/').pop()+new URL(x.href).search), marken:[...k.querySelectorAll('.film-ende .weg-marke')].map(x=>x.textContent).join('|'), drin:a.every(x=>drin(q(x))) && !!n && drin(rn), hoch:a.concat(n||[]).every(x=>q(x).height>=44), frei:!!rn && !!rz && rn.right<=rz.left, fokus:document.activeElement===a[0],
      deckt:!!bl && q(bl).top<=mitte+fh*.165 && q(bl).bottom>=innerHeight-1, breit:document.documentElement.scrollWidth<=innerWidth}; }, film);

  // 1. Der gemalte Knopf im Video: Gelb an vier Stellen der Fläche, die der echte Knopf abdeckt, von 2,8 s vor Schluss an
  const gemalt=async (t, stellen=[[.16,.705],[.16,.745],[.5,.698],[.5,.752]], zeiten=[2.8,1.6,.2])=>{
    const c=await b.newContext(); const p=await c.newPage(); await p.goto(W+'app/impressum.html');
    const r=await p.evaluate(async ([src,stellen,zeiten])=>{ const v=document.createElement('video'); v.muted=true; v.src=URL.createObjectURL(await (await fetch(src)).blob()); await new Promise((j,n)=>{ v.onloadeddata=j; v.onerror=()=>n(new Error('Video lädt nicht')); });
      const k=document.createElement('canvas'); k.width=v.videoWidth; k.height=v.videoHeight; const x=k.getContext('2d',{willReadFrequently:true}), aus=[];
      for(const vor of zeiten){ await new Promise(j=>{ v.onseeked=j; v.currentTime=v.duration-vor; }); x.drawImage(v,0,0);
        aus.push(stellen.filter(([a,b])=>{ const d=x.getImageData(Math.round(k.width*a), Math.round(k.height*b),1,1).data; return d[0]>225 && d[1]>170 && d[2]<130; }).length); }
      return {aus, format:k.width+' × '+k.height}; }, [W+'app/'+t.trailer, stellen, zeiten]);
    ok(r.format==='720 × 1280' && r.aus.every(n=>n>=3), t.id+': der gemalte Knopf liegt in den letzten Sekunden da, wo der echte ist ('+r.aus.join(', ')+' von 4 Stellen gelb)'); await c.close(); };

  // 2. Alle Seiten: die zwei Wege am Ende
  // Startseite (UNICORN-540): ein Weg, Papier oder Tablet kommt erst nach der Route. Sonst beide Wege.
  const S=(th,start)=>start ? 'Route für eure Straße planen > planer.html?thema='+th+'&ziel=wahl' : 'Route für eure Straße planen > planer.html?thema='+th+'&ziel=karten|Ganze Party planen > planer.html?thema='+th;
  const ende=async(adresse,knopf,film,th,name,groesse)=>{
    const p=await auf(adresse, groesse); await oeffnen(p,knopf,film); await zeit(p,film,30); const r=await lage(p,film);
    const st=knopf==='#l-film'; ok(r.wege.join('|')===S(th,st) && r.marken===(st ? '' : 'Ohne Tablet, ihr lest vor|Mit Tablet, die Figur spricht'), name+': am Ende '+(st ? 'die Route dieser Geschichte' : 'beide Wege dieser Geschichte, mit derselben Marke wie überall')+' ('+r.wege.length+')');
    ok(r.drin && r.hoch && r.frei && r.breit && r.fokus, name+' '+(groesse?groesse.w+' × '+groesse.h:'390 × 664')+': alles im Bild, mindestens 44 px, nichts überdeckt sich, Fokus auf dem Hauptknopf '+(r.drin&&r.hoch&&r.frei&&r.fokus?'':JSON.stringify(r)));
    ok(r.deckt, name+': das Blatt deckt den gemalten Knopf zu'); await p.context().close(); };

  // 3. Verhalten
  const verhalten=async(adresse,knopf,film,th,name,zurueckZu)=>{
    const p=await auf(adresse); await oeffnen(p,knopf,film); const stelle=await p.evaluate(()=>scrollY); await zeit(p,film,20); ok(!(await p.locator('.film-tipp').count()), name+': mitten im Film liegt nichts über dem Bild');
    await zeit(p,film,28); const t=await p.evaluate(()=>{ const r=document.querySelector('.film-tipp').getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2}; });
    const st=knopf==='#l-film', plan='**/planer.html?thema='+th+'&ziel='+(st ? 'wahl' : 'karten'); await p.mouse.click(t.x,t.y); await p.waitForURL(plan); ok(true, name+': Tipp auf den gemalten Knopf öffnet den Planer dieser Geschichte');
    ok((await gemessen(p,'cta_clicked')).filter(x=>/^(schnellstart|route):\w*:trailer$/.test(x)).length===1, name+': gemessen als cta_clicked mit ort trailer');
    await p.goBack({waitUntil:'load'}); await p.waitForTimeout(250); ok(zurueckZu.test(p.url()) && !(await p.locator(film).count()) && await p.evaluate(()=>document.documentElement.style.overflow)==='', name+': Zurück führt auf die Seite, nicht noch einmal in den Film');
    await p.waitForFunction(y=>Math.abs(scrollY-y)<=2 && history.scrollRestoration==='auto', stelle, {timeout:6000}).catch(()=>{}); const da=await p.evaluate(()=>[Math.round(scrollY),history.scrollRestoration]); ok(Math.abs(da[0]-stelle)<=2 && da[1]==='auto', name+': und zwar an die Stelle, an der ihr wart ('+stelle+' → '+da.join(' px, ')+', UNICORN-540)');
    // Noch einmal ansehen, dann mit der Tastatur weiter
    await oeffnen(p,knopf,film); await zeit(p,film,30); const vor=await p.evaluate(()=>window.spielt), fertig=(await gemessen(p,'trailer_completed')).length; await p.click('.film-noch');
    ok(!(await p.locator('.film-ende').count()) && await p.evaluate(()=>window.uhr)===0 && await p.evaluate(()=>window.spielt)===vor+1, name+': „Noch einmal ansehen“ spielt von vorn');
    await zeit(p,film,30); ok((await gemessen(p,'trailer_completed')).length===fertig && await p.locator('.film-ende').count()===1, name+': beim zweiten Mal stehen die Knöpfe wieder da, gezählt wird nur einmal');
    await p.keyboard.press('Enter'); await p.waitForURL(plan); ok(true, name+': Enter nimmt den Hauptknopf'); await p.context().close(); };

  const mitStand=async()=>{
    let p=await auf('piraten/', {stand:{'sj.plan.piraten':PLAN('piraten',{weg:'schnell'})}}); await oeffnen(p,'.held .trailer',LAND); await zeit(p,LAND,30); let r=await lage(p,LAND);
    ok(r.wege.length===1 && /^Weiter: /.test(r.wege[0]) && !r.marken, 'Landingpage, schon angefangen: ein Knopf „'+r.wege[0]+'“'); await p.context().close();
    p=await auf('app/#/abenteuer/dino', {stand:{'sj.party.dino':{format:1,thema:'dino',kind:{name:'Mia',alter:6},kinder:6,datum:'2999-01-01',start:'15:00',ort:'draussen',material:'kauf',erledigt:{},einkauf:{}}}}); await oeffnen(p,'#probe',APP); await zeit(p,APP,30); r=await lage(p,APP);
    ok(r.wege.length===1 && r.wege[0]==='Zur Party > party.html?thema=dino', 'App mit Party: ein Knopf „'+r.wege[0]+'“'); await p.context().close(); };
  const ohneBaustein=async()=>{
    for(const [a,k,film] of [['#dino','#l-film','.film'],['ritter/','.held .trailer',LAND]]){ const p=await auf(a,{ohne:true}); await oeffnen(p,k,film); await zeit(p,film,30); await p.waitForTimeout(250); ok(!(await p.locator(film).count()), (a[0]==='#' ? 'Startseite' : a)+': fehlt der Baustein, geht der Film am Ende zu wie früher'); await p.context().close(); }
};
  // Start-Trailer der ganzen Plattform (UNICORN-522): Er nennt keine Geschichte. Seine Knöpfe führen auf derselben Seite zur Wahl, der Film ist dann zu und aus dem Verlauf.
  const startTrailer=async()=>{ if(!fs.existsSync(path.join(R,'start/trailer.mp4'))) return;
    for(const [w,h] of [[390,664],[1440,800],[320,568]]){ const p=await auf('',{w,h}); await oeffnen(p,'.start-film','.film'); await zeit(p,'.film',30); const r=await lage(p,'.film');
      ok(r.wege.map(x=>x.split(' > ')[0]).join('|')==='Geschichte aussuchen' && !r.marken && r.drin && r.frei && r.fokus && r.deckt, 'Start-Trailer, '+w+' × '+h+': am Ende „Geschichte aussuchen“, alles im Bild'); await p.context().close(); }
    for(const tipp of [1,0]){ const p=await auf(''); await oeffnen(p,'.start-film','.film'); await zeit(p,'.film',28); const zuFrueh=await p.locator('.film-tipp').count(); await zeit(p,'.film',29.2);
      if(tipp){ const q=await p.evaluate(()=>{ const r=document.querySelector('.film-tipp').getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]; }); await p.mouse.click(...q); } else { await zeit(p,'.film',30); await p.click('.film-ende .film-knopf'); }
      await p.waitForFunction(()=>location.hash==='#geschichten' && !document.querySelector('.film')); await p.waitForTimeout(150); const r=await p.evaluate(()=>({roll:document.documentElement.style.overflow, da:[...document.querySelectorAll('.karte-wahl')].every(e=>{ const q=e.getBoundingClientRect(); return q.top>=0 && q.bottom<=innerHeight; })}));
      ok(!zuFrueh && !r.roll && r.da && (await gemessen(p,'cta_clicked')).join()==='geschichten::trailer', 'Start-Trailer: '+(tipp?'Tipp auf „Sucht euch eine Geschichte aus“':'„Geschichte aussuchen“')+' schließt den Film und zeigt die vier Geschichten');
      await p.goBack(); await p.waitForTimeout(200); ok(!(await p.locator('.film').count()) && new URL(p.url()).hash==='' && /8765\/$|\/$/.test(p.url()), 'Start-Trailer: Zurück führt an den Anfang der Seite, nicht in den Film'); await p.context().close(); } };

  const [E,P,D,T]=['einhorn','piraten','dino','ritter'];
  const alles=[...themen.map(t=>()=>gemalt(t)), ...(fs.existsSync(path.join(R,'start/trailer.mp4')) ? [()=>gemalt({id:'Start-Trailer', trailer:'../start/trailer.mp4'}, [[.16,.785],[.16,.83],[.5,.78],[.5,.835]], [1,.6,.2])] : []),
    ...themen.map(t=>()=>ende('#'+t.id,'#l-film','.film',t.id,'Startseite, '+t.id)), ...themen.map(t=>()=>ende(t.id+'/','.held .trailer',LAND,t.id,t.id+' Landingpage')), ()=>ende('app/#/abenteuer/dino','#probe',APP,D,'App'),
    ...[[320,568],[390,844],[844,390],[1440,800]].flatMap(([w,h])=>[()=>ende('#'+P,'#l-film','.film',P,'Startseite',{w,h}), ()=>ende('dino/','.held .trailer',LAND,D,'Landingpage',{w,h})]),
    ()=>verhalten('#'+P,'#l-film','.film',P,'Startseite',/\/#piraten$/), ()=>verhalten('ritter/','.held .trailer',LAND,T,'Landingpage',/\/ritter\/$/), ()=>verhalten('app/#/abenteuer/einhorn','#probe',APP,E,'App',/#\/abenteuer\/einhorn$/), mitStand, ohneBaustein, startTrailer];
  const arbeiter=async()=>{ for(let x; (x=alles.shift());) await x(); }; const r=await Promise.allSettled([1,2,3,4].map(arbeiter)); r.filter(x=>x.status==='rejected').forEach(x=>ok(false, String(x.reason&&x.reason.message).slice(0,300)));
  ok(!err.length, 'keine JS-Fehler '+err.slice(0,3).join(' | '));
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
