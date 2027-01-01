// Preis-Wort aus einer Quelle (UNICORN-358, HPM-2 B1, Entscheidung Felix 23.12.): „Kostenlos“ beim Einhorn und bei Wichtel,
// „Vorerst kostenlos“ bei jeder anderen Schatzsuche. Das Wort steht nur in app/themen/index.json (Feld „preis“).
// 1. Daten: jedes spielbare Thema hat sein Preis-Wort, Themen mit „bald“ keins.
// 2. Eine Quelle: kein Preis-Wort fest im Code der App; der Steckbrief schreibt es im Satz klein („App vorerst kostenlos“).
// 3. Übersicht bei 390 und 1280 und Seite des Abenteuers: das Wort wie in index.json, nie nur „kostenlos“ bei „Vorerst“-Themen;
//    Marke „Kostenlos“ grün gefüllt, „Vorerst kostenlos“ ohne Füllung; nichts ragt heraus.
// 4. Landingpages im Repo: bei „Vorerst“-Themen kein „kostenlos“ ohne „vorerst“. Seiten von Marketer, die noch fehlen, in AUSNAHMEN.
// 5. Satz zum späteren Preis (UNICORN-500, HPM-2 B1): bei „Vorerst“-Themen steht, wo mehr als das Preis-Wort steht (Zeile „Kosten“
//    im Steckbrief und auf der Landingpage, Seite des Abenteuers), genau der Satz aus index.json (Feld „preisSatz“). Kein Betrag, kein
//    Datum. Einhorn und Wichtel nie. Kachel und Trailer zeigen nur das Preis-Wort.
const fs=require('fs'), path=require('path');
const W=p=>path.join(__dirname,'..',p), R=p=>fs.readFileSync(W(p),'utf8'), J=p=>JSON.parse(R(p));
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };

const FEST={einhorn:'Kostenlos', wichtel:'Kostenlos'}, VORERST='Vorerst kostenlos';
const SATZ='Vorerst kostenlos, später mit Preis. Eine Party, die ihr jetzt plant, bleibt kostenlos.';
const LANDING={einhorn:'app/landing.html', piraten:'piraten/index.html', dino:'dino/index.html', ritter:'ritter/index.html', wichtel:'wichtel/index.html'};
const AUSNAHMEN=[   // Landingpages von Marketer, die das Preis-Wort noch nicht haben. Ist es da, die Zeile löschen.
];
// „kostenlos“ ohne „vorerst“ davor (meint die Schatzsuche)
const nackt=text=>(String(text).split(SATZ).join(' ').match(/(?:^|[^\wäöüß])(\w+\s+)?kostenlos/gi)||[]).filter(m=>!/vorerst\s+kostenlos/i.test(m));

// 1. Daten
const themen=J('app/themen/index.json').themen, frei=themen.filter(t=>t.status==='verfuegbar');
for(const t of frei) ok(t.preis===(FEST[t.id]||VORERST), t.id+': Preis-Wort „'+t.preis+'“ (soll „'+(FEST[t.id]||VORERST)+'“)');
for(const t of themen.filter(t=>t.status==='bald')) ok(!t.preis, t.id+' (bald): kein Preis-Wort');
// 5. Satz zum späteren Preis: genau ein Wortlaut, nur bei „Vorerst“-Themen, ohne Betrag und Datum
for(const t of themen) ok(t.preis===VORERST ? t.preisSatz===SATZ : !('preisSatz' in t), t.id+': '+(t.preis===VORERST ? 'Satz zum späteren Preis wie in B1' : 'kein Satz zum späteren Preis'));
ok(!/\d|€|euro|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|ab dem/i.test(SATZ), 'Satz ohne Betrag und Datum');

// 2. Eine Quelle
const code=['app/index.html','app/steckbrief.js','app/party.js','app/planer.html','app/party.html'].filter(p=>fs.existsSync(W(p)));
const ohneKommentar=t=>t.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"\\])\/\/.*$/gm,'$1');
ok(code.every(p=>!/vorerst kostenlos/i.test(ohneKommentar(R(p)))), 'kein „Vorerst kostenlos“ fest im Code der App ('+code.join(', ')+')');
ok(!/'Kostenlos'/.test(R('app/index.html')), 'Übersicht: „Kostenlos“ steht nicht fest im Code, das Wort kommt aus index.json');
const S=require(W('app/steckbrief.js')), WK=require(W('app/wichtel-kern.js')), vm=require('vm');
const box={TextEncoder, TextDecoder, btoa, atob, localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console};
vm.runInNewContext(R('app/party.js'), box);
for(const t of frei){
  const s=t.art==='geschichten' ? S.wichtel(WK, J('app/themen/'+t.id+'/material.json'), J('app/themen/'+t.id+'/geschichten.json'), t) : S.schatzsuche(box.Party, J('app/themen/'+t.id+'/tour.json'), t);
  const soll=t.preisSatz ? t.preisSatz+' ' : 'App '+t.preis.charAt(0).toLowerCase()+t.preis.slice(1)+'.';   // seit UNICORN-439: „App kostenlos. Material ab 0 €, …“; UNICORN-500: Satz zum späteren Preis
  ok(s.zeilen.kosten.startsWith(soll) && s.kosten.app===t.preis, t.id+': Steckbrief „'+s.zeilen.kosten.split('.')[0]+'“ ('+(t.preisSatz?'Satz zum späteren Preis':'klein im Satz')+')');
  ok(t.preisSatz ? s.zeilen.kosten.split(SATZ).length===2 : !/später mit Preis/.test(s.zeilen.kosten), t.id+': Steckbrief '+(t.preisSatz?'nennt den Satz genau einmal':'ohne Satz zum späteren Preis'));
}

// 4. Landingpages (statisch)
for(const [id,seite] of Object.entries(LANDING)){
  if(!fs.existsSync(W(seite))) continue;
  const html=R(seite).replace(/<script[\s\S]*?<\/script>/g,' '), wort=(frei.find(t=>t.id===id)||{}).preis;
  const kosten=((html.match(/data-zeile="kosten">[\s\S]*?<dd>([\s\S]*?)<\/dd>/)||[])[1]||'').replace(/<br\s*\/?>/g,' ').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
  if(wort===VORERST) ok(kosten.startsWith(SATZ+' ') && kosten.split(SATZ).length===2, seite+': Zeile „Kosten“ beginnt mit dem Satz zum späteren Preis ('+kosten.slice(0,60)+' …)');
  else if(wort) ok(!/später mit Preis/.test(html), seite+': kein Satz zum späteren Preis');
  if(wort===VORERST){
    const funde=nackt(html.replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ')), aus=AUSNAHMEN.find(a=>a.seite===seite);
    if(aus) console.log((funde.length?'bekannt':'ok   ')+' '+seite+': '+funde.length+' × „kostenlos“ ohne „vorerst“ – Ausnahme '+aus.ticket+(funde.length?'':' (erfüllt, Zeile in AUSNAHMEN löschen)'));
    else ok(!funde.length, seite+': kein „kostenlos“ ohne „vorerst“'+(funde.length?' ('+funde.join(' | ')+')':''));
  } else if(wort) ok(!/vorerst\s+kostenlos/i.test(html), seite+': kein „Vorerst kostenlos“ (das Thema ist „'+wort+'“)');
}
for(const a of AUSNAHMEN) ok(/^(UNICORN|MAR|HPM)-\d+$/.test(a.ticket) && Object.values(LANDING).includes(a.seite), 'Ausnahme '+a.seite+' hat Ticket '+a.ticket);

// 3. App im Browser
(async()=>{
  const { chromium } = require('playwright');
  const b=await chromium.launch();
  for(const breite of [390, 1280]){
    const c=await b.newContext({viewport:{width:breite, height:breite<500?844:900}});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); await p.goto(B+'/app/#/');
    await p.waitForSelector('#haupt .inhalt', {timeout:8000}).catch(()=>{});
    await p.waitForTimeout(400);
    const m=await p.evaluate(ids=>{
      const sichtbar=e=>{ const r=e.getBoundingClientRect(); return r.width>0 && r.height>0 && getComputedStyle(e).visibility!=='hidden'; };
      const je={};
      for(const id of ids){
        const els=[...document.querySelectorAll('[data-welt="'+id+'"]')].filter(sichtbar);
        const marken=els.flatMap(e=>[...e.querySelectorAll('.marke-oben, .frei')]).filter(sichtbar).map(x=>({text:x.textContent.trim(), cls:x.className, bg:getComputedStyle(x).backgroundColor, r:x.getBoundingClientRect().right}));
        je[id]={text:els.map(e=>e.innerText).join(' | '), marken};
      }
      return {je, sw:document.documentElement.scrollWidth, w:innerWidth};
    }, frei.map(t=>t.id));
    ok(m.sw<=m.w, breite+' px: nichts ragt seitlich heraus');
    for(const t of frei){
      const x=m.je[t.id]; if(!x || !x.text) continue;
      if(t.preis===VORERST) ok(!nackt(x.text).length, breite+' px, '+t.id+': nie nur „kostenlos“'+(nackt(x.text).length?' ('+nackt(x.text).join(' | ')+')':''));
      else ok(!/vorerst/i.test(x.text), breite+' px, '+t.id+': kein „vorerst“');
      for(const k of x.marken){
        ok(k.text===t.preis, breite+' px, '+t.id+': Marke „'+k.text+'“ = index.json');
        const gruen=/\bfrei\b/.test(k.cls) && !/vorerst/.test(k.cls);
        ok(t.preis==='Kostenlos' ? gruen : /vorerst/.test(k.cls), breite+' px, '+t.id+': Marke '+(t.preis==='Kostenlos'?'grün gefüllt':'ohne grüne Füllung')+' ('+k.cls+', '+k.bg+')');
        ok(k.r<=m.w, breite+' px, '+t.id+': Marke ragt nicht heraus');
      }
    }
    const gesehen=frei.filter(t=>m.je[t.id] && m.je[t.id].text.toLowerCase().includes(t.preis.toLowerCase())).map(t=>t.id);
    ok(gesehen.length>0, breite+' px: Preis-Wort steht in der Übersicht ('+gesehen.join(', ')+')');
    // Seite des Abenteuers
    for(const t of frei.filter(t=>!t.ziel)){
      await p.goto(B+'/app/#/abenteuer/'+t.id); await p.waitForSelector('[data-preis]', {timeout:5000}).catch(()=>{});
      const w=await p.locator('[data-preis]').first().textContent().catch(()=>null);
      ok(w===t.preis, breite+' px, Seite '+t.id+': „'+w+'“');
      const satz=await p.evaluate(()=>{ const e=document.querySelector('[data-preissatz]'); if(!e) return null; const r=e.getBoundingClientRect(); return {text:e.textContent, da:r.width>0&&r.height>0, r:r.right}; });
      if(t.preisSatz) ok(satz && satz.da && satz.text===SATZ && satz.r<=breite, breite+' px, Seite '+t.id+': Satz zum späteren Preis sichtbar, ragt nicht heraus'+(satz?' („'+satz.text+'“)':' (fehlt)'));
      else ok(!satz, breite+' px, Seite '+t.id+': kein Satz zum späteren Preis');
      if(t.preisSatz) ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), breite+' px, Seite '+t.id+': nichts ragt seitlich heraus');
    }
    await c.close();
  }
  await b.close();
  console.log(f ? f+' Fehler' : 'Preis-Wort: alles gut');
  process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
