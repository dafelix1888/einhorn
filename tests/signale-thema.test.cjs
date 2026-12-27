// Eigene Signale je Schatzsuche (UNICORN-356, HPM-2 H2 bis H5): Ankunft (da), Zauber, Schluss (ende) als kleine Dateien,
// gerechnet mit stimmen/toene.py, gewählt über tour.json „spiel.klang“. Die kleinen Töne beim Antippen nehmen „spiel.klang.farbe“.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

const THEMEN={einhorn:'glocke', piraten:'schifferklavier', dino:'marimba', ritter:'laute', detektiv:'zupfbass'}, NAMEN=['da','zauber','ende'];
const spiel=fs.readFileSync(path.join(R,'app/spiel.html'),'utf8');
const hashes={};

// 1. Jedes Thema nennt seine drei Signale, die Dateien sind da, kurz und klein, und kein Signal ist zwischen zwei Themen gleich (H4, H5)
for(const [t,farbe] of Object.entries(THEMEN)){
  const k=(JSON.parse(fs.readFileSync(path.join(R,'app/themen',t,'tour.json'),'utf8')).spiel||{}).klang||{};
  ok(k.farbe===farbe, t+': Klangfarbe „'+farbe+'“');
  for(const n of NAMEN){
    const u=k[n], f=u && path.join(R,'app',u);
    ok(!!u && u==='themen/'+t+'/klang/'+n+'.mp3', t+': nennt Signal „'+n+'“');
    const da=!!f && fs.existsSync(f); ok(da, t+'/'+n+'.mp3 ist da');
    if(!da) continue;
    const b=fs.readFileSync(f), sek=b.length*8/64000;   // 64 kbit/s, siehe stimmen/toene.py
    ok(b[0]===0xFF && (b[1]&0xE0)===0xE0, t+'/'+n+'.mp3 ist eine MP3-Datei');
    ok(sek<=3.1, t+'/'+n+'.mp3 dauert höchstens 3 Sekunden ('+sek.toFixed(1)+' s)');
    const h=crypto.createHash('sha256').update(b).digest('hex');
    ok(!hashes[h], t+'/'+n+'.mp3 gibt es nur einmal'+(hashes[h]?' (gleich wie '+hashes[h]+')':''));
    hashes[h]=t+'/'+n;
  }
}
ok(fs.existsSync(path.join(R,'stimmen/toene.py')), 'stimmen/toene.py rechnet die Signale');

// 2. Das Spiel nimmt die Signale des Themas, nicht mehr fest dieselben drei
ok(!/klang\(KLANG_(DA|ZAUBER|ENDE)\)/.test(spiel), 'spiel.html spielt die drei Signale nicht mehr fest über klang()');
ok(/SPIEL\.klang/.test(spiel) && /function signal\(n\)/.test(spiel), 'spiel.html nimmt die Signale aus „spiel.klang“');
ok(/signalElement\(\)/.test(spiel.slice(spiel.indexOf('function tonAn'), spiel.indexOf('function tonAn')+800)), 'Signal-Element wird beim ersten Tippen freigeschaltet (iPhone, Stummschalter)');
ok(/IOS \|\| !actx/.test(spiel), 'iPhone: Signale über das Audio-Element wie die Stimme');
const sw=fs.readFileSync(path.join(R,'app/sw.js'),'utf8');
ok(NAMEN.every(n=>sw.includes("'./themen/einhorn/klang/"+n+".mp3'")), 'Service Worker hält die Einhorn-Signale für ohne Internet');
ok(/signaleHolen/.test(fs.readFileSync(path.join(R,'app/bereit.html'),'utf8')), '„Alles herunterladen“ holt die Signale des Themas mit');

// 3. Im Browser: jedes Thema lädt seine drei Signale und meldet seine Klangfarbe; das Prüf-Thema ohne Angabe bleibt beim alten Klang
(async()=>{
  const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();
  try{
    for(const [t,farbe] of Object.entries(THEMEN)){
      await p.goto(B+'spiel.html?thema='+t); await p.waitForFunction(()=>window.__zs, null, {timeout:8000});
      const s=await p.waitForFunction(()=>{ const s=window.__zs.signale(); return s.da && s.zauber && s.ende ? s : null; }, null, {timeout:8000}).then(h=>h.jsonValue(), ()=>p.evaluate(()=>window.__zs.signale()));
      ok(s.da && s.zauber && s.ende, t+': Spiel lädt alle drei Signale');
      ok(s.farbe===farbe, t+': Spiel nimmt die Klangfarbe „'+farbe+'“');
    }
    await p.goto(B+'spiel.html?thema=probe'); await p.waitForFunction(()=>window.__zs, null, {timeout:8000});
    const d=await p.evaluate(()=>window.__zs.signale());
    ok(!d.da && d.farbe==='', 'Prüf-Thema ohne „spiel.klang“: alter Klang, kein Fehler');
  }catch(e){ ok(false, 'Browser: '+e.message); }
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'alles ok'); process.exit(fehler?1:0);
})();
