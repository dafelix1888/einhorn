// Feedback zur App (UNICORN-30): 1 bis 5 Sterne und freier Text, gegen ein nachgebautes Supabase
const { chromium } = require('playwright'), fs=require('fs'), path=require('path');
const S='https://test.supabase.co', B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
const meinungen=[], stimmen=[]; let serverKaputt=false, gefeiert=[], gefragt=0;
async function mock(route){
  const req=route.request(), u=new URL(req.url()), body=req.postData()?JSON.parse(req.postData()):null;
  const j=(s,o)=>route.fulfill({status:s, contentType:'application/json', body:o===undefined?'':JSON.stringify(o)});
  if(u.pathname==='/rest/v1/rpc/meinung_geben'){
    if(serverKaputt) return j(500,{message:'kaputt'});
    if(!(body.p_sterne>=1 && body.p_sterne<=5)) return j(200,false);
    meinungen.push(body); return j(200,true);
  }
  // Elternstimmen (UNICORN-320): wie server/supabase.sql nur mit Anmeldung und nach dem Partytag
  if(/^\/rest\/v1\/rpc\/stimme_/.test(u.pathname)){
    if(req.headers().authorization!=='Bearer zugang') return j(401,{message:'permission denied'});
    if(/moeglich$/.test(u.pathname)){ gefragt++; return gefeiert===null ? j(404,{message:'fehlt'}) : j(200,gefeiert); }
    if(!(gefeiert||[]).includes(body.p_thema) || !body.p_vorname || !body.p_text) return j(200,false);
    stimmen.push(body); return j(200,true);
  }
  return j(401,{message:'permission denied'});
}
let fehler=0; function pruefe(ok, t){ console.log((ok?'ok   ':'FEHLER ')+t); if(!ok) fehler++; }
const HINWEIS='Was gefällt euch, was fehlt? Welche Geschichten und Figuren wünscht ihr euch?';

(async()=>{
  const b=await chromium.launch(), errs=[];
  async function geraet(mitServer=true){
    const c=await b.newContext({viewport:{width:393,height:852}});
    await c.route('https://efdjomgubucdnvgtuqmp.supabase.co/**', r=>r.abort());
    if(mitServer){ await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; }); await c.route(S+'/**', mock); }
    else await c.addInitScript(()=>{ window.KONTO_TEST={url:'', key:''}; });
    const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); return p;
  }
  const an=p=>p.locator('.mg-sterne button.an').count();

  // Hauptbereich ohne Party und ohne Anmeldung: Karte mit fünf Sternen
  const a=await geraet(); await a.goto(B+'index.html'); await a.waitForSelector('.handy .meinung-karte');
  pruefe(await a.locator('.handy .mk-sterne button').count()===5 && /Wie gefällt euch Schatzweg/.test(await a.locator('.handy .meinung-karte').innerText()), 'Hauptbereich: Karte mit fünf Sternen');
  await a.locator('.handy [data-meinung="4"]').click(); await a.waitForSelector('dialog.konto-dlg[open] .mg');
  pruefe(await an(a)===4 && /Gut/.test(await a.locator('.mg-wort').innerText()), 'Tipp auf den vierten Stern öffnet das Fenster mit 4 Sternen');
  pruefe(await a.getAttribute('#mg-text','placeholder')===HINWEIS, 'Hinweis im Textfeld wie gewünscht');
  const farbe=()=>a.evaluate(()=>getComputedStyle(document.getElementById('mg-text'), '::placeholder').color);
  await a.locator('.mg h2').click(); const vorher=await farbe();
  await a.click('#mg-text'); const nachher=await farbe();
  pruefe(!/, 0\)$/.test(vorher) && /rgba\(0, 0, 0, 0\)|transparent/.test(nachher), 'Hinweis verschwindet beim Hineintippen ('+vorher+' → '+nachher+')');
  await a.click('.mg-sterne [data-stern="5"]');
  pruefe(await an(a)===5 && /Super/.test(await a.locator('.mg-wort').innerText()), 'Sterne lassen sich im Fenster ändern');
  await a.keyboard.press('ArrowLeft');
  pruefe(await an(a)===4, 'Pfeiltaste ändert die Sterne');
  await a.fill('#mg-text','  Mehr Piraten, bitte!\nUnd ein Drache.  '); await a.click('[data-mg="senden"]'); await a.waitForSelector('.kd-fertig');
  const m=meinungen[0]||{};
  pruefe(meinungen.length===1 && m.p_sterne===4 && m.p_text==='Mehr Piraten, bitte!\nUnd ein Drache.' && m.p_wo==='start' && m.p_stand==='ohne-party', 'Beim Server: Sterne, Text, Stelle und Stand, sonst nichts');
  pruefe(Object.keys(m).sort().join(',')==='p_stand,p_sterne,p_text,p_wo', 'Keine weiteren Angaben im Feedback');
  pruefe(/Danke/.test(await a.locator('.kd-fertig').innerText()), 'Danke-Meldung');
  await a.waitForFunction(()=>!document.querySelector('dialog.konto-dlg[open]'), null, {timeout:5000}).catch(()=>{});
  pruefe(await a.locator('dialog.konto-dlg[open]').count()===0, 'Fenster schließt von selbst');
  pruefe(/Danke für euer Feedback/.test(await a.locator('.handy .meinung-karte').innerText()) && await a.locator('.handy .mk-sterne button.an').count()===4, 'Karte bedankt sich und zeigt die Sterne');

  // Über das Menü (UNICORN-520, vorher „Einstellungen“): ohne Sterne geht nichts raus, nur Sterne ohne Text gehen
  const menue=async p=>{ if(await p.locator('.menue .mn-mehr').isVisible()){ await p.click('.menue .mn-mehr'); await p.click('.mn-blatt [data-mn="feedback"]'); } else await p.click('.menue [data-mn="feedback"]'); };
  await a.goto(B+'einstellungen.html'); await a.waitForSelector('#es-aussehen'); await menue(a);   // Konto-Knopf in der Kopfzeile (UNICORN-176) await a.waitForSelector('.mg');
  pruefe(await an(a)===0, '„Feedback geben“ im Menü öffnet das Feedback ohne Vorauswahl');
  await a.click('[data-mg="senden"]');
  pruefe(/Sterne wählen/.test(await a.locator('.mg .fehler').innerText()) && meinungen.length===1, 'Ohne Sterne wird nichts geschickt');
  await a.click('.mg-sterne [data-stern="2"]'); await a.click('[data-mg="senden"]'); await a.waitForSelector('.kd-fertig');
  pruefe(meinungen.length===2 && meinungen[1].p_sterne===2 && meinungen[1].p_text==='' && meinungen[1].p_wo==='bereich', 'Nur Sterne ohne Text gehen auch');
  await a.waitForFunction(()=>!document.querySelector('dialog.konto-dlg[open]'), null, {timeout:5000}).catch(()=>{});

  // Party-Seite: Einstieg im Überblick, Stand „in Planung“; Server-Fehler bleibt im Fenster
  const d=new Date(Date.now()+9*864e5).toISOString().slice(0,10);
  await a.evaluate(d=>{ localStorage.setItem('sj.party.einhorn', JSON.stringify({format:1,thema:'einhorn',kind:{name:'Mia',alter:5},datum:d,start:'15:00',kinder:6,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}}));
    localStorage.setItem('sj.plan.einhorn', JSON.stringify({format:1,thema:'einhorn',variante:'a',kinder:6,adresse:'Teststraße 1',strecke:1200,stationen:[{lat:53.5,lng:9.9,name:'Haustür'},{lat:53.501,lng:9.901,name:'Ecke'}]})); }, d);
  await a.goto(B+'party.html?thema=einhorn'); await a.waitForSelector('.held');
  await a.click('[data-ws-feedback]'); await a.waitForSelector('.mg'); pruefe(true, 'Party-Seite: „Feedback“ steht auch in der Fußzeile'); await a.click('.mg [data-mb="zu"]');
  await a.click('[data-meinung-auf="party"]'); await a.waitForSelector('.mg');
  serverKaputt=true; await a.click('.mg-sterne [data-stern="5"]'); await a.fill('#mg-text','Toll'); await a.click('[data-mg="senden"]');
  await a.waitForFunction(()=>/nicht geklappt/.test(document.querySelector('.mg .fehler').textContent), null, {timeout:5000}).catch(()=>{});
  pruefe(/nicht geklappt/.test(await a.locator('.mg .fehler').innerText()) && await a.inputValue('#mg-text')==='Toll' && meinungen.length===2, 'Server-Fehler: Meldung, Text bleibt stehen');
  serverKaputt=false; await a.click('[data-mg="senden"]'); await a.waitForSelector('.kd-fertig');
  pruefe(meinungen.length===3 && meinungen[2].p_wo==='party' && meinungen[2].p_stand==='in-planung', 'Zweiter Versuch klappt, Stelle „party“, Stand „in-planung“');
  // Nach der Party: Knopf in der Karte „Nach der Party“
  await a.evaluate(()=>{ const p=JSON.parse(localStorage.getItem('sj.party.einhorn')); p.datum=new Date(Date.now()-2*864e5).toISOString().slice(0,10); localStorage.setItem('sj.party.einhorn', JSON.stringify(p)); });
  await a.reload(); await a.waitForSelector('.jetzt-karte'); await a.click('[data-meinung-auf="nach-party"]'); await a.waitForSelector('.mg');
  await a.click('.mg-sterne [data-stern="5"]'); await a.click('[data-mg="senden"]'); await a.waitForSelector('.kd-fertig');
  pruefe(meinungen[3] && meinungen[3].p_wo==='nach-party' && meinungen[3].p_stand==='gefeiert', 'Nach der Party: Stelle „nach-party“, Stand „gefeiert“');

  // Ohne Server: keine Einstiege
  const o=await geraet(false); await o.goto(B+'index.html'); await o.waitForSelector('.handy');
  pruefe(await o.locator('.meinung-karte').count()===0, 'Ohne Server: keine Feedback-Karte');
  // Ohne Server ist der Konto-Knopf der Kopfzeile ausgeblendet (UNICORN-176), damit gibt es auch dort keinen Weg zum Feedback
  pruefe(await o.locator('.kopfzeile .kopf-konto').evaluate(e=>e.hidden) && await o.locator('[data-mn="feedback"]:visible, [data-ws-feedback]').count()===0, 'Ohne Server: kein Konto-Knopf, kein Feedback-Einstieg');
  if(await o.locator('.menue .mn-mehr').isVisible()){ await o.click('.menue .mn-mehr'); pruefe(await o.locator('.mn-blatt [data-mn="feedback"]').count()===0 && await o.locator('.mn-blatt [data-weitersagen]').count()===1, 'Ohne Server: „Mehr“ ohne Feedback, mit Weitersagen'); }

  // Elternstimmen (UNICORN-320, LEG-12): Häkchen nur angemeldet und nach dem Partytag, nie vorausgewählt, erst mit Text
  const e=await geraet(); await e.setViewportSize({width:390,height:844}); await e.goto(B+'index.html');
  const auf=async()=>{ if(await e.locator('.kd-fertig').count()) await e.waitForTimeout(1700);   // schließt von selbst
    await e.goto(B+'einstellungen.html'); await e.waitForSelector('#es-aussehen'); const vor=gefragt; await menue(e); await e.waitForSelector('.mg');
    if(await e.evaluate(()=>!!localStorage.getItem('sj.konto'))) for(let i=0;i<40 && gefragt===vor;i++) await e.waitForTimeout(50); await e.waitForTimeout(150); await e.click('.mg-sterne [data-stern="5"]'); await e.fill('#mg-text','Das war ein toller Tag.'); };
  const haken=()=>e.locator('#mg-ja:visible').count();
  await auf(); pruefe(await haken()===0 && gefragt===0, 'Ohne Anmeldung: kein Häkchen, keine Anfrage');
  await e.evaluate(()=>localStorage.setItem('sj.konto', JSON.stringify({access_token:'zugang', refresh_token:'r', ablauf:Date.now()+36e5, email:'a@example.org', id:'u1'})));
  await auf(); pruefe(await haken()===0 && gefragt===1, 'Angemeldet vor dem Partytag: kein Häkchen');
  gefeiert=null; await auf(); pruefe(await haken()===0, 'Server kennt die Elternstimmen noch nicht: Feedback wie bisher');
  gefeiert=['piraten']; await auf(); await e.fill('#mg-text','  ');
  pruefe(await haken()===0, 'Ohne Text kein Häkchen'); await e.fill('#mg-text','Das war ein toller Tag.');
  pruefe(await haken()===1 && !(await e.isChecked('#mg-ja')) && !(await e.isVisible('#mg-vorname')), 'Mit Text: Häkchen da, nicht vorausgewählt, noch kein Vorname');
  pruefe((await e.innerText('.mg-ja')).trim()==='Ja, ihr dürft meinen Text mit meinem Vornamen und unserem Abenteuer öffentlich auf schatzweg.de zeigen. Ihr dürft ihn kürzen, aber nicht ändern. Das ist freiwillig, und ich kann es jederzeit per Mail an hallo@schatzweg.de widerrufen. Mehr dazu: Datenschutz', 'Wortlaut des Häkchens wie in LEG-12');
  const vorher320=meinungen.length; await e.click('[data-mg="senden"]'); await e.waitForSelector('.kd-fertig');
  pruefe(meinungen.length===vorher320+1 && stimmen.length===0 && Object.keys(meinungen[vorher320]).sort().join(',')==='p_stand,p_sterne,p_text,p_wo', 'Ohne Häkchen wird genau das gespeichert, was bisher gespeichert wurde');
  await auf(); await e.check('#mg-ja');
  pruefe(await e.isVisible('#mg-vorname') && /Mit eurem Vornamen/.test(await e.innerText('.mg-klein')), 'Mit Häkchen: Feld für den Vornamen, Hinweis passt');
  pruefe(await e.evaluate(()=>{ const d=document.querySelector('dialog.konto-dlg'); return d.scrollWidth<=d.clientWidth && document.documentElement.scrollWidth<=innerWidth && [...d.querySelectorAll('.mg *')].every(x=>{ const r=x.getBoundingClientRect(); return !r.width || (r.left>=0 && r.right<=innerWidth); }); }), '390 px: nichts ragt heraus');
  if(process.env.BILD) await e.screenshot({path:process.env.BILD});
  await e.click('[data-mg="senden"]');
  pruefe(/Vornamen/.test(await e.innerText('.mg .fehler')) && stimmen.length===0 && await e.inputValue('#mg-text')==='Das war ein toller Tag.' && await e.isChecked('#mg-ja'), 'Ohne Vorname: kurzer Hinweis, nichts geht verloren');
  await e.fill('#mg-vorname',' Anna '); gefeiert=[]; await e.click('[data-mg="senden"]'); await e.waitForFunction(()=>/nicht geklappt/.test(document.querySelector('.mg .fehler').textContent));
  pruefe(stimmen.length===0 && await e.inputValue('#mg-vorname')===' Anna ', 'Server lehnt ab: Meldung, Eingaben bleiben');
  gefeiert=['piraten']; await e.click('[data-mg="senden"]'); await e.waitForSelector('.kd-fertig');
  pruefe(JSON.stringify(stimmen)===JSON.stringify([{p_sterne:5, p_text:'Das war ein toller Tag.', p_wo:'bereich', p_vorname:'Anna', p_thema:'piraten', p_wortlaut:'2026-12-18'}]) && meinungen.length===vorher320+1, 'Mit Häkchen: Vorname, Abenteuer und Fassung, keine Party und kein Konto');

  // Server-Teil und Datenschutz
  const lies=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8'), sql=lies('server/supabase.sql');
  const geben=sql.slice(sql.indexOf('function public.stimme_geben'), sql.indexOf('view public.elternstimmen')), moeglich=sql.slice(sql.indexOf('function public.stimme_moeglich'), sql.indexOf('function public.stimme_geben'));
  pruefe(/owner = auth\.uid\(\) and datum < \(now\(\) at time zone 'Europe\/Berlin'\)::date/.test(moeglich) && /auth\.uid\(\) is null or not \(coalesce\(p_thema,''\) = any\(public\.stimme_moeglich\(\)\)\) then return false/.test(geben), 'Server prüft Anmeldung und Partytag beim Speichern selbst');
  pruefe([moeglich,geben].every(t=>/from public, anon;/.test(t) && /to authenticated;/.test(t) && !/to anon/.test(t)), 'Zustimmen geht am Server nur angemeldet');
  pruefe(/revoke all on public\.elternstimmen from public, anon, authenticated;/.test(sql) && /revoke all on public\.meinungen from anon, authenticated;/.test(sql), 'Vorname und Zustimmung sind von außen nicht lesbar');
  pruefe(/'alte-meinungen', '[^']+', \$c\$delete from public\.meinungen where erstellt < now\(\) - interval '365 days' and zugestimmt is null\$c\$/.test(sql), 'Lösch-Job lässt Stimmen mit Zustimmung stehen');
  const fassung=(lies('app/konto.js').match(/STIMME_FASSUNG='([^']+)'/)||[])[1];
  pruefe(geben.includes("p_wortlaut is distinct from '"+fassung+"'"), 'App und Server nutzen dieselbe Fassung des Wortlauts');
  pruefe(/<p id="elternstimmen">Setzt ihr beim Feedback das Häkchen/.test(lies('app/datenschutz.html')), 'Datenschutz hat den Absatz, auf den das Häkchen verlinkt');

  pruefe(errs.length===0, 'keine Seitenfehler '+errs.join(' | '));
  console.log(fehler?fehler+' FEHLER':'ALLES OK'); await b.close(); process.exit(fehler?1:0);
})();
