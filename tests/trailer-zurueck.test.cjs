// Trailer offen, Zurück-Taste gedrückt: Nur der Film geht zu (UNICORN-512, Felix 29. Dezember). Vorher verließ man auf der Startseite, den
// Landingpages und der Seite des Abenteuers gleich die ganze Seite. Baustein: app/film-zurueck.js. Liefert Marketer eine Seite neu und
// die Zeile fehlt, wird es hier rot.
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const W=(process.env.BASIS||'http://localhost:8765')+'/', R=path.join(__dirname,'..');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const themen=JSON.parse(fs.readFileSync(path.join(R,'app/themen/index.json'),'utf8')).themen.filter(t=>t.status==='verfuegbar' && t.trailer && fs.existsSync(path.join(R,t.id,'index.html'))).map(t=>t.id);
for(const s of ['start/index.html','index.html'].concat(themen.map(t=>t+'/index.html'))) ok(fs.readFileSync(path.join(R,s),'utf8').split('<script src="/app/film-zurueck.js" defer></script>').length===2, s+': film-zurueck.js einmal eingebunden');
ok(/'\.\/film-zurueck\.js'/.test(fs.readFileSync(path.join(R,'app/sw.js'),'utf8')), 'Liegt auch für unterwegs bereit (sw.js)');

// Seite, Knopf, offener Film, wie man ihn ohne Zurück-Taste schließt
const LAND='.trailer-fenster:not([hidden])', APP='#trailer-fenster:not([hidden])';
const FAELLE=[['', '.start-film', '.film', '.film .zu', 'Startseite'],
  ...themen.map(t=>[t+'/', '.held .trailer', LAND, LAND, t+' Landingpage']),
  ['app/#/abenteuer/dino', '#probe', APP, APP, 'Seite des Abenteuers']];
(async()=>{
  const b=await chromium.launch(), err=[];
  const auf=async(adresse, breit, hoch)=>{
    const c=await b.newContext({viewport:{width:breit||390, height:hoch||664}, hasTouch:true, reducedMotion:'reduce'}); await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>r.abort()); await c.route(/\.mp4/, r=>r.abort());
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; HTMLMediaElement.prototype.play=function(){ return Promise.resolve(); }; window.addEventListener('error', e=>{ if(e.target && e.target.tagName==='VIDEO') e.stopImmediatePropagation(); }, true); });   // Film nachgestellt: lädt und spielt nichts
    c.setDefaultTimeout(20000); const p=await c.newPage(); p.on('pageerror', e=>err.push(adresse+': '+e.message)); await p.goto(W+'app/impressum.html'); await p.goto(W+adresse, {waitUntil:'load'}); return p; };
  const lage=p=>p.evaluate(()=>({y:Math.round(scrollY), url:location.href, fokus:(document.activeElement||{}).className+'#'+(document.activeElement||{}).id}));
  const zurueck=async p=>{ await p.evaluate(()=>history.back()); await p.waitForTimeout(250); };

  await Promise.all(FAELLE.map(async([adresse, knopf, film, schluss, name])=>{
    const p=await auf(adresse), k=p.locator(knopf).first(); await k.waitFor(); await k.scrollIntoViewIfNeeded(); await p.waitForTimeout(150); const vor=await lage(p);
    await k.click(); await p.waitForSelector(film); await zurueck(p); const n=await lage(p);
    ok(n.url===vor.url && !(await p.locator(film).count()) && Math.abs(n.y-vor.y)<=2 && /trailer|abspielen|start-film/.test(n.fokus), name+': Zurück schließt nur den Film, die Stelle bleibt, der Trailer-Knopf hat den Fokus');
    await k.click(); await p.waitForSelector(film); await p.locator(schluss).click({position:{x:12, y:12}}); await p.waitForTimeout(250); const z=await lage(p);
    // Landingpages und App: der Hauptknopf hat den Fokus und ist im Bild. Startseite: der Trailer-Knopf, die Seite rollt nicht.
    const haupt=await p.evaluate(()=>{ const a=document.activeElement, r=a.getBoundingClientRect(); return a.matches('[data-hauptknopf], a.voll') && r.top>=0 && r.bottom<=innerHeight; });
    ok(z.url===vor.url && !(await p.locator(film).count()) && (adresse ? haupt : /start-film/.test(z.fokus)), name+': Schließen per Tipp geht wie bisher, der Fokus steht auf '+(adresse ? 'dem Hauptknopf, der im Bild ist' : 'dem Trailer-Knopf'));
    await k.click(); await p.waitForSelector(film); await p.keyboard.press('Escape'); await p.waitForTimeout(250); ok(!(await p.locator(film).count()), name+': Escape schließt auch');
    await k.click(); await p.waitForSelector(film); await p.evaluate(s=>document.querySelector(s+' video').dispatchEvent(new Event('ended')), film); await p.waitForTimeout(250); ok(await p.locator(film+' .film-ende a').count()===(adresse ? 2 : 1), name+': am Ende bleibt das Bild stehen, mit '+(adresse ? 'den zwei Wegen (UNICORN-525)' : 'dem nächsten Schritt (UNICORN-540)')); await zurueck(p); ok(!(await p.locator(film).count()), name+': Zurück schließt ihn auch dann');
    ok(await p.evaluate(()=>history.scrollRestoration)==='auto', name+': danach merkt sich der Browser die Stelle wieder selbst');
    await p.goBack({waitUntil:'load'}).catch(()=>{}); ok(/impressum\.html$/.test(p.url()), name+': Nach viermal Trailer führt einmal Zurück zur Seite davor, nichts bleibt im Verlauf hängen'); await p.context().close();
  }));
  { // Startseite: gleich den nächsten Trailer, ohne den ersten zu schließen. Seit UNICORN-519 füllt der Film den Bildschirm, mit der Maus geht das nicht mehr, der Baustein muss es trotzdem können
    const p=await auf('', 1280, 900); await p.locator('.start-film').click(); await p.waitForSelector('.film'); await p.evaluate(()=>{ const k=document.getElementById('l-film'), d=document.getElementById('dino').dataset; k.dataset.trailer=d.film; k.dataset.geschichte='dino'; k.click(); }); await p.waitForTimeout(200);
    ok(await p.locator('.film').count()===1 && /\/dino\//.test(await p.getAttribute('.film video','src')), 'Startseite: Es läuft immer nur ein Film'); await zurueck(p);
    ok(!(await p.locator('.film').count()) && p.url()===W, 'Startseite: Zurück schließt den zweiten Film, die Seite bleibt'); await p.goBack({waitUntil:'load'}).catch(()=>{}); ok(/impressum/.test(p.url()), 'Startseite: danach einmal Zurück zur Seite davor'); await p.context().close(); }
  { // Ohne den Baustein (alte Fassung im Zwischenspeicher): Der Film schließt trotzdem
    const p=await auf('piraten/'); await p.evaluate(()=>{ delete window.FilmZurueck; }); await p.locator('.held .trailer').click(); await p.waitForSelector(LAND); await p.locator(LAND).click(); await p.waitForTimeout(150); ok(!(await p.locator(LAND).count()), 'Fehlt der Baustein, schließt der Film wie früher'); await p.context().close(); }
  ok(!err.length, 'keine JS-Fehler '+err.slice(0,3).join(' | '));
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
