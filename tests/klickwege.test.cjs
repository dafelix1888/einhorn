// Klickwege (UNICORN-25): „Zurück“ geht einen Schritt zurück, „Zuhause“ ist Party oder Landingpage, nie der Katalog.
const { chromium } = require('playwright');
const B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
const W=B.replace(/app\/$/,'');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const PLAN={format:1, thema:'einhorn', stationen:[{lat:53.55,lon:9.99},{lat:53.551,lon:9.991},{lat:53.552,lon:9.992}], strecke:900, adresse:'Musterweg 1'};
const PARTY={format:1, thema:'einhorn', kind:{name:'Mia', alter:5}, datum:'2030-06-01', start:'15:00', kinder:6, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, erledigt:{}, einkauf:{}};
const pfad=u=>{ const x=new URL(u); return x.pathname.replace(/^\/app\//,'')+x.search; };
(async()=>{
  const b=await chromium.launch(), errs=[];
  async function neu(daten){
    const c=await b.newContext({viewport:{width:393,height:852}});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.addInitScript(d=>{ if(sessionStorage.getItem('__init')) return; sessionStorage.setItem('__init','1'); localStorage.clear(); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, daten||{});
    const p=await c.newPage(); p.on('pageerror',e=>errs.push(p.url()+': '+e.message)); return p;
  }
  async function klick(p, sel){ await Promise.all([p.waitForNavigation({timeout:8000}).catch(()=>{}), p.locator(sel).first().click()]); await p.waitForLoadState('domcontentloaded'); }

  // 1) Neuer Besucher: Landing → Planer → Zurück = Landing
  let p=await neu();
  await p.goto(B+'landing.html'); await klick(p,'main:not([hidden]) a.cta');
  ok(pfad(p.url()).startsWith('planer.html'), 'Landing → Planer');
  await klick(p,'#zurueck-eingabe');
  ok(pfad(p.url()).startsWith('landing.html'), 'Planer Zurück → Landingpage (nicht Katalog)');

  // 2) Planer direkt geöffnet (ohne Verlauf), keine Party → Übersicht, nie eine Landingpage, von der man nicht kam (UNICORN-346, A9 Punkt 4)
  p=await neu(); await p.goto(B+'planer.html?thema=einhorn'); await klick(p,'#zurueck-eingabe');
  ok(new URL(p.url()).pathname==='/app/', 'Planer ohne Verlauf → Übersicht ('+pfad(p.url())+')');
  // 2a) Aus der Übersicht in den Planer: „Zurück“ führt in die Übersicht (UNICORN-346)
  p=await neu(); await p.goto(B); await p.locator('.kachel[data-welt="einhorn"] h3 >> visible=true').first().click();   // seit UNICORN-541 stehen neue Besucher vor Kacheln
  await p.waitForSelector('a[href^="planer.html?thema=einhorn"]', {state:'attached', timeout:10000}).catch(()=>{});
  await p.evaluate(()=>{ const a=[...document.querySelectorAll('a[href^="planer.html?thema=einhorn"]')][0]; if(a) a.click(); }); await p.waitForURL(/planer\.html/, {timeout:8000}).catch(()=>{});
  ok(pfad(p.url()).startsWith('planer.html'), 'Übersicht → Kachel → Planer');
  await p.waitForSelector('#zurueck-eingabe'); await klick(p,'#zurueck-eingabe');
  ok(new URL(p.url()).pathname==='/app/', 'Übersicht → Planer → Zurück = Übersicht ('+pfad(p.url())+')');

  // 2b) Abenteuer mit eigener Landingpage unter /<thema>/ (UNICORN-322): „Zurück“ und Gäste-Links führen dorthin
  const fs=require('fs'), R=require('path').join(__dirname,'..');
  const eigene=JSON.parse(fs.readFileSync(R+'/app/themen/index.json','utf8')).themen.filter(t=>t.status==='verfuegbar' && fs.existsSync(R+'/'+t.id+'/index.html') && fs.readFileSync(R+'/'+t.id+'/index.html','utf8').includes('planer.html?thema='+t.id)).map(t=>t.id);
  ok(['piraten','dino','ritter'].every(x=>eigene.includes(x)), 'Eigene Landingpage: '+eigene.join(', '));
  for(const id of eigene){
    const zu=async(wo)=>{ await p.waitForURL(u=>u.pathname==='/'+id+'/', {timeout:8000}).catch(()=>{}); ok(new URL(p.url()).pathname==='/'+id+'/', id+': '+wo+' → /'+id+'/ ('+new URL(p.url()).pathname+')'); };
    p=await neu(); await p.goto(W+id+'/', {waitUntil:'domcontentloaded'}); await klick(p,'a.cta[href*="planer"]');
    ok(pfad(p.url()).startsWith('planer.html') && p.url().includes('thema='+id), id+': Landingpage → Planer');
    await klick(p,'#zurueck-eingabe'); await zu('Planer Zurück');
    p=await neu(); await p.goto(B+'planer.html?thema='+id); await klick(p,'#zurueck-eingabe'); ok(new URL(p.url()).pathname==='/app/', id+': Planer ohne Verlauf → Übersicht');
    p=await neu(); await p.goto(B+'party.html?thema='+id); await p.waitForSelector('a[data-zurueck]'); await klick(p,'a[data-zurueck]'); await p.waitForURL(u=>u.pathname==='/app/', {timeout:8000}).catch(()=>{}); ok(new URL(p.url()).pathname==='/app/', id+': „Eure Party“ ohne Verlauf → Übersicht');
    const link=d=>'?e='+Buffer.from(JSON.stringify(d)).toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    const gast=t=>link({t, n:'Mia', a:5, d:'2030-06-01', s:'15:00', w:'bei uns', b:'17:30', o:'draussen'});
    for(const t of id===eigene[0] ? [id,'einhorn'] : [id]){   // das Einhorn reicht einmal
      const ziel='/'+t+'/', hat=async(adresse,utm)=>{ p=await neu({['sj.party.'+t]:Object.assign({},PARTY,{thema:t})}); await p.goto(B+adresse); const a=p.locator('a[href*="utm_source='+utm+'"]').first(); await a.waitFor({timeout:8000}).catch(()=>{});
        const h=await a.evaluate(x=>x.href).catch(()=>''); ok(h && new URL(h).pathname===ziel, t+': Gäste-Link auf '+adresse.split('?')[0]+' → '+ziel+' ('+h+')'); };
      await hat('einladung.html'+gast(t),'einladung'); await hat('danke.html'+gast(t),'danke'); await hat('vorausgeher.html?thema='+t,'vorausgeher');
    }
  }

  // 3) Route da, keine Party: Party anlegen: Zurück → Planer; Eingaben bleiben
  p=await neu({'sj.plan.einhorn':PLAN});
  await p.goto(B+'planer.html?thema=einhorn'); await p.goto(B+'party.html?thema=einhorn'); await p.waitForSelector('#name');
  await p.fill('#name','Mia');
  await klick(p,'a[data-zurueck]');
  ok(pfad(p.url()).startsWith('planer.html'), 'Party anlegen: Zurück → Planer');
  await p.goto(B+'party.html?thema=einhorn'); await p.waitForSelector('#name');
  ok(await p.inputValue('#name')==='Mia', 'Eingabe im Assistenten bleibt erhalten');

  // 4) Party anlegen ist eine Seite (UNICORN-446): Browser-Zurück führt davor, Eingaben überleben; „Party ändern“ ist ein Schritt im Verlauf
  await p.fill('#alter','5'); await p.fill('#datum','2030-06-01');
  await p.goBack(); await p.waitForURL(u=>!/party\.html/.test(u.href), {timeout:8000}).catch(()=>{}); await p.goForward(); await p.waitForSelector('#name');
  ok(await p.inputValue('#name')==='Mia' && await p.inputValue('#alter')==='5' && await p.inputValue('#datum')==='2030-06-01', 'Browser-Zurück und wieder vor: Eingaben noch da');
  await p.click('#weiter'); await p.waitForSelector('.held');
  await p.click('#aendern'); await p.waitForSelector('#name'); await p.fill('#name','Ben'); await p.goBack(); await p.waitForSelector('.held');
  ok(pfad(p.url()).startsWith('party.html') && /Mias/.test(await p.innerText('.held h1')), 'Party ändern, Browser-Zurück → Übersicht, nichts geändert');
  await p.click('#aendern'); await p.waitForSelector('#name'); await p.fill('#name','Ben'); await p.click('#weiter'); await p.waitForSelector('.held');
  ok(/Bens/.test(await p.innerText('.held h1')) && !/#aendern/.test(p.url()), 'Party ändern, Speichern → Übersicht mit neuem Namen');

  // Startadresse (HPM-2 A9 Punkt 3, A11, UNICORN-440): zeigt immer die Startseite; Begonnenes steht im Menü oben rechts (UNICORN-496),
  // ein Tipp öffnet es, einer führt genau dorthin. startWeiter(p) öffnet die Startadresse, prüft die Startseite und tippt auf „Weiter“.
  async function startWeiter(p, opt){
    await p.goto(W, opt); await p.waitForSelector('.karte-wahl', {timeout:10000});
    const z=p.locator('[data-weiter]:not([hidden]) a').first(); await z.waitFor({state:'attached', timeout:5000}).catch(()=>{});
    if(!await z.count()) return null;
    await p.click('#kopf-konto'); await z.click(); await p.waitForURL(u=>u.pathname.startsWith('/app/'), {timeout:8000}).catch(()=>{});
    return pfad(p.url());
  }
  // 5) Party da: Startseite mit „Weiter“ → Party-Übersicht; Übersicht ohne „← Alle Abenteuer“, Planer-Zurück → Party
  p=await neu({'sj.plan.einhorn':PLAN, 'sj.party.einhorn':PARTY});
  ok(String(await startWeiter(p)).startsWith('party.html?thema=einhorn'), 'Startadresse mit Party → Startseite, „Weiter“ → Party-Übersicht');
  await p.waitForSelector('#seite .held, #seite .oben', {timeout:10000}).catch(()=>{});   // „Schatzweg“ steht jetzt in der Kopfzeile (UNICORN-176)
  ok(!/← Alle Abenteuer/.test(await p.locator('#seite').innerText()) && await p.locator('a[href="./#/alle"]', {hasText:'Alle Abenteuer'}).count()>0, 'Übersicht: Katalog nur als eigener Link');
  await p.goto(B+'planer.html?thema=einhorn'); await klick(p,'#zurueck-karte');
  ok(pfad(p.url()).startsWith('party.html'), 'Planer Zurück mit Party → Party');

  // 6) Startadresse: nur Route → „Weiter“ zum Assistenten; nichts → Startseite (Parameter bleiben, UNICORN-365); #tour → Spiel
  p=await neu({'sj.plan.einhorn':PLAN});
  ok(/^party\.html/.test(String(await startWeiter(p))), 'Startadresse mit Route → Startseite, „Weiter“ → Party-Assistent');
  p=await neu(); await p.goto(W+'?utm_source=test'); await p.waitForSelector('.karte-wahl');
  ok(/utm_source=test/.test(p.url()) && /\/(index\.html)?$/.test(new URL(p.url()).pathname), 'Startadresse neu → Startseite mit Parametern');
  // A11/A12: „Mehr dazu“ beim Einhorn → Einhorn-Seite /einhorn/
  await klick(p,'.zeile[data-welt="einhorn"] a.ganz'); await p.waitForURL(/\/einhorn\//);
  ok(new URL(p.url()).pathname==='/einhorn/', 'Startseite: „Mehr dazu“ beim Einhorn → /einhorn/');
  p=await neu(); await p.goto(W+'#tour', {waitUntil:'commit'}); await p.waitForURL(/spiel\.html/, {waitUntil:'commit'});
  ok(true, 'alter #tour-Link → Spiel');

  // 6b) Wichtel begonnen (UNICORN-204): Startadresse → Wichtel-Seite; nur angesehen (Schritt 0) → Landingpage; Party geht vor
  const tagK=n=>new Date(Date.now()+n*864e5).toLocaleDateString('sv');
  const WICHTEL={schritt:5, paket:'ganz', nr:[1,2,3,4,5,6,7,8], szenario:'gemischt', erster:tagK(-10), letzter:tagK(13), eigene:{}, vorbNr:null};   // Finale noch vorn: Wichtel läuft (seit UNICORN-454 endet er mit dem letzten Tag)
  p=await neu({'sj.wichtel':WICHTEL});
  ok(/^wichtel-kind\.html\?nr=\d$/.test(await startWeiter(p)), 'Startadresse mit Wichtel-Stand → Startseite, „Weiter“ → die Geschichte aus der Stand-Zeile, wie in der Übersicht (UNICORN-454)');
  ok(await p.evaluate(()=>{ const s=document.createElement('script'); s.src='weg.js'; document.head.appendChild(s); return new Promise(r=>{ s.onload=()=>r(Weg.heim()); }); })==='wichtel.html', 'Zuhause mit Wichtel-Stand, ohne Party → Wichtel-Seite');
  p=await neu({'sj.wichtel':Object.assign({}, WICHTEL, {schritt:0})}); await p.goto(W, {referer:W+'ideen/'}); await p.waitForSelector('.karte-wahl');   // von der eigenen Seite: auch in der Wichtel-Saison Startseite (UNICORN-212, UNICORN-365)
  ok(/\/(index\.html)?$/.test(new URL(p.url()).pathname), 'Startadresse mit Wichtel nur angesehen (Schritt 0) → Startseite');
  p=await neu({'sj.wichtel':WICHTEL, 'sj.party.einhorn':PARTY});
  ok(String(await startWeiter(p)).startsWith('party.html?thema=einhorn'), 'Startadresse mit Wichtel und Einhorn-Party → „Weiter“ zur Party (wie bisher)');
  ok(await p.evaluate(()=>Weg.heim())==='party.html?thema=einhorn', 'Zuhause mit Party bleibt Party');

  // 6d) Weitermachen (UNICORN-346, HPM-2 A9 Punkt 1 und 3): Wichtel bei Geschichte 4 und Einhorn-Route begonnen.
  // Startadresse öffnet das zuletzt Benutzte; von der Eltern-Seite zurück an die Wichtel-Stelle: mit dem Haus-Zeichen
  // in 2 Tipps (Start, „Weiter“), über „Alle Abenteuer“ auch in 2 (seit UNICORN-546 die Liste, die Stand-Zeile der Kachel führt weiter).
  for(const angemeldet of [false, true]){
    const wo=angemeldet ? ' (angemeldet)' : ' (abgemeldet)';
    const stand={'sj.wichtel':WICHTEL, 'sj.wichtel.gespielt':[1,2,3], 'sj.plan.einhorn':PLAN};
    if(angemeldet) stand['sj.konto']={access_token:'AT-t', refresh_token:'RT-t', ablauf:Date.now()+3600e3, email:'test@example.org', id:'U-t'};
    p=await neu(stand);
    await p.goto(B+'wichtel.html'); await p.waitForTimeout(150); await p.goto(B+'planer.html?thema=einhorn'); await p.waitForTimeout(150);
    await startWeiter(p);
    ok(pfad(p.url())==='party.html?thema=einhorn', 'Startadresse: zuletzt Einhorn benutzt → Einhorn an der letzten Stelle'+wo+' ('+pfad(p.url())+')');
    await p.goto(B+'wichtel.html'); await p.waitForTimeout(150); await startWeiter(p);
    ok(/^wichtel(-kind)?\.html/.test(pfad(p.url())), 'Startadresse: zuletzt Wichtel benutzt → Wichtel, nicht mehr fest die Party'+wo+' ('+pfad(p.url())+')');
    const l=await p.evaluate(()=>window.Weitermachen && Weitermachen.liste().map(x=>x.id+'|'+x.adresse+'|'+x.text));
    ok(l && l.length===2 && /^wichtel\|wichtel-kind\.html\?nr=\d\|3 von 8/.test(l[0]) && /^einhorn\|party\.html\?thema=einhorn\|/.test(l[1]), 'Weitermachen.liste: zuletzt Benutztes zuerst, Stelle als Text und Adresse'+wo+' ('+(l||[]).join(' / ')+')');
    // „Alle Abenteuer“ auf der Einhorn-Seite öffnet die Liste, die Kachel zeigt den Stand, ihr Steckbrief „Weiter“
    await p.goto(B+'planer.html?thema=einhorn'); await p.waitForSelector('.kopfzeile .kopf-link', {timeout:10000}).catch(()=>{});
    await p.evaluate(()=>document.querySelector('.kopfzeile .kopf-link').click());
    await p.waitForURL(u=>u.pathname==='/app/' && u.hash==='#/alle', {timeout:8000}).catch(()=>{});
    const kStand=await p.locator('.kachel[data-kachel="wichtel"] .stand').innerText({timeout:10000}).catch(()=>''); await p.locator('.kachel[data-kachel="wichtel"] h3').click();
    const sbText=await p.locator('#jetzt .sb-fuss a.voll').innerText({timeout:10000}).catch(()=>''), sbZiel=await p.locator('#jetzt .sb-fuss a.voll').getAttribute('href').catch(()=>''); await p.goBack().catch(()=>{});
    const zeilen=await p.evaluate(()=>[...document.querySelectorAll('#alle-kacheln .kachel')].map(k=>{ const b=k.querySelector('[data-k-weiter]'), r=b&&b.getBoundingClientRect(); return [k.dataset.kachel, b?b.dataset.kWeiter:'', !b||r.height>=43.5&&b.scrollWidth<=b.clientWidth+1]; }));
    ok(zeilen.filter(z=>z[1]).map(z=>z[0]).sort().join()==='einhorn,wichtel' && zeilen.every(z=>z[2]), 'Liste: nur Begonnenes hat eine Zeile zum Weitermachen, groß genug für den Finger'+wo);
    await p.locator('.kachel[data-kachel="wichtel"] [data-k-weiter]').click(); await p.waitForURL(/wichtel-kind/, {timeout:8000}).catch(()=>{});
    ok(/3 von 8/.test(kStand) && /^Weiter/.test(sbText) && pfad(p.url())===sbZiel && /^wichtel-kind\.html\?nr=\d$/.test(sbZiel), '2 Tipps über die Liste: „Alle Abenteuer“, „'+kStand.replace(/\s+/g,' ')+'“, dieselbe Stelle wie im Steckbrief'+wo+' ('+pfad(p.url())+')');
    await p.goto(B+'papier.html?thema=einhorn'); await p.waitForSelector('.heim-link'); await p.click('.heim-link'); await p.waitForURL(u=>u.pathname==='/app/' && !u.hash, {timeout:8000}).catch(()=>{});
    // Karte unter „Weitermachen“ (UNICORN-347): „Weiter“ öffnet die Geschichte, die die Stand-Zeile nennt
    const WK='.handy .auch .klein-karte[data-welt="wichtel"]';   // seit UNICORN-430 klein unter „Auch angefangen“ (die große Karte gehört der nächsten Party)
    await p.waitForSelector(WK+' a.knopf', {timeout:10000}).catch(()=>{});
    const karte=await p.locator(WK).first().innerText().catch(()=>''), weiter=await p.locator(WK+' a.knopf').first().innerText().catch(()=>'');
    const nr=(/Geschichte (\d)/.exec(await p.locator(WK+' .kk-stand').innerText().catch(()=>''))||[])[1];
    await klick(p, WK+' a.knopf');
    ok(nr && pfad(p.url())==='wichtel-kind.html?nr='+nr && weiter==='Weiter: Geschichte '+nr+' ansehen' && /3 von 8/.test(karte), '2 Tipps zurück an die Wichtel-Stelle: Haus-Zeichen, „Weiter: Geschichte '+nr+' ansehen“'+wo+' ('+pfad(p.url())+')');
  }

  // 6c) Wichtel abgeschlossen (UNICORN-220): alles gespielt → Schluss-Karte oben in „Vorbereiten“ → 1 Tipp zu „Alle Abenteuer“
  const ALLE=[1,2,3,4,5,6,7,8];
  p=await neu({'sj.wichtel':WICHTEL, 'sj.wichtel.gespielt':ALLE}); await p.goto(B+'wichtel.html?fertig=8');
  await p.waitForSelector('#abschluss:not([hidden])', {timeout:10000}).catch(()=>{});
  ok(await p.locator('#abschluss').isVisible() && /Alle Bommel an der Kette!/.test(await p.locator('#abschluss').innerText()), 'Alles gespielt, „Fertig“ → Schluss-Karte sichtbar');
  ok(await p.locator('#abschluss-kette i').count()===8, 'Schluss-Karte: 8 Bommel an der Kette');
  const oben=await p.evaluate(()=>{ const a=document.getElementById('abschluss').getBoundingClientRect(), l=document.getElementById('vorb').getBoundingClientRect(); return a.top<l.top && a.top<window.innerHeight; });
  ok(oben, 'Schluss-Karte steht über der Liste und im ersten Bild');
  ok(!(await p.locator('#laden').isVisible()) && !(await p.locator('#vorb-material').isVisible()) && !(await p.locator('#vorb-weg-aendern').isVisible()) && !(await p.locator('#vorb-naechste').isVisible()), 'Fertig: Material, „Alles herunterladen“ und „Nächste Geschichte“ weg');
  ok(await p.locator('#vorb li').count()===8, 'Fertig: Liste der Geschichten bleibt zum Wiederansehen');
  ok(await p.locator('#abschluss-feedback').isVisible(), 'Fertig ohne Feedback: „Wie hat euch Bommi gefallen?“ da');
  const hoehe=await p.locator('#abschluss-weiter').evaluate(e=>e.getBoundingClientRect().height);
  ok(hoehe>=48, 'Hauptknopf mindestens 48 px hoch ('+hoehe+')');
  // Weitersagen (UNICORN-233): unter dem Hauptknopf, zweitrangig, 44 px, ragt auf dem Handy nicht heraus; zählt wichtel_shared mit ort geschichte8
  const wz=await p.evaluate(()=>{ const w=document.getElementById('abschluss-weitersagen'), r=w.getBoundingClientRect(), h=document.getElementById('abschluss-weiter').getBoundingClientRect();
    return { h:r.height, unter:r.top>=h.bottom+8, drin:r.left>=0 && r.right<=window.innerWidth, leer:w.classList.contains('leer'), sichtbar:!w.hidden && r.height>0 }; });
  ok(wz.sichtbar && wz.leer && wz.h>=44 && wz.unter && wz.drin, 'Schluss-Karte: „Anderen Familien von Bommi erzählen“ unter dem Hauptknopf, 44 px, passt ('+wz.h+')');
  await p.evaluate(()=>{ window.__mk=[]; window.marketer={track:(n,q)=>window.__mk.push([n,q])}; navigator.share=d=>{ window.__geteilt=d; return Promise.resolve(); }; });
  await p.locator('#abschluss-weitersagen').click();
  const wg=await p.evaluate(()=>({ d:window.__geteilt, mk:window.__mk }));
  ok(wg.d && wg.d.url==='https://schatzweg.de/wichtel/?utm_source=empfehlung&utm_campaign=weitersagen&utm_content=geschichte8', 'Schluss-Karte teilt die Landingpage mit Herkunft empfehlung');
  ok(wg.mk.some(e=>e[0]==='wichtel_shared' && e[1].ort==='geschichte8' && e[1].produkt==='wichtel'), 'wichtel_shared mit ort geschichte8');
  await klick(p, '#abschluss-weiter');
  ok(new URL(p.url()).pathname==='/app/', '„Weitere Abenteuer entdecken“ → Alle Abenteuer ('+pfad(p.url())+')');
  p=await neu({'sj.wichtel':WICHTEL, 'sj.wichtel.gespielt':ALLE, 'sj.wichtel.feedback':1}); await p.goto(B+'wichtel.html#vorbereiten');
  await p.waitForSelector('#abschluss:not([hidden])', {timeout:10000}).catch(()=>{});
  ok(await p.locator('#abschluss').isVisible() && !(await p.locator('#abschluss-feedback').isVisible()), 'Feedback schon gegeben: Schluss-Karte ohne Feedback-Frage');
  p=await neu({'sj.wichtel':WICHTEL, 'sj.wichtel.gespielt':[1,2,3,4,5,6,7]}); await p.goto(B+'wichtel.html#vorbereiten');
  await p.waitForSelector('#vorb li', {timeout:10000}).catch(()=>{});
  ok(!(await p.locator('#abschluss').isVisible()) && await p.locator('#vorb-naechste').isVisible() && await p.locator('#vorb-material').isVisible(), 'Eine Geschichte offen: keine Schluss-Karte, Seite wie bisher');

  // 7) Katalog: „Party planen“ ohne Party startet mit dem Planer, mit Route „Weiter zur Party“ statt „Spiel öffnen“
  p=await neu(); await p.goto(B); await p.locator('.kachel[data-welt="einhorn"] h3 >> visible=true').first().click();
  await p.waitForFunction(()=>[...document.querySelectorAll('a')].some(a=>/Route planen/.test(a.textContent+a.getAttribute('aria-label'))), null, {timeout:8000}).catch(()=>{});   // Katalog baut sich nach dem Laden auf, feste 400 ms reichten auf GitHub nicht immer
  const hrefs=await p.$$eval('a', as=>as.filter(a=>/Route planen/.test(a.textContent+a.getAttribute('aria-label'))).map(a=>a.getAttribute('href')));
  ok(hrefs.length>0 && hrefs.every(h=>/^planer\.html/.test(h)), 'Katalog „Route planen“ → Planer ('+hrefs.length+')');
  p=await neu({'sj.plan.einhorn':PLAN}); await p.goto(B); await p.waitForTimeout(400);
  const mitRoute=await p.$$eval('a', as=>as.filter(a=>/Route planen|Party anlegen|Weiter zur Party|Spiel öffnen/.test(a.textContent+(a.getAttribute('aria-label')||''))).map(a=>a.getAttribute('href')));
  ok(mitRoute.some(h=>/^party\.html/.test(h)) && mitRoute.every(h=>/^party\.html/.test(h) || !/thema=einhorn/.test(h) && /^planer\.html/.test(h)), 'Katalog mit Einhorn-Route: Einhorn → Party, andere Abenteuer → Planer, kein „Spiel öffnen“ ('+mitRoute.join(', ')+')');

  // 7b) Landingpage „Meine Party“ (MAR-58): ohne Party → Auswahl Anmelden/Neue Party; mit Party → Übersicht
  p=await neu(); await p.goto(B+'landing.html'); await klick(p,'.kopfzeile a[data-ziel="meine_party"]');
  await p.waitForSelector('#holen', {timeout:8000}).catch(()=>{});
  ok(pfad(p.url()).startsWith('party.html') && await p.locator('#holen').count()===1, 'Landing „Meine Party“ ohne Party → Anmelden und Party holen');
  ok(await p.locator('a[href^="planer.html"]', {hasText:'Neue Party planen'}).count()===1, 'Auswahl bietet „Neue Party planen“ → Planer');
  p=await neu({'sj.party.einhorn':PARTY}); await p.goto(B+'landing.html'); await klick(p,'.kopfzeile a[data-ziel="meine_party"]');
  await p.waitForSelector('#seite .held, #seite .oben', {timeout:10000}).catch(()=>{});   // „Schatzweg“ steht jetzt in der Kopfzeile (UNICORN-176)
  ok(/Mias Einhorn/.test(await p.locator('#seite').innerText()), 'Landing „Meine Party“ mit Party → Party-Übersicht');

  // 8) Impressum: Zurück → vorige Seite bzw. Landingpage
  p=await neu(); await p.goto(B+'landing.html'); await p.goto(B+'impressum.html'); await klick(p,'a[data-zurueck]');
  ok(/\/(app\/landing\.html|einhorn\/)/.test(p.url()), 'Impressum Zurück → Landingpage ('+new URL(p.url()).pathname+')');
  // 8b) Von der Wichtel-Landingpage: Impressum/Datenschutz → Zurück → wieder /wichtel/ (UNICORN-236, HPM-2 A5)
  for(const s of ['impressum','datenschutz']){
    p=await neu(); await p.goto(W+'wichtel/', {waitUntil:'domcontentloaded'});
    await klick(p,'nav[aria-label="Rechtliches"] a[href$="'+s+'.html"]');
    ok(pfad(p.url()).startsWith(s+'.html'), '/wichtel/ → '+s);
    await klick(p,'a[data-zurueck]');
    ok(new URL(p.url()).pathname==='/wichtel/', s+' Zurück → /wichtel/ ('+new URL(p.url()).pathname+')');
  }

  // 9) Haus-Zeichen: immer zum Start der App, auch mit Party (UNICORN-546, vorher zur Party); zur Party führt links „← Zur Party“
  p=await neu({'sj.party.einhorn':PARTY, 'sj.plan.einhorn':PLAN}); await p.goto(B+'bereit.html?thema=einhorn');
  await p.waitForSelector('a.heim-link', {timeout:90000}); ok(await p.getAttribute('a.heim-link','href')==='./' && await p.getAttribute('a.heim-link','aria-label')==='Zum Start' && /Zur Party/.test(await p.innerText('#zurueck')), 'Bereit: Haus-Zeichen → Start der App, daneben „← Zur Party“');

  // 10) Gäste und Helfer: nie Katalog, auch keine Kopfzeile (UNICORN-25, UNICORN-176).
  for(const s of ['einladung.html','vorausgeher.html','spiel.html?thema=einhorn']){
    const q=await neu(); await q.goto(B+s, {waitUntil:'domcontentloaded'}); await q.waitForTimeout(800);
    const kat=await q.$$eval('a', as=>as.filter(a=>a.offsetParent!==null && /^(\.\/|index\.html|\/app\/(index\.html)?)(#|$)/.test(a.getAttribute('href')||'')).length);
    ok(kat===0, s+': kein sichtbarer Link in den Katalog');
    ok(await q.locator('.kopfzeile').count()===0, s+': keine Kopfzeile');
  }
  // 11) Spiel ohne Party: unten „Party planen“ (UNICORN-71); mit Party zeigt es auf die Party
  p=await neu(); await p.goto(B+'spiel.html?thema=einhorn', {waitUntil:'domcontentloaded'}); await p.waitForTimeout(800);
  const ohne=await p.locator('#erw-portal').evaluate(e=>({hidden:e.hidden, href:e.getAttribute('href'), t:e.querySelector('b').textContent}),null,{timeout:90000});
  ok(!ohne.hidden && /party\.html\?thema=einhorn/.test(ohne.href) && ohne.t==='Party planen', 'Spiel ohne Party: unten „Party planen“ ('+ohne.t+')');
  ok(await p.locator('#btn-erw svg path').getAttribute('d')==='M4 7h16M4 12h16M4 17h16', 'Menü-Knopf: drei Striche statt Schloss');
  p=await neu({'sj.party.einhorn':PARTY}); await p.goto(B+'spiel.html?thema=einhorn', {waitUntil:'domcontentloaded'}); await p.waitForTimeout(800);
  ok(/party\.html\?thema=einhorn/.test(await p.getAttribute('#erw-portal','href',{timeout:90000})), 'Spiel mit Party: „Zur Party“ → Party');

  // 12) Abenteuer-Seite auf dem Handy (UNICORN-252, UNICORN-417): Knopfzeile mit und ohne Party sauber, kein Umbruch.
  // Oben Hauptknopf gefüllt und „▶ Trailer ansehen“, ohne Scrollen bei 390 × 664; genau ein Knopf startet den Trailer, kein ▶ führt woanders hin.
  const thx=JSON.parse(require('fs').readFileSync(require('path').join(__dirname,'..','app/themen/index.json'),'utf8')).themen;
  for(const [name,daten,thId] of [['ohne Party',{},'einhorn'],['mit Party',{'sj.party.einhorn':PARTY},'einhorn'],['Piraten',{},'piraten'],['Dino',{},'dino'],['Ritter',{},'ritter']]){
    const th=thx.find(x=>x.id===thId); if(!th || th.status!=='verfuegbar'){ continue; }
    const c=await b.newContext({viewport:{width:390,height:664}}); await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.addInitScript(d=>{ if(sessionStorage.getItem('__init')) return; sessionStorage.setItem('__init','1'); localStorage.clear(); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, daten);
    const q=await c.newPage(); await q.goto(B+'index.html#/abenteuer/'+thId); await q.waitForSelector('.aktion .voll',{timeout:15000});
    const m=await q.evaluate(()=>{ const z=document.querySelector('.aktion').getBoundingClientRect(), H=innerHeight, sicht=e=>{ const r=e && e.getBoundingClientRect(); return !!r && r.top>=0 && r.bottom<=H; };
      const pl=[...document.querySelectorAll('.aktion .pille')].map(e=>{ const r=e.getBoundingClientRect(), lh=parseFloat(getComputedStyle(e).lineHeight)||parseFloat(getComputedStyle(e).fontSize)*1.4; return {h:r.height, zeilen:e.scrollHeight>e.clientHeight+1 || (r.height-2-parseFloat(getComputedStyle(e).paddingTop)-parseFloat(getComputedStyle(e).paddingBottom))>lh*1.5, rechts:r.right}; });
      const haupt=document.querySelector('.aktion a.voll'), probe=document.querySelectorAll('#haupt #probe, #haupt [data-probe]');
      const play=[...document.querySelectorAll('#haupt svg path[d="M7 4v16l13-8z"]')].map(x=>x.closest('a,button'));
      return {pl, rand:z.right, merken:!!document.querySelector('.aktion [data-merken]'), haupt:haupt && haupt.textContent.trim(), hauptSicht:sicht(haupt),
        probe:probe.length, probeText:probe[0] && probe[0].textContent.trim(), probeSicht:sicht(probe[0]), playFalsch:play.filter(k=>!k || k.tagName==='A' || k.id!=='probe').length, runde:document.querySelectorAll('#haupt .gross').length}; });
    ok(m.haupt===(name==='mit Party'?'Zur Party':'Route planen') && m.hauptSicht && m.probe===1 && /^(Trailer ansehen|Hörprobe)$/.test(m.probeText||'') && m.probeSicht, 'Abenteuer-Seite '+name+': „'+m.haupt+'“ und „▶ '+m.probeText+'“ ohne Scrollen bei 390 × 664');
    ok(m.playFalsch===0 && m.runde===0, 'Abenteuer-Seite '+name+': ▶ nur am Knopf, der abspielt, kein runder Knopf mehr');
    ok(m.pl.every(x=>x.h>=44 && !x.zeilen && x.rechts<=m.rand), 'Abenteuer-Seite '+name+': Knöpfe einzeilig, mind. 44 px hoch, nichts ragt heraus ('+m.pl.map(x=>Math.round(x.h)).join('/')+')');
    ok(name==='mit Party' ? !m.merken : m.merken, 'Abenteuer-Seite '+name+': „Merken“ '+(name==='mit Party'?'ausgeblendet':'da'));
    await c.close();
  }

  // 12b) Landingpages zeigen Begonnenen „Weiter“ mit der Stelle (MAR-150, HPM-2 A9 Punkt 5). Ohne Stand bleibt der Einstieg.
  for(const [t, seite] of [['einhorn', B+'landing.html'], ['piraten', W+'piraten/'], ['dino', W+'dino/'], ['ritter', W+'ritter/']]){
    const lage=()=>p.evaluate(()=>{ const k=document.querySelector('[data-hauptknopf]'), v=document.querySelector('.held .vorn'); return {text:k.textContent.trim(), href:k.getAttribute('href'), vorn:v ? v.getAttribute('href') : ''}; });
    p=await neu(); await p.goto(seite); await p.waitForTimeout(200); let l=await lage();
    ok(l.text==='Route für eure Straße planen' && /planer\.html\?thema=/.test(l.href) && !l.vorn, 'Landingpage '+t+' ohne Stand: Einstieg wie bisher');
    p=await neu({['sj.plan.'+t]:Object.assign({}, PLAN, {thema:t})}); await p.goto(seite); await p.waitForTimeout(200); l=await lage();
    ok(l.text==='Weiter: Party anlegen' && /planer\.html\?thema=/.test(l.vorn), 'Landingpage '+t+' mit Route: Hauptknopf „'+l.text+'“, Einstieg von vorn als Nebenknopf');
    await klick(p,'[data-hauptknopf]');
    ok(pfad(p.url())==='party.html?thema='+t, 'Landingpage '+t+': 1 Tipp zurück an die letzte Stelle ('+pfad(p.url())+')');
    p=await neu({['sj.party.'+t]:Object.assign({}, PARTY, {thema:t})}); await p.goto(seite); await p.waitForTimeout(200); l=await lage();
    ok(l.text==='Weiter: eure Party' && l.href.endsWith('party.html?thema='+t), 'Landingpage '+t+' mit Party: Hauptknopf „'+l.text+'“');
  }

  // 13) Anmeldung und zweites Gerät (UNICORN-348, Regel A9): fünf Wege gegen ein nachgebautes Supabase. Dieselben Wege laufen mit
  // echter Anmeldung in der Generalprobe auf schatzweg.de (tests/konto-wege.cjs).
  { const N=require('./konto-nachbau.cjs')();
    const wege=await require('./konto-wege.cjs')({ basis:B.replace(/\/app\/$/,''),
      geraet: async()=>{ const c=await b.newContext({viewport:{width:393,height:852}, hasTouch:true});
        await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()) && !u.toString().startsWith(N.url), r=>r.abort());
        await N.route(c); await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; });
        const q=await c.newPage(); q.on('pageerror',e=>errs.push(q.url()+': '+e.message)); return {c, p:q}; },
      code: async()=>({email:'probe@example.org', code:'123456'}),
      schritt: async(n,fn)=>{ try{ const x=await fn(); ok(!(x&&x.offen), n+(x?' · '+(x.info||x.offen):'')); }catch(e){ ok(false, n+' · '+String(e&&e.message||e).split('\n')[0]); } },
      pruefe:(c,t)=>{ if(!c) throw new Error(t); },
      bild:(q,n)=>q.screenshot({path:require('path').join(process.env.BILDER||require('os').tmpdir(), n+'.png')}).catch(()=>{}) });
    ok(wege.length===5 && wege.every(w=>w.tipps>0), 'Klickweg A9: fünf Wege mit Tipps ('+wege.map(w=>w.tipps).join('/')+')');
    ok(Object.keys(N.db.parties).length===0, 'Klickweg A9: Test-Party danach wieder aus dem Konto');
  }

  ok(errs.length===0, 'keine Seitenfehler '+errs.slice(0,3).join(' | '));
  console.log(fehler?fehler+' FEHLER':'ALLES OK'); await b.close(); process.exit(fehler?1:0);
})();
