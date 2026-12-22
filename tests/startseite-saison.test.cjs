// Startseite in der Wichtel-Saison (UNICORN-212, MAR-92, UNICORN-345): Neue Besucher ohne Parameter kommen bis einschließlich 26.12.2026
// auf /wichtel/?utm_source=schatzweg&utm_medium=startseite (Bommi ist seit UNICORN-146 offen). Danach Landingpage, ohne dass jemand etwas abschaltet.
// Kampagnen mit Parametern, Klicks von der eigenen Seite, Party, begonnener Wichtel und #tour bleiben wie bisher.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const W=''+(process.env.BASIS||'http://localhost:8765')+'/';
const R=path.join(__dirname,'..');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

const html=fs.readFileSync(path.join(R,'index.html'),'utf8');
ok(html.includes('<link rel="canonical" href="https://schatzweg.de/app/landing.html">'), 'Canonical bleibt die Landingpage');
ok(!/bot|crawler|spider/i.test(html.match(/<script>[\s\S]*?<\/script>/)[0]), 'Keine Ausnahme für Suchmaschinen');

const ix=JSON.parse(fs.readFileSync(path.join(R,'app','themen','index.json'),'utf8'));
ok(ix.saison && ix.saison.bis==='2026-12-27' && html.includes("Date.parse('"+ix.saison.bis+"T00:00:00+01:00')"), 'Startseite und Saison-Kachel enden am selben Tag ('+(ix.saison&&ix.saison.bis)+')');

const PARTY={format:1, thema:'einhorn', kind:{name:'Mia', alter:5}, datum:'2030-06-01', start:'15:00'};
const WICHTEL={schritt:5, paket:'ganz', nr:[1,2,3,4,5,6,7,8]};

(async()=>{
  const b=await chromium.launch();
  async function besuch(datum, {daten, adresse, referer}={}){
    const c=await b.newContext({viewport:{width:390,height:844}});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.addInitScript(([t, d])=>{
      const echt=Date; const fest=Date.parse(t);
      Date.now=()=>fest;   // nur die Uhr für die Weiche; Rest der Seite unberührt
      if(sessionStorage.getItem('__init')) return; sessionStorage.setItem('__init','1');
      localStorage.clear(); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k]));
    }, [datum, daten||{}]);
    const p=await c.newPage();
    await p.goto(W+(adresse||''), {waitUntil:'commit', referer});
    await p.waitForURL(u=>!/^\/(index\.html)?$/.test(new URL(u).pathname), {timeout:8000, waitUntil:'commit'}).catch(()=>{});
    const u=new URL(p.url()); await c.close();
    return u.pathname+u.search;
  }
  const HEUTE='2026-11-25T22:00:00+01:00', MITTE='2026-12-10T12:00:00+01:00', LETZT='2026-12-26T23:59:00+01:00', NACH='2026-12-27T00:00:00+01:00';

  ok(await besuch(MITTE)==='/wichtel/?utm_source=schatzweg&utm_medium=startseite', 'Saison: neuer Besucher → /wichtel/?utm_source=schatzweg&utm_medium=startseite');
  ok(await besuch(HEUTE)==='/wichtel/?utm_source=schatzweg&utm_medium=startseite', 'Ab sofort (25.11.) → Wichtel');
  ok(await besuch(LETZT)==='/wichtel/?utm_source=schatzweg&utm_medium=startseite', '26.12.2026 abends → noch Wichtel');
  ok(await besuch(NACH)==='/app/landing.html', 'Ab 27.12.2026 von selbst wieder Landingpage');
  ok(await besuch('2027-01-07T00:00:00+01:00')==='/app/landing.html', 'Am alten Ende (7.1.2027) erst recht Landingpage');
  // Begonnener Wichtel-Stand: an beiden Tagen in den Wichtel-Bereich (UNICORN-345)
  ok(await besuch(LETZT, {daten:{'sj.wichtel':WICHTEL}})==='/app/wichtel.html', '26.12. mit begonnenem Wichtel → Wichtel-Seite');
  ok(await besuch(NACH, {daten:{'sj.wichtel':WICHTEL}})==='/app/wichtel.html', '27.12. mit begonnenem Wichtel → Wichtel-Seite');
  ok(await besuch(NACH, {daten:{'sj.wichtel':{schritt:0}}})==='/app/landing.html', '27.12. nur angesehen (Schritt 0) → Landingpage');

  ok(await besuch(MITTE, {adresse:'?utm_source=test'})==='/app/landing.html?utm_source=test', 'Saison mit Parametern → Landingpage mit Parametern');
  ok(await besuch(MITTE, {referer:W+'ideen/'})==='/app/landing.html', 'Saison, Klick von /ideen/ (eigene Seite) → Landingpage');
  ok((await besuch(MITTE, {referer:'https://www.google.com/'}))==='/wichtel/?utm_source=schatzweg&utm_medium=startseite', 'Saison, von Google → Wichtel');
  ok((await besuch(MITTE, {daten:{'sj.party.einhorn':PARTY}})).startsWith('/app/party.html?thema=einhorn'), 'Saison mit Party → Party wie bisher');
  ok(await besuch(MITTE, {daten:{'sj.wichtel':WICHTEL}})==='/app/wichtel.html', 'Saison mit begonnenem Wichtel → Wichtel-Seite wie bisher');
  ok((await besuch(MITTE, {adresse:'#tour'})).startsWith('/app/spiel.html?thema=einhorn'), 'Saison, alter #tour-Link → Spiel');

  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Alles gut');
  process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
