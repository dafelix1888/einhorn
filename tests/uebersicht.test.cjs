// Übersicht „Alle Abenteuer“ als Zuhause (UNICORN-183): Wichtel steht als Abenteuer im Katalog (Art „geschichten“,
// sichtbar ab 25.11., vorher nur mit ?vorschau=1), jede Kachel zeigt ihren Stand, ein Tipp führt hinein.
// Solange die Saison-Kachel (UNICORN-146) auf Wichtel zeigt, steht Wichtel nur dort, mit Stand (keine doppelte Kachel).
// Ohne Saison (ab 1.1.) steht Wichtel als Kachel im Katalog; das prüft der Test mit einem Katalog ohne „saison“.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const W=require('../app/wichtel-kern.js');
const R=path.join(__dirname,'..'), B='http://localhost:8765';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

// Katalog
const ix=JSON.parse(fs.readFileSync(path.join(R,'app','themen','index.json'),'utf8'));
const w=ix.themen.find(t=>t.id==='wichtel');
ok(w && w.status==='verfuegbar' && w.art==='geschichten' && w.ziel==='wichtel.html' && !w.tour, 'Wichtel im Katalog, eigenes Ziel, keine Tour');
ok(w && w.ab==='2026-11-25', 'Wichtel sichtbar ab 25.11. (Start)');
ok(ix.saison && ix.saison.welt==='wichtel' && ix.saison.zielMitStand==='wichtel.html', 'Saison-Kachel zeigt auf Wichtel');
ok(w && fs.existsSync(path.join(R,'app',w.cover)), 'Titelbild da');
ok(ix.themen[0].id==='einhorn' && ix.themen[0].status==='verfuegbar', 'Schatzsuche bleibt das erste Abenteuer');

// Stand Wichtel: drei Stände
const wahl={schritt:5,paket:'ganz',nr:[1,2,3,4,5,6,7,8],erster:'2026-12-01',letzter:'2026-12-24',eigene:{}};
ok(W.stand(null,[], '2026-12-01')===null, 'Stand neu: keiner');
ok(W.stand(wahl,[], '2026-11-28').text==='Geplant · Geschichte 1 am Di 1.12.', 'Stand geplant');
ok(W.stand(wahl,[1,2,3], '2026-12-08').text==='3 von 8 Bommeln · weiter mit Geschichte 4 am Fr 11.12.', 'Stand 3 gespielt');
ok(W.stand(wahl,[1,2,3,4,5,6,7,8], '2026-12-24').text==='Alle 8 Bommel an der Kette' && W.stand(wahl,[1,2,3,4,5,6,7,8], '2026-12-24').stufe==='geschafft', 'Stand fertig: sofort geschafft, ohne „Abschluss“ (UNICORN-495)');
ok(W.stand({schritt:2},[], '2026-12-24').text==='Begonnen · weiter mit der Auswahl', 'Stand begonnen ohne Zeitplan');

const d=new Date(Date.now()+10*86400000).toISOString().slice(0,10);
const party={format:1,thema:'einhorn',kind:{name:'emma',alter:5},datum:d,start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}};
const plan={format:1,thema:'einhorn',variante:'a',kinder:8,adresse:'Teststraße 1',strecke:1200,stand:'x',stationen:[{lat:53.5,lng:9.9,name:'Haustür'},{lat:53.501,lng:9.901,name:'Ecke'}]};

(async()=>{
  const br=await chromium.launch();
  const neu=async(vp, o)=>{
    o=o||{};
    const p=await br.newPage({viewport:vp, reducedMotion:o.weniger?'reduce':'no-preference'});
    await p.route(/supabase\.co/, r=>r.fulfill({status:200, contentType:'text/javascript', body:''}));
    // ohne „nurBegonnen“: prüft Liste und Saison-Kachel; der echte Katalog ohne Wichtel steht in wichtel-start.test.cjs
    await p.route(/themen\/index\.json/, r=>{ const x=JSON.parse(JSON.stringify(ix)); x.themen.forEach(t=>{ delete t.nurBegonnen; }); if(o.ohneSaison) delete x.saison; r.fulfill({status:200, contentType:'application/json', body:JSON.stringify(x)}); });
    if(o.heute) await p.addInitScript(h=>{ const E=Date, T=new E(h+'T09:00:00').getTime(); const D=function(...a){ return a.length? new E(...a) : new E(T); }; D.now=()=>T; D.UTC=E.UTC; D.parse=E.parse; D.prototype=E.prototype; window.Date=D; }, o.heute);
    await p.goto(B+'/app/'+(o.q||'')+'#/');
    if(o.speicher){ await p.evaluate(s=>{ localStorage.clear(); for(const k in s) localStorage.setItem(k, JSON.stringify(s[k])); }, o.speicher); await p.reload(); }
    await p.waitForSelector('#haupt .inhalt', {timeout:8000}).catch(()=>{});
    return p;
  };
  // Seit UNICORN-541 fragt der Start alle „Wer feiert als Nächstes?“, Wichtel (keine Party) steht ohne Saison unter „Alle Abenteuer“
  const alle=async p=>{ await p.evaluate(()=>{ location.hash='#/alle'; }); await p.waitForSelector('#alle-kacheln .kachel'); };
  const kachelText=p=>p.evaluate(()=>{ const a=[...document.querySelectorAll('.desk .kachel, #alle-kacheln .kachel')].find(k=>/Wichtel Bommi/.test(k.textContent)); return a ? {href:a.getAttribute('href'), text:a.innerText, sichtbar:a.offsetParent!==null} : null; });

  // Wichtel-Karte unter „Weitermachen“ (UNICORN-347): Stand-Zeile, Ziel von Kopf und „Weiter“
  // Seit UNICORN-430: begonnener Wichtel klein unter „Auch angefangen“ (Karte.klein), die große Karte gehört der nächsten Party
  const wmWichtel=(p, wo)=>p.evaluate(w=>{ const l=[...document.querySelectorAll(w+' .auch .klein-karte[data-welt="wichtel"]')]; if(!l.length) return null; const a=l[0];
    return {karten:l.length, stand:a.querySelector('.kk-stand').textContent, kopf:a.querySelector('.kk-kopf').getAttribute('href'), weiter:a.querySelector('a.knopf').getAttribute('href'), knopf:a.querySelector('a.knopf').textContent}; }, wo);
  const saison=p=>p.evaluate(()=>{ const a=document.querySelector('.desk .saison'); if(!a) return null; const s=a.querySelector('.s-stand');
    return {href:a.getAttribute('href'), stand:s?s.textContent:null, knopf:a.querySelector('.s-knopf').textContent,
      wichtelLinks:[...document.querySelectorAll('.desk a')].filter(x=>/Wichtel Bommi/.test(x.textContent)).length}; });

  // Vor dem Start: nicht da, mit ?vorschau=1 da
  let p=await neu({width:1024,height:768}, {heute:'2026-11-24', ohneSaison:true});
  await alle(p); ok(!(await kachelText(p)), 'Vor dem 25.11.: keine Wichtel-Kachel');
  await p.close();
  p=await neu({width:1024,height:768}, {heute:'2026-11-24', q:'?vorschau=1', ohneSaison:true});
  await alle(p); ok(!!(await kachelText(p)), 'Mit ?vorschau=1: Wichtel-Kachel da');
  await p.close();

  // Tablet quer und hoch: Wichtel unter „Alle Abenteuer“, Schatzsuche bleibt
  for(const vp of [{width:1024,height:768},{width:768,height:1024}]){
    p=await neu(vp, {heute:'2026-12-08', ohneSaison:true});
    await alle(p); const k=await kachelText(p);
    ok(k && k.sichtbar && k.href==='wichtel.html', vp.width+' px: Wichtel-Kachel sichtbar, führt direkt zu wichtel.html');
    ok(await p.evaluate(()=>[...document.querySelectorAll('#alle-kacheln .kachel')].some(k=>/Funkels Regenbogen/.test(k.textContent))), vp.width+' px: Schatzsuche sichtbar');
    ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), vp.width+' px: kein seitliches Scrollen');
    await p.close();
  }

  // Stand auf der Kachel = sj.wichtel.gespielt (drei Stände) und Stand der Schatzsuche (drei Stände)
  const faelle=[
    [{}, null, null],
    [{'sj.wichtel':wahl, 'sj.plan.einhorn':plan}, 'Geplant · Geschichte 1 am Di 1.12.', /^(Route geplant|Entwurf, )/],
    [{'sj.wichtel':wahl, 'sj.wichtel.gespielt':[1,2,3], 'sj.party.einhorn':party, 'sj.plan.einhorn':plan}, '3 von 8 Bommeln · weiter mit Geschichte 4 am Fr 11.12.', /^Schritt \d+ von 10 · als Nächstes: /],
  ];
  for(const [sp, wErw, eErw] of faelle){
    p=await neu({width:1024,height:768}, {heute:'2026-11-28', speicher:sp, ohneSaison:true});
    const st=await p.evaluate(()=>{ const r={}; document.querySelectorAll('.desk .kachel').forEach(k=>{ const s=k.querySelector('.stand'); r[k.querySelector('h3').textContent]=s?s.textContent:null; });
      // Begonnene stehen seit UNICORN-430 nicht mehr als Kachel auf der Startseite: klein unter „Auch angefangen“ oder groß als nächste Party
      const titel={wichtel:'Wichtel Bommi', einhorn:'Funkels Regenbogen'};
      document.querySelectorAll('.desk .auch .klein-karte').forEach(k=>{ if(titel[k.dataset.welt]) r[titel[k.dataset.welt]]=k.querySelector('.kk-stand').textContent; });
      document.querySelectorAll('.desk .sn-held').forEach(k=>{ if(titel[k.dataset.welt]) r[titel[k.dataset.welt]]=k.querySelector('.wm-stand').textContent; });
      return r; });
    ok((st['Wichtel Bommi']||null)===wErw, 'Wichtel-Stand: '+(st['Wichtel Bommi']||'keiner'));
    const e=st['Funkels Regenbogen'];
    ok(eErw===null ? e===null : (eErw instanceof RegExp ? eErw.test(e||'') : (e||'').indexOf(eErw)===0), 'Schatzsuche-Stand: '+e);
    await p.close();
  }

  // Saison: Wichtel nur einmal (Saison-Kachel), Stand wandert hinein. Wohin sie führt, entscheidet weiter der gemerkte Schritt (UNICORN-204).
  for(const [sp, erw] of faelle.map(f=>[f[0], f[1]])){
    p=await neu({width:1024,height:768}, {heute:'2026-11-28', speicher:sp});
    const sa=await saison(p), k=await kachelText(p), w=await wmWichtel(p, '.desk');
    if(!erw){
      ok(sa && !k && !w && sa.wichtelLinks===1, 'Saison: Wichtel genau einmal auf der Übersicht ('+(sa&&sa.wichtelLinks)+')');
      ok(sa && sa.stand===null, 'Saison-Kachel Stand: '+(sa&&sa.stand));
      ok(sa && sa.href==='/wichtel/' && sa.knopf==='Ansehen', 'Saison-Kachel Ziel: '+(sa&&sa.href)+', Knopf: '+(sa&&sa.knopf));
    } else {   // begonnen: Karte unter „Weitermachen“ statt Saison-Kachel (UNICORN-347, A9)
      const nr=(/Geschichte (\d)/.exec(erw)||[])[1];
      ok(!sa && !k && w && w.karten===1, 'Saison, begonnen: Wichtel genau einmal, als Karte unter „Weitermachen“');
      ok(w && w.stand===erw, 'Weitermachen-Karte Stand: '+(w&&w.stand));
      ok(w && /^wichtel/.test(w.kopf) && w.weiter==='wichtel-kind.html?nr='+nr && w.knopf==='Weiter: Geschichte '+nr+' ansehen', 'Weitermachen-Karte: Stand und „Weiter“ meinen dieselbe Geschichte ('+(w&&w.weiter)+')');
    }
    await p.close();
  }
  p=await neu({width:390,height:844}, {heute:'2026-12-08', speicher:{'sj.wichtel':wahl,'sj.wichtel.gespielt':[1,2,3]}});
  ok(await p.evaluate(()=>{ const a=document.querySelector('.handy .auch .klein-karte[data-welt="wichtel"]'); return !!a && !document.querySelector('.handy .saison') && /3 von 8 Bommeln/.test(a.textContent) && ![...document.querySelectorAll('.handy .noch-mehr-neu a')].some(x=>/wichtel/i.test(x.getAttribute('href')+x.textContent)); }), 'Handy mit Saison, begonnen: Stand in der Karte unter „Weitermachen“, keine zweite Wichtel-Kachel');
  await p.close();

  // Ende der Saison (UNICORN-345, HPM-10): am 26.12. noch Saison-Kachel, ab 27.12. keine mehr, Wichtel steht in der Liste mit Stand
  p=await neu({width:1024,height:768}, {heute:'2026-12-26', speicher:{'sj.wichtel':wahl,'sj.wichtel.gespielt':[1,2,3]}});
  { const sa=await saison(p), k=await kachelText(p), w=await wmWichtel(p, '.desk'), g=await p.evaluate(()=>(document.querySelector('.desk .geschafft .g-zeile[data-welt="wichtel"]')||{}).textContent||'');
    ok(!sa && !k && !w && /3 von 8 Bommeln an der Kette/.test(g), '26.12., begonnen, Finale am 24.12. vorbei: unter „Geschafft“, keine Saison-Kachel, nicht unter „Weitermachen“ (UNICORN-495)'); }
  await p.close();
  for(const vp of [{width:1024,height:768},{width:390,height:844}]){
    p=await neu(vp, {heute:'2026-12-27', speicher:{'sj.wichtel':wahl,'sj.wichtel.gespielt':[1,2,3]}});
    const r=await p.evaluate(()=>{ const v=[...document.querySelectorAll('.saison')].filter(a=>a.offsetParent!==null).length;
      const w=[...document.querySelectorAll('a')].filter(a=>a.offsetParent!==null && !a.closest('.kacheln') && /Wichtel Bommi/.test(a.textContent));   // „Alle Abenteuer“ am Rechner ist der ganze Katalog
      return {saison:v, n:w.length, href:w[0]&&w[0].getAttribute('href'), text:w[0]&&w[0].innerText}; });
    ok(r.saison===0, vp.width+' px, 27.12.: keine Saison-Kachel');
    ok(r.n===1 && /^wichtel/.test(r.href||'') && /3 von 8 Bommeln an der Kette/.test(r.text||''), vp.width+' px, 27.12.: Wichtel einmal da, unter „Geschafft“, führt in den Wichtel-Bereich ('+r.n+', '+r.href+')');
    await p.close();
  }
  p=await neu({width:1024,height:768}, {heute:'2026-12-27'});
  { const sa=await saison(p); await alle(p); const k=await kachelText(p);
    ok(!sa && k && k.href==='wichtel.html', '27.12. ohne Stand: keine Saison-Kachel, Wichtel unter „Alle Abenteuer“'); }
  await p.close();

  // Handy ohne Saison: Wichtel unter dem spielbaren Abenteuer, ein Tipp führt hinein
  p=await neu({width:390,height:844}, {heute:'2026-12-08', ohneSaison:true, speicher:{'sj.wichtel':wahl,'sj.wichtel.gespielt':[1,2,3]}});
  const hk=p.locator('.handy .auch .klein-karte[data-welt="wichtel"] a.kk-kopf').first();   // begonnen: klein unter „Auch angefangen“ (UNICORN-430)
  ok(await hk.isVisible(), 'Handy: Wichtel sichtbar');
  ok(/3 von 8 Bommeln/.test(await hk.innerText()), 'Handy: Stand auf der Kachel');
  ok(await p.locator('.handy .noch-mehr-neu .kachel[data-welt="einhorn"]').first().isVisible(), 'Handy: Schatzsuche unter „Diese Abenteuer passen“');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), 'Handy: kein seitliches Scrollen');
  await p.screenshot({path:path.join(process.env.BILDER||require('os').tmpdir(),'uebersicht-handy.png'), fullPage:true}).catch(()=>{});
  await hk.click();
  await p.waitForURL(/wichtel(-kind)?\.html/, {timeout:5000}).catch(()=>{});
  ok(/\/app\/wichtel(-kind)?\.html/.test(p.url()), 'Ein Tipp: Übersicht → in den Wichtel (Stelle aus der Stand-Zeile)');
  // Von der Wichtel-Seite heim: ein Tipp auf „Alle Abenteuer“
  await p.goto(B+'/app/wichtel.html');
  await p.waitForSelector('.kopfzeile .kopf-link', {timeout:5000}).catch(()=>{});
  await p.locator('.kopfzeile .kopf-link').first().click().catch(()=>{});
  await p.waitForURL(/\/app\/(#.*)?$/, {timeout:5000}).catch(()=>{});
  ok(/\/app\/(#.*)?$/.test(p.url()), 'Ein Tipp zurück: wichtel.html → Übersicht');
  await p.close();

  // Alte Adresse #/abenteuer/wichtel führt direkt hinein; weniger Bewegung bricht nichts
  p=await neu({width:390,height:844}, {heute:'2026-12-08', weniger:true});
  await p.goto(B+'/app/#/abenteuer/wichtel'); await p.waitForURL(/wichtel\.html/, {timeout:5000}).catch(()=>{});
  ok(/wichtel\.html/.test(p.url()), '#/abenteuer/wichtel → wichtel.html');
  await p.close();

  await br.close();
  console.log(fehler ? fehler+' Fehler' : 'alles ok'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
