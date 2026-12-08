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

// 1b. Auch die Party-Seite nennt das Gerät des Themas (UNICORN-276, dritter Teil)
{
  const vm=require('vm'), box={localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console, TextEncoder, btoa, atob};
  vm.runInNewContext(fs.readFileSync(path.join(R,'app/party.js'),'utf8'), box);
  const G=box.Party.geraet, tour=id=>JSON.parse(fs.readFileSync(path.join(R,'app/themen/'+id+'/tour.json'),'utf8'));
  ok(G(tour('einhorn'))==='Zauberspiegel' && G(tour('einhorn'),'den')==='den Zauberspiegel', 'Party, Einhorn: „Zauberspiegel“, „den Zauberspiegel“');
  ok(G(piraten)==='Fernrohr' && G(piraten,'den')==='das Fernrohr', 'Party, Piraten: „Fernrohr“, „das Fernrohr“');
  ok(G(tour('dino'),'den')==='die Lupe' && G(tour('ritter'),'den')==='das Zauberbuch', 'Party, Dino und Drache: „die Lupe“, „das Zauberbuch“');
  const tag=new Date(Date.now()+10*86400000).toISOString().slice(0,10);
  const start=id=>{ const p={format:1,thema:id,kind:{name:'emma',alter:5},datum:tag,start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}}; return JSON.stringify(box.Party.aufgaben(p, tour(id), null)); };
  ok(/Fernrohr aufwecken/.test(start('piraten')) && !/Zauberspiegel/.test(start('piraten')), 'Party, Piraten: Zeitplan weckt das Fernrohr, kein „Zauberspiegel“');
  ok(/den Zauberspiegel aufwecken/.test(start('einhorn')), 'Party, Einhorn: Zeitplan wie bisher');
  ok(G(piraten,'der')==='das Fernrohr' && G(piraten,'Der')==='Das Fernrohr' && G(piraten,'kurz')==='Fernrohr' && G(tour('einhorn'),'der')==='der Spiegel' && G(tour('einhorn'),'Der')==='Der Spiegel' && G(tour('einhorn'),'kurz')==='Spiegel', 'Party: „der Spiegel“ und „das Fernrohr“ in allen Formen');
  for(const id of ['piraten','dino','ritter']) ok(!/Spiegel/.test(start(id)), 'Party, '+id+': Schritte ohne „Spiegel“');
  ok(/Spiegel starten/.test(start('einhorn')), 'Party, Einhorn: Schritte nennen weiter den Spiegel');
  const seite=fs.readFileSync(path.join(R,'app/party.html'),'utf8');
  ok(!/wird zum Zauberspiegel|weckt ihr den Zauberspiegel|der Spiegel/.test(seite) && /Party\.geraet\(tour\)/.test(seite), 'party.html nennt den Zauberspiegel nicht mehr fest');
}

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
