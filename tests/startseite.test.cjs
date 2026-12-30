// Startseite schatzweg.de (UNICORN-540, vorher MAR-176, MAR-182, UNICORN-525): vier Geschichten vorn, je eine Szene über den ganzen Bildschirm.
// 1. Daten: Die Seite ist genau das, was tools/startseite.cjs aus app/themen/index.json („startseite“: die vier Plätze, bestimmt Felix), den Touren und
//    dem Steckbrief baut. Ändern sich Alter, Preis-Wort, Zeiten oder Kosten, wird der Test rot, bis die Seite neu gebaut ist.
// 2. Browser: erster Bildschirm mit allen vier Karten und dem Start-Trailer, auch mit offener Cookie-Frage; Tipp auf eine Karte führt in ihre Szene und
//    „Zurück“ wieder nach oben; die Leiste nennt in jeder Szene den nächsten Schritt; die Szenen bewegen sich beim Scrollen, bei „weniger Bewegung“
//    und ohne Skript stehen sie fertig da; Trailer; Menü mit Begonnenem; Bommi nur in der Fußzeile; nichts ragt heraus, Tippflächen ab 44 px.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const W=p=>path.join(__dirname,'..',p), R=p=>fs.readFileSync(W(p),'utf8'), J=p=>JSON.parse(R(p));
const B=(process.env.BASIS||'http://localhost:8765'), ADRESSE='/start/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };

const html=R('start/index.html'), css=R('start/start.css'), idx=J('app/themen/index.json'), VIER=idx.startseite, NAME={einhorn:'Einhorn',piraten:'Piraten',dino:'Dino',ritter:'Ritter'};
let neu={}; try{ neu=require(W('tools/startseite.cjs')).bauen(); }catch(e){ console.log(e.message); }
for(const s of ['start/index.html','index.html']) ok(neu[s]===R(s), s+' passt zu Daten und Vorlage (sonst: node tools/startseite.cjs)');
ok(VIER.length===4 && new Set(VIER).size===4 && VIER.every(id=>(idx.themen.find(t=>t.id===id)||{}).status==='verfuegbar'), 'Vier Plätze, alle spielbar: '+VIER.join(', '));
{ // Die Reihenfolge und Auswahl in den Daten bestimmt die Seite. Was nicht geht, sagt der Bau, statt eine halbe Seite zu schreiben.
  const datei=W('app/themen/index.json'), echt=fs.readFileSync, versuch=l=>{ fs.readFileSync=(p,o)=>{ const t=echt(p,o); if(path.resolve(String(p))!==datei) return t; const j=JSON.parse(t); j.startseite=l; return JSON.stringify(j); }; try{ return require(W('tools/startseite.cjs')).bauen()['index.html']; }catch(e){ return 'Fehler: '+e.message; }finally{ fs.readFileSync=echt; } };
  const x=versuch(['ritter','dino','piraten','einhorn']); ok((x.match(/<section class="welt" id="(\w+)"/g)||[]).map(m=>/id="(\w+)/.exec(m)[1]).join()==='ritter,dino,piraten,einhorn', 'Andere Reihenfolge in den Daten: andere Reihenfolge auf der Seite');
  ok(/genau vier/.test(versuch(['einhorn','dino','ritter'])) && /genau vier/.test(versuch(['einhorn','einhorn','dino','ritter'])) && /noch nicht spielbar/.test(versuch(['einhorn','dino','ritter','weltraum'])), 'Drei, doppelte oder nicht spielbare Geschichten: Der Bau hält an'); }
for(const id of VIER){ const t=idx.themen.find(x=>x.id===id), s=(html.split('<section class="welt" id="'+id+'"')[1]||'').split('</section>')[0], z=(html.split('<div class="zeile" data-welt="'+id+'">')[1]||'').split('</div>')[0];
  ok(s.includes('<h2>'+t.titel+'</h2>') && s.includes('data-film="/app/'+t.trailer+'"') && s.includes('data-filmbild="/app/'+t.trailerBild+'"') && fs.existsSync(W('app/'+t.trailer)), id+': Szene mit Titel „'+t.titel+'“ und eigenem Trailer');
  ok(z.includes('href="/'+id+'/"') && z.includes('href="/app/planer.html?thema='+id+'&amp;ziel=wahl"') && z.includes('data-ziel="route"'), id+': am Ende der Weg zur Seite und zur Route'); }
{ const t=J('start/trailer.json'), l=Math.round(t.sekunden); ok(['trailer.mp4','trailer.jpg'].every(x=>fs.existsSync(W('start/'+x))) && html.includes('data-trailer="/start/trailer.mp4"') && html.includes('Trailer '+Math.floor(l/60)+':'+String(l%60).padStart(2,'0')), 'Start-Trailer oben, Länge wie im Film ('+l+' s)'); }
{ const rest=html.replace(/<script[\s\S]*?<\/script>/g,'').replace(/<!--[\s\S]*?-->/g,'').replace(/<nav aria-label="Adventszeit">[\s\S]*?<\/nav>/,''); ok(/<nav aria-label="Adventszeit">/.test(html) && !/bommi|wichtel|advent/i.test(rest), 'Bommi nur in der Fußzeile (MAR-182)'); }
ok(['einhorn','piraten','dino','ritter','wichtel'].every(id=>html.includes('href="/'+id+'/"')), 'Fuß nennt alle Seiten');
ok(!/fonts\.googleapis|fonts\.gstatic/.test(html+css) && /<script src="\/app\/weitermachen\.js"/.test(html), 'keine Schrift von Google, das Menü liest /app/weitermachen.js');
{ const farben=css.replace(/url\([^)]*\)/g,'').replace(/#(geschichten|schnellstart|party|welten|blende)\b/g,'').replace(/#000\b/g,'').match(/#[0-9a-f]{3,8}\b|rgba?\((?!0,0,0,\.18)[^)]*\)|hsla?\(/gi)||[]; ok(!farben.length, 'start.css ohne eigene Farbwerte, alle in app/basis.css (HPM-2 C1, UNICORN-537)'+(farben.length?': '+farben.join(' '):'')); }
{ const l=[...html.matchAll(/(?:src|href)="(\/[^"#?]+\.(?:webp|svg|jpg|png|mp3|css|js))"|url\((\/[^)]+)\)/g)].map(m=>m[1]||m[2]), weg=[...new Set(l)].filter(p=>!fs.existsSync(W(p.slice(1)))); ok(l.length>40 && !weg.length, 'alle '+new Set(l).size+' Bilder und Dateien der Seite gibt es'+(weg.length?': '+weg.join(', '):'')); }
{ const unten=[...html.slice(html.indexOf('id="welten"')).matchAll(/<img [^>]*>/g)].map(m=>m[0]); ok(unten.length>30 && unten.every(b=>/loading="lazy"/.test(b)), 'Bilder unter dem ersten Bildschirm laden erst beim Scrollen ('+unten.length+')');
  const oben=[...new Set([...html.slice(0,html.indexOf('id="welten"')).matchAll(/src="(\/[^"]+\.webp)"|url\((\/[^)]+)\)/g)].map(m=>m[1]||m[2]))].reduce((s,p)=>s+fs.statSync(W(p.slice(1))).size,0); ok(oben<420*1024, 'Bilder des ersten Bildschirms zusammen unter 420 KB ('+Math.round(oben/1024)+' KB)'); }

(async()=>{
  const b=await chromium.launch(), fehler=[];
  async function seite(w, h, {frage=false, daten=null, hash='', ruhig=false, ohneJs=false, pfad=ADRESSE}={}){
    const c=await b.newContext({viewport:{width:w,height:h}, javaScriptEnabled:!ohneJs, reducedMotion:ruhig?'reduce':'no-preference'}); if(frage) await c.addInitScript(()=>{ window.EINWILLIGUNG_TEST=1; });
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    const p=await c.newPage(); p.on('pageerror',e=>fehler.push(e.message));
    if(daten){ await p.goto(B+'/app/recht.js'); await p.evaluate(d=>{ for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, daten); }
    await p.goto(B+pfad+hash, {waitUntil:'load'}); if(!ohneJs) await p.waitForFunction(()=>getComputedStyle(document.documentElement).getPropertyValue('--oben')!==''); return {p, c};
  }
  const inSzene=(p,id,q)=>p.evaluate(([id,q])=>{ const e=document.getElementById(id), H=e.querySelector('.buehne').offsetHeight; scrollTo(0, e.offsetTop+document.getElementById('welten').offsetTop+q*1.35*H); // Der Nachlauf dauert je nach Rechner verschieden lang: warten, bis sich in der Szene nichts mehr verschiebt
    return new Promise(fertig=>{ let alt='', still=0; const ende=performance.now()+6000, bild=()=>{ const t=[...e.querySelectorAll('[data-t],[data-t] li,.seekarte img')].map(x=>x.style.transform+x.style.opacity).join(); still=t===alt?still+1:0; alt=t; still>=6 || performance.now()>ende ? setTimeout(fertig,60) : requestAnimationFrame(bild); }; setTimeout(()=>requestAnimationFrame(bild),60); }); },[id,q]);
  const breit=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  const klein=p=>p.evaluate(()=>[...document.querySelectorAll('button,.knopf-gelb,.rahmen,.kopf-konto,.mehr,summary,.fuss ul a,.zeile .ganz,.l-mehr,.karte-wahl')].filter(e=>{ const q=e.getBoundingClientRect(), s=getComputedStyle(e); return q.width>0 && s.visibility!=='hidden' && s.display!=='none' && q.height<43.5; }).map(e=>e.textContent.trim().slice(0,24)));

  await Promise.all([
    // Erster Bildschirm: Überschrift, Trailer, Frage und alle vier Karten ohne Scrollen
    ...[[1440,900],[1280,640],[1024,768],[768,1024],[430,932],[390,664],[360,640]].map(([w,h])=>async()=>{ const {p,c}=await seite(w,h);
      const r=await p.evaluate(()=>{ const q=s=>document.querySelector(s).getBoundingClientRect(), k=[...document.querySelectorAll('.karte-wahl')].map(e=>e.getBoundingClientRect()); return {n:k.length, unten:Math.round(Math.max(...k.map(x=>x.bottom))), h1:q('h1').bottom, film:q('.start-film'), da:k.every(x=>x.height>=90), namen:[...document.querySelectorAll('.karte-wahl')].map(e=>e.dataset.geschichte).join(), links:Math.abs(q('h1').left-k[0].left)}; });
      ok(r.n===4 && r.unten<=h && r.da && r.namen===VIER.join() && r.links<=2 && r.film.top>=r.h1-1 && r.film.right<=w && r.film.height>=44, w+' × '+h+': Überschrift, Trailer und alle vier Geschichten ohne Scrollen (bis '+r.unten+' px)');
      ok(await breit(p)<=0, w+' px: nichts ragt heraus'); await c.close(); }),
    // Erster Besuch: Die Cookie-Frage steht unten, alle vier Karten bleiben darüber, die Leiste auch (Randfall 14)
    ...[[390,664],[360,640],[414,736]].map(([w,h])=>async()=>{ const {p,c}=await seite(w,h,{frage:true}); await p.waitForSelector('.ew:not([hidden])'); await p.waitForTimeout(250);
      const r=await p.evaluate(()=>{ const o=document.querySelector('.ew').getBoundingClientRect().top, k=[...document.querySelectorAll('.karte-wahl')].map(e=>e.getBoundingClientRect()); return {o:Math.round(o), u:Math.round(Math.max(...k.map(x=>x.bottom))), h:Math.min(...k.map(x=>x.height))}; });
      ok(r.u<=r.o && r.h>=70, w+' × '+h+', Cookie-Frage offen: alle vier Karten darüber ('+r.u+' von '+r.o+' px)');
      await inSzene(p, VIER[0], .5); const l=await p.evaluate(()=>[document.querySelector('.leiste').getBoundingClientRect().bottom, document.querySelector('.ew').getBoundingClientRect().top]); ok(l[0]<=l[1], w+' × '+h+': die Leiste liegt über der Cookie-Frage');
      await p.click('.ew button:has-text("Ablehnen")'); await p.waitForTimeout(700); ok(await p.evaluate(()=>innerHeight-document.querySelector('.leiste').getBoundingClientRect().bottom)<20, w+' × '+h+': danach rückt sie nach unten'); await c.close(); }),
    // Tipp auf eine Karte: in die Szene, die Leiste nennt den nächsten Schritt, Zurück führt nach oben
    async()=>{ const {p,c}=await seite(390,664);
      for(const id of VIER){ await p.click('.karte-wahl[data-geschichte="'+id+'"]'); await p.waitForFunction(id=>location.hash==='#'+id && !document.getElementById('blende').style.cssText, id);
        const r=await p.evaluate(id=>({y:Math.round(document.getElementById(id).getBoundingClientRect().top), name:document.getElementById('l-name').textContent, plan:document.getElementById('l-knopf').getAttribute('href'), mehr:document.getElementById('l-mehr').getAttribute('href'), film:document.getElementById('l-film').dataset.trailer, da:document.getElementById('leiste').classList.contains('da')}), id);
        ok(Math.abs(r.y)<=1 && r.da && r.name===NAME[id] && r.plan==='/app/planer.html?thema='+id+'&ziel=wahl' && r.mehr==='/'+id+'/' && r.film==='/app/'+idx.themen.find(t=>t.id===id).trailer, id+': Karte führt in die Szene, Leiste „'+r.name+'“ mit Route, Trailer und „Mehr dazu“');
        await p.goBack(); await p.waitForTimeout(150); ok(await p.evaluate(()=>scrollY)===0, id+': Zurück führt wieder nach oben'); }
      ok(await p.waitForFunction(()=>{ const l=document.getElementById('leiste'); return !l.classList.contains('da') && l.inert && getComputedStyle(l).visibility==='hidden'; },null,{timeout:3000}).then(()=>true,()=>false), 'Oben bei der Wahl ist die Leiste weg, auch für Tastatur und Vorleser');
      await p.evaluate(()=>scrollTo(0,document.getElementById('zeit').getBoundingClientRect().top+scrollY-200)); await p.waitForTimeout(400); ok(await p.textContent('#l-knopf')==='Aussuchen' && await p.getAttribute('#l-film','data-trailer')==='/start/trailer.mp4', 'Nach den Szenen: „Aussuchen“ und der Trailer von Schatzweg');
      await p.click('#l-knopf'); await p.waitForTimeout(400); ok(await p.evaluate(()=>document.getElementById('ende').getBoundingClientRect().top<innerHeight*.72 && !document.getElementById('leiste').classList.contains('da')), '„Aussuchen“ führt zur Wahl am Ende, dort ist die Leiste weg');
      ok(!(await klein(p)).length && await breit(p)<=0, 'Handy: keine Tippfläche unter 44 px, nichts ragt heraus'); await c.close(); },
    // Die Szenen hängen am Scrollen: vorher, mittendrin, fertig
    async()=>{ const {p,c}=await seite(390,664), o=s=>p.evaluate(s=>+getComputedStyle(document.querySelector(s)).opacity, s);
      await inSzene(p,'einhorn',0); const g0=await o('#einhorn [data-t=grau]'); await inSzene(p,'einhorn',1); const g1=await o('#einhorn [data-t=grau]'), bg=await p.evaluate(()=>[...document.querySelectorAll('#einhorn .farbe')].every(x=>+x.getAttribute('stroke-dashoffset')<.01)); ok(g0===1 && g1===0 && bg, 'Einhorn: erst grau, am Ende bunt mit ganzem Regenbogen');
      const lage=()=>p.evaluate(()=>{ const k=document.querySelector('.seekarte').getBoundingClientRect(); return [...document.querySelectorAll('.seekarte img')].filter(i=>{ const m=new DOMMatrix(getComputedStyle(i).transform); return Math.hypot(m.e,m.f)<1; }).length; });
      await inSzene(p,'piraten',0); const f0=await lage(); await inSzene(p,'piraten',1); const f1=await lage(); ok(f0===0 && f1===7, 'Piraten: sieben Fetzen, am Ende liegen alle an ihrem Platz ('+f0+' → '+f1+')');
      await inSzene(p,'dino',.4); const l=await o('#dino [data-t=linse]'), e0=await o('#dino [data-t=ei]'); await inSzene(p,'dino',1); ok(l===1 && e0===0 && await o('#dino [data-t=linse]')===0 && await o('#dino [data-t=ei]')===1, 'Dino: erst die Lupe über den Spuren, dann das Ei');
      await inSzene(p,'ritter',0); const t0=await p.evaluate(()=>getComputedStyle(document.querySelector('.trank')).backgroundColor); await inSzene(p,'ritter',1); ok(t0!==await p.evaluate(()=>getComputedStyle(document.querySelector('.trank')).backgroundColor) && await o('#ritter [data-t=glut]')>.9, 'Ritter: Der Trank färbt sich, der Kessel glüht');
      // Es ist immer genau ein Text zu lesen, und er liegt nie über dem Rand
      let gut=true; for(const id of VIER) for(const q of [0,.5,1]){ await inSzene(p,id,q); const r=await p.evaluate(id=>[...document.querySelectorAll('#'+id+' .worte>*')].filter(e=>+getComputedStyle(e).opacity>.5).map(e=>{ const b=e.getBoundingClientRect(); return b.left>=0 && b.right<=innerWidth && b.top>=0 && b.bottom<innerHeight*.45; }), id); if(r.length!==1 || !r[0]) { gut=false; console.log(id,q,r); } } ok(gut, 'In jeder Szene ist zu jeder Zeit genau ein Text zu lesen, ganz im Bild'); await c.close(); },
    // Weniger Bewegung und ohne Skript: fertige Bilder, alles lesbar, die Karten sind normale Sprungmarken
    ...[{ruhig:true},{ohneJs:true}].map(o=>async()=>{ const {p,c}=await seite(390,664,Object.assign({hash:'#dino'},o)); await p.waitForTimeout(400);
      if(o.ohneJs){ ok(/ruhig/.test(html.match(/<html[^>]*>/)[0]), 'Ohne Skript: Die Seite beginnt als ruhige Fassung'); await c.close(); return; }
      const r=await p.evaluate(()=>{ const s=document.getElementById('dino'), g=e=>e.getBoundingClientRect(), a=g(s.querySelector('.worte .tun')), t=g(s.querySelector('.worte h2')); return {oben:Math.round(g(s).top), h:g(s).height<=innerHeight+2, text:t.bottom<=a.top && a.bottom<innerHeight*.45, ei:+getComputedStyle(s.querySelector('.ei')).opacity, lauf:document.getAnimations().filter(a=>a.playState==='running' && a.effect.getTiming().duration>120).length}; });
      ok(r.oben===0 && r.h && r.text && r.ei===1 && !r.lauf, 'Weniger Bewegung: jede Szene steht fertig da, nichts läuft'); await p.goto(B+ADRESSE); await p.click('.karte-wahl[data-geschichte="ritter"]'); await p.waitForTimeout(200); ok(await p.evaluate(()=>Math.abs(document.getElementById('ritter').getBoundingClientRect().top)<2), 'Weniger Bewegung: Die Karte springt sofort zur Szene'); await c.close(); }),
    // Trailer: oben der von Schatzweg, in der Leiste der eigene. Füllt den Bildschirm, Escape schließt, Fokus zurück
    ...[[390,664],[1440,900]].map(([w,h])=>async()=>{ const {p,c}=await seite(w,h);
      for(const [wo,sel,film] of [[null,'.start-film','/start/trailer.mp4'],['piraten','#l-film','/app/'+idx.themen.find(t=>t.id==='piraten').trailer]]){ if(wo) await inSzene(p,wo,.5); await p.click(sel);
        const r=await p.evaluate(()=>{ const v=document.querySelector('.film video'), q=v.getBoundingClientRect(); return {src:v.getAttribute('src'), voll:q.width===innerWidth && q.height===innerHeight && q.top===0}; }); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
        ok(r.src===film && r.voll && !(await p.locator('.film').count()) && await p.evaluate(s=>document.activeElement===document.querySelector(s), sel), w+' px: '+(wo||'Schatzweg')+': Trailer füllt den Bildschirm, Escape schließt, Fokus zurück'); } await c.close(); }),
    // Papier oder Tablet umschalten, alte Sprungmarken führen nach oben
    async()=>{ const {p,c}=await seite(390,664); await p.locator('#k-tablet').scrollIntoViewIfNeeded(); await p.evaluate(()=>document.getElementById('k-tablet').click()); await p.waitForTimeout(500); ok(await p.locator('#hoeren').isVisible() && !(await p.locator('.papier figcaption').isVisible()) && await p.getAttribute('#k-tablet','aria-pressed')==='true', '„Mit Tablet“ zeigt den Spiegel und die Hörprobe');
      for(const m of ['#schnellstart','#party','#geschichten']){ await p.goto(B+'/'+m); await p.waitForTimeout(150); ok(await p.evaluate(()=>scrollY)===0 && await p.locator('.karte-wahl').first().isVisible(), 'Alte Adresse /'+m+' führt zur Wahl der Geschichte'); } await c.close(); },
    // Begonnenes nur im Menü oben rechts (UNICORN-496)
    ...[[390,664],[1440,900]].map(([w,h])=>async()=>{ const {p,c}=await seite(w,h,{daten:{'sj.party.dino':{format:1,thema:'dino',kind:{name:'Hannah',alter:6},kinder:6,datum:'2999-01-01',start:'15:00',ort:'draussen',material:'kauf',erledigt:{},einkauf:{}}}});
      ok(!/Hannah/.test(await p.evaluate(()=>document.body.innerText)) && await p.getAttribute('#kopf-konto','aria-expanded')==='false', w+' px: auf der Seite selbst steht nichts von der Party'); await p.click('#kopf-konto');
      const m=await p.evaluate(()=>{ const e=document.getElementById('konto-menue'), b=e.getBoundingClientRect(), l=[...e.querySelectorAll('li:not([hidden]) a')]; return {offen:!e.hidden, drin:b.left>=0 && b.right<=innerWidth && b.bottom<=innerHeight, l:l.map(a=>a.textContent.trim()), h:l.every(a=>a.getBoundingClientRect().height>=44), ziel:l[0].getAttribute('href'), oben:document.elementFromPoint(b.left+30,b.bottom-20).closest('#konto-menue')===e}; });
      ok(m.offen && m.drin && m.h && m.oben && m.l.length===3 && /Hannahs Party/.test(m.l[0]) && m.ziel==='/app/party.html?thema=dino' && m.l[1]==='Meine Abenteuer' && m.l[2]==='Anmelden', w+' px: Menü mit Party, „Meine Abenteuer“ und „Anmelden“, über den Karten ('+m.l.join(' | ')+')');
      await p.keyboard.press('Escape'); ok(await p.evaluate(()=>document.getElementById('konto-menue').hidden && document.activeElement.id==='kopf-konto'), w+' px: Escape schließt das Menü, der Fokus ist wieder oben'); await c.close(); }),
    async()=>{ const {p,c}=await seite(390,664); await p.waitForTimeout(200); ok(await p.evaluate(()=>document.querySelector('[data-weiter]').hidden && document.getElementById('kopf-konto').getAttribute('href')==='/app/#anmelden'), 'Ohne Begonnenes: kein Menü, „Anmelden“ ist ein Link'); await c.close(); },
    async()=>{ const {p,c}=await seite(320,568); ok(await breit(p)<=0 && !(await klein(p)).length, '320 px: nichts ragt heraus, keine Tippfläche unter 44 px'); await inSzene(p,'ritter',1); ok(await breit(p)<=0 && await p.evaluate(()=>{ const l=document.querySelector('.leiste').getBoundingClientRect(); return l.left>=0 && l.right<=innerWidth && document.querySelector('.leiste').scrollWidth<=document.querySelector('.leiste').clientWidth+1; }), '320 px: die Leiste passt'); await c.close(); },
    // Die Startseite bleibt im Dunkelmodus der App hell (UNICORN-491)
    async()=>{ const {p,c}=await seite(1440,900,{daten:{'sj.modus':'dunkel'}}); const g=()=>p.evaluate(()=>getComputedStyle(document.body).backgroundColor); const hell=await g(); await p.evaluate(()=>localStorage.setItem('sj.modus','dunkel')); await p.goto(B+'/app/',{waitUntil:'load'}); const app=await g(); await p.goto(B+'/',{waitUntil:'load'}); ok(hell==='rgb(189, 229, 248)' && await g()===hell && app==='rgb(20, 20, 22)', 'Dunkelmodus: Übersicht dunkel, Startseite bleibt hell'); await c.close(); },
  ].reduce((l,t,i)=>{ (l[i%5]=l[i%5]||[]).push(t); return l; },[]).map(async l=>{ for(const t of l) await t(); }));   // fünf Seiten zugleich
  ok(!fehler.length, 'Keine Seitenfehler'+(fehler.length?': '+[...new Set(fehler)].join(' | '):''));
  await b.close(); console.log(f?f+' Fehler':'alles ok'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
