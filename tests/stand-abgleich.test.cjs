// Stand-Abgleich Teil 2 (UNICORN-454, HPM-14, HPM-2 G1 und G3). Je Stand werden Stand-Zeile und Ziel von „Weiter“ auf
// schatzweg.de (/), in der Übersicht (/app/) und auf der Party- bzw. Wichtel-Seite gegeneinander geprüft. Eine Stelle rechnet:
// Stand.wichtelStand und Stand.partytag in weitermachen.js, Party.stand in party.js.
// Stände: Wichtel läuft, Wichtel vorbei ohne alle gesehen (3 und 12 Tage), Wichtel alle gesehen, Party heute (mit und ohne Route),
// Party gestern. Dazu: 390 px ohne seitliches Scrollen (C7).
const { chromium } = require('playwright');
let f=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHLER ')+t); if(!b) f++; };
const R=(process.env.BASIS||'http://localhost:8765')+'/', B=R+'app/';
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const tagIso=n=>iso(new Date(Date.now()+n*864e5));
const HANDY={width:390,height:844};
const wahl=tage=>{ const e={}; tage.forEach((t,i)=>e[i+1]=tagIso(t)); return {schritt:6,paket:'ganz',nr:[1,2,3,4,5,6,7,8],erster:e[1],letzter:e[8],eigene:e}; };
// Party heute: Beginn in drei Stunden (bis 23 Uhr), sonst um 23:59, damit der Beginn noch nicht vorbei ist
const spaeter=new Date(Date.now()+3*36e5), START=spaeter.getDate()===new Date().getDate() ? String(spaeter.getHours()).padStart(2,'0')+':'+String(spaeter.getMinutes()).padStart(2,'0') : '23:59';
const party=(datum, extra)=>Object.assign({format:1,thema:'einhorn',kind:{name:'Mia',alter:5},datum,start:START,kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}}, extra||{});
const ROUTE={format:1,thema:'einhorn',variante:'a',kinder:8,strecke:800,stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*.0006,lng:9.95}))};

(async()=>{
  const br=await chromium.launch(), fehler=[];
  const seite=async(daten, url)=>{
    const c=await br.newContext({viewport:HANDY});
    await c.addInitScript(x=>{ if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1'); localStorage.clear(); for(const k in x) localStorage.setItem(k, JSON.stringify(x[k])); }, daten||{});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); p.on('pageerror', e=>fehler.push(url+': '+e.message));
    await p.goto(url); await p.waitForTimeout(800); return p;
  };
  // schatzweg.de: Zeile „Weiter“ oben (Weitermachen.erstes)
  const start=async daten=>{ const p=await seite(daten, R+'index.html?x=1');
    const r=await p.evaluate(()=>{ const z=document.querySelector('[data-weiter]:not([hidden])'); return z ? {text:z.querySelector('p span').textContent, ziel:z.querySelector('a').href, welt:z.dataset.welt} : null; });
    const sw=await p.evaluate(()=>document.documentElement.scrollWidth); await p.context().close(); return r && Object.assign(r, {sw}); };
  // Übersicht am Handy: Karte des Abenteuers unter „Weitermachen“ und Zeilen unter „Geschafft“
  const uebersicht=async(daten, welt)=>{ const p=await seite(daten, B+'index.html#/'); await p.waitForSelector('.handy', {state:'attached'}); await p.waitForTimeout(300);
    const r=await p.evaluate(w=>{
      const k=[...document.querySelectorAll('.handy [data-welt="'+w+'"]')].find(x=>x.querySelector('.wm-stand, .kk-stand') && x.querySelector('a.knopf, a.m-weiter'));
      const g=[...document.querySelectorAll('.handy .geschafft .g-zeile')].filter(a=>a.dataset.welt===w).map(a=>a.innerText);
      const a=k && k.querySelector('a.knopf, a.m-weiter');
      return { karte: k ? {text:k.querySelector('.wm-stand, .kk-stand').textContent, ziel:a.href, knopf:a.textContent} : null, geschafft:g, sw:document.documentElement.scrollWidth };
    }, welt); await p.context().close(); return r; };
  // Party-Seite: Karte „Heute“ mit Hauptknopf
  const partySeite=async daten=>{ const p=await seite(daten, B+'party.html?thema=einhorn'); await p.waitForTimeout(400);
    const r=await p.evaluate(()=>{ const h=document.getElementById('heute'), a=document.getElementById('heute-start');
      return { heute: h ? h.innerText : '', ziel: a ? a.href : null, knopf: a ? a.textContent : null, sw:document.documentElement.scrollWidth }; });
    await p.context().close(); return r; };

  // 1. Wichtel läuft: Finale noch vorn, 2 von 8 gesehen
  let d={'sj.wichtel':wahl([-6,-4,-2,0,2,4,6,8]), 'sj.wichtel.gespielt':[1,2]};
  let s=await start(d), u=await uebersicht(d, 'wichtel');
  ok(u.karte && s && s.welt==='wichtel' && s.text===u.karte.text && s.ziel===u.karte.ziel && /^\d von 8 Bommeln/.test(s.text) && /wichtel-kind\.html\?nr=\d$/.test(s.ziel),
    'Wichtel läuft: / und /app/ mit gleicher Stand-Zeile und gleichem Ziel ('+(s&&s.text)+' → '+(s&&s.ziel)+' | '+(u.karte&&u.karte.text)+' → '+(u.karte&&u.karte.ziel)+')');
  ok(s && s.sw<=390 && u.sw<=390, 'Wichtel läuft: 390 px, nichts ragt heraus');

  // 2. Wichtel 6 von 8, Finale vor 3 Tagen: Abschluss offen, auf beiden gleich
  d={'sj.wichtel':wahl([-24,-20,-16,-13,-10,-7,-5,-3]), 'sj.wichtel.gespielt':[1,2,4,5,6,8]};
  s=await start(d); u=await uebersicht(d, 'wichtel');
  ok(u.karte && s && s.text===u.karte.text && s.ziel===u.karte.ziel && s.text==='Schritt 7 von 7 · Abschluss' && /wichtel\.html#vorbereiten$/.test(s.ziel),
    'Wichtel 6 von 8, Finale vor 3 Tagen: „Abschluss offen“ auf / und /app/ gleich ('+(s&&s.text)+' → '+(s&&s.ziel)+' | '+(u.karte&&u.karte.text)+')');
  ok(u.karte && !/als Nächstes Geschichte/.test(u.karte.text), 'Wichtel 6 von 8, Finale vorbei: keine Geschichte mehr „als Nächstes“');

  // 3. Wichtel 6 von 8, Finale vor 12 Tagen: geschafft, nur unter „Geschafft“ mit der echten Zahl
  d={'sj.wichtel':wahl([-40,-36,-32,-28,-24,-20,-16,-12]), 'sj.wichtel.gespielt':[1,2,4,5,6,8]};
  s=await start(d); u=await uebersicht(d, 'wichtel');
  ok(!s, 'Wichtel 6 von 8, Finale vor 12 Tagen: / zeigt keinen Wichtel-Block');
  ok(!u.karte && u.geschafft.length===1 && /6 von 8 Bommeln an der Kette/.test(u.geschafft[0]), 'Wichtel 6 von 8, Finale vor 12 Tagen: keine Karte unter „Weitermachen“, „6 von 8 Bommeln an der Kette“ unter „Geschafft“ ('+u.geschafft.join(' | ')+')');

  // 4. Wichtel alle gesehen, Finale gestern: Abschluss offen; mit Feedback geschafft, „Alle 8 Bommel an der Kette“
  d={'sj.wichtel':wahl([-24,-20,-16,-13,-10,-7,-4,-1]), 'sj.wichtel.gespielt':[1,2,3,4,5,6,7,8]};
  s=await start(d); u=await uebersicht(d, 'wichtel');
  ok(u.karte && s && s.text===u.karte.text && s.ziel===u.karte.ziel && s.text==='Schritt 7 von 7 · Abschluss', 'Wichtel alle gesehen: / und /app/ gleich ('+(s&&s.text)+')');
  d['sj.wichtel.feedback']=1; u=await uebersicht(d, 'wichtel');
  ok(!(await start(d)) && !u.karte && u.geschafft.length===1 && /Alle 8 Bommel an der Kette/.test(u.geschafft[0]), 'Wichtel alle gesehen, mit Feedback: geschafft, „Alle 8 Bommel an der Kette“');

  // 5. Party heute mit Route: überall „Heute ist Partytag“, „Weiter“ überall zum selben Ziel
  d={'sj.party.einhorn':party(tagIso(0)), 'sj.plan.einhorn':ROUTE};
  s=await start(d); u=await uebersicht(d, 'einhorn'); let ps=await partySeite(d);
  ok(s && u.karte && /Heute ist Partytag/.test(s.text) && /Heute ist Partytag/.test(u.karte.text) && /Heute ist Partytag/.test(ps.heute),
    'Party heute: „Heute ist Partytag“ auf /, /app/ und der Party-Seite ('+(s&&s.text)+' | '+(u.karte&&u.karte.text)+')');
  ok(s && u.karte && ps.ziel && s.ziel===u.karte.ziel && s.ziel===ps.ziel && /(spiel|vorlesen)\.html\?thema=einhorn$/.test(s.ziel),
    'Party heute: „Weiter“ hat auf allen dreien dasselbe Ziel ('+(s&&s.ziel)+' | '+(u.karte&&u.karte.ziel)+' | '+ps.ziel+')');
  ok(ps.sw<=390 && u.sw<=390 && s.sw<=390, 'Party heute: 390 px, nichts ragt heraus');

  // 6. Party heute ohne Route (draußen): Partytag bleibt, der Knopf nennt, was vorher nötig ist
  d={'sj.party.einhorn':party(tagIso(0))};
  s=await start(d); u=await uebersicht(d, 'einhorn'); ps=await partySeite(d);
  ok(s && u.karte && /Heute ist Partytag/.test(s.text) && /Heute ist Partytag/.test(u.karte.text) && /Heute ist Partytag/.test(ps.heute), 'Party heute ohne Route: überall „Heute ist Partytag“ ('+(u.karte&&u.karte.text)+')');
  ok(s && u.karte && s.ziel===u.karte.ziel && s.ziel===ps.ziel && /planer\.html\?thema=einhorn$/.test(s.ziel) && u.karte.knopf==='Weiter: Route planen, dann Tour starten' && ps.knopf===u.karte.knopf,
    'Party heute ohne Route: „Weiter: Route planen, dann Tour starten“ führt überall in den Planer ('+(u.karte&&u.karte.knopf)+' → '+(s&&s.ziel)+' | '+ps.ziel+')');
  const fp=await (async()=>{ const p=await seite(d, B+'index.html#/'); await p.waitForSelector('.handy', {state:'attached'}); await p.waitForTimeout(300);
    const r=await p.evaluate(()=>{ const l=[...document.querySelectorAll('.handy .wm[data-welt="einhorn"] .fahrplan .fp')]; return {n:l.length, dran:l.findIndex(x=>x.classList.contains('dran'))+1, titel:(l.find(x=>x.classList.contains('dran'))||{}).textContent||''}; });
    await p.context().close(); return r; })();
  ok(fp.n && fp.dran===fp.n-1 && /Partytag/.test(fp.titel), 'Party heute ohne Route: im Fahrplan ist „Partytag“ dran (Schritt '+fp.dran+' von '+fp.n+')');

  // 7. Party gestern: Abschluss offen, Danke auf / und /app/ gleich
  d={'sj.party.einhorn':party(tagIso(-1)), 'sj.plan.einhorn':ROUTE};
  s=await start(d); u=await uebersicht(d, 'einhorn');
  ok(s && u.karte && s.ziel===u.karte.ziel && /party\.html\?thema=einhorn#nach-der-party$/.test(s.ziel), 'Party gestern: „Weiter“ auf / und /app/ zum Danke ('+(s&&s.ziel)+' | '+(u.karte&&u.karte.ziel)+')');

  ok(!fehler.length, 'Keine Skriptfehler'+(fehler.length ? ': '+fehler.slice(0,3).join(' | ') : ''));
  await br.close();
  console.log(f ? f+' FEHLER' : 'ALLES OK'); process.exit(f ? 1 : 0);
})();
