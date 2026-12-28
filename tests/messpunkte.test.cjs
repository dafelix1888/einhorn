// Fehlende Messpunkte für den Trichter (UNICORN-350, MAR-147): jedes Ereignis kommt an, mit thema, ohne Namen oder freien Text.
// Nach der Anmeldung trägt jedes Ereignis `familie` (gleiche Kennung wie im Wichtel-Bereich). m.js ist ein Nachbau wie in messung-thema.test.cjs.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const MJS=`(function(){ var s=document.currentScript;
  function track(n,p){ var l=JSON.parse(sessionStorage.getItem('ev')||'[]'); l.push([n,p||{}]); sessionStorage.setItem('ev', JSON.stringify(l)); }
  window.marketer={track:track}; if(s.dataset.auto!=='off') track('visit'); })();`;
const lies=n=>fs.readFileSync(path.join(__dirname,'../app/',n),'utf8');
const SITZUNG={access_token:'a', refresh_token:'r', ablauf:Date.now()+36e5, email:'test@beispiel.de'};
(async()=>{
  const b=await chromium.launch(), errs=[];
  async function seite(vorher){
    const c=await b.newContext({viewport:{width:393,height:852}}), direkt=[];
    await c.route(/^https:\/\/(efdjomgubucdnvgtuqmp|test-konto)\./, r=>{
      if(/m\.js$/.test(r.request().url())) return r.fulfill({status:200, contentType:'text/javascript', body:MJS});
      if(r.request().method()==='POST' && /functions\/v1\/track/.test(r.request().url())) direkt.push(JSON.parse(r.request().postData()));
      return r.fulfill({status:204, headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}}); });
    await c.addInitScript(v=>{ window.KONTO_TEST={url:'https://test-konto.supabase.co', key:'k'}; window.MK_TEST=true; window.print=function(){};
      if(v && !sessionStorage.getItem('vorher')){ sessionStorage.setItem('vorher','1'); for(const k in v) localStorage.setItem(k, JSON.stringify(v[k])); } }, vorher||null);
    const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.direkt=direkt;
    // alle Ereignisse: über m.js (sessionStorage) und direkt an die Track-Funktion (Seiten ohne m.js)
    p.ev=async n=>(await p.evaluate(()=>JSON.parse(sessionStorage.getItem('ev')||'[]'))).concat(direkt.map(x=>[x.name, x.properties])).filter(x=>x[0]===n).map(x=>x[1]);
    return p;
  }

  // 1. Ohne Anmeldung: Party anlegen (eine Seite, UNICORN-446) sendet „wer“ und „fertig“, Übersicht bietet „Party sichern“ an, Material und Druck
  {
    const p=await seite({'sj.plan.einhorn':{format:1,thema:'einhorn',variante:'c',kinder:7,stationen:[],strecke:0}});
    await p.goto(B+'party.html?thema=einhorn'); await p.waitForSelector('#name');
    await p.fill('#name','Mia'); await p.fill('#alter','6'); await p.fill('#datum','2027-03-01');
    await p.click('[data-womit="tablet"]');   // „Auf Papier“ ist vorausgewählt (UNICORN-486), dort gibt es nichts zu besorgen
    for(let i=0;i<4;i++){ const w=p.locator('#weiter'); if(!(await w.count())) break; await w.click(); await p.waitForTimeout(250); }
    const teile=await p.ev('party_teil_fertig');
    ok(teile.map(x=>x.name).join()==='wer,fertig' && teile.every(x=>x.thema==='einhorn'), 'party_teil_fertig: je einmal „wer“ (alles ausgefüllt) und „fertig“, mit thema ('+JSON.stringify(teile.map(x=>x.name))+')');
    ok(JSON.stringify(teile).indexOf('Mia')<0, 'party_teil_fertig: kein Kindername');
    ok((await p.ev('party_created')).length===1, 'party_created bleibt');
    ok((await p.ev('sichern_angeboten')).length===1, 'sichern_angeboten einmal in der Übersicht');
    ok((await p.ev('party_created')).every(x=>!('familie' in x)), 'ohne Anmeldung: kein familie');
    await p.goto(B+'party.html?thema=einhorn#einkauf'); await p.waitForTimeout(700);
    const m=await p.ev('material_geoeffnet');
    ok(m.length===1 && m[0].thema==='einhorn', 'material_geoeffnet mit thema ('+JSON.stringify(m)+')');
    await p.goto(B+'druck.html?thema=einhorn'); await p.waitForTimeout(700);
    ok((await p.ev('druck_geoeffnet')).filter(x=>x.thema==='einhorn').length===1, 'druck_geoeffnet mit thema');
    await p.click('#drucken'); await p.waitForTimeout(200);
    const d=await p.ev('druck_gedruckt');
    ok(d.length===1 && d[0].vorlage==='beide' && d[0].thema==='einhorn', 'druck_gedruckt mit vorlage ('+JSON.stringify(d)+')');
    // Wechsel zu einem anderen Abenteuer
    await p.goto(B+'party.html?thema=piraten'); await p.waitForTimeout(700);
    const w=await p.ev('abenteuer_gewechselt');
    ok(w.length===1 && w[0].von==='einhorn' && w[0].nach==='piraten' && w[0].thema==='piraten', 'abenteuer_gewechselt von einhorn nach piraten ('+JSON.stringify(w)+')');
    await p.goto(B+'party.html?thema=piraten'); await p.waitForTimeout(500);
    ok((await p.ev('abenteuer_gewechselt')).length===1, 'gleiches Abenteuer noch einmal: kein Wechsel');
    // „Weiter“ in der Übersicht
    await p.goto(B+'index.html'); await p.waitForTimeout(900);
    const wk=p.locator('a.m-weiter:visible, a.produkt:visible, a:visible:has-text("Weiter")').first();
    if(await wk.count()){ await wk.click(); await p.waitForTimeout(600);
      const g=await p.ev('weiter_getippt'); ok(g.length===1 && /^[a-z-]+$/.test(g[0].schritt), 'weiter_getippt mit schritt ('+JSON.stringify(g)+')'); }
    else ok(false, 'Übersicht zeigt einen Weiter-Knopf');
    await p.context().close();
  }

  // 2. Mit Anmeldung: familie bei allen Ereignissen, gleiche Kennung wie Wichtel
  {
    const p=await seite({'sj.konto':SITZUNG, 'sj.wichtel.familie':'f-abcdefghijkm'});
    await p.goto(B+'party.html?thema=einhorn'); await p.waitForTimeout(700);
    await p.evaluate(()=>{ Party.speichern({format:1,thema:'einhorn',kind:{name:'X',alter:5}}); Konto.mkMelden('signup'); });
    const pc=await p.ev('party_created'), su=await p.ev('signup');
    ok(pc.length===1 && pc[0].familie==='f-abcdefghijkm' && pc[0].thema==='einhorn', 'angemeldet: party_created trägt familie ('+JSON.stringify(pc)+')');
    ok(su.length===1 && su[0].familie==='f-abcdefghijkm', 'angemeldet: andere Ereignisse tragen familie');
    await p.context().close();
    const q=await seite({'sj.konto':SITZUNG});
    await q.goto(B+'party.html?thema=einhorn'); await q.waitForTimeout(500);
    await q.evaluate(()=>Konto.mkMelden('signup'));
    const neu=(await q.ev('signup'))[0]||{}, gemerkt=await q.evaluate(()=>JSON.parse(localStorage.getItem('sj.wichtel.familie')));
    ok(/^f-[a-z2-9]{12}$/.test(neu.familie||'') && neu.familie===gemerkt, 'ohne Kennung: neue Kennung im Wichtel-Format, gemerkt');
    await q.context().close();
  }

  // 3. Im Code: Tour beendet ohne Generalprobe, Party gesichert, Startseite mit utm_source
  const sp=lies('spiel.html');
  ok(/state\.idx>=N-1 && !state\.probe[^\n]*mkMelden\('tour_beendet', \{stationen:N\}\)/.test(sp), 'tour_beendet am Ende der letzten Station, nicht in der Generalprobe');
  ok(/if\(erstesMal\) mkMelden\('party_gesichert'/.test(lies('konto.js')), 'party_gesichert beim ersten Speichern auf dem Server');
  // Seit UNICORN-453 (MAR-182) steht Bommi nur noch in der Fußzeile: ein Link zu /wichtel/, kein Knopf mehr. Der Hauptknopf zählt als cta_clicked.
  { const st=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
    ok(/<nav aria-label="Adventszeit">[^\n]*href="\/wichtel\/"/.test(st) && /data-ziel="schnellstart_wahl" data-hauptknopf/.test(st) && /data-ziel="party_wahl"/.test(st), 'Startseite: Wichtel nur in der Fußzeile, beide Wege mit eigenem data-ziel (UNICORN-492)'); }
  ok(errs.length===0, 'keine Seitenfehler '+errs.join());
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
