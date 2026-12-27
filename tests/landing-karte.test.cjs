// MAR-188 (Felix, 27.12.): Jede Landingpage der vier Schatzsuchen zeigt die Karte der eigenen Straße mit einem Knopf zum
// kurzen Weg (planer.html?thema=<x>&ziel=karten), nennt das Gerät „Tablet“, führt mit dem Logo zur Startseite und, wenn
// angemeldet, mit dem Konto-Kreis zu den Einstellungen. Beim Lesen bleibt ein Knopf zum Planer im Bild.
const { chromium }=require('playwright');
const W=''+(process.env.BASIS||'http://localhost:8765')+'/', THEMEN=['einhorn','piraten','dino','ritter'];
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
(async()=>{
  const b=await chromium.launch();
  await Promise.all(THEMEN.map(async th=>{
    const c=await b.newContext({viewport:{width:390,height:664}, reducedMotion:'reduce'}); await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(), fe=[]; p.on('pageerror', e=>fe.push(e.message));
    await p.goto(W+th+'/', {waitUntil:'load'}); await p.waitForSelector('.karten-teil');
    const r=await p.evaluate(async()=>{
      const s=document.querySelector('.karten-teil'), k=s.querySelector('a.knopf'), bilder=[...s.querySelectorAll('img')], l=document.querySelector('.bleib'), o={};
      o.ziel=k.getAttribute('href'); o.knopf=k.textContent.trim(); o.hoch=k.getBoundingClientRect().height; o.gefuellt=k.classList.contains('cta');
      o.bilder=bilder.length; o.masse=bilder.every(i=>i.getAttribute('width') && i.getAttribute('height') && i.getAttribute('alt'));
      o.text=document.querySelector('main').textContent; o.logo=document.querySelector('.kopf-marke').getAttribute('href'); o.breit=document.documentElement.scrollWidth;
      o.nachHeld=s.previousElementSibling && s.previousElementSibling.classList.contains('held'); o.leiste0=!l.hidden;
      const hoch=document.documentElement.scrollHeight, sicht=()=>[...document.querySelectorAll('main a[href*="planer.html"]')].some(a=>{ const r=a.getBoundingClientRect(); return r.height>0 && r.bottom>0 && r.top<innerHeight; });
      o.stellen=[]; for(const t of [0.25,0.5,0.75]){ scrollTo(0, hoch*t); await new Promise(r=>setTimeout(r,250)); o.stellen.push(sicht()); }
      scrollTo(0, hoch); await new Promise(r=>setTimeout(r,250)); o.leisteEnde=!l.hidden;
      const f=document.querySelector('.fuss a[href*="impressum"]').getBoundingClientRect(); o.impressumFrei=f.height>0;
      return o; });
    ok(r.nachHeld, th+': Der Abschnitt zur Karte steht direkt unter dem ersten Bildschirm');
    ok(r.ziel==='/app/planer.html?thema='+th+'&ziel=karten', th+': Knopf führt auf den kurzen Weg ('+r.ziel+')');
    ok(r.knopf==='Route planen und Karten ausdrucken' && !r.gefuellt && r.hoch>=44, th+': Knopf mit Rahmen, mindestens 44 px hoch');
    ok(r.bilder===2 && r.masse, th+': zwei Bilder mit Breite, Höhe und Beschreibung');
    ok(/A3/.test(r.text) && /Wegkarte/.test(r.text), th+': „A3“ und „Wegkarte“ stehen auf der Seite');
    ok(!/Handy oder Tablet|Tablet oder Handy/.test(r.text), th+': kein „Handy oder Tablet“');
    ok(r.logo==='/', th+': Logo führt zur Startseite');
    ok(r.breit<=390, th+': nichts ragt bei 390 px heraus ('+r.breit+')');
    ok(!r.leiste0 && r.stellen.every(Boolean) && !r.leisteEnde && r.impressumFrei, th+': beim Lesen ist an drei Stellen ein Knopf zum Planer im Bild, am Anfang und am Ende keine Leiste');
    ok(!fe.length, th+': keine Skriptfehler '+fe.join(' | '));
    // angemeldet: Konto-Kreis führt zu den Einstellungen
    await p.evaluate(()=>localStorage.setItem('sj.konto', JSON.stringify({refresh_token:'x', email:'test@example.com'}))); await p.reload({waitUntil:'load'});
    const k=await p.evaluate(()=>{ const a=document.getElementById('kopf-konto'); return {href:a.getAttribute('href'), an:a.classList.contains('an'), t:a.textContent}; });
    ok(k.an && k.href==='/app/einstellungen.html' && k.t==='T', th+': angemeldet führt der Konto-Kreis zu den Einstellungen ('+k.href+')');
    await c.close();
  }));
  await b.close(); console.log(fehler ? fehler+' Fehler' : 'Alles grün'); process.exit(fehler?1:0);
})();
