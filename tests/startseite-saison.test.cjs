// Startadresse schatzweg.de (HPM-2 A9 Punkt 3, A11; UNICORN-440, MAR-176): Alle sehen die Startseite, auch in der Saison und
// mit begonnener Party oder begonnenem Wichtel. Keine Umleitung mehr zur Saison oder ins letzte Abenteuer; wer etwas begonnen hat,
// sieht oben die Zeile „Weiter“ (die Seite selbst, Weitermachen.erstes()). Nur alte Spiel-Links (#tour, #einrichten) gehen ins Spiel.
// Ob die Seite im Advent-Zustand ist (Schnee, Knopf bei Bommi), steht in saison (ab, bis) in app/themen/index.json; ohne „ab“ gilt die Saison bis „bis“.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const W=''+(process.env.BASIS||'http://localhost:8765')+'/';
const R=path.join(__dirname,'..');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

const html=fs.readFileSync(path.join(R,'index.html'),'utf8');
ok(html.includes('<link rel="canonical" href="https://schatzweg.de/">'), 'Canonical ist schatzweg.de/');
// Startseite von Marketer unverändert: index.html = start/index.html plus genau ein kleiner Block „Weiche“ nach <meta charset>.
const seite=fs.readFileSync(path.join(R,'start','index.html'),'utf8');
const weiche=(html.match(/<!-- Weiche \(UNICORN-365[\s\S]*?<!-- \/Weiche -->\n/)||[''])[0];
const ohne=html.replace(weiche, '');
ok(weiche && ohne===seite, 'index.html ist start/index.html von Marketer plus nur die Weiche');
ok(weiche && !/saison|wichtel|Weitermachen|Date/i.test(weiche.replace(/<!--[\s\S]*?-->/g,'')), 'Weiche ohne Saison und ohne Sprung ins letzte Abenteuer (A11)');
ok(/p:domain_verify/.test(weiche), 'Pinterest-Bestätigung bleibt auf schatzweg.de/');

const ix=JSON.parse(fs.readFileSync(path.join(R,'app','themen','index.json'),'utf8'));
ok(ix.saison && /^\d{4}-\d\d-\d\d$/.test(ix.saison.bis) && (!ix.saison.ab || (/^\d{4}-\d\d-\d\d$/.test(ix.saison.ab) && ix.saison.ab<ix.saison.bis)), 'saison in index.json: bis, dazu ab (Beginn) vor bis');

const PARTY={format:1, thema:'einhorn', kind:{name:'Mia', alter:5}, datum:'2030-06-01', start:'15:00'};
const WICHTEL={schritt:5, paket:'ganz', nr:[1,2,3,4,5,6,7,8]};

(async()=>{
  const b=await chromium.launch();
  async function besuch(datum, {daten, adresse, referer}={}){
    const c=await b.newContext({viewport:{width:390,height:844}, timezoneId:'Europe/Berlin'});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.addInitScript(([t, d])=>{
      const fest=Date.parse(t), Echt=Date;
      // Uhr fest auf den Tag (auch new Date() für den Saison-Vergleich der Seite)
      window.Date=class extends Echt{ constructor(...a){ super(...(a.length?a:[fest])); } static now(){ return fest; } };
      if(sessionStorage.getItem('__init')) return; sessionStorage.setItem('__init','1');
      localStorage.clear(); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k]));
    }, [datum, daten||{}]);
    const p=await c.newPage();
    await p.goto(W+(adresse||''), {waitUntil:'load', referer});
    await p.waitForTimeout(400);
    const u=new URL(p.url());
    const r=await p.evaluate(()=>({
      haeuser:document.querySelectorAll('.haus').length,
      advent:document.documentElement.classList.contains('advent'),
      weiter:!!document.querySelector('[data-weiter]:not([hidden])'),
      ziel:(document.querySelector('[data-weiter] a')||{}).getAttribute?.('href')||''
    })).catch(()=>({}));
    await c.close();
    return Object.assign({pfad:u.pathname+u.search+u.hash}, r);
  }
  const MITTE='2026-12-10T12:00:00+01:00', LETZT='2026-12-26T23:59:00+01:00', NACH='2026-12-27T00:00:00+01:00';
  const start=(x)=>x.pfad.replace(/#.*$/,'').replace(/index\.html/,'').replace(/\?.*$/,'')==='/' && x.haeuser>=4;

  let x=await besuch(MITTE); ok(start(x) && x.advent, 'Saison, neuer Besucher → Startseite im Advent-Zustand ('+x.pfad+')');
  x=await besuch(LETZT); ok(start(x) && x.advent, '26.12.2026 abends → Startseite, noch im Advent-Zustand');
  x=await besuch(NACH); ok(start(x) && !x.advent, 'Ab 27.12.2026 von selbst ohne Advent-Zustand');
  if(ix.saison.ab){ const vor=new Date(Date.parse(ix.saison.ab+'T12:00:00+01:00')-864e5).toISOString().slice(0,10); x=await besuch(vor+'T12:00:00+01:00'); ok(start(x) && !x.advent, 'Vor „ab“ ('+vor+') kein Advent-Zustand'); }
  x=await besuch(MITTE, {referer:'https://www.google.com/'}); ok(start(x), 'Saison, von Google → Startseite (keine Umleitung)');
  x=await besuch(MITTE, {adresse:'?utm_source=test'}); ok(start(x) && x.pfad==='/?utm_source=test', 'Mit Parametern → Startseite, Parameter bleiben');
  x=await besuch(MITTE, {daten:{'sj.party.einhorn':PARTY}}); ok(start(x) && x.weiter && /party\.html\?thema=einhorn/.test(x.ziel), 'Saison mit Party → Startseite mit „Weiter“ zur Party ('+x.ziel+')');
  x=await besuch(NACH, {daten:{'sj.wichtel':WICHTEL}}); ok(start(x) && x.weiter && /wichtel/.test(x.ziel), 'Begonnener Wichtel → Startseite mit „Weiter“ ('+x.ziel+')');
  x=await besuch(NACH, {daten:{'sj.wichtel':{schritt:0}}}); ok(start(x) && !x.weiter, 'Wichtel nur angesehen (Schritt 0) → Startseite ohne „Weiter“');
  const tag=n=>new Date(Date.parse(NACH)+n*864e5).toISOString().slice(0,10);
  x=await besuch(NACH, {daten:{'sj.party.piraten':Object.assign({},PARTY,{thema:'piraten',datum:tag(-20),erledigt:{danke:true}})}}); ok(start(x) && !x.weiter, 'Geschaffte Party (vor 20 Tagen) → Startseite ohne „Weiter“ (G3)');
  x=await besuch(MITTE, {adresse:'#tour'}); ok(/^\/app\/spiel\.html\?thema=einhorn#tour$/.test(x.pfad), 'Alter #tour-Link → Spiel');
  x=await besuch(NACH, {adresse:'#einrichten'}); ok(/^\/app\/spiel\.html\?thema=einhorn#einrichten$/.test(x.pfad), 'Alter #einrichten-Link → Spiel');

  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Alles gut');
  process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
