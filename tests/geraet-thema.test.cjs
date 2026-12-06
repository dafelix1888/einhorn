// Das Gerät in der Geschichte kommt aus dem Thema (UNICORN-267): Einhorn „Spiegel“, Piraten „Fernrohr“.
// tour.json „spiel.geraet“ (Wort) und „spiel.geraetDer“ (mit Artikel); ohne Angabe bleibt es der Spiegel.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

const spiel=fs.readFileSync(path.join(R,'app/spiel.html'),'utf8');
const piraten=JSON.parse(fs.readFileSync(path.join(R,'app/themen/piraten/tour.json'),'utf8'));

// 1. Kein fester „Spiegel aufwecken“ mehr im Spiel, Piraten nennen das Fernrohr
ok(!/„Spiegel aufwecken“|'Spiegel aufwecken'/.test(spiel), 'spiel.html nennt „Spiegel aufwecken“ nicht fest');
ok(/SPIEL\.geraet/.test(spiel), 'spiel.html nimmt das Gerät aus tour.json „spiel.geraet“');
ok(piraten.spiel.geraet==='Fernrohr' && piraten.spiel.geraetDer==='Das Fernrohr', 'Piraten: Gerät „Fernrohr“');
ok(!/Spiegel/.test(JSON.stringify(piraten.spiel)+JSON.stringify(piraten.info||{})), 'Piraten: kein „Spiegel“ in Spiel-Texten und Hinweisen');

// 2. Im Browser
(async()=>{
  const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();
  const fe=[]; p.on('pageerror',e=>fe.push(e.message));
  const lesen=async thema=>{
    await p.goto(B+'spiel.html?thema='+thema); await p.waitForFunction(()=>window.__BILDER, null, {timeout:8000});
    await p.waitForTimeout(300);
    return p.evaluate(()=>({
      knopf:document.getElementById('btn-main').textContent.trim(), text:document.body.innerText,
      kamera:document.querySelector('label[for=kamera-an]').textContent
    }));
  };
  const e=await lesen('einhorn');
  ok(e.knopf==='Spiegel aufwecken', 'Einhorn: Knopf „Spiegel aufwecken“ ('+e.knopf+')');
  ok(e.text.includes('Der Spiegel schläft'), 'Einhorn: „Der Spiegel schläft“');
  ok(e.kamera.includes('der Spiegel zeigt nur'), 'Einhorn: Kamera-Zauber wie vorher');
  const pi=await lesen('piraten');
  ok(pi.knopf==='Fernrohr aufwecken', 'Piraten: Knopf „Fernrohr aufwecken“ ('+pi.knopf+')');
  ok(pi.text.includes('Das Fernrohr schläft'), 'Piraten: „Das Fernrohr schläft“');
  ok(pi.kamera.includes('das Fernrohr zeigt nur'), 'Piraten: Kamera-Zauber nennt das Fernrohr');
  ok(!/Spiegel/.test(pi.text), 'Piraten: sichtbarer Text ohne „Spiegel“');
  ok(!fe.length, 'keine Skriptfehler'+(fe.length?': '+fe.join(' | '):''));
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Alles grün'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
