// Startseite schatzweg.de (MAR-176, ersetzt den Test aus MAR-155; Frühling und Sommer MAR-182): für das Einhorn-Repo, als tests/startseite.test.cjs.
// 1. Daten: Titel, Alter, Preis-Wort, Figur und Trailer jedes Hauses sind gleich app/themen/index.json. Die weichen
//    Kosten („rund 50 bis 80 €“, „beim Einhorn bis rund 170 €“) passen zur groben Spanne des Steckbriefs (app/steckbrief.js,
//    Steckbrief.grob: auf volle 10 €, unten ab, oben auf; HPM-2 A8, UNICORN-439); ändern sich
//    die Beträge so, dass der Satz nicht mehr stimmt, schlägt der Test an, und Marketer zieht den Satz nach (MAR-Ticket).
// 2. Browser: 390 × 664 Überschrift und Hauptknopf auf dem ersten Bildschirm; 320 und 390 px ragt nichts heraus,
//    die Straße wischt seitlich; Knöpfe ≥ 44 px; jeder Trailer startet im Haus und lässt sich schließen;
//    Bommi nur in der Fußzeile, auch in der Saison (saison in index.json), kein Schnee mehr (MAR-182); am Handy ist der Anfang der Straße
//    auf dem ersten Bildschirm (A11); die Übersicht /app/ bleibt dunkel; „Weiter“ nur mit begonnener Party; keine Schrift von außen.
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
  async function seite(breite, hoehe, {advent=false, party=false}={}){
    const c=await b.newContext({viewport:{width:breite,height:hoehe}});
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
      const an=await p.evaluate(id=>{ const v=document.querySelector('.haus[data-thema="'+id+'"] .film video'); return !!v && /trailer(-3a)?\.mp4$/.test(v.getAttribute('src')); }, id);
      await p.click('.haus[data-thema="'+id+'"] .film .zu');
      const zu=await p.evaluate(()=>!document.querySelector('.film') && document.activeElement.classList.contains('trailer'));
      ok(an && zu, id+': Trailer startet im Haus und schließt, Fokus zurück auf den Knopf');
    }
    await c.close(); }
  // Kopf (UNICORN-496): Der Hauptknopf steht unter der Überschrift, an derselben linken Kante, und beide Wege sind erklärt
  for(const [w,h] of [[1440,900],[1024,768],[820,1100],[390,664]]){ const {p,c}=await seite(w,h);
    const r=await p.evaluate(()=>{ const q=s=>document.querySelector(s).getBoundingClientRect(), u=q('h1'), k=q('[data-hauptknopf]'), n=q('.neben'); return {links:Math.abs(u.left-k.left), luft:k.top-u.bottom, unten:Math.max(k.bottom,n.bottom), h:innerHeight}; });
    ok(r.links<=2 && r.luft>0 && r.luft<120 && r.unten<=r.h, w+' px: „Ausdrucken und losgehen“ direkt unter der Überschrift ('+Math.round(r.luft)+' px darunter)'); await c.close(); }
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
