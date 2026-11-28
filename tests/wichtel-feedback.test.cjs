// Wichtel Bommi (UNICORN-139): Feedback-Mails 1 und 2 mit freiwilligem Beitrag (server/supabase.sql, wichtel_feedback)
// und die Feedback-Seite app/wichtel-feedback.html (drei Fragen, landet in meinungen).
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/', S='https://test.supabase.co';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };

// ---------- Server ----------
const sql=fs.readFileSync(path.join(__dirname,'../server/supabase.sql'),'utf8');
const teil=sql.slice(sql.indexOf('Feedback-Mails mit freiwilligem Beitrag'));
ok(teil.length>1000 && teil.includes('create or replace function public.wichtel_feedback('), 'Funktion wichtel_feedback ist da');
ok(/w\.erinnern and w\.abbestellt is null/.test(teil), 'Nur Konten mit Häkchen und ohne Abbestellung');
ok(/r\.anzahl >= 3/.test(teil) && /'gespielt' @> '\[8\]'/.test(teil), 'Mail 1 ab drei gespielten Geschichten, Mail 2 nach Geschichte 8');
// Passend zum Zeitplan (UNICORN-222): Mail 1 ab dem dritten Termin, Mail 2 ab dem letzten, ohne Termine wie bisher
ok(/heute date := \(now\(\) at time zone 'Europe\/Berlin'\)::date;/.test(teil), 'Heute in deutscher Zeit');
ok(/order by d offset 2 limit 1\) as dritter/.test(teil) && /select max\(d\)::date from jsonb_each_text/.test(teil) && teil.includes("jsonb_typeof(w.daten->'termine') = 'object'"), 'Dritter und letzter Termin aus daten.termine');
ok(/if r\.schluss and \(r\.letzter is null or r\.letzter <= heute\) then\s*art := 'feedback2';/.test(teil), 'Mail 2 erst ab dem letzten Termin, ohne Termine sofort');
ok(/elsif r\.anzahl >= 3 and not r\.mail1_raus and \(r\.dritter is null or r\.dritter <= heute\) then/.test(teil), 'Mail 1 erst ab dem dritten Termin, ohne Termine sofort');
ok(/where \(x\.schluss and \(x\.letzter is null or x\.letzter <= heute\)\)\s*or \(x\.anzahl >= 3 and not x\.mail1_raus and \(x\.dritter is null or x\.dritter <= heute\)\)\s*order by x\.owner\s*limit 150/.test(teil), 'Wer noch wartet, belegt keinen der 150 Plätze');
// Familie im Mail-Link (UNICORN-223)
ok(teil.includes("case when coalesce(w.daten->>'familie', '') ~ '^f-[a-z0-9]{6,20}$' then w.daten->>'familie' end as familie") && teil.includes("|| coalesce('&f=' || r.familie, '');"), 'Mail-Link trägt die Familien-Kennung, nur wenn sie gültig ist');
ok(/insert into public\.wichtel_mails \(owner, art, nr\) values \(r\.owner, art, 0\) on conflict do nothing;\s*if not found then continue;/.test(teil), 'Jede Mail höchstens einmal je Konto');
ok(/if art = 'feedback2' then insert into public\.wichtel_mails \(owner, art, nr\) values \(r\.owner, 'feedback1', 0\)/.test(teil), 'Nach Mail 2 kommt keine Mail 1 mehr');
ok(teil.includes("'Drei Bommel an der Kette! Wie gefällt es euch?'") && teil.includes("'Bommi ist auf dem Heimweg. Danke!'"), 'Betreffs von Marketer');
ok(teil.includes('Drei kurze Fragen, eine Minute.') && teil.includes('Wie war euer Wichtel-Dezember?'), 'Vorschau-Zeilen von Marketer');
ok(teil.includes('drei Bommel hängen schon an eurer Kette.') && teil.includes('die Bommel-Kette hat Bommi den Weg nach Hause gezeigt.'), 'Mail-Texte von Marketer');
ok(/zum Beispiel 3 €, 5 € oder 10 €, oder was es dir wert ist/.test(teil) && /oder was es dir wert war/.test(teil), 'Vorschlag 3 €, 5 €, 10 € oder frei');
ok(teil.includes("beitrag := 'https://schatzweg.de/app/wichtel-beitrag.html?von=' || art;") && teil.includes('beitrag-qr.png'), 'Beitrags-Knopf über die Zähl-Seite, dazu QR-Code');
ok(fs.readFileSync(path.join(__dirname,'../app/wichtel-beitrag.html'),'utf8').includes('href="https://www.paypal.com/qrcodes/p2pqrc/5NZXSWFW4PQKC"'), 'Zähl-Seite führt zum Beitrags-Link von Felix');
ok(fs.existsSync(path.join(__dirname,'../app/themen/wichtel/beitrag-qr.png')), 'QR-Bild liegt unter app/themen/wichtel/');
ok(!/spende/i.test(teil), 'Kein „Spende“');
ok(teil.includes("'List-Unsubscribe'") && teil.includes('Keine Mails mehr') && teil.includes('abbestellen.html?t='), 'Abbestellen in jeder Mail');
ok(teil.includes("'tags', jsonb_build_array('wichtel-' || art)") && teil.includes("utm_campaign=wichtel-' || art"), 'Getrennt gezählt: Brevo-Tag und Kampagne je Mail');
ok(teil.includes('wichtel-feedback.html?m='), 'Link zur Feedback-Seite');
ok(/cron\.schedule\('wichtel-feedback', '7 9 \* \* \*'/.test(teil), 'Täglich 10:07 Uhr deutscher Zeit');
ok(/limit 150/.test(teil) && /revoke all on function public\.wichtel_feedback\(uuid\) from public, anon, authenticated/.test(teil), 'Höchstens 150 je Lauf, nur der Server darf senden');

// ---------- Feedback-Seite ----------
const aufrufe=[];
(async()=>{
  const b=await chromium.launch(), errs=[];
  async function seite(antwort){
    const c=await b.newContext({viewport:{width:375,height:740}});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()) && !u.toString().startsWith(S), r=>r.abort());
    await c.route(S+'/**', r=>{ const req=r.request(); aufrufe.push([new URL(req.url()).pathname, JSON.parse(req.postData()||'null')]);
      return antwort==='fehler' ? r.fulfill({status:500, body:'{}'}) : r.fulfill({status:200, contentType:'application/json', body:JSON.stringify(antwort)}); });
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'};
      window.marketer={track:(n,p)=>{ const a=JSON.parse(sessionStorage.getItem('mk')||'[]'); a.push([n,p]); sessionStorage.setItem('mk', JSON.stringify(a)); }}; });
    const p=await c.newPage(); p.on('pageerror', e=>errs.push(e.message)); return p;
  }
  let p=await seite(true); await p.goto(B+'wichtel-feedback.html?m=1&utm_source=mail');
  ok(await p.locator('h1').first().innerText()==='Wie gefällt euch Bommi?', 'Überschrift von Marketer');
  ok(await p.locator('label[for=schoen]').innerText()==='Was war am schönsten?' && await p.locator('label[for=wert]').innerText()==='Was wäre es euch wert gewesen?', 'Drei Fragen auf einer Seite');
  ok(await p.locator('#senden').isDisabled(), 'Abschicken erst nach den Sternen');
  await p.locator('[data-stern="4"]').click();
  await p.fill('#schoen', 'Der Keks-Krimi'); await p.fill('#wert', '5 €');
  await p.locator('#senden').click(); await p.waitForSelector('#danke:not([hidden])');
  ok(await p.locator('#danke h1').innerText()==='Danke! Bommi hat sich sehr gefreut.', 'Danke-Zeile von Marketer');
  const a=aufrufe[aufrufe.length-1];
  ok(a && a[0]==='/rest/v1/rpc/meinung_geben' && a[1].p_sterne===4 && a[1].p_wo==='wichtel' && a[1].p_stand==='nach-drei', 'Landet in meinungen: 4 Sterne, wo = wichtel, nach der dritten Geschichte');
  ok(a && a[1].p_text==='Am schönsten: Der Keks-Krimi\nWert: 5 €', 'Beide Antworten im Text');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), 'Passt aufs Handy');
  // Messung (UNICORN-140): Abschicken zählt mit Sternen und Mail, nie mit Text
  let mk=await p.evaluate(()=>JSON.parse(sessionStorage.getItem('mk')||'[]'));
  let fs1=mk.filter(e=>e[0]==='wichtel_feedback_sent');
  ok(fs1.length===1 && fs1[0][1].sterne===4 && fs1[0][1].mail===1 && fs1[0][1].produkt==='wichtel', 'wichtel_feedback_sent mit sterne 4, mail 1, produkt wichtel');
  ok(!JSON.stringify(mk).includes('Keks'), 'Freitext geht nicht in die Messung');
  ok(await p.locator('#beitrag').innerText()==='Freiwilligen Beitrag geben' && (await p.locator('#beitrag').getAttribute('href'))==='wichtel-beitrag.html?von=seite', 'Danke-Seite: Knopf zum freiwilligen Beitrag über die Zähl-Seite');
  // Weitersagen (UNICORN-233, HPM-6): zweitrangig unter dem Beitrag, 44 px, passt auf 390 px; ohne Teilen-Menü wird kopiert
  const ws=await p.evaluate(()=>{ const w=document.getElementById('weitersagen'), b=document.getElementById('beitrag'), r=w.getBoundingClientRect(), q=b.getBoundingClientRect();
    return { text:w.textContent.trim(), h:r.height, unter:r.top>=q.bottom+8, drin:r.left>=0 && r.right<=window.innerWidth, leer:w.classList.contains('leer'), sichtbar:!w.hidden && r.height>0 }; });
  ok(ws.sichtbar && ws.text==='Anderen Familien von Bommi erzählen' && ws.leer, 'Danke-Seite: Knopf „Anderen Familien von Bommi erzählen“, zweitrangig');
  ok(ws.h>=44 && ws.unter && ws.drin, 'Weitersagen: mindestens 44 px, unter dem Beitrag mit Abstand, ragt nicht heraus ('+ws.h+')');
  await p.evaluate(()=>{ try{ delete Navigator.prototype.share; }catch(e){} navigator.share=undefined; Object.defineProperty(navigator, 'clipboard', {configurable:true, value:{ writeText:t=>{ window.__kopiert=t; return Promise.resolve(); } }}); });
  await p.locator('#weitersagen').click(); await p.waitForSelector('#weitersagen-toast:not([hidden])');
  ok(await p.evaluate(()=>window.__kopiert)==='https://schatzweg.de/wichtel/?utm_source=empfehlung&utm_campaign=weitersagen&utm_content=feedback', 'Ohne Teilen-Menü: Link zur Landingpage mit Herkunft empfehlung kopiert');
  ok(/Link kopiert/.test(await p.locator('#weitersagen-toast').innerText()), 'Hinweis „Link kopiert“');
  mk=await p.evaluate(()=>JSON.parse(sessionStorage.getItem('mk')||'[]'));
  const sh=mk.filter(e=>e[0]==='wichtel_shared');
  ok(sh.length===1 && sh[0][1].ort==='feedback' && sh[0][1].produkt==='wichtel', 'wichtel_shared mit ort feedback, produkt wichtel');
  // Mit Teilen-Menü (Handy): teilt Titel, Text und Link
  await p.evaluate(()=>{ navigator.share=d=>{ window.__geteilt=d; return Promise.resolve(); }; });
  await p.locator('#weitersagen').click();
  const gt=await p.evaluate(()=>window.__geteilt);
  ok(gt && gt.url.endsWith('utm_content=feedback') && gt.title==='Wichtel Bommi', 'Mit Teilen-Menü: Link wird geteilt');
  p=await seite(true); await p.goto(B+'wichtel-feedback.html?m=2'); await p.locator('[data-stern="5"]').click(); await p.locator('#senden').click();
  await p.waitForSelector('#danke:not([hidden])');
  ok(aufrufe[aufrufe.length-1][1].p_stand==='nach-schluss' && aufrufe[aufrufe.length-1][1].p_text==='', 'Mail 2: nach dem Schluss, Fragen dürfen leer bleiben');
  mk=await p.evaluate(()=>JSON.parse(sessionStorage.getItem('mk')||'[]'));
  ok(mk.filter(e=>e[0]==='wichtel_feedback_sent').length===1 && mk.find(e=>e[0]==='wichtel_feedback_sent')[1].mail===2, 'Mail 2: wichtel_feedback_sent mit mail 2');
  // Familie aus dem Mail-Link (UNICORN-223): auch ohne Anmeldung, nur gültige Kennungen
  for(const [f, soll] of [['f-abc234xyz9', 'f-abc234xyz9'], ['jemand%40mail.de', undefined]]){
    p=await seite(true); await p.goto(B+'wichtel-feedback.html?m=1&f='+f); await p.locator('[data-stern="3"]').click(); await p.locator('#senden').click();
    await p.waitForSelector('#danke:not([hidden])');
    mk=await p.evaluate(()=>JSON.parse(sessionStorage.getItem('mk')||'[]'));
    const e=mk.find(x=>x[0]==='wichtel_feedback_sent');
    ok(e && e[1].familie===soll && e[1].sterne===3 && e[1].mail===1 && e[1].produkt==='wichtel', soll ? 'wichtel_feedback_sent mit familie aus dem Link' : 'Ungültige Kennung im Link wird nicht übernommen');
  }
  // Beitrags-Seite: zählt den Klick und geht weiter zu PayPal
  for(const von of ['feedback1','seite']){
    p=await seite(true); let nach='';
    await p.context().route('https://www.paypal.com/**', r=>{ nach=r.request().url(); r.fulfill({status:200, contentType:'text/html', body:'paypal'}); });
    await p.goto(B+'wichtel-beitrag.html?von='+von+'&pruefung=test');
    const mk2=await p.evaluate(()=>JSON.parse(sessionStorage.getItem('mk')||'[]'));
    const cc=mk2.filter(e=>e[0]==='wichtel_contribution_clicked');
    ok(cc.length===1 && cc[0][1].ort===von && cc[0][1].produkt==='wichtel' && cc[0][1].pruefung==='test', 'wichtel_contribution_clicked mit ort '+von+' und Prüf-Markierung');
    await p.waitForURL(/paypal\.com/, {timeout:5000}).catch(()=>{});
    ok(nach==='https://www.paypal.com/qrcodes/p2pqrc/5NZXSWFW4PQKC', 'Beitrags-Seite ('+von+') leitet zu PayPal weiter');
  }
  p=await seite('fehler'); await p.goto(B+'wichtel-feedback.html?m=1'); await p.locator('[data-stern="2"]').click(); await p.locator('#senden').click();
  await p.waitForFunction(()=>document.getElementById('hinweis').textContent!=='');
  ok(await p.locator('#danke').isHidden() && !(await p.locator('#senden').isDisabled()), 'Server klemmt: Hinweis, noch einmal versuchen');
  ok(!errs.length, 'Keine Skriptfehler'+(errs.length?': '+errs.join(' | '):''));
  await b.close();
  console.log(f? f+' Fehler' : 'Alles gut'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
