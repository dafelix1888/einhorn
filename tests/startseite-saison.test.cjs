// Startseite in der Wichtel-Saison (UNICORN-212, MAR-92, UNICORN-345): Neue Besucher ohne Parameter kommen bis einschließlich 26.12.2026
// auf /wichtel/?utm_source=schatzweg&utm_medium=startseite (Bommi ist seit UNICORN-146 offen). Danach Landingpage, ohne dass jemand etwas abschaltet.
// Kampagnen mit Parametern, Klicks von der eigenen Seite, Party, begonnener Wichtel und #tour bleiben wie bisher.
// Seit UNICORN-365 ist die Startadresse die Startseite (HPM-2 A11): Wer nicht umgeleitet wird, bleibt auf / und sieht die Kacheln.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const W=''+(process.env.BASIS||'http://localhost:8765')+'/';
const R=path.join(__dirname,'..');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

const html=fs.readFileSync(path.join(R,'index.html'),'utf8');
ok(html.includes('<link rel="canonical" href="https://schatzweg.de/">') && !html.includes('canonical" href="https://schatzweg.de/app/landing.html'), 'Canonical ist schatzweg.de/ (MAR-155, UNICORN-365)');
// Startseite von Marketer unverändert (UNICORN-365): index.html = start/index.html plus genau ein Block „Weiche“ nach <meta charset>.
const seite=fs.readFileSync(path.join(R,'start','index.html'),'utf8');
const ohne=html.replace(/<!-- Weiche \(UNICORN-365[\s\S]*?<!-- \/Weiche -->\n/, '');
ok(ohne!==html && ohne===seite, 'index.html ist start/index.html von Marketer plus nur die Weiche');
ok(html.indexOf('<!-- Weiche')<html.indexOf('<link rel="stylesheet"') && html.indexOf('<!-- Weiche')<html.indexOf('<body'), 'Weiche steht vor Stil und Inhalt (E5: Begonnene sehen kein Bild der Startseite)');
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
    await p.waitForURL(u=>!/^\/(index\.html)?$/.test(new URL(u).pathname), {timeout:2500, waitUntil:'commit'}).catch(()=>{});
    const u=new URL(p.url());
    let kacheln=0; if(/^\/(index\.html)?$/.test(u.pathname)){ await p.waitForLoadState('load').catch(()=>{}); kacheln=await p.locator('.kachel').count().catch(()=>0); }
    await c.close();
    return u.pathname==='/index.html' ? '/'+u.search : (u.pathname==='/' && kacheln!==4 ? '/ (ohne Kacheln)' : u.pathname+u.search);
  }
  const HEUTE='2026-11-25T22:00:00+01:00', MITTE='2026-12-10T12:00:00+01:00', LETZT='2026-12-26T23:59:00+01:00', NACH='2026-12-27T00:00:00+01:00';

  ok(await besuch(MITTE)==='/wichtel/?utm_source=schatzweg&utm_medium=startseite', 'Saison: neuer Besucher → /wichtel/?utm_source=schatzweg&utm_medium=startseite');
  ok(await besuch(HEUTE)==='/wichtel/?utm_source=schatzweg&utm_medium=startseite', 'Ab sofort (25.11.) → Wichtel');
  ok(await besuch(LETZT)==='/wichtel/?utm_source=schatzweg&utm_medium=startseite', '26.12.2026 abends → noch Wichtel');
  ok(await besuch(NACH)==='/', 'Ab 27.12.2026 von selbst die Startseite mit vier Kacheln');
  ok(await besuch('2027-01-07T00:00:00+01:00')==='/', 'Am alten Ende (7.1.2027) erst recht Startseite');
  // Begonnener Wichtel-Stand: an beiden Tagen in den Wichtel-Bereich (UNICORN-345)
  ok(await besuch(LETZT, {daten:{'sj.wichtel':WICHTEL}})==='/app/wichtel.html', '26.12. mit begonnenem Wichtel → Wichtel-Seite');
  ok(await besuch(NACH, {daten:{'sj.wichtel':WICHTEL}})==='/app/wichtel.html', '27.12. mit begonnenem Wichtel → Wichtel-Seite');
  ok(await besuch(NACH, {daten:{'sj.wichtel':{schritt:0}}})==='/', '27.12. nur angesehen (Schritt 0) → Startseite');

  ok(await besuch(MITTE, {adresse:'?utm_source=test'})==='/?utm_source=test', 'Saison mit Parametern → Startseite, Parameter bleiben');
  ok(await besuch(MITTE, {referer:W+'ideen/'})==='/', 'Saison, Klick von /ideen/ (eigene Seite) → Startseite');
  ok((await besuch(MITTE, {referer:'https://www.google.com/'}))==='/wichtel/?utm_source=schatzweg&utm_medium=startseite', 'Saison, von Google → Wichtel');
  ok((await besuch(MITTE, {daten:{'sj.party.einhorn':PARTY}})).startsWith('/app/party.html?thema=einhorn'), 'Saison mit Party → Party wie bisher');
  ok(await besuch(MITTE, {daten:{'sj.wichtel':WICHTEL}})==='/app/wichtel.html', 'Saison mit begonnenem Wichtel → Wichtel-Seite wie bisher');
  ok((await besuch(MITTE, {adresse:'#tour'})).startsWith('/app/spiel.html?thema=einhorn'), 'Saison, alter #tour-Link → Spiel');
  // UNICORN-365 (HPM-2 A9, A11, G3): ohne Stand Startseite, mit Stand das zuletzt Benutzte, geschaffte Party zählt nicht
  const tag=n=>new Date(Date.parse(NACH)+n*864e5).toISOString().slice(0,10);
  ok((await besuch(NACH, {daten:{'sj.party.einhorn':PARTY}})).startsWith('/app/party.html?thema=einhorn'), 'Nach der Saison mit Party → Party');
  ok(await besuch(NACH, {daten:{'sj.party.piraten':Object.assign({},PARTY,{thema:'piraten',datum:tag(-20),erledigt:{danke:true}})}})==='/', 'Geschaffte Party (vor 20 Tagen) → Startseite (G3)');
  ok((await besuch(NACH, {adresse:'#einrichten'})).startsWith('/app/spiel.html?thema=einhorn'), 'Alter #einrichten-Link → Spiel');

  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Alles gut');
  process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
