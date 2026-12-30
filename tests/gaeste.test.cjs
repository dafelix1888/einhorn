// Gästeliste (UNICORN-29), Hauptbereich und Seite „Einstellungen“ (UNICORN-433), gegen ein nachgebautes Supabase
const { chromium } = require('playwright');
const S='https://test.supabase.co', B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
const db={parties:{}, links:{}, antworten:[]};
let ohneAntwortFunktion=false;
function nutzer(req){ const a=req.headers()['authorization']||''; return a.startsWith('Bearer AT-') ? 'U-'+a.slice(10) : null; }
async function mock(route){
  const req=route.request(), u=new URL(req.url()), m=req.method(), body=req.postData()?JSON.parse(req.postData()):null, me=nutzer(req);
  const j=(s,o)=>route.fulfill({status:s, contentType:'application/json', body:o===undefined?'':JSON.stringify(o)});
  if(u.pathname==='/auth/v1/verify'){ if(body.token!=='123456') return j(403,{msg:'falsch'}); return j(200,{access_token:'AT-'+body.email, refresh_token:'RT-'+body.email, expires_in:3600, user:{id:'U-'+body.email, email:body.email}}); }
  if(u.pathname==='/auth/v1/logout') return j(204);
  if(u.pathname==='/rest/v1/rpc/link_lesen'){ const l=db.links[body.t]; return j(200, l?{rolle:l.rolle, daten:l.daten}:null); }
  if(u.pathname==='/rest/v1/rpc/einladung_gesehen'){ const l=db.links[body.t]; if(!l||l.rolle!=='gast') return j(200,false); l.geoeffnet=(l.geoeffnet||0)+1; return j(200,true); }
  if(u.pathname==='/rest/v1/rpc/antwort_geben'){                         // wie server/supabase.sql: nur Einladungs-Link, Name säubern, je Gerät ein Eintrag
    if(ohneAntwortFunktion) return j(404,{message:'function not found'});
    const l=db.links[body.t], n=String(body.n||'').replace(/[<>]/g,'').replace(/\s+/g,' ').trim().slice(0,40);
    if(!l||l.rolle!=='gast'||!/^[A-Za-z0-9_-]{16,40}$/.test(body.k||'')||!n||typeof body.ja!=='boolean') return j(200,false);
    const alt=db.antworten.find(a=>a.party_id===l.party_id&&a.kennung===body.k);
    if(alt){ alt.name=n; alt.kommt=body.ja; } else db.antworten.push({party_id:l.party_id, kennung:body.k, name:n, kommt:body.ja});
    return j(200,true);
  }
  if(!me) return j(401,{message:'permission denied'});
  const eigen=id=>db.parties[id]&&db.parties[id].owner===me;
  if(u.pathname==='/rest/v1/parties'){
    if(m==='POST'){ const alt=db.parties[body.id]; if(alt && alt.owner!==me) return j(403,{message:'rls'}); db.parties[body.id]={...body, owner:me}; return j(201); }
    if(m==='GET') return j(200, Object.values(db.parties).filter(p=>p.owner===me));
  }
  if(u.pathname==='/rest/v1/links'){
    if(m==='POST'){ for(const l of body){ if(!eigen(l.party_id)) return j(403,{message:'rls'}); db.links[l.token]={geoeffnet:0, ...(db.links[l.token]||{}), ...l, owner:me}; } return j(201); }
    if(m==='DELETE'){ const t=decodeURIComponent((u.searchParams.get('token')||'').slice(3)); if(db.links[t] && db.links[t].owner===me) delete db.links[t]; return j(204); }   // „Neuer Link“ (UNICORN-433)
    if(m==='GET'){ const id=u.searchParams.get('party_id').slice(3); return j(200, Object.values(db.links).filter(l=>l.party_id===id&&l.rolle==='gast'&&eigen(id)).map(l=>({geoeffnet:l.geoeffnet||0}))); }
  }
  if(u.pathname==='/rest/v1/antworten'){
    const id=u.searchParams.get('party_id').slice(3); if(!eigen(id)) return j(200, []);
    if(m==='GET') return j(200, db.antworten.filter(a=>a.party_id===id).map(a=>({kennung:a.kennung, name:a.name, kommt:a.kommt})));
    if(m==='DELETE'){ const k=u.searchParams.get('kennung').slice(3); db.antworten=db.antworten.filter(a=>!(a.party_id===id&&a.kennung===k)); return j(204); }
  }
  return j(404,{message:'?'});
}
let fehler=0; function pruefe(ok, t){ console.log((ok?'ok   ':'FEHLER ')+t); if(!ok) fehler++; }

(async()=>{
  const b=await chromium.launch(), errs=[];
  async function geraet(mitServer=true){
    const c=await b.newContext({viewport:{width:393,height:852}});
    await c.route('https://efdjomgubucdnvgtuqmp.supabase.co/**', r=>r.abort());
    if(mitServer){ await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; }); await c.route(S+'/**', mock); }
    else await c.addInitScript(()=>{ window.KONTO_TEST={url:'', key:''}; });
    const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); return p;
  }
  const d=new Date(Date.now()+12*864e5).toISOString().slice(0,10);
  const party={format:1,thema:'einhorn',kind:{name:'emma',alter:5},datum:d,start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{},telefon:'01701234567'};
  const plan={format:1,thema:'einhorn',variante:'a',kinder:8,adresse:'Teststraße 1',strecke:1200,stand:'x',stationen:[{lat:53.5,lng:9.9,name:'Haustür'},{lat:53.501,lng:9.901,name:'Ecke'}]};

  // Gastgeber: Party sichern, Links entstehen
  const a=await geraet();
  await a.goto(B+'party.html?thema=einhorn'); await a.evaluate(([p,pl])=>{ localStorage.clear(); localStorage.setItem('sj.party.einhorn',JSON.stringify(p)); localStorage.setItem('sj.plan.einhorn',JSON.stringify(pl)); }, [party, plan]);
  await a.reload(); await a.waitForSelector('.held');
  pruefe(/Emmas Einhorn-Party/.test(await a.locator('.held h1').innerText()), 'Klein getippter Vorname steht groß da');
  await a.evaluate(async()=>{ await Konto.codePruefen('eltern@test.de','123456'); await Konto.sync('einhorn', true); });
  const einladung=await a.evaluate(()=>Party.einladungsLink(Party.lesen('einhorn'), Party.plan('einhorn')));
  const gastLink=()=>Object.values(db.links).find(l=>l.rolle==='gast');
  pruefe(/einladung\.html\?k=/.test(einladung) && gastLink().geoeffnet===0, 'Einladungslink mit Schlüssel, noch nicht geöffnet');
  await a.goto(einladung); await a.waitForSelector('#kind');
  pruefe(gastLink().geoeffnet===0, 'Vorschau der Gastgeber zählt nicht als Öffnung');

  // Gast 1: öffnet, sagt zu, ändert die Antwort
  const g1=await geraet(); await g1.goto(einladung); await g1.waitForSelector('#kind');
  await g1.reload(); await g1.waitForSelector('#kind');
  pruefe(gastLink().geoeffnet===1, 'Gerät zählt einmal, auch nach Neuladen');
  await g1.click('[data-sag="1"]');
  pruefe(/Vornamen eintragen/.test(await g1.locator('#kind-f').innerText()) && db.antworten.length===0, 'Ohne Vornamen keine Antwort');
  await g1.fill('#kind','  mia  '); await g1.click('[data-sag="1"]'); await g1.waitForSelector('.danke.gut');
  pruefe(db.antworten.length===1 && db.antworten[0].name==='Mia' && db.antworten[0].kommt===true, 'Zusage liegt beim Server, Vorname groß');
  pruefe(/Mia ist dabei/.test(await g1.locator('.danke').innerText()) && await g1.locator('.danke .auch').count()===1, 'Bestätigung mit Namen, WhatsApp als Zusatz');
  await g1.reload(); await g1.waitForSelector('.danke.gut');
  pruefe(/Mia ist dabei/.test(await g1.locator('.danke').innerText()), 'Gerät merkt sich die Antwort');
  await g1.click('[data-zurueck]'); await g1.waitForSelector('#kind');
  pruefe(await g1.inputValue('#kind')==='Mia', '„Antwort ändern“ zeigt den Namen wieder');
  await g1.click('[data-sag="0"]'); await g1.waitForSelector('.danke.schade');
  pruefe(db.antworten.length===1 && db.antworten[0].kommt===false, 'Geänderte Antwort überschreibt, kein zweiter Eintrag');
  await g1.click('[data-zurueck]'); await g1.click('[data-sag="1"]'); await g1.waitForSelector('.danke.gut');
  // Gast 2: sagt ab
  const g2=await geraet(); await g2.goto(einladung); await g2.waitForSelector('#kind');
  await g2.fill('#kind','Ben'); await g2.click('[data-sag="0"]'); await g2.waitForSelector('.danke.schade');
  pruefe(db.antworten.length===2 && gastLink().geoeffnet===2, 'Zweites Gerät: zweite Antwort, zweite Öffnung');

  // Gastgeber sieht den Stand im Überblick und die Liste im Schritt
  await a.goto(B+'party.html?thema=einhorn'); await a.waitForSelector('.held');
  await a.waitForFunction(()=>/1 Zusage · 1 Absage/.test((document.getElementById('gaeste-kurz')||{}).textContent||''), null, {timeout:8000}).catch(()=>{});
  pruefe(/1 Zusage · 1 Absage/.test(await a.locator('#gaeste-kurz').innerText()), 'Überblick: Zeile „Gäste einladen“ zeigt Zu- und Absagen');
  await a.click('[data-oeffne="einladen"]'); await a.waitForSelector('.g-liste li');
  const stand=await a.locator('.g-stand').innerText();
  pruefe(/1\s*kommt/.test(stand) && /1\s*kann nicht/.test(stand) && /2\s*-mal geöffnet/.test(stand), 'Schritt: 1 kommt, 1 kann nicht, 2-mal geöffnet');
  pruefe((await a.locator('.g-liste b').allInnerTexts()).join(',')==='Mia,Ben', 'Liste mit Namen, Zusagen zuerst');
  await a.evaluate(()=>{ window.confirm=()=>true; });
  await a.click('.g-liste li.nein [data-gast-weg]'); await a.waitForFunction(()=>document.querySelectorAll('.g-liste li').length===1, null, {timeout:8000}).catch(()=>{});
  pruefe(db.antworten.length===1 && await a.locator('.g-liste li').count()===1, 'Eintrag entfernen löscht ihn beim Server');
  // Fremde sehen keine Antworten
  const f=await geraet(); await f.goto(B+'party.html?thema=einhorn'); await f.evaluate(()=>Konto.codePruefen('fremd@test.de','123456'));
  const fremd=await f.evaluate(async(id)=>{ const s=JSON.parse(localStorage.getItem('sj.konto')); const r=await fetch('https://test.supabase.co/rest/v1/antworten?select=name&party_id=eq.'+id,{headers:{apikey:'anon',Authorization:'Bearer '+s.access_token}}); return r.json(); }, Object.keys(db.parties)[0]);
  pruefe(Array.isArray(fremd) && fremd.length===0, 'Fremdes Konto liest keine Antworten');

  // Hauptbereich: Party als Hauptblock, Abenteuer kompakt, Kreis = Einstellungen
  await a.goto(B+'index.html'); await a.waitForSelector('.handy .wm[data-welt="einhorn"]');
  const karte=await a.locator('.handy .wm[data-welt="einhorn"]').innerText();
  pruefe(/Emmas Einhorn-Party/.test(karte) && /als Nächstes:\s*Eure Karten/.test(karte) && /Weiter: Eure Karten/.test(karte), 'Hauptbereich: große Karte der nächsten Party mit Stand und nächstem Schritt (UNICORN-347, UNICORN-430)');
  pruefe(await a.locator('.handy .m-bogen path').count()===7 && await a.locator('.handy .m-weiter').isVisible(), 'Regenbogen und Hauptknopf in der Party-Karte');
  await a.waitForFunction(()=>/1 Zusage/.test((document.getElementById('m-gaeste')||{}).textContent||''), null, {timeout:8000}).catch(()=>{});
  pruefe(/1 Zusage/.test(await a.locator('#m-gaeste').innerText()), 'Party-Karte zeigt den Gäste-Stand');
  pruefe(await a.locator('.kachel[data-welt="einhorn"]').count()===0 && await a.locator('.zahlen').count()===0, 'Mit Party: Abenteuer nicht noch einmal groß oder unter „Noch mehr Abenteuer“');
  pruefe(await a.locator('.handy .wm[data-welt="einhorn"]').evaluate(e=>e.getBoundingClientRect().top<window.innerHeight*0.25), 'Party-Karte steht ganz oben');   // seit UNICORN-430 groß, mit Weg: es zählt, wo sie anfängt
  pruefe((await a.locator('.kopfzeile .kopf-konto').innerText()).trim()==='E', 'Kreis zeigt den Anfangsbuchstaben der E-Mail');   // Konto-Knopf in der Kopfzeile (UNICORN-176)
  // Kreis → Fenster „Euer Konto“ (UNICORN-495). Menü → „Einstellungen“ mit den Mails, „Meine Abenteuer“ mit Karte je Party, „Ausdrucken“ und „Links teilen“ zugeklappt (UNICORN-520),
  // „Link teilen“ gibt den bestehenden Link, „Neuer Link“ hinter „⋯“
  await a.click('.kopfzeile .kopf-konto'); await a.waitForSelector('.kd-konto');
  pruefe(/Euer Konto/.test(await a.locator('.kd-konto').innerText()) && /Angemeldet als\s*eltern@test\.de/.test(await a.locator('.kd-konto').innerText()), 'Kreis öffnet „Euer Konto“ mit der Adresse');
  await a.click('.kd-konto [data-mb="zu"]'); await a.waitForFunction(()=>!document.querySelector('dialog.konto-dlg[open]'));
  await a.click('.menue .mn-mehr'); await Promise.all([a.waitForURL(/\/app\/einstellungen\.html$/), a.click('.mn-blatt a[href="einstellungen.html"]')]); await a.waitForSelector('#mails [data-es="einhorn"]');
  const mb=await a.locator('main').innerText();
  pruefe(/Einstellungen/.test(mb) && /Mails\s*Emmas Party/.test(mb) && !/Angemeldet als|Mein Bereich|Ausdrucken\n|löschen wir diese Party/.test(mb), '„Einstellungen“ zeigt die Mails zur Party, nicht das Konto und keine Abenteuer-Karte');
  pruefe(!(await a.isChecked('[data-es-nachher]')), 'Mail am Morgen nach der Party: nicht vorausgewählt');
  await a.click('.menue [data-m="meine"]'); await a.waitForSelector('.ma [data-ma="einhorn"]');
  pruefe(await a.locator('[data-ma="einhorn"] [data-ma-auf][aria-expanded="false"]').count()===2 && await a.locator('[data-ma-teilen]').count()===3 && !(await a.locator('[data-ma-teilen="gast"]').isVisible()) && /Am .+ löschen wir diese Party von selbst\./.test(await a.locator('[data-ma="einhorn"]').innerText()), 'Party-Karte: Ausdrucken und Links zugeklappt, Löschdatum');
  await a.click('[data-ma="einhorn"] [data-ma-auf="links"]'); await a.waitForSelector('[data-ma-teilen="gast"]', {state:'visible'});
  pruefe(await a.locator('[data-konto-neu]').count()===0 && /Einladung teilen/.test(await a.locator('[data-ma-teilen="gast"]').innerText()) && await a.locator('[data-ma-teilen="gast"]').evaluate(e=>!e.classList.contains('leer')), '„Neuer Link“ versteckt, „Einladung teilen“ gefüllt vorn');
  {
    const vorher=JSON.stringify(Object.keys(db.links).sort());
    await a.evaluate(()=>{ window.__geteilt=[]; navigator.share=o=>{ window.__geteilt.push(o.url); return Promise.resolve(); }; });
    for(const r of ['gast','vorausgeher','spiel']) await a.click('[data-ma-teilen="'+r+'"]');
    const g=await a.evaluate(()=>{ const p=Party.lesen('einhorn'), pl=Party.plan('einhorn'); return {u:window.__geteilt, soll:[Party.einladungsLink(p,pl), Party.vorausgeherLink(p,pl), Party.spielLink(p,pl)], k:p.server.k}; });
    pruefe(g.u.length===3 && g.u.join()===g.soll.join() && g.u[0].endsWith('k='+g.k.gast) && g.u[1].endsWith('k='+g.k.vorausgeher) && g.u[2].endsWith('k='+g.k.spiel), '„Link teilen“ gibt die bestehenden Links weiter');
    await a.waitForTimeout(300);
    pruefe(JSON.stringify(Object.keys(db.links).sort())===vorher, '„Link teilen“ macht nie einen neuen Link');
  }
  await a.click('[data-ma="einhorn"] [data-ma-mehr="vorausgeher"]');
  pruefe(await a.locator('[data-ma-mehr="vorausgeher"]').getAttribute('aria-expanded')==='true' && await a.locator('[data-konto-neu="vorausgeher"]').count()===1 && /Link in falsche Hände geraten\? Ein neuer Link sperrt den alten\./.test(await a.locator('.ma-neu').innerText()) && await a.locator('[data-ma-teilen="gast"]').isVisible(), '„⋯“ zeigt „Neuer Link“ mit Satz, die Zeile bleibt offen');
  {
    const alt=await a.evaluate(()=>Party.lesen('einhorn').server.k.vorausgeher);
    a.once('dialog', d=>d.accept()); await a.click('[data-konto-neu="vorausgeher"]'); await a.waitForFunction(k=>Party.lesen('einhorn').server.k.vorausgeher!==k, alt, {timeout:8000}).catch(()=>{});
    pruefe(await a.evaluate(k=>Party.lesen('einhorn').server.k.vorausgeher!==k, alt) && !db.links[alt], '„Neuer Link“ sperrt den alten');
    await a.waitForFunction(()=>/Neuer Link gemacht/.test((document.querySelector('[data-ma-ok]')||{}).textContent||''), null, {timeout:5000}).catch(()=>{});
    pruefe(await a.locator('[data-ma-ok]').isVisible() && /Der alte geht nicht mehr/.test(await a.locator('[data-ma-ok]').innerText()), 'Danach bleibt das Fach offen und sagt es');
  }
  // Zwei Partys: jede hat ihre Karte. Bei den Mails steht die nächste zuerst
  {
    const d2=new Date(Date.now()+40*864e5).toISOString().slice(0,10);
    await a.evaluate(([p,d2])=>{ localStorage.setItem('sj.party.piraten', JSON.stringify({...p, thema:'piraten', kind:{name:'Ben',alter:6}, datum:d2})); }, [party, d2]);
    await a.goto(B+'einstellungen.html'); await a.waitForSelector('#mails [data-es="piraten"]');
    const k=await a.locator('#mails [data-es]').evaluateAll(l=>l.map(e=>e.getAttribute('data-es')));
    pruefe(k.join()==='einhorn,piraten', 'Zwei Partys: zwei Gruppen Mails, die nächste zuerst');
    pruefe(await a.locator('[data-es="piraten"] [data-konto="anmelden"]').innerText()==='Party sichern' && await a.locator('[data-es="piraten"] input').count()===0, 'Nicht gesicherte Party: „Party sichern“ statt Schalter');
    await a.goto(B+'index.html#/meine'); await a.waitForSelector('.ma .wm[data-welt="piraten"]');
    await a.click('[data-ma="piraten"] [data-ma-auf="links"]');
    pruefe(await a.locator('.ma .wm').count()===2 && /Bens Piraten-Party/.test(await a.locator('.ma .wm[data-welt="piraten"]').innerText()) && await a.locator('[data-ma="piraten"] [data-konto="anmelden"]').count()===1 && await a.locator('[data-ma="piraten"] [data-ma-teilen]').count()===0 && await a.locator('[data-ma="einhorn"] [data-ma-teilen]').count()===3, 'Jede Karte in ihrer Farbwelt; nicht gesicherte Party bietet „Party sichern“ statt Links');
    const vp=a.viewportSize(); await a.setViewportSize({width:390, height:844}); await a.waitForTimeout(200);
    pruefe(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('.ma .ma-wz, .ma .ma-wz *')].every(x=>{ const r=x.getBoundingClientRect(); return !r.width || (r.left>=0 && r.right<=innerWidth+0.5); })), '390 px: alles untereinander, nichts ragt heraus');
    if(process.env.BILD) await a.screenshot({path:process.env.BILD, fullPage:true});
    await a.setViewportSize(vp);
    await a.evaluate(()=>localStorage.removeItem('sj.party.piraten'));
  }
  await a.goto(B+'index.html'); await a.waitForSelector('.handy .wm[data-welt="einhorn"]');
  await a.click('.handy .wm[data-welt="einhorn"] .m-weiter'); await a.waitForSelector('#s-karten');
  pruefe(/party\.html\?thema=einhorn#s-karten$/.test(a.url()), '„Weiter“ springt direkt in den Schritt');

  // Ohne Party und ohne Anmeldung: Abenteuer als Kacheln, Kreis lädt zum Anmelden ein
  const n=await geraet(); await n.goto(B+'index.html'); await n.waitForSelector('.handy .kachel[data-welt="einhorn"]');
  pruefe(await n.locator('.handy .wm[data-welt="einhorn"]').count()===0 && (await n.locator('.kopfzeile .kopf-konto').innerText()).trim()==='Anmelden', 'Ohne Party: Abenteuer als Kachel, Knopf „Anmelden“ (UNICORN-176)');
  await n.click('.kopfzeile .kopf-konto'); await n.waitForSelector('dialog.konto-dlg[open] #kd-mail');
  pruefe(true, '„Anmelden“ öffnet gleich das Anmelde-Fenster');
  await n.goto(B+'einstellungen.html'); await n.waitForSelector('#mails [data-konto="anmelden"]'); pruefe(/braucht ihr ein Konto/.test(await n.locator('#mails').innerText()) && await n.locator('#mails input').count()===0, 'Einstellungen ohne Anmeldung: Mails erklären das Konto und bieten „Anmelden“ an');
  await n.goto(B+'index.html#/meine'); await n.waitForSelector('.ma');
  pruefe(/Noch nichts angefangen/.test(await n.locator('.ma').innerText()) && await n.locator('.ma [data-konto="anmelden"]').count()===1, 'Meine Abenteuer ohne Anmeldung und ohne Party: ein Satz und „Anmelden“');
  await n.click('.ma [data-konto="anmelden"]'); await n.waitForSelector('dialog.konto-dlg[open] #kd-mail'); pruefe(true, '„Anmelden“ unter „Meine Abenteuer“ öffnet das Anmelde-Fenster');

  // Server kennt die Funktion nicht (oder kein Netz): alter Weg über WhatsApp bleibt
  ohneAntwortFunktion=true;
  const g3=await geraet(); await g3.goto(einladung); await g3.waitForSelector('#kind');
  await g3.fill('#kind','Lena'); await g3.click('[data-sag="1"]'); await g3.waitForSelector('[data-gewaehlt="ja"]');
  pruefe(await g3.locator('#kind').count()===0 && /wa\.me/.test(await g3.locator('[data-gewaehlt="ja"]').getAttribute('href')), 'Klappt der Server nicht: Antwort über WhatsApp wie bisher');
  ohneAntwortFunktion=false;
  // Ohne Server: Einladung mit Daten im Link wie bisher
  const o=await geraet(false); await o.goto(B); await o.evaluate(([p,pl])=>{ localStorage.setItem('sj.party.einhorn',JSON.stringify(p)); localStorage.setItem('sj.plan.einhorn',JSON.stringify(pl)); }, [party, plan]);
  const alt=await o.evaluate(()=>Party.einladungsLink(Party.lesen('einhorn'), Party.plan('einhorn')));
  await o.goto(alt); await o.waitForSelector('#antwort');
  pruefe(await o.locator('#kind').count()===0 && await o.locator('[data-gewaehlt="ja"]').count()===1, 'Ohne Server: kein Namensfeld, Antwort wie bisher');
  await o.goto(B+'index.html'); await o.waitForSelector('.handy .wm[data-welt="einhorn"]');
  pruefe(await o.locator('.kopfzeile .kopf-konto').evaluate(e=>e.hidden) && await o.locator('[data-konto="anmelden"]').count()===0, 'Ohne Server: kein Konto-Knopf, nichts zum Anmelden (UNICORN-176)');

  pruefe(errs.length===0, 'keine Seitenfehler '+errs.join(' | '));
  console.log(fehler?fehler+' FEHLER':'ALLES OK'); await b.close(); process.exit(fehler?1:0);
})();
