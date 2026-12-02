// Feste Einhorn-Texte im Spiel-Bildschirm kommen aus dem Thema (UNICORN-249, Teil 3 von UNICORN-16).
// spiel.html nennt keine Figur und kein Einhorn-Wort mehr fest; Name der Hauptfigur aus tour.json „figuren“,
// die übrigen Sätze aus tour.json „spiel“. Im Browser sieht das Einhorn-Spiel aus wie vorher.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

const spiel=fs.readFileSync(path.join(R,'app/spiel.html'),'utf8');
const tour=JSON.parse(fs.readFileSync(path.join(R,'app/themen/einhorn/tour.json'),'utf8'));

// 1. Ohne Kommentare und Stile: kein fester Name mehr im Bildschirm
const ohne=spiel.replace(/<style>[\s\S]*?<\/style>/g,'').replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[\s;{})])\/\/[^\n]*/g,'$1');
const NAMEN=/\b(Funkels?|Einhorn[\wäöüß-]*|Einhörner|Regenbogens?|Fridolins?|Kakapups|Hufspuren|Horn|Bögen)\b/g;
const funde=[...new Set(ohne.match(NAMEN)||[])];
ok(!funde.length, 'spiel.html nennt keine Einhorn-Namen fest'+(funde.length?': '+funde.join(', '):''));
ok(/TOUR\.spiel/.test(spiel) && /rolle==='Hauptfigur'/.test(spiel), 'spiel.html nimmt die Texte aus tour.json (spiel, Hauptfigur)');

// 2. Das Einhorn-Thema liefert alle Texte
const S=tour.spiel||{};
const KEYS=['skala','kompass','foto','fotoName','farbeGo','ende','probe','stimmeHoch'];
const leer=KEYS.filter(k=>typeof S[k]!=='string' || !S[k].trim());
ok(!leer.length, 'tour.json „spiel“ hat alle Texte'+(leer.length?': fehlt '+leer.join(', '):''));
ok((tour.figuren||[]).filter(f=>f.rolle==='Hauptfigur').length===1, 'tour.json hat genau eine Hauptfigur');
ok(!/Schnitzeljagd|Probelauf|Elternbereich|Einkaufsliste|Bastelliste/.test(JSON.stringify(S)), 'Texte halten die Wortliste ein');

// 3. Im Browser: Einhorn-Texte wie vorher
(async()=>{
  const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();
  const fe=[]; p.on('pageerror',e=>fe.push(e.message));
  await p.goto(B+'spiel.html?thema=einhorn'); await p.waitForFunction(()=>window.__BILDER, null, {timeout:8000});
  const t=await p.evaluate(()=>({
    titel:document.title, h1:document.querySelector('h1').textContent,
    auto:document.querySelector('label[for=auto-sag] b').textContent,
    stimme:document.querySelector('[data-t=stimme]').textContent,
    hoch:document.querySelector('[data-t=stimmeHoch]').textContent,
    datei:document.querySelector('[data-t=stimmeDatei]').textContent,
    foto:document.querySelector('#foto-jetzt p').textContent,
    skala:document.getElementById('skala').getAttribute('aria-label'),
    kamera:document.querySelector('label[for=kamera-an]').textContent
  }));
  ok(t.titel==='Funkels Zauberspiegel' && t.h1==='Funkels Zauberspiegel', 'Browser: Titel „Funkels Zauberspiegel“');
  ok(t.auto==='Funkel spricht von selbst', 'Browser: Schalter „Funkel spricht von selbst“ ('+t.auto+')');
  ok(t.stimme==='Funkels Stimme' && t.hoch==='Einhorn-hoch' && t.datei==='funkel-stimme.json', 'Browser: Stimme-Bereich wie vorher ('+[t.stimme,t.hoch,t.datei].join(' / ')+')');
  ok(t.foto.includes('Alle mit Horn, der Regenbogen ist komplett, Fridolin ist dabei.'), 'Browser: Gruppenfoto-Satz wie vorher');
  ok(t.skala==='Einhornskala: wie nah das Ziel ist', 'Browser: Einhornskala');
  ok(t.kamera.includes('zeigt nur Funkel und die Bilder'), 'Browser: Kamera-Zauber nennt Funkel');
  ok(!fe.length, 'keine Skriptfehler'+(fe.length?': '+fe.join(' | '):''));
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Alles grün'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
