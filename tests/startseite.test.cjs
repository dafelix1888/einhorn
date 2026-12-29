// Startseite schatzweg.de (MAR-176, ersetzt den Test aus MAR-155; Frühling und Sommer MAR-182): für das Einhorn-Repo, als tests/startseite.test.cjs.
// 1. Daten: Titel, Alter, Preis-Wort, Figur und Trailer jedes Hauses sind gleich app/themen/index.json. Die weichen
//    Kosten („rund 50 bis 80 €“, „beim Einhorn bis rund 170 €“) passen zur groben Spanne des Steckbriefs (app/steckbrief.js,
//    Steckbrief.grob: auf volle 10 €, unten ab, oben auf; HPM-2 A8, UNICORN-439); ändern sich
//    die Beträge so, dass der Satz nicht mehr stimmt, schlägt der Test an, und Marketer zieht den Satz nach (MAR-Ticket).
// 2. Browser: 390 × 664 Überschrift und Hauptknopf auf dem ersten Bildschirm; 320 und 390 px ragt nichts heraus,
//    die Straße wischt seitlich; Knöpfe ≥ 44 px; jeder Trailer-Knopf ist ohne Scrollen im Bild, der Film füllt den Bildschirm und lässt sich
//    schließen; der Platz für den Start-Trailer ist nur zu sehen, wenn es das Video gibt (UNICORN-519);
//    Bommi nur in der Fußzeile, auch in der Saison (saison in index.json), kein Schnee mehr (MAR-182); am Handy ist der Anfang der Straße
//    auf dem ersten Bildschirm (A11); jedes Haus hat einen Knopf in den Schnellstart, nach der Wahl des Wegs trägt jede Geschichte einen Knopf (UNICORN-525); die Übersicht /app/ bleibt dunkel; „Weiter“ nur mit begonnener Party; keine Schrift von außen.
const fs=require('fs'), path=require('path'), vm=require('vm');
const { chromium } = require('playwright');
const SEITE='start/index.html', ADRESSE='/start/';
const W=p=>path.join(__dirname,'..',p), R=p=>fs.readFileSync(W(p),'utf8'), J=p=>JSON.parse(R(p));
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const S=require(W('app/steckbrief.js'));
const box={TextEncoder, TextDecoder, btoa, atob, localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console};
vm.runInNewContext(R('app/party.js'), box);

const html=R(SEITE), idx=J('app/themen/index.json').themen;
const WELT={einhorn:['Einhorn','/einhorn/'], piraten:['Piraten','/piraten/'], dino:['Dino','/dino/'], ritter:['Ritter','/ritter/']};
{ // Bommi steht nur in der Fußzeile unter „Adventszeit“, sonst nirgends auf der Startseite (MAR-182)
  const rest=html.replace(/<style>[\s\S]*?<\/style>/g,'').replace(/<script[\s\S]*?<\/script>/g,'').replace(/<!--[\s\S]*?-->/g,'').replace(/<nav aria-label="Adventszeit">[\s\S]*?<\/nav>/,'');
  ok(/<nav aria-label="Adventszeit">/.test(html) && !/bommi|wichtel|advent/i.test(rest), 'Bommi nur in der Fußzeile');
  ok(!/class="schnee"|id="advent"/.test(html), 'kein Schnee, kein Bommi-Abschnitt'); }
const hoechst={};
for(const id of Object.keys(WELT)){
  const t=idx.find(x=>x.id===id), m=html.match(new RegExp('<article class="haus" data-welt="'+id+'" data-thema="'+id+'">([\\s\\S]*?)</article>')), k=m?m[1]:'';
  ok(t.status==='verfuegbar', id+': spielbar');
  ok(k.includes('<a class="ganz" href="'+WELT[id][1]+'">'+t.titel+'</a>'), id+': Titel „'+t.titel+'“, Link '+WELT[id][1]);
  ok(k.includes('<p class="meta">'+WELT[id][0]+', '+t.alter+'</p>'), id+': Alter „'+t.alter+'“');
  ok(k.includes('<span class="preis">'+t.preis+'</span>'), id+': Preis-Wort „'+t.preis+'“');
  ok(k.includes('src="/app/'+t.heldBild+'"'), id+': Figur');
  ok(k.includes('href="/app/planer.html?thema='+id+'&amp;ziel=karten" data-ziel="schnellstart" data-geschichte="'+id+'" data-ort="haus" aria-label="Route planen: '+t.titel+'">Route planen</a>'), id+': Knopf „Route planen“ im Haus (UNICORN-525)');
  for(const [weg,mehr,wort] of [['schnellstart','&amp;ziel=karten','Route planen'],['party','','Party planen']]){ const w=(html.split('<section id="'+weg+'"')[1]||'').split('</section>')[0].match(new RegExp('<a href="/app/planer\\.html\\?thema='+id+mehr+'"[^>]*>.*?</a>')); ok(!!w && w[0].includes('<b>'+WELT[id][0]+'</b> <span>'+t.alter+'</span>') && w[0].includes('<span class="los">'+wort+'<svg'), id+': in der Wahl zu #'+weg+' mit Alter und Knopf „'+wort+'“'); }
  const sek=t.trailerSek||0;
  ok(!!t.trailer && k.includes('data-trailer="/app/'+t.trailer+'"') && k.includes('Trailer '+Math.floor(sek/60)+':'+String(sek%60).padStart(2,'0')), id+': Trailer '+t.trailer+' ('+Math.floor(sek/60)+':'+String(sek%60).padStart(2,'0')+')');
  hoechst[id]=S.schatzsuche(box.Party, J('app/themen/'+id+'/tour.json'), t).kosten.spanne[1];
  ok(S.schatzsuche(box.Party, J('app/themen/'+id+'/tour.json'), t).kosten.grob[1]===Math.ceil(hoechst[id]/10)*10, id+': grobe Spanne oben auf volle 10 € ('+hoechst[id]+' → '+Math.ceil(hoechst[id]/10)*10+' €)');
}
ok(Object.keys(WELT).every(id=>html.includes('href="'+WELT[id][1]+'"')) && html.includes('href="/wichtel/"'), 'Fuß nennt alle Seiten');
const andere=['piraten','dino','ritter'].map(id=>hoechst[id]);
{ const u=Math.floor(Math.min(...andere)/10)*10, o=Math.ceil(Math.max(...andere)/10)*10, e=Math.ceil(hoechst.einhorn/10)*10;
  ok(html.includes('rund '+u+' bis '+o+'&nbsp;€'), 'Kosten „rund '+u+' bis '+o+' €“ (Piraten, Dino, Ritter: '+andere.join(', ')+' €, auf volle 10 €)');
  ok(html.includes('Beim Einhorn bis rund '+e+'&nbsp;€'), 'Kosten „beim Einhorn bis rund '+e+' €“ ('+hoechst.einhorn+' €, auf volle 10 € aufgerundet)'); }
ok(!/Material \d+ bis \d+/.test(html), 'keine genauen Beträge je Abenteuer (Felix, 25.12.)');
ok(!/fonts\.googleapis|fonts\.gstatic/.test(html), 'keine Schrift von Google');
ok(/<script src="\/app\/weitermachen\.js"/.test(html), '„Weiter“ liest /app/weitermachen.js');
// Bilder unterhalb der Straße laden erst beim Scrollen
const unten=html.slice(html.indexOf('data-abschnitt="schnellstart"'));
const bilder=[...unten.matchAll(/<img [^>]*>/g)].map(m=>m[0]);
ok(bilder.length>=6 && bilder.every(b=>/loading="lazy"/.test(b)), 'Bilder unterhalb der Straße mit loading="lazy" ('+bilder.length+')');

(async()=>{
  const b=await chromium.launch();
  async function seite(breite, hoehe, {advent=false, party=false, frage=false}={}){
    const c=await b.newContext({viewport:{width:breite,height:hoehe}}); if(frage) await c.addInitScript(()=>{ window.EINWILLIGUNG_TEST=1; });
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    await c.route('**/themen/index.json*', r=>{ const j=J('app/themen/index.json'); j.saison=Object.assign({}, j.saison||{}, advent?{ab:'2000-01-01',bis:'2999-01-01'}:{ab:'2000-01-01',bis:'2000-01-02'}); return r.fulfill({json:j}); });
    const p=await c.newPage();
    if(party){ await p.goto(B+'/app/recht.js'); await p.evaluate(()=>localStorage.setItem('sj.party.dino', JSON.stringify({format:1,thema:'dino',kind:{name:'Hannah',alter:6},kinder:6,datum:'2999-01-01',start:'15:00',ort:'draussen',material:'kauf',erledigt:{},einkauf:{}}))); }
    await p.goto(B+ADRESSE, {waitUntil:'load'}); await p.waitForTimeout(500);
    return {p, c};
  }
  // Erster Bildschirm am Handy
  { const {p,c}=await seite(390,664);
    const r=await p.evaluate(()=>{ const u=s=>{ const e=document.querySelector(s); return e?e.getBoundingClientRect().bottom:9999; };
      return {h1:u('h1'), knopf:u('[data-hauptknopf]'), strasse:document.querySelector('.haus').getBoundingClientRect().top, weiter:document.querySelector('[data-weiter]').hidden}; });
    ok(r.h1<=664 && r.knopf<=664, '390 × 664: Überschrift und Hauptknopf ohne Scrollen ('+Math.round(r.knopf)+' px)');
    ok(r.strasse<664-80, '390 × 664: Anfang der Straße ohne Scrollen (ab '+Math.round(r.strasse)+' px, A11)');
    ok(r.weiter===true, 'ohne Begonnenes nichts zum Weitermachen im Menü');
    // Trailer in jedem Haus
    for(const id of Object.keys(WELT)){
      await p.evaluate(id=>document.querySelector('.haus[data-thema="'+id+'"]').scrollIntoView({inline:'start',block:'center'}), id);
      await p.click('.haus[data-thema="'+id+'"] .trailer');
      const an=await p.evaluate(id=>{ const v=document.querySelector('.film video'), r=v&&v.getBoundingClientRect(); return !!v && new RegExp('/'+id+'/trailer(-3a)?\\.mp4$').test(v.getAttribute('src')) && r.top===0 && r.left===0 && r.width===innerWidth && r.height===innerHeight; }, id);
      await p.click('.film .zu');
      const zu=await p.evaluate(()=>!document.querySelector('.film') && document.activeElement.classList.contains('trailer'));
      ok(an && zu, id+': Trailer füllt den Bildschirm und schließt, Fokus zurück auf den Knopf');
    }
    await c.close(); }
  // Kopf (UNICORN-496): Der Hauptknopf steht unter der Überschrift, an derselben linken Kante, und beide Wege sind erklärt
  for(const [w,h] of [[1440,900],[1024,768],[820,1100],[390,664]]){ const {p,c}=await seite(w,h);
    const r=await p.evaluate(()=>{ const q=s=>document.querySelector(s).getBoundingClientRect(), u=q('h1'), k=q('[data-hauptknopf]'), n=q('.neben'); return {links:Math.abs(u.left-k.left), luft:k.top-u.bottom, unten:Math.max(k.bottom,n.bottom), h:innerHeight}; });
    ok(r.links<=2 && r.luft>0 && r.luft<120 && r.unten<=r.h, w+' px: „Ausdrucken und losgehen“ direkt unter der Überschrift ('+Math.round(r.luft)+' px darunter)'); await c.close(); }
  // Weg gewählt (UNICORN-525, Felix 29.12.: „dann muss ich erstmal zu lange überlegen, dass ich jetzt auf einhorn, piraten klicken muss“): Die Frage ist die
  // Überschrift, alle vier Geschichten stehen samt Knopf ohne Scrollen da, und gelb ist in der Fläche nur, was man antippen kann. Die Figuren hüpfen danach einmal.
  await Promise.all([[1440,800],[1280,640],[1024,700],[768,1024],[390,664],[360,640]].flatMap(([w,h])=>['schnellstart','party'].map(async weg=>{ const {p,c}=await seite(w,h);
    await p.click(weg==='party' ? '.neben' : '[data-hauptknopf]'); await p.waitForSelector('#'+weg+' .welche.da',{timeout:8000}).catch(()=>{}); await p.waitForFunction(()=>{ const y=scrollY, a=window._y===y; window._y=y; return a; },null,{polling:150}); 
    const r=await p.evaluate(weg=>{ const q=e=>e.getBoundingClientRect(), k=document.querySelector('#'+weg+' .schnell')||document.querySelector('#'+weg+'.schnell'), los=[...k.querySelectorAll('.los')], f=k.querySelector('.frage'), x=document.createElement('i'); x.style.backgroundColor='var(--sonne)'; k.appendChild(x); const gelb=getComputedStyle(x).backgroundColor; x.remove();
      return {n:los.length, drin:los.every(e=>q(e).top>=0 && q(e).bottom<=innerHeight && q(e).height>=44), frage:f.tagName+q(f).top, frageDa:q(f).top>=0, unten:Math.round(Math.max(...los.map(e=>q(e).bottom))), gelb:[...k.querySelectorAll('*')].filter(e=>getComputedStyle(e).backgroundColor===gelb).every(e=>e.closest('a')), bunt:[...k.querySelectorAll('.nr b')].some(e=>getComputedStyle(e).backgroundColor!=='rgb(255, 255, 255)'), da:!!k.querySelector('.welche.da'), gross:parseFloat(getComputedStyle(f).fontSize)>=28, breit:document.documentElement.scrollWidth<=innerWidth}; }, weg);
    ok(r.n===4 && r.drin && r.frageDa && r.gross && r.breit, w+' × '+h+', '+weg+': Frage und alle vier Knöpfe ohne Scrollen (bis '+r.unten+' px)');
    ok(r.gelb && !r.bunt && r.da, w+' × '+h+', '+weg+': gelb sind nur die Knöpfe, die Schritte sind leise, die Figuren melden sich'); await c.close(); })));
  // Erster Besuch am Handy: Die Cookie-Frage steht noch unten, trotzdem sind alle vier Knöpfe darüber zu sehen (Randfall 14)
  await Promise.all(['schnellstart','party'].map(async weg=>{ const {p,c}=await seite(390,664,{frage:true}); await p.waitForSelector('.ew:not([hidden])'); await p.click(weg==='party' ? '.neben' : '[data-hauptknopf]'); await p.waitForSelector('#'+weg+' .welche.da');
    await p.evaluate(()=>new Promise(fertig=>{ let y=-1, still=0; const ende=performance.now()+4000, i=setInterval(()=>{ still=scrollY===y?still+1:0; y=scrollY; if(still>=4 || performance.now()>ende){ clearInterval(i); fertig(); } }, 60); }));   // erst messen, wenn das weiche Rollen steht: Feste 200 ms reichten auf GitHub nicht (UNICORN-528)
    const r=await p.evaluate(weg=>{ const oben=document.querySelector('.ew').getBoundingClientRect().top, l=[...document.querySelectorAll('#'+weg+' .los')].map(e=>e.getBoundingClientRect()); return {n:l.length, unten:Math.round(Math.max(...l.map(x=>x.bottom))), oben:Math.round(oben), top:Math.min(...l.map(x=>x.top))}; }, weg);
    ok(r.n===4 && r.unten<=r.oben && r.top>=0, 'Offene Cookie-Frage, 390 × 664, '+weg+': alle vier Knöpfe darüber ('+r.unten+' von '+r.oben+' px)'); await c.close(); }));
  { const {p,c}=await seite(1440,900); await p.click('.haus[data-thema="dino"] .route'); await p.waitForURL('**/app/planer.html?thema=dino&ziel=karten'); ok(true, 'Knopf im Haus führt direkt in den Schnellstart, der Rest des Hauses weiter zur Seite'); await c.close(); }
  // Trailer ohne Scrollen (UNICORN-519, Felix 29.12.): vorher lag der Knopf am Rechner 246 px und am Handy 386 px unter dem Rand.
  // Der Platz für den Start-Trailer der Plattform: heute unsichtbar und ohne Anfrage ins Leere; mit Video passt trotzdem alles auf den ersten Bildschirm.
  const FILM=fs.existsSync(W('start/trailer.mp4')), PLATZ=html.match(/<button type="button" class="start-film"[^>]*>/)[0];
  const LAENGE=FILM ? Math.round(J('start/trailer.json').sekunden) : 0;
  ok(/ hidden>$/.test(PLATZ)===!FILM && (!FILM || ['trailer.jpg','trailer-klein.jpg'].every(x=>fs.existsSync(W('start/'+x))) && html.includes('Trailer <small>'+Math.floor(LAENGE/60)+':'+String(LAENGE%60).padStart(2,'0')+'</small>')), FILM ? 'Start-Trailer: Video und Bilder da, Platz sichtbar, Länge '+LAENGE+' s wie im Film' : 'Start-Trailer: noch kein Video, der Platz ist versteckt');
  await Promise.all((FILM?[true]:[false,true]).flatMap(mit=>[[1440,800],[1280,640],[1024,700],[768,1024],[390,664],[320,700]].map(async([w,h])=>{
    const {p,c}=await seite(w,h), leer=[]; p.on('request',r=>{ if(/\/start\/trailer\./.test(r.url())) leer.push(r.url()); });
    if(!FILM && !mit){ await p.reload({waitUntil:'load'}); await p.waitForTimeout(300); }
    if(mit) await p.evaluate(()=>{ document.querySelector('.start-film').hidden=false; });
    const r=await p.evaluate(()=>{ const q=e=>e.getBoundingClientRect(), k=[...document.querySelectorAll('.haus .trailer')].map(q).filter(b=>b.left<innerWidth), s=document.querySelector('.start-film'), f=q(s), stoert=[...document.querySelectorAll('h1,.kopf-teil .unter,.kopf-teil .pille,.weg-marke')].filter(e=>e.closest('.kopf-teil')).some(e=>{ const x=document.createRange(); x.selectNodeContents(e); const b=x.getBoundingClientRect(); return b.right>f.left && b.left<f.right && b.bottom>f.top && b.top<f.bottom; });
      return {n:k.length, unten:Math.round(Math.max(...k.map(b=>b.bottom))), haupt:q(document.querySelector('[data-hauptknopf]')).bottom<=innerHeight, breit:document.documentElement.scrollWidth, film:!s.hidden && f.width>=44 && f.height>=44 && f.top>=0 && f.right<=innerWidth && f.bottom<=innerHeight && !stoert}; });
    ok(r.n>=1 && r.unten<=h && r.haupt && r.breit<=w, w+' × '+h+(mit?' mit Start-Trailer':'')+': Trailer-Knöpfe ohne Scrollen ('+r.n+' Häuser, bis '+r.unten+' px)');
    if(mit) ok(r.film, w+' × '+h+': Start-Trailer im Kopf, ganz im Bild, verdeckt nichts');
    if(mit && w<720) ok(await p.evaluate(()=>{ const q=s=>document.querySelector(s).getBoundingClientRect(), f=q('.start-film'), n=q('.tuer+.tuer .bei'), h=q('.haus'), k=q('[data-hauptknopf]'); return f.width>=k.width-1 && f.height>=56 && f.top>=n.bottom && f.bottom<=h.top+12 && [...document.querySelectorAll('.start-film .dabei img')].filter(i=>i.offsetWidth).length>=2; }), w+' × '+h+': Start-Trailer hat am Handy eine eigene Zeile, so breit wie der Hauptknopf (UNICORN-528, Felix: „zu gequetscht in der ecke“)');
    else if(!FILM) ok(!r.film && !leer.length, w+' × '+h+': vom Start-Trailer ist nichts zu sehen und nichts wird geladen');
    if(mit && (w===1440||w===390)){ await p.route(/\/start\/trailer\./, x=>x.abort()); await p.click('.start-film');
      const v=await p.getAttribute('.film video','src'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      ok(v==='/start/trailer.mp4' && !(await p.locator('.film').count()) && await p.evaluate(()=>document.activeElement.className)==='start-film', w+' px: Start-Trailer öffnet im selben Fenster, Escape schließt, Fokus zurück'); }
    await c.close(); })));
  // Breite, Wischen, Tippflächen
  for(const w of [320,390]){
    const {p,c}=await seite(w,700);
    const r=await p.evaluate(()=>{ const s=document.querySelector('.strasse');
      const sichtbar=e=>{ const q=e.getBoundingClientRect(), st=getComputedStyle(e); return q.width>0 && q.height>0 && st.visibility!=='hidden' && st.display!=='none'; };
      return {breit:document.documentElement.scrollWidth, wischen:s.scrollWidth>s.clientWidth && /auto|scroll/.test(getComputedStyle(s).overflowX),
        klein:[...document.querySelectorAll('button, .pille, .kopf-konto, .fuss ul a')].filter(sichtbar).filter(e=>e.getBoundingClientRect().height<44).map(e=>e.textContent.trim().slice(0,20)),
        haeuser:[...document.querySelectorAll('.ganz')].every(a=>{ const q=a.closest('.haus').getBoundingClientRect(); return q.height>=44; }) }; });
    ok(r.breit<=w, w+' px: nichts ragt heraus ('+r.breit+' px)');
    ok(r.wischen, w+' px: die Straße wischt seitlich');
    ok(!r.klein.length && r.haeuser, w+' px: kein Ziel kleiner als 44 px'+(r.klein.length?' – '+r.klein.join(', '):''));
    await c.close();
  }
  // Saison und begonnene Party, auch am Rechner
  for(const [w,h] of [[390,664],[1440,900]]){
    const {p,c}=await seite(w,h,{advent:true, party:true});
    const r=await p.evaluate(()=>({bommi:/bommi|wichtel|advent/i.test([...document.body.children].filter(e=>!e.matches('footer, script')).map(e=>e.innerText).join(' ')), banner:!!document.querySelector('.saison'),
      weiter:!document.querySelector('[data-weiter]').hidden,
      ziel:(document.querySelector('[data-weiter] a')||{}).getAttribute('href'), text:document.querySelector('[data-weiter] b').textContent, breit:document.documentElement.scrollWidth}));
    ok(!r.bommi && !r.banner, w+' px Saison: Bommi nur in der Fußzeile, kein Banner oben');
    ok(r.weiter && r.ziel==='/app/party.html?thema=dino' && /Hannahs Party/.test(r.text), w+' px begonnene Party: steht im Menü oben rechts ('+r.text+')');
    // Begonnenes nur im Menü, nie als Zeile auf der Seite (UNICORN-496, Felix 28.12.)
    ok(!/Hannah/.test(await p.evaluate(()=>document.body.innerText)) && await p.getAttribute('#kopf-konto','aria-expanded')==='false', w+' px: auf der Seite selbst steht nichts von der Party');
    await p.click('#kopf-konto');
    const m=await p.evaluate(()=>{ const e=document.getElementById('konto-menue'), b=e.getBoundingClientRect(), l=[...e.querySelectorAll('li:not([hidden]) a')]; return {offen:!e.hidden, drin:b.left>=0 && b.right<=innerWidth && b.bottom<=innerHeight, l:l.map(a=>a.textContent.trim()), h:l.every(a=>a.getBoundingClientRect().height>=44), an:document.getElementById('kopf-konto').getAttribute('aria-expanded')}; });
    ok(m.offen && m.drin && m.h && m.an==='true' && m.l.length===3 && /^Meine Abenteuer$/.test(m.l[1]) && m.l[2]==='Anmelden', w+' px: Menü mit Party, „Meine Abenteuer“ und „Anmelden“, alles im Bild ('+m.l.join(' | ')+')');
    await p.keyboard.press('Escape');
    ok(await p.evaluate(()=>document.getElementById('konto-menue').hidden && document.activeElement.id==='kopf-konto'), w+' px: Escape schließt das Menü, der Fokus ist wieder oben');
    ok(r.breit<=w, w+' px Saison: nichts ragt heraus');
    await c.close();
  }
  // Übersicht im Einklang mit der Startseite (UNICORN-491): hell, Kopfzeile in Himmelblau. Im Dunkelmodus bleibt die Startseite hell, die Übersicht wird dunkel.
  { const {p,c}=await seite(1440,900);
    const hell=await p.evaluate(()=>getComputedStyle(document.body).backgroundColor);
    await p.goto(B+'/app/', {waitUntil:'load'});
    const [app, kopf]=await p.evaluate(()=>[getComputedStyle(document.body).backgroundColor, getComputedStyle(document.querySelector('.kopfzeile')).backgroundColor]);
    ok(hell==='rgb(255, 255, 255)' && app==='rgb(232, 245, 252)' && kopf==='rgb(189, 229, 248)', 'Startseite hell ('+hell+'), Übersicht im selben Himmel ('+app+', Kopfzeile '+kopf+')');
    await p.evaluate(()=>localStorage.setItem('sj.modus','dunkel')); await p.reload();
    const dunkel=await p.evaluate(()=>getComputedStyle(document.body).backgroundColor); await p.goto(B+'/', {waitUntil:'load'});
    ok(dunkel==='rgb(20, 20, 22)' && await p.evaluate(()=>getComputedStyle(document.body).backgroundColor)==='rgb(255, 255, 255)', 'Dunkelmodus: Übersicht dunkel ('+dunkel+'), Startseite bleibt hell');
    await c.close(); }
  await b.close();
  console.log(f?f+' Fehler':'alles ok'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
