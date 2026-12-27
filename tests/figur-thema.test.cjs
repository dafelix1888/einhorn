// Figur im Spiegel und Stimmen kommen aus dem Thema (UNICORN-250, Teil 4 von UNICORN-16).
// tour.json „figuren“, Hauptfigur: „bild“ (gezeichnet) und „modell“ (Skript, das die Figur bewegt). Ohne „modell“ zeigt das Spiel das Bild.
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

// 1b. Alle vier Hauptfiguren sprechen mit bewegtem Mund (UNICORN-456, UNICORN-479): Skript, Streifen und Liste für „Ohne Internet“
for(const id of ['einhorn','piraten','dino','ritter']){
  const h=(JSON.parse(lies('app/themen/'+id+'/tour.json')).figuren||[]).find(f=>f.rolle==='Hauptfigur')||{};
  const js=h.modell && fs.existsSync(path.join(R,'app',h.modell)) ? lies('app/'+h.modell) : '', ordner='themen/'+id+'/figuren/', bilder=[...js.matchAll(/ort\('([^']+)'\)/g)].map(m=>m[1]);
  ok(js && bilder.length===3 && bilder.every(n=>fs.existsSync(path.join(R,'app',ordner,n))), id+': '+(h.name||'?')+' hat Bild, Mund- und Lidstufen ('+bilder.join(', ')+')');
  const ctx={window:{}}; require('vm').runInNewContext(lies('app/themen/'+id+'/bilder.js'), ctx); const l=ctx.window.THEMA_BILDER.DATEIEN||[];
  ok(bilder.length && bilder.every(n=>l.includes(ordner+n)), id+': die Bilder der Figur werden für unterwegs mitgeladen');
}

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
    const z=await p.evaluate(()=>{ const s=document.querySelector('script[data-funkel3d]'), i=document.querySelector('#funkel3d img.figur-bild');
      return {skript:s?s.src:'', bild:i?i.getAttribute('src'):'', breit:i?i.naturalWidth:0}; });
    const mund=[];
    if(!ohneModell){ await p.waitForFunction(()=>window.Funkel3D && Funkel3D.zustand().bilder>3, null, {timeout:15000});
      for(const v of [0,1,-1]){ await p.evaluate(v=>{ v<0 ? Funkel3D.still() : Funkel3D.sprich(()=>v); }, v); await p.waitForTimeout(700); mund.push(await p.evaluate(()=>Funkel3D.zustand().stufe)); } }
    await ctx.close();
    return {z, fe, mund, modellGeholt:geladen.some(u=>u.endsWith('/'+haupt[0].modell))};
  }
  // 2. Einhorn wie vorher: Figur-Skript wird geladen, kein Ersatzbild
  const e=await seite(false);
  ok(e.z.skript.endsWith('/'+haupt[0].modell) && e.modellGeholt, 'Einhorn: sprechende Funkel wird geladen ('+e.z.skript+')');
  ok(e.mund[0]===0 && e.mund[1]>=5 && e.mund[2]===0, 'Einhorn: Funkels Mund folgt der Lautstärke (leise, laut, still: '+e.mund.join(', ')+')');   // Felix: Der Mund muss sich bewegen (UNICORN-456)
  ok(!e.z.bild, 'Einhorn: kein Ersatzbild im Spiegel');
  ok(!e.fe.length, 'Einhorn: keine Skriptfehler'+(e.fe.length?': '+e.fe.join(' | '):''));
  // 2b. Kringel, Knochenfeld und Dodo (UNICORN-479): Mund folgt der Lautstärke, die Figur steht ganz im Bild und ist groß genug
  for(const id of ['piraten','dino','ritter']){
    const ctx=await b.newContext({viewport:{width:390,height:844}}), p=await ctx.newPage(), fe=[]; p.on('pageerror',e=>fe.push(e.message));
    await p.goto(B+'spiel.html?thema='+id); await p.waitForFunction(()=>window.Funkel3D && Funkel3D.zustand().bilder>3, null, {timeout:15000});
    const mund=[]; for(const v of [0,1]){ await p.evaluate(v=>Funkel3D.sprich(()=>v), v); await p.waitForTimeout(700); mund.push(await p.evaluate(()=>Funkel3D.zustand().stufe)); }
    const m=await p.evaluate(()=>{ const r=document.querySelector('#funkel3d canvas.figur-bild').getBoundingClientRect(), s=document.getElementById('spiegel-ecke').getBoundingClientRect(); return {teil:r.width/s.width, l:r.left, r:r.right, img:!!document.querySelector('#funkel3d img')}; });
    ok(mund[0]===0 && mund[1]>=6, id+': Mund folgt der Lautstärke (leise, laut: '+mund.join(', ')+')');
    ok(m.teil>.65 && m.l>=0 && m.r<=390 && !m.img, id+': Figur groß und ganz im Bild ('+Math.round(m.teil*100)+' % vom Gerät, '+Math.round(m.l)+' bis '+Math.round(m.r)+' px)');
    ok(!fe.length, id+': keine Skriptfehler'+(fe.length?': '+fe.join(' | '):''));
    await ctx.close();
  }
  // 3. Thema ohne 3D-Figur: Figurenbild statt Modell
  const o=await seite(true);
  ok(!o.z.skript && !o.modellGeholt, 'Ohne Modell: kein 3D-Modul geladen');
  ok(o.z.bild===haupt[0].bild && o.z.breit>0, 'Ohne Modell: Figurenbild steht im Spiegel ('+o.z.bild+')');
  ok(!o.fe.length, 'Ohne Modell: keine Skriptfehler'+(o.fe.length?': '+o.fe.join(' | '):''));
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Alles grün'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
