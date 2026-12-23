// Startseite schatzweg.de (MAR-155, HPM-2 A11): für das Einhorn-Repo, als tests/startseite.test.cjs (Übergabe UNICORN-365).
// 1. Daten: Titel, Alter, Preis-Wort, Bild und Hörprobe jeder Kachel sind gleich app/themen/index.json, die Material-
//    Spanne gleich app/steckbrief.js. Ändert sich dort etwas, schlägt der Test an, und die Seite wird nachgezogen.
//    Wege (MAR-158, HPM-2 F1): jeder Weg der Karten der Wahl (Party.materialWege, „Auf Papier“ nach `papier` im Katalog)
//    steht mit Namen auf der Seite und keiner mehr; die Kinderzahl der Kosten steht dabei. Neu bauen: abschnitte.cjs im Marketer-Repo.
// 2. Browser bei 390 × 664: Überschrift, Satz und alle vier Kacheln ganz sichtbar; bei 320 und 390 px ragt nichts heraus;
//    kein Ziel kleiner als 44 × 44 px (A11, C4, C7).
// SEITE: Pfad der Startseite im Repo. Liegt sie woanders (Entscheidung in UNICORN-365), nur diese Zeile ändern.
const fs=require('fs'), path=require('path'), vm=require('vm');
const SEITE='start/index.html', ADRESSE='/start/';
const W=p=>path.join(__dirname,'..',p), R=p=>fs.readFileSync(W(p),'utf8'), J=p=>JSON.parse(R(p));
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const S=require(W('app/steckbrief.js'));
const box={TextEncoder, TextDecoder, btoa, atob, localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console};
vm.runInNewContext(R('app/party.js'), box);

const html=R(SEITE), idx=J('app/themen/index.json').themen;
const WELT={einhorn:'Einhorn', piraten:'Piraten', dino:'Dino', ritter:'Ritter'};
const wegeSeite=new Set([...html.matchAll(/data-weg="([a-z]+)"><b>([^<]+)<\/b>/g)].map(m=>m[1]+'='+m[2])), wegeApp=new Set();
for(const id of Object.keys(WELT)){
  const t=idx.find(x=>x.id===id), s=S.schatzsuche(box.Party, J('app/themen/'+id+'/tour.json'), t);
  const m=html.match(new RegExp('<li class="kachel" data-welt="'+id+'" data-thema="'+id+'">([\\s\\S]*?)</li>')), k=m?m[1]:'';
  ok(t.status==='verfuegbar', id+': spielbar');
  ok(k.includes('<b>'+t.titel+'</b>'), id+': Titel „'+t.titel+'“');
  ok(k.includes('<span class="k-meta">'+WELT[id]+', '+t.alter+'</span>'), id+': Alter „'+t.alter+'“');
  ok(k.includes('<span class="k-preis'+(t.preis==='Kostenlos'?'':' vorerst')+'">'+t.preis+'</span>'), id+': Preis-Wort „'+t.preis+'“');   // MAR-153: „Vorerst kostenlos“ ohne Füllung
  ok(k.includes('src="/app/'+t.heldBild+'"') && k.includes('data-src="/app/'+t.hoerprobe+'"'), id+': Figur und Hörprobe');
  const [von,bis]=s.kosten.spanne;
  ok(html.includes('<div data-thema="'+id+'"><b>'+t.titel+'</b><span>Material '+von+' bis '+bis+'&nbsp;€</span></div>'), id+': Material '+von+' bis '+bis+' €');
  ok(html.includes('Material für '+s.kosten.kinder+' Kinder.'), id+': Kosten für '+s.kosten.kinder+' Kinder');
  const tour=J('app/themen/'+id+'/tour.json'); tour.__papier=!!t.papier;
  for(const w of box.Party.materialWege({thema:id, ort:'drinnen', kinder:s.kosten.kinder}, tour)){ wegeApp.add(w.id+'='+w.name); ok(wegeSeite.has(w.id+'='+w.name), id+': Weg „'+w.name+'“'); }
}
ok([...wegeSeite].every(w=>wegeApp.has(w)), 'nur Wege, die es gibt: '+[...wegeSeite].join(', '));
for(const t of idx.filter(x=>x.status==='bald')) ok(html.includes('<b>'+t.titel+'</b><span>'+t.alter+'</span>'), 'bald: '+t.titel);

(async()=>{
  let chromium; try{ ({chromium}=require('playwright')); }catch(e){ console.log('Playwright fehlt, Browser-Teil übersprungen'); process.exit(f?1:0); }
  const b=await chromium.launch();
  for(const [w,h] of [[390,664],[320,640]]){
    const p=await b.newPage({viewport:{width:w,height:h}});
    await p.goto(B+ADRESSE,{waitUntil:'load'});
    const r=await p.evaluate(()=>{ const H=innerHeight, W=document.documentElement.clientWidth;
      const unten=[...document.querySelectorAll('.held h1,.held p,.kachel')].map(e=>e.getBoundingClientRect().bottom);
      const klein=[...document.querySelectorAll('a,button,summary')].filter(e=>{ const q=e.getBoundingClientRect(); return q.width>0 && (q.width<44||q.height<44); }).length;
      return {H, max:Math.max(...unten), breit:document.documentElement.scrollWidth>W, klein}; });
    if(w===390) ok(r.max<=r.H, '390 × 664: Überschrift, Satz und vier Kacheln ohne Scrollen ('+Math.round(r.max)+' px)');
    ok(!r.breit, w+' px: nichts ragt heraus');
    ok(r.klein===0, w+' px: kein Ziel kleiner als 44 × 44 px');
    await p.close();
  }
  await b.close();
  process.exit(f?1:0);
})();
