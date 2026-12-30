// Stand eines Abenteuers aus einer Quelle (UNICORN-353, HPM-2 G1 bis G4). Gestellte Stände, Tage relativ zu heute.
// Je Stand: Übersicht bei 390 und 1280, Party-Seite, Einhorn-Landingpage und Startadresse. Verglichen werden Stufe,
// Stand-Zeile, Zählung, Ziel von „Weiter“ und die leuchtenden Bögen. Dazu: kein Datum vor heute hinter „weiter“ oder „als Nächstes“.
const { chromium } = require('playwright');
let f=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHLER ')+t); if(!b) f++; };
const R='http://localhost:8765/', B=R+'app/';
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const tagIso=n=>iso(new Date(Date.now()+n*864e5));
const party=(datum, start, extra)=>Object.assign({format:1,thema:'einhorn',kind:{name:'maxi',alter:5},datum,start:start||'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}}, extra||{});
const HANDY={width:390,height:844}, RECHNER={width:1280,height:900};
const vor3=new Date(Date.now()-3*36e5), start3=String(vor3.getHours()).padStart(2,'0')+':'+String(vor3.getMinutes()).padStart(2,'0');
const wahl=(tage)=>{ const e={}; tage.forEach((t,i)=>e[i+1]=tagIso(t)); return {schritt:6,paket:'ganz',nr:[1,2,3,4,5,6,7,8],erster:e[1],letzter:e[8],eigene:e}; };

(async()=>{
  const br=await chromium.launch(), fehler=[];
  const kontext=async(vp, daten)=>{
    const c=await br.newContext({viewport:vp});
    await c.addInitScript(x=>{ if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1'); localStorage.clear(); for(const k in x) localStorage.setItem(k, JSON.stringify(x[k])); }, daten||{});
    await c.route(/supabase\.co|tile\.openstreetmap/, r=>r.abort());
    return c;
  };
  const seite=async(vp, daten, url)=>{
    const c=await kontext(vp, daten), p=await c.newPage(); p.on('pageerror', e=>fehler.push(url+': '+e.message));
    await p.goto(url); await p.waitForTimeout(700); return p;
  };
  const uebersicht=async(vp, daten)=>{ const p=await seite(vp, daten, B+'index.html#/'); await p.waitForSelector('.handy, .desk', {state:'attached'}); await p.waitForTimeout(300); return p; };
  // Was die Übersicht zur Einhorn-Party zeigt
  // Karte unter „Weitermachen“ (UNICORN-347): Kopf mit Datum und Countdown, Stand-Zeile, „Weiter“, Fahrplan
  const handyParty=p=>p.evaluate(()=>{ const m=document.querySelector('.handy .wm[data-welt="einhorn"]'); if(!m) return null;
    const fp=[...m.querySelectorAll('.fahrplan .fp')];
    return { kopf:m.querySelector('.wm-kopf').textContent, stand:m.querySelector('.wm-stand').textContent,
      weiter:m.querySelector('.m-weiter').textContent, ziel:m.querySelector('.m-weiter').getAttribute('href'),
      boegen:[...m.querySelectorAll('.m-bogen path')].filter(x=>x.getAttribute('opacity')==='1').length, alleBoegen:m.querySelectorAll('.m-bogen path').length,
      fertig:fp.filter(x=>x.classList.contains('fertig')).length, dran:fp.map(x=>x.classList.contains('dran')).indexOf(true), fp:fp.length }; });
  const text=p=>p.evaluate(()=>document.body.innerText);
  // Rechte Spalte: auf der Startseite ausgeblendet (UNICORN-429, jede Tour nur in der Mitte), gefüllt wird sie weiter aus derselben Quelle
  const rechts=p=>p.evaluate(()=>document.getElementById('jetzt').textContent);
  const geschafftZeilen=(p, wo)=>p.evaluate(w=>[...document.querySelectorAll(w+' .geschafft .g-zeile')].map(a=>({welt:a.dataset.welt, text:a.innerText, href:a.getAttribute('href'), h:a.getBoundingClientRect().height})), wo);
  const liste=p=>p.evaluate(()=>window.Weitermachen ? Weitermachen.liste() : null);
  const landing=async daten=>{ const p=await seite(HANDY, daten, B+'landing.html'); const k=await p.evaluate(()=>{ const a=document.querySelector('[data-hauptknopf]'); return a ? {text:a.textContent.trim(), href:a.getAttribute('href')} : null; }); await p.close(); return k; };
  const start=async daten=>{ const c=await kontext(HANDY, daten), p=await c.newPage(); await p.goto(R+'index.html?x=1'); await p.waitForTimeout(700);
    // Seit UNICORN-440 (HPM-2 A9 Punkt 3) bleibt schatzweg.de die Startseite; die Stelle steht in der Zeile „Weiter“ oben.
    const u=await p.evaluate(()=>{ const a=document.querySelector('[data-weiter]:not([hidden]) a'); return a ? a.href : location.href; }); await c.close(); return u; };
  const keinAltesDatum=(t, name)=>{
    const heute=iso(new Date()), j=new Date().getFullYear(), alt=[];
    const re=/(weiter|als Nächstes|nächste)[^\n·]{0,60}?(\d{1,2})\.(\d{1,2})\./gi; let m;
    while((m=re.exec(t))){ const d=String(j)+'-'+m[3].padStart(2,'0')+'-'+m[2].padStart(2,'0'); if(d<heute && !(new Date().getMonth()===0 && +m[3]===12)) alt.push(m[0]); }
    ok(!alt.length, name+': kein Datum vor heute hinter „weiter“ oder „als Nächstes“'+(alt.length?' ('+alt.join(' | ')+')':''));
  };

  // Die gestellten Stände (1 bis 6) laufen neben den Zeichen je Schatzsuche unten her, jeder in seinem eigenen Kontext (UNICORN-512)
  const staende=(async()=>{
  // 1. Party in 10 Tagen, nichts erledigt, noch keine Route: läuft, Schritt 1 von 10 (UNICORN-478: Die Route kommt vor allem anderen)
  let d={'sj.party.einhorn':party(tagIso(10))}, p=await uebersicht(HANDY, d), h=await handyParty(p);
  ok(h && h.stand.startsWith('Schritt 1 von 10 · ') && /in 10 Tagen/.test(h.kopf) && h.dran===0 && h.weiter==='Weiter: Route planen' && h.ziel==='planer.html?thema=einhorn', 'In 10 Tagen: Handy „Schritt 1 von 10“, zuerst die Route');
  ok(!/\b0 von \d/.test(await text(p)), 'In 10 Tagen: nirgends „0 von“');
  await p.close(); p=await uebersicht(RECHNER, d);
  // Rechts steht seit UNICORN-431 der Steckbrief; „Eure nächste Party“ steht nur noch unter der Mitte (.mobil-jetzt, bis 1180 px sichtbar)
  const unten=pp=>pp.evaluate(()=>[...document.querySelectorAll('.mobil-jetzt')].map(x=>x.textContent).join(' '));
  ok(/Schritt 1 von 10 · als Nächstes: Route planen/.test(await text(p)) && await p.locator('.desk .sn-held[data-welt="einhorn"]').count()===1 && !/Eure nächste Party/.test(await p.evaluate(()=>document.querySelector('#jetzt').textContent)), 'In 10 Tagen: Rechner mit derselben Stand-Zeile, große Karte der nächsten Party in der Mitte (UNICORN-430), rechts nicht (UNICORN-431)');
  // Seit UNICORN-551 merkt sich die Übersicht den Stand beim Zeichnen, Weitermachen (Menü der Startseite) nennt denselben
  { const w=(await liste(p))[0]; ok(w.text==='Schritt 1 von 10 · als Nächstes: Route planen' && w.adresse==='planer.html?thema=einhorn', 'In 10 Tagen: Weitermachen mit derselben Stand-Zeile und demselben Ziel ('+w.text+')'); }
  await p.close();

  // 2. Party heute, Beginn vor 3 Stunden: Übersicht und Party-Seite sagen beide „Gefeiert“
  d={'sj.party.einhorn':party(iso(vor3), start3)};
  p=await uebersicht(HANDY, d); h=await handyParty(p);
  ok(h && /gefeiert/.test(h.kopf) && h.stand==='Schritt 10 von 10 · Abschluss', 'Heute vor 3 Stunden: Übersicht „Gefeiert“, „Schritt 10 von 10 · Abschluss“');
  await p.close(); p=await seite(HANDY, d, B+'party.html?thema=einhorn');
  ok(/Gefeiert/.test(await text(p)) && await p.locator('#nach-der-party').count()===1, 'Heute vor 3 Stunden: Party-Seite „Gefeiert“ mit Danke');
  await p.close();

  // 3. Party gestern, 0 Haken, Danke offen: Abschluss offen
  d={'sj.party.einhorn':party(tagIso(-1))};
  for(const [name, vp] of [['Handy', HANDY], ['Rechner', RECHNER]]){
    p=await uebersicht(vp, d); const t=await text(p);
    ok(!/\b0 von \d/.test(t) && !/Eure nächste Party/.test(t), 'Gestern, '+name+': nirgends „0 von“, nie „Eure nächste Party“');
    if(name==='Handy'){ h=await handyParty(p);
      ok(h.stand==='Schritt 10 von 10 · Abschluss' && h.weiter==='Danke-Link schicken' && h.ziel==='party.html?thema=einhorn#nach-der-party', 'Gestern, Handy: „Schritt 10 von 10 · Abschluss“, Hauptknopf „Danke-Link schicken“ zum Danke (UNICORN-430, wie der Knopf der Party-Seite)');
      ok(h.boegen===h.alleBoegen && h.alleBoegen===7, 'Gestern, Handy: alle 7 Bögen leuchten');
      ok(h.fertig===9 && h.dran===9 && h.fp===10, 'Gestern, Handy: Fahrplan mit neun Haken, „Abschluss“ dran');
      ok(!(await geschafftZeilen(p, '.handy')).length, 'Gestern: noch nichts unter „Geschafft“');
    } else ok(/Als Nächstes: Danke sagen/.test(t) && (await p.locator('.desk .sn-held .h-los').innerText()).trim()==='Danke-Link schicken' && /Schritt 10 von 10 · Abschluss/.test(t), 'Gestern, Rechner: große Karte „Als Nächstes: Danke sagen“, Knopf „Danke-Link schicken“ (UNICORN-430)');
    await p.close();
  }
  p=await seite(HANDY, d, B+'party.html?thema=einhorn'); let t=await text(p);
  ok(!/\b0 von \d/.test(t) && await p.locator('summary', {hasText:'Vorbereitung ansehen'}).count()===1, 'Gestern, Party-Seite: „Vorbereitung ansehen“, nirgends „0 von“');
  ok(await p.evaluate(()=>{ const l=[...document.querySelectorAll('.held .bogen path')]; return l.length===7 && l.every(x=>x.classList.contains('an')); }), 'Gestern, Party-Seite: voller Regenbogen wie in der Übersicht');
  await p.evaluate(()=>{ try{ Object.defineProperty(navigator, 'share', {value:()=>Promise.resolve(), configurable:true}); }catch(e){} });
  await p.click('#danke-link'); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>!!(JSON.parse(localStorage.getItem('sj.party.einhorn')).erledigt||{}).danke), 'Tipp auf „Danke-Link schicken“ wird in der Party gemerkt');
  const nachDanke=await p.evaluate(()=>({'sj.party.einhorn':JSON.parse(localStorage.getItem('sj.party.einhorn'))}));
  await p.close(); p=await uebersicht(HANDY, nachDanke);
  ok(!(await handyParty(p)) && (await geschafftZeilen(p, '.handy')).some(x=>x.welt==='einhorn'), 'Nach dem Danke: kein Block „Eure Party“, Zeile unter „Geschafft“');
  await p.close();

  // 4. Party vor 24 Tagen, 0 Haken: geschafft
  d={'sj.party.einhorn':party(tagIso(-24))};
  p=await uebersicht(HANDY, d); let g=await geschafftZeilen(p, '.handy');
  ok(!(await handyParty(p)), 'Vor 24 Tagen, Handy: kein Block „Eure Party“');
  ok(g.length===1 && /Maxis Einhorn-Party/.test(g[0].text) && /Gefeiert am/.test(g[0].text) && g[0].href==='party.html?thema=einhorn' && g[0].h>=44, 'Vor 24 Tagen, Handy: eine Zeile unter „Geschafft“ (mind. 44 px), Tipp öffnet die Party');
  ok(await p.evaluate(()=>{ const l=[...document.querySelectorAll('.handy .geschafft .m-bogen path')]; return l.length===7 && l.every(x=>x.getAttribute('opacity')==='1'); }), 'Vor 24 Tagen: Regenbogen der Zeile ganz gefüllt');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), 'Vor 24 Tagen, Handy: nichts ragt seitlich heraus');
  ok(!(await p.locator('.handy .fahrplan[data-welt="einhorn"]').count()), 'Vor 24 Tagen: kein Fahrplan der Schatzsuche');
  ok((await liste(p)).length===0, 'Vor 24 Tagen: Weitermachen nennt die Party nicht');
  await p.close(); p=await uebersicht(RECHNER, d); t=await p.evaluate(()=>document.querySelector('#jetzt').innerText);
  ok(!/Eure nächste Party/.test(t) && !/Jetzt dran/.test(t), 'Vor 24 Tagen, Rechner: rechts kein „Eure nächste Party“, kein „Jetzt dran“');
  ok((await geschafftZeilen(p, '.desk')).length===1, 'Vor 24 Tagen, Rechner: Zeile unter „Geschafft“');
  await p.close();
  ok(!/party\.html/.test(await start(d)), 'Vor 24 Tagen: schatzweg.de öffnet die Party nicht');
  const lk=await landing(d);
  ok(lk && !/^Weiter/.test(lk.text) && /planer\.html/.test(lk.href), 'Vor 24 Tagen: Einhorn-Landingpage mit normalem Hauptknopf ('+(lk&&lk.text)+')');
  // Gestern, Danke offen: schatzweg.de führt zum Danke
  ok(/party\.html\?thema=einhorn#nach-der-party$/.test(await start({'sj.party.einhorn':party(tagIso(-1))})), 'Gestern: schatzweg.de öffnet das Danke');

  // 5. Wichtel 6 von 8, Tage der offenen Geschichten vorbei, das Finale noch vorn (G4)
  d={'sj.wichtel':wahl([-24,-20,-16,-13,-10,-7,-4,2]), 'sj.wichtel.gespielt':[1,2,4,5,6,8]};
  for(const [name, vp] of [['Handy', HANDY], ['Rechner', RECHNER]]){
    p=await uebersicht(vp, d); t=await text(p);
    ok(/6 von 8 Bommeln · als Nächstes Geschichte 3/.test(t), 'Wichtel 6 von 8, '+name+': „als Nächstes Geschichte 3“ ohne Datum');
    keinAltesDatum(t, 'Wichtel 6 von 8, '+name);
    await p.close();
  }
  // 5b. Wichtel 6 von 8, Tag der letzten Geschichte vorbei (UNICORN-454, G3): zu Ende, auch ohne alle gesehen
  const w=wahl([-24,-20,-16,-13,-10,-7,-4,-1]);
  d={'sj.wichtel':w, 'sj.wichtel.gespielt':[1,2,4,5,6,8]};
  p=await uebersicht(HANDY, d); t=await text(p);
  g=await geschafftZeilen(p, '.handy');
  ok(!/Abschluss/.test(t) && !/als Nächstes Geschichte 3/.test(t) && g.some(x=>x.welt==='wichtel' && /6 von 8 Bommeln an der Kette/.test(x.text)), 'Wichtel 6 von 8, Finale gestern: sofort unter „Geschafft“, keine Geschichte mehr „als Nächstes“, kein „Abschluss“ (UNICORN-495)');
  await p.close();
  d={'sj.wichtel':wahl([-40,-36,-32,-28,-24,-20,-16,-12]), 'sj.wichtel.gespielt':[1,2,4,5,6,8]};
  p=await uebersicht(HANDY, d); g=await geschafftZeilen(p, '.handy');
  ok(g.some(x=>x.welt==='wichtel' && /6 von 8 Bommeln an der Kette/.test(x.text)) && !(await liste(p)).some(x=>x.id==='wichtel'), 'Wichtel 6 von 8, Finale vor 12 Tagen: geschafft, „6 von 8 Bommeln an der Kette“, nicht in Weitermachen');
  await p.close();
  ok(!/wichtel/.test(await start(d)), 'Wichtel 6 von 8, Finale vor 12 Tagen: schatzweg.de zeigt keinen Wichtel');
  // 6. Wichtel alle gesehen: geschafft, sofort und ohne Feedback (Felix, 28.12., UNICORN-495)
  d={'sj.wichtel':w, 'sj.wichtel.gespielt':[1,2,3,4,5,6,7,8]};
  p=await uebersicht(HANDY, d); g=await geschafftZeilen(p, '.handy');
  ok(g.some(x=>x.welt==='wichtel' && /Alle 8 Bommel an der Kette/.test(x.text) && x.h>=44), 'Wichtel 8 von 8: Zeile unter „Geschafft“ mit „Alle 8 Bommel an der Kette“');
  ok(!(await liste(p)).some(x=>x.id==='wichtel') && !(await p.locator('.handy .fahrplan[data-welt="wichtel"]').count()), 'Wichtel geschafft: nicht in Weitermachen, kein Fahrplan');
  await p.close();
  ok(!/wichtel\.html/.test(await start(d)), 'Wichtel geschafft: schatzweg.de öffnet Wichtel nicht');

  })();

  // Eigenes Zeichen je Schatzsuche (UNICORN-355, HPM-2 H2 bis H4): Schatzkarte, Nest, Kessel, Keksdose. Ein Teil je Schritt (6 oder 7, „Ganz digital“ 5; seit UNICORN-478 mit „Eure Karten“, ohne leeren Schritt „Basteln“),
  // gefüllt so viele wie erledigt, nach dem Ende alle. Gleich auf Party-Seite, Übersicht und unter „Geschafft“. Einhorn behält den Regenbogen.
  const FORM={piraten:'schatzkarte', dino:'nest', ritter:'kessel', detektiv:'keksdose'};
  const kopf=p=>p.evaluate(()=>{ const z=document.querySelector('.held .bogen'), s=z && z.querySelector('svg'), f=z && z.querySelector('.figur');
    if(!s) return null; const r=f.getBoundingClientRect();
    return {cls:s.getAttribute('class')||'', teile:s.querySelectorAll('.t').length, an:s.querySelectorAll('.t.an').length, b:z.querySelectorAll('.b').length,
      fig:[r.width, r.height], breit:document.documentElement.scrollWidth, satz:document.querySelector('.held .sprech').innerText,
      zahl:(document.getElementById('schritte-zahl')||{innerText:''}).innerText, haken:document.querySelectorAll('.weg-schon.an, .weg .station.fertig').length}; });
  await Promise.all(Object.keys(FORM).map(async th=>{   // die vier Schatzsuchen gleichzeitig, jede in ihrem eigenen Kontext (UNICORN-512)
    const T=require('../app/themen/'+th+'/tour.json').fortschritt, mk=(datum, e, x)=>({['sj.party.'+th]:party(datum, '15:00', Object.assign({thema:th, erledigt:e}, x||{}))});
    const N=th==='piraten' ? 7 : 6;   // nur bei Piraten gibt es etwas zu basteln, sonst entfällt der Schritt (UNICORN-478)
    for(const [name, d, n, an] of [['0 Schritte', mk(tagIso(10), {}), N, 0], ['2 Schritte', mk(tagIso(10), {bestellen:true, einladen:true}), N, 2],
        ['„Ganz digital“, 2 Schritte', mk(tagIso(10), {einladen:true, geraet:true}, {material:'digital'}), 5, 2], ['nach dem Ende', mk(tagIso(-1), {}), N, N], ['„Ganz digital“ nach dem Ende', mk(tagIso(-1), {}, {material:'digital'}), 5, 5]]){
      let p=await seite(HANDY, d, B+'party.html?thema='+th), k=await kopf(p);
      ok(k && k.cls.includes('form-'+FORM[th]) && !k.b && k.teile===n && k.an===an, 'H2 '+th+' '+name+', Party-Seite: '+FORM[th]+' mit '+an+' von '+n+' Teilen, keine Bögen'+(k?' ('+k.an+'/'+k.teile+')':''));
      ok(k && k.breit<=390 && k.fig[0]>=44 && k.fig[1]>=44, th+' '+name+': bei 390 px ragt nichts heraus, Figur mindestens 44 × 44');
      ok(k && (an && an<n ? k.satz.includes(T.dann) : k.satz.includes(T.teil) || k.satz.includes(T.teile) || k.satz.includes(T.da)), 'H3 '+th+' '+name+': Satz nennt dasselbe Ziel wie das Bild (UNICORN-532; '+(k?k.satz.slice(0,60):'')+')');
      // Eine Zählung (UNICORN-544): Die Zahl zählt alle Schritte des Fahrplans. Ohne Route sind es die Teile im Bild und die Party. Nach dem Ende zählt niemand mehr (G2).
      ok(k && (/nach dem Ende/.test(name) ? !k.zahl : k.zahl===(an+1)+' von '+(n+3)+' Schritten erledigt' && k.haken===an+1), 'G1 '+th+' '+name+': '+(k && k.zahl ? '„'+k.zahl+'“, '+k.haken+' Häkchen' : 'keine Zahl mehr'));
      await p.close();
      if(name==='2 Schritte' && th!=='detektiv'){ p=await uebersicht(HANDY, d);   // Detektiv ist noch nicht freigeschaltet
        const m=await p.evaluate(w=>{ const s=document.querySelector('.handy .wm[data-welt="'+w+'"] svg.m-bogen'); return s ? {cls:s.getAttribute('class'), teile:s.querySelectorAll('.t').length, an:s.querySelectorAll('.t.an').length} : null; }, th);
        ok(m && m.cls.includes('form-'+FORM[th]) && m.teile===N && m.an===2, 'H2 '+th+' Übersicht: dasselbe Zeichen, 2 von '+N); await p.close(); }
    }
    if(th==='detektiv') return;   // Detektiv ist noch nicht freigeschaltet, steht nicht unter „Geschafft“
    const p=await uebersicht(HANDY, mk(tagIso(-24), {}));
    const g=await p.evaluate(w=>{ const s=document.querySelector('.handy .geschafft .g-zeile[data-welt="'+w+'"] svg'); return s ? {cls:s.getAttribute('class'), teile:s.querySelectorAll('.t').length, an:s.querySelectorAll('.t.an').length} : null; }, th);
    ok(g && g.cls.includes('form-'+FORM[th]) && g.teile>=5 && g.an===g.teile, 'G2 '+th+' „Geschafft“: Zeichen ganz gefüllt'+(g?' ('+g.an+'/'+g.teile+')':''));
    await p.close();
  }));
  { const p=await seite(HANDY, {'sj.party.einhorn':party(tagIso(10), '15:00', {erledigt:{bestellen:true, einladen:true}})}, B+'party.html?thema=einhorn'), k=await kopf(p);
    ok(k && !/form-/.test(k.cls) && k.b===7 && /Regenbogen/.test(k.satz), 'Einhorn bleibt beim Regenbogen, ein Bogen je Schritt'); await p.close(); }

  await staende;
  ok(!fehler.length, 'Keine Seitenfehler'+(fehler.length?': '+fehler.slice(0,3).join(' | '):''));
  await br.close();
  console.log(f ? f+' FEHLER' : 'ALLES OK'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
