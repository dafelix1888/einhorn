// Figur im Spiegel und Stimmen kommen aus dem Thema (UNICORN-250, Teil 4 von UNICORN-16).
// tour.json „figuren“, Hauptfigur: „bild“ (gezeichnet) und „modell“ (3D-Modul). Ohne „modell“ zeigt das Spiel das Bild.
// Stimmen-Pakete stehen in tour.json „stimmen.pakete“; Spiel und „Ohne Internet“ (bereit.html) laden nur diese.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const lies=f=>fs.readFileSync(path.join(R,f),'utf8');
const ohneKommentar=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[\s;{})])\/\/[^\n]*/g,'$1');

const tour=JSON.parse(lies('app/themen/einhorn/tour.json'));
const haupt=(tour.figuren||[]).filter(f=>f.rolle==='Hauptfigur');
const spiel=ohneKommentar(lies('app/spiel.html').replace(/<style>[\s\S]*?<\/style>/g,''));
const namen=ohneKommentar(lies('app/namen.js'));
const bereit=lies('app/bereit.html');

// 1. Im Code: keine feste Figur mehr
ok(haupt.length===1 && haupt[0].bild && haupt[0].modell, 'Einhorn: Hauptfigur hat „bild“ und „modell“');
ok(haupt.length===1 && fs.existsSync(path.join(R,'app',haupt[0].bild)) && fs.existsSync(path.join(R,'app',haupt[0].modell)), 'Einhorn: Bild und Modell gibt es als Datei');
ok(!/funkel3d\.js/.test(spiel), 'spiel.html lädt das 3D-Modell nicht mehr fest');
ok(!/'funkel'/.test(spiel), 'spiel.html nennt die sprechende Figur nicht fest');
ok(!/funkel3d\.js|figuren\/funkel/.test(namen), 'namen.js nennt Figur und Modell nicht fest');
ok(/TOUR\.stimmen\.pakete/.test(spiel) && /tour\.stimmen\.pakete/.test(bereit), 'Stimmen-Pakete kommen in Spiel und „Ohne Internet“ aus dem Thema');
ok(tour.stimmen && tour.stimmen.pakete && ['basis','erzaehler','index'].every(k=>typeof tour.stimmen.pakete[k]==='string'), 'Einhorn: tour.json nennt seine Stimmen-Pakete');

(async()=>{
  const b=await chromium.launch();
  async function seite(ohneModell){
    const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage();
    const fe=[], geladen=[]; p.on('pageerror',e=>fe.push(e.message));
    p.on('request',r=>geladen.push(r.url()));
    if(ohneModell) await p.route('**/themen/einhorn/tour.json', async r=>{
      const t=JSON.parse(lies('app/themen/einhorn/tour.json'));
      t.figuren.forEach(f=>{ delete f.modell; });
      await r.fulfill({contentType:'application/json', body:JSON.stringify(t)});
    });
    await p.goto(B+'spiel.html?thema=einhorn'); await p.waitForFunction(()=>window.__BILDER, null, {timeout:8000});
    await p.waitForTimeout(800);
    const z=await p.evaluate(()=>{ const s=document.querySelector('script[data-funkel3d]'), i=document.querySelector('#funkel3d .figur-bild');
      return {skript:s?s.src:'', bild:i?i.getAttribute('src'):'', breit:i?i.naturalWidth:0}; });
    await ctx.close();
    return {z, fe, modellGeholt:geladen.some(u=>/funkel3d\.js/.test(u))};
  }
  // 2. Einhorn wie vorher: 3D-Modell wird geladen, kein Ersatzbild
  const e=await seite(false);
  ok(/\/funkel3d\.js$/.test(e.z.skript) && e.modellGeholt, 'Einhorn: 3D-Funkel wird geladen ('+e.z.skript+')');
  ok(!e.z.bild, 'Einhorn: kein Ersatzbild im Spiegel');
  ok(!e.fe.length, 'Einhorn: keine Skriptfehler'+(e.fe.length?': '+e.fe.join(' | '):''));
  // 3. Thema ohne 3D-Figur: Figurenbild statt Modell
  const o=await seite(true);
  ok(!o.z.skript && !o.modellGeholt, 'Ohne Modell: kein 3D-Modul geladen');
  ok(o.z.bild===haupt[0].bild && o.z.breit>0, 'Ohne Modell: Figurenbild steht im Spiegel ('+o.z.bild+')');
  ok(!o.fe.length, 'Ohne Modell: keine Skriptfehler'+(o.fe.length?': '+o.fe.join(' | '):''));
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Alles grün'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
