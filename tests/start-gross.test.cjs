// Startseite mit einer großen Karte (UNICORN-430, HPM-2 A7, A9, G1): Die nächste Party steht groß oben, mit genau einem gefüllten
// Hauptknopf und ihrem Weg; alle anderen begonnenen Abenteuer stehen klein unter „Auch angefangen“. Ohne Party: „Wer feiert als Nächstes?“.
// Fälle: drei begonnene Touren, Partytag, Tag danach, noch keine Party, ganz neu und abgemeldet (wie angemeldet, UNICORN-541).
const { chromium } = require('playwright');
let f=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHLER ')+t); if(!b) f++; };
const B='http://localhost:8765/app/';
const tag=n=>{ const d=new Date(Date.now()+n*864e5); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const party=(thema, name, datum, mehr)=>Object.assign({format:1, thema, kind:{name, alter:5}, datum, start:'15:00', kinder:8, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, erledigt:{}, einkauf:{}}, mehr||{});
const plan=thema=>({format:1, thema, variante:'a', kinder:8, adresse:'Teststraße 1', strecke:1200, stand:'x', stationen:[{lat:53.5,lng:9.9,name:'Haustür'},{lat:53.501,lng:9.901,name:'Ecke'}]});
const HANDY={width:390,height:664}, RECHNER={width:1440,height:900};

(async()=>{
  const br=await chromium.launch(), fehler=[];
  const seite=async(vp, daten)=>{
    const c=await br.newContext({viewport:vp});
    await c.addInitScript(x=>{ window.KONTO_TEST={url:'',key:''}; if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1'); localStorage.clear(); for(const k in x) localStorage.setItem(k, JSON.stringify(x[k])); }, daten||{});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); p.on('pageerror', e=>fehler.push(e.message));
    await p.goto(B+'index.html#/'); await p.waitForSelector('#haupt .inhalt'); await p.waitForTimeout(400);
    return p;
  };
  // Was auf dem sichtbaren Teil (Handy oder Rechner) steht
  const blick=(p, wo)=>p.evaluate(w=>{
    const s=document.querySelector(w+' .start-neu'); if(!s) return null;
    const sicht=e=>{ const r=e.getBoundingClientRect(); return r.width>0 && r.height>0; };
    const gefuellt=[...s.querySelectorAll('.knopf')].filter(sicht).filter(e=>{ const b=getComputedStyle(e).backgroundColor; return b && b!=='transparent' && !/rgba\(\d+, \d+, \d+, 0\)/.test(b); });
    const k=s.querySelector('.sn-held .h-los'), n=s.querySelector('.sn-held h2'), a=s.querySelector('.sn-held .h-als');
    const unten=e=>e ? Math.round(e.getBoundingClientRect().bottom) : null;
    return { art:s.dataset.start, gross:s.querySelectorAll('.sn-held').length, welt:(s.querySelector('.sn-held')||{dataset:{}}).dataset.welt, lage:(s.querySelector('.sn-held')||{dataset:{}}).dataset.lage,
      gefuellt:gefuellt.map(e=>e.textContent.trim()), knopf:k && k.textContent.trim(), href:k && k.getAttribute('href'), als:a && a.querySelector('b').textContent,
      stand:(s.querySelector('.sn-held .wm-stand')||{}).textContent, name:n && n.textContent, unten:{name:unten(n), als:unten(a), knopf:unten(k)},
      leisten:s.querySelectorAll('.fahrplan').length, weg:[...s.querySelectorAll('.sn-held .weg .fp')].map(e=>({fertig:e.classList.contains('fertig'), dran:e.classList.contains('dran'), ziel:e.classList.contains('ziel'), grau:e.classList.contains('grau'), link:e.getAttribute('href')||''})),
      auch:[...s.querySelectorAll('.auch .klein-karte')].map(e=>e.dataset.welt), auchText:[...s.querySelectorAll('.auch .klein-karte .kk-stand')].map(e=>e.textContent),
      kacheln:[...s.querySelectorAll('.kachel')].map(e=>e.dataset.welt), alle:!!s.querySelector('a.sn-alle[href="#/alle"]'), breit:document.documentElement.scrollWidth<=window.innerWidth };
  }, wo);
  // Stand aus der einen Quelle (G1): Party.stand
  const quelle=(p, id)=>p.evaluate(async id=>{ const tour=await (await fetch('themen/'+id+'/tour.json')).json(); const st=Party.stand(Party.lesen(id), tour, Party.plan ? Party.plan(id) : null); return {text:st.text, titel:st.titel, ziel:st.weiter.ziel, weiter:st.weiter.text, stufe:st.stufe}; }, id);

  // 1. Drei begonnene Touren: Einhorn in 14 Tagen, Piraten in 30 Tagen, Dino nur Route. Die früheste Party ist groß.
  const drei={'sj.party.einhorn':party('einhorn','Emma',tag(14)), 'sj.plan.einhorn':plan('einhorn'), 'sj.party.piraten':party('piraten','Max',tag(30)), 'sj.plan.piraten':plan('piraten'), 'sj.plan.dino':plan('dino'),
    'sj.zuletzt':{piraten:'party.html?thema=piraten', dino:'planer.html?thema=dino', einhorn:'party.html?thema=einhorn'}};
  for(const [name, vp, wo] of [['Handy',HANDY,'.handy'],['Rechner',RECHNER,'.desk']]){
    const p=await seite(vp, drei), r=await blick(p, wo), q=await quelle(p, 'einhorn');
    ok(r && r.art==='party' && r.gross===1 && r.welt==='einhorn', name+': genau eine große Karte, die nächste Party (Einhorn in 14 Tagen)');
    ok(r && r.gefuellt.length===1 && r.gefuellt[0]===r.knopf, name+': genau ein gefüllter Hauptknopf ('+(r&&r.gefuellt.join(' | '))+')');
    ok(r && r.href===q.ziel && r.knopf===q.weiter && r.als==='Als Nächstes: '+q.titel && r.stand===q.text, name+': Hauptknopf und „Als Nächstes“ meinen dieselbe Stelle wie die Party-Seite ('+(r&&r.knopf)+' → '+(r&&r.href)+')');
    ok(r && r.leisten===1 && r.weg.length===10 && r.weg[1].dran && r.weg[0].fertig && r.weg[9].ziel && r.weg[9].grau, name+': ein Weg (nur bei der großen Karte), 10 Schritte, Schritt 2 („Karten“, UNICORN-478) dran, am Ende das Zeichen grau');
    ok(r && r.weg.slice(0,9).every(x=>!!x.link), name+': jeder Schritt bis zum Partytag ist ein Direktlink');
    ok(r && r.auch.join(',')==='piraten,dino' && /^Schritt \d+ von \d+/.test(r.auchText[0]) && /^Route geplant · als Nächstes: Party/.test(r.auchText[1]), name+': „Auch angefangen“ mit Piraten („Schritt n von m“) und Dino („Route geplant · als Nächstes: Party“) ('+(r&&r.auchText.join(' | '))+')');
    ok(r && r.kacheln.length<=4 && r.kacheln.length>0 && !r.kacheln.some(x=>['einhorn','piraten','dino'].includes(x)) && r.alle, name+': „Noch mehr Abenteuer“ mit höchstens vier nicht begonnenen und „Alle ansehen“ ('+(r&&r.kacheln.join(','))+')');
    ok(r && r.breit, name+': nichts ragt heraus');
    if(name==='Handy'){
      ok(r && r.unten.name<=664 && r.unten.als<=664 && r.unten.knopf<=664, 'Handy 390 × 664: Name, nächster Schritt und Hauptknopf ohne Scrollen ('+JSON.stringify(r&&r.unten)+')');
      ok(await p.evaluate(()=>{ const w=document.querySelector('.handy .sn-held .weg .wl'); return !!w && w.getBoundingClientRect().width<=1; }), 'Handy: keine Wörter unter den Punkten');
    }
    await p.close();
  }

  // 2. Partytag: alles erledigt bis auf das Tablet. Karte: „Spiegel starten“ (UNICORN-446).
  { const heute=party('einhorn','Emma',tag(0),{start:'23:30', ort:'drinnen', erledigt:{bestellen:true, einladen:true, route:true, probelauf:true, basteln:true, drucken:true}});
    const p=await seite(HANDY, {'sj.party.einhorn':heute}), r=await blick(p, '.handy'), q=await quelle(p, 'einhorn');
    ok(r && r.lage==='partytag' && r.knopf==='Spiegel starten' && r.href==='spiel.html?thema=einhorn' && r.als==='Als Nächstes: '+q.titel, 'Partytag: „Als Nächstes: Tour starten“ aus derselben Quelle, Knopf „Spiegel starten“ ('+(r&&r.knopf)+')');
    ok(q.stufe==='laeuft' && /Tour starten/.test(q.titel), 'Partytag: die Party-Seite nennt dieselbe Stelle („'+q.titel+'“)');
    ok(r && r.gefuellt.length===1, 'Partytag: ein gefüllter Hauptknopf');
    await p.close(); }

  // 3. Tag danach: Abschluss offen. Karte: „Danke-Link schicken“, Zeichen farbig.
  { const p=await seite(RECHNER, {'sj.party.einhorn':party('einhorn','Emma',tag(-1)), 'sj.plan.einhorn':plan('einhorn')}), r=await blick(p, '.desk'), q=await quelle(p, 'einhorn');
    ok(r && r.lage==='abschluss' && r.knopf==='Danke-Link schicken' && r.href===q.ziel && r.als==='Als Nächstes: Danke sagen', 'Tag danach: „Als Nächstes: Danke sagen“, Knopf „Danke-Link schicken“ zum Danke der Party-Seite');
    ok(r && r.weg.length && r.weg[r.weg.length-1].ziel && !r.weg[r.weg.length-1].grau && r.weg.slice(0,-1).every(x=>x.fertig), 'Tag danach: alle Schritte mit Haken, das Zeichen ist farbig');
    await p.close(); }

  // 4. Noch keine Party, aber Entwurf und Wichtel: „Wer feiert als Nächstes?“, die Auswahl filtert die Kacheln sofort
  { const p=await seite(RECHNER, {'sj.plan.piraten':plan('piraten'), 'sj.wichtel':{schritt:2, paket:'ganz', nr:[1,2,3,8], erster:tag(5), letzter:tag(12), eigene:{}}});
    let r=await blick(p, '.desk');
    ok(r && r.art==='wer' && r.gross===0 && await p.locator('.desk .sn-wer h2').innerText()==='Wer feiert als Nächstes?', 'Keine Party: „Wer feiert als Nächstes?“ statt der großen Karte');
    ok(r && r.auch.join(',')==='piraten,wichtel', 'Keine Party: Entwurf und Wichtel unter „Auch angefangen“ ('+(r&&r.auch.join(','))+')');
    ok(r && r.kacheln.includes('einhorn') && !r.kacheln.includes('wichtel') && !r.kacheln.includes('piraten'), 'Keine Party: Kacheln ohne Begonnene und ohne Wichtel');
    ok(r && r.gefuellt.length===0 && r.leisten===0, 'Keine Party: kein gefüllter Hauptknopf auf den kleinen Karten, keine Leiste');
    // UNICORN-538: Alle Schatzsuchen sind für 3 bis 6 Jahre, deshalb nur die Wahl nach dem Ort
    ok(await p.locator('.desk .sn-wer [data-wer="alter"]').count()===0 && !/wie alt/.test(await p.innerText('.desk .sn-wer')), 'Keine Wahl nach dem Alter, auch nicht im Satz darüber');
    await p.click('.desk .sn-wer [data-wer="ort"][data-wert="drinnen"]');
    r=await blick(p, '.desk');
    ok(r && !r.kacheln.includes('feen') && r.kacheln.includes('einhorn') && await p.getAttribute('.desk .sn-wer [data-wert="drinnen"]', 'aria-pressed')==='true', '„Drinnen“: der Feenwald (nur draußen) fällt sofort heraus ('+(r&&r.kacheln.join(','))+')');
    await p.click('.desk .sn-wer [data-wer="ort"][data-wert="drinnen"]');
    r=await blick(p, '.desk'); ok(r && r.kacheln.includes('feen'), 'Noch einmal getippt: Auswahl wieder aus, der Feenwald ist zurück');
    await p.close(); }

  // 5. Ganz neu und abgemeldet: dieselbe Ansicht (UNICORN-541, ausführlich in start-kompakt.test.cjs)
  { const p=await seite(HANDY, {}), r=await blick(p, '.handy');
    ok(r && r.art==='wer' && r.gross===0 && r.leisten===0, 'Ganz neu und abgemeldet: „Wer feiert als Nächstes?“, keine große Karte, keine Leiste'); await p.close(); }

  ok(!fehler.length, 'Keine Seitenfehler'+(fehler.length?': '+fehler.join(' | '):''));
  await br.close(); console.log(f?f+' FEHLER':'ALLES OK'); process.exit(f?1:0);
})();
