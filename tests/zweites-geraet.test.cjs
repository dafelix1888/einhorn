// Angemeldet auf einem zweiten Gerät (UNICORN-458, Felix, 27. Dezember; HPM-2 A9 letzter Satz, G5):
// 1. Wer auf einem Gerät schon angemeldet ist, sieht dort die Party aus dem Konto, ohne sich neu anzumelden: Übersicht,
//    „Meine Abenteuer“, Seite des Abenteuers und „Einstellungen“ holen sie einmal je Sitzung. Vorher stand dort „Noch nichts“.
// 2. Angemeldet, im Konto liegt für die Schatzsuche nichts: Die Party-Seite verlangt kein „Anmelden“ mehr.
// 3. Abgemeldet geht keine Anfrage an den Server.
// Der Server ist nachgestellt (KONTO_TEST), es gibt keine echten Daten.
const { chromium }=require('playwright');
const B=''+(process.env.BASIS||'http://localhost:8765')+'/app/', S='https://test.supabase.co';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const iso=n=>new Date(Date.now()+n*864e5).toLocaleDateString('sv', {timeZone:'Europe/Berlin'});
const SITZUNG={access_token:'AT', refresh_token:'RT', ablauf:Date.now()+36e5, email:'eltern@beispiel.de', id:'U1'};
const PLAN={format:1, thema:'piraten', variante:'a', kinder:7, adresse:'Musterweg 1', strecke:800, stand:'x', stationen:Array.from({length:7},(_,i)=>({lat:53.55+i*.0006, lng:9.95, name:i?'Platz '+i:'Haustür'}))};
const PARTY={format:1, thema:'piraten', kind:{name:'Emma',alter:6}, datum:iso(14), start:'15:00', kinder:7, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, erledigt:{}, einkauf:{}, material:'gemischt'};

(async()=>{
  const b=await chromium.launch();
  async function geraet(daten, parties){
    const c=await b.newContext({viewport:{width:390,height:664}, timezoneId:'Europe/Berlin', reducedMotion:'reduce'}), rufe=[];
    const j=(r,o)=>r.fulfill({status:200, contentType:'application/json', body:JSON.stringify(o===undefined?null:o), headers:{'Access-Control-Allow-Origin':'*'}});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.route(S+'/**', r=>{ const q=r.request(), u=new URL(q.url()); rufe.push(q.method()+' '+u.pathname);
      if(u.pathname==='/rest/v1/parties' && q.method()==='GET') return j(r, parties||[]);
      if(u.pathname==='/auth/v1/user') return j(r, {id:'U1', email:SITZUNG.email}); return j(r, null); });
    await c.addInitScript(d=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; window.marketer={track:()=>{}};
      if(!sessionStorage.getItem('__da')){ sessionStorage.setItem('__da','1'); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); } }, daten||{});
    const p=await c.newPage(); p.fehler=[]; p.rufe=rufe; p.on('pageerror', e=>p.fehler.push(e.message)); return p;
  }
  const IM_KONTO=[{id:'P1', thema:'piraten', party:PARTY, plan:PLAN}];
  const partyDa=p=>p.waitForFunction(()=>/Emmas Piraten-Party|Emmas Party/.test(document.body.innerText), null, {timeout:8000}).then(()=>true, ()=>false);

  // Die Fälle laufen gleichzeitig, jeder in seinem eigenen Browser-Kontext.
  // 1. Zweites Gerät: Sitzung da, sonst leer. Im Konto liegt eine Party.
  const faelle=[['Übersicht',''], ['„Meine Abenteuer“','#/meine'], ['„Einstellungen“','einstellungen.html']].map(([name, adresse])=>async()=>{
    const p=await geraet({'sj.konto':SITZUNG}, IM_KONTO);
    await p.goto(B+adresse);
    ok(await partyDa(p), name+': Die Party aus dem Konto steht da, ohne weiteren Tipp');
    ok(await p.evaluate(()=>!!localStorage.getItem('sj.party.piraten') && !!localStorage.getItem('sj.plan.piraten')), name+': Party und Route liegen jetzt auf dem Gerät');
    await p.reload(); await partyDa(p); await p.waitForTimeout(400);
    ok(p.rufe.filter(x=>x==='GET /rest/v1/parties').length===1, name+': geholt wird einmal je Sitzung, nicht bei jedem Laden ('+p.rufe.filter(x=>/parties/.test(x)).length+' Anfragen)');
    ok(p.fehler.length===0, name+': keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  });
  faelle.push(async()=>{ // Seite des Abenteuers: „Zur Party“ statt „Party planen“
    const p=await geraet({'sj.konto':SITZUNG}, IM_KONTO);
    await p.goto(B+'#/abenteuer/piraten');
    const da=await p.waitForFunction(()=>/Zur Party/.test(document.body.innerText), null, {timeout:8000}).then(()=>true, ()=>false);
    ok(da && !(await p.evaluate(()=>/(^|\n)(Party|Route) planen(\n|$)/.test(document.body.innerText))), 'Seite des Abenteuers: „Zur Party“ statt „Party planen“ von vorn');
    await p.context().close();
  });

  // 2. Angemeldet, im Konto liegt nichts: kein „Anmelden“ für Angemeldete, Hauptknopf führt in den Planer
  faelle.push(async()=>{
    const p=await geraet({'sj.konto':SITZUNG}, []);
    await p.goto(B+'party.html?thema=piraten'); await p.waitForSelector('#seite h1', {timeout:10000}); await p.waitForFunction(()=>/Eure Party/.test(document.getElementById('seite').innerText), null, {timeout:8000}).catch(()=>{});
    const s=await p.evaluate(()=>({text:document.getElementById('seite').innerText, knoepfe:[...document.querySelectorAll('#seite .knopf')].map(k=>[k.innerText.trim(), k.getAttribute('href')||'', k.classList.contains('leer')])}));
    ok(!/Anmelden|Meldet euch an/.test(s.text), 'Angemeldet ohne Party: kein „Anmelden“ und kein „Meldet euch an“ ('+s.text.replace(/\s+/g,' ').slice(0,120)+')');
    ok(s.knoepfe.length===1 && s.knoepfe[0][0]==='Party planen' && s.knoepfe[0][1]==='planer.html?thema=piraten' && !s.knoepfe[0][2], 'Angemeldet ohne Party: ein gefüllter Hauptknopf „Party planen“ in den Planer');
    ok(/Käpt’n Kringels Schatz/.test(s.text) && /noch keine Party gespeichert/.test(s.text), 'Der Satz nennt die Schatzsuche und bleibt ruhig');
    ok(p.fehler.length===0, 'Angemeldet ohne Party: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  });

  // 3. Abgemeldet: keine Anfrage, die Party-Seite bietet das Anmelden weiter an
  faelle.push(async()=>{
    const p=await geraet({}, IM_KONTO);
    await p.goto(B); await p.waitForTimeout(1200); await p.goto(B+'einstellungen.html'); await p.waitForTimeout(800);
    ok(p.rufe.length===0, 'Abgemeldet: keine Anfrage an den Server ('+p.rufe.join(', ')+')');
    await p.goto(B+'party.html?thema=piraten'); await p.waitForSelector('#holen', {timeout:10000}).catch(()=>{});
    ok(await p.locator('#holen').count()===1, 'Abgemeldet: „Anmelden und Party holen“ bleibt');
    await p.context().close();
  });

  (await Promise.allSettled(faelle.map(f=>f()))).forEach((t,i)=>{ if(t.status==='rejected') ok(false, 'Fall '+(i+1)+' bricht ab: '+String(t.reason && t.reason.message||t.reason).split('\n')[0]); });
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Zweites Gerät: alles grün');
  process.exit(fehler?1:0);
})();
