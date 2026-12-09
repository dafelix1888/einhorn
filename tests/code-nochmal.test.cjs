// UNICORN-261: Im Schritt „Code eingeben“ gibt es „Code nochmal schicken“. Supabase schickt je Adresse höchstens
// alle 60 Sekunden einen Code, deshalb zählt der Knopf erst herunter. Der alte Satz zum Link in der Mail ist weg.
const { chromium } = require('playwright');
const S='https://test.supabase.co', B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const otp=[]; let antwort=200;
async function mock(route){
  const req=route.request(), u=new URL(req.url()), body=req.postData()?JSON.parse(req.postData()):null;
  const j=(s,o)=>route.fulfill({status:s, contentType:'application/json', body:JSON.stringify(o||{})});
  if(u.pathname==='/auth/v1/otp'){ otp.push(body.email); if(antwort===429) return j(429,{code:429, error_code:'over_email_send_rate_limit', msg:'For security purposes, you can only request this after 5 seconds.'}); if(antwort==='alle') return j(429,{code:429, error_code:'over_email_send_rate_limit', msg:'email rate limit exceeded'}); return j(200,{}); }
  if(u.pathname==='/auth/v1/verify'){ if(body.token!=='123456') return j(403,{msg:'Token has expired or is invalid'}); return j(200,{access_token:'AT-x', refresh_token:'RT-x', expires_in:3600, user:{id:'U-x', email:body.email}}); }
  return j(200,[]);
}
(async()=>{
  const b=await chromium.launch(), errs=[];
  const c=await b.newContext({viewport:{width:393,height:852}, hasTouch:true});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()) && !u.toString().startsWith(S), r=>r.abort());
  await c.route(S+'/**', mock);
  await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; });
  const p=await c.newPage(); p.on('pageerror', e=>errs.push(e.message));
  await p.clock.install();
  await p.goto(B+'party.html?thema=einhorn'); await p.waitForFunction(()=>window.Konto);
  await p.evaluate(()=>Konto.fenster('wichtel', {}));
  await p.fill('#kd-mail','eltern@example.org'); await p.click('#kd-los'); await p.waitForSelector('#kd-code');
  const dlg=p.locator('dialog.konto-dlg'), knopf=p.locator('#kd-nochmal');
  ok(otp.length===1, 'Erster Code angefordert');
  ok(!/Link in der Mail|anderen Browser/.test(await dlg.innerText()), 'Satz zum Link in der Mail ist weg');
  ok(await knopf.count()===1, 'Knopf „Code nochmal schicken“ ist da');
  ok(await knopf.isDisabled() && /in (59|60) s/.test(await knopf.innerText()), 'Knopf wartet erst 60 Sekunden: '+(await knopf.innerText()));
  await p.clock.runFor(30000);
  ok(await knopf.isDisabled() && /in (29|30) s/.test(await knopf.innerText()), 'Nach 30 Sekunden: '+(await knopf.innerText()));
  await p.clock.runFor(31000);
  ok(!(await knopf.isDisabled()) && (await knopf.innerText()).trim()==='Code nochmal schicken', 'Nach 60 Sekunden ist der Knopf aktiv');
  const h=await knopf.evaluate(e=>e.getBoundingClientRect().height);
  ok(h>=44, 'Tippfläche mindestens 44 px hoch ('+h+')');
  await knopf.click(); await p.waitForFunction(()=>/in \d+ s/.test(document.querySelector('#kd-nochmal').textContent));
  ok(otp.length===2 && otp[1]==='eltern@example.org', 'Zweiter Code an dieselbe Adresse, ohne Umweg über „Andere E-Mail“');
  ok(/Neuer Code an/.test(await dlg.innerText()), 'Hinweis: Neuer Code geschickt');
  ok(await knopf.isDisabled(), 'Danach wartet der Knopf wieder');
  await p.screenshot({path:require('path').join(process.env.BILDER||require('os').tmpdir(),'code-nochmal.png')}).catch(()=>{});
  // Supabase sagt „zu früh“ (z. B. zweiter Tab): freundlicher Hinweis, keine Störungs-Seite
  await p.clock.runFor(61000); antwort=429;
  await knopf.click(); await p.waitForFunction(()=>document.querySelector('#kd-f') && /warten/.test(document.querySelector('#kd-f').textContent));
  ok(await p.locator('#kd-code').count()===1, '429: Code-Feld bleibt, keine Störungs-Seite');
  ok(await knopf.isDisabled(), '429: Knopf wartet wieder');
  antwort=200;
  // Andere E-Mail geht weiter; der Code von vorhin bleibt gültig
  await p.fill('#kd-code','123456'); await p.click('#kd-ok');
  await p.waitForFunction(()=>Konto.angemeldet(), null, {timeout:8000}).catch(()=>{});
  ok(await p.evaluate(()=>Konto.angemeldet()), 'Anmelden mit dem Code klappt weiter');
  ok(await p.evaluate(()=>localStorage.getItem('sj.konto.code'))===null, 'Nach dem Anmelden ist die gemerkte Anfrage weg');

  // UNICORN-295 (aus PBIM-52): zweite Anfrage binnen 60 Sekunden. Die erste Mail ist raus, Supabase lehnt mit 429 ab.
  // Das ist kein Defekt: „Code eingeben“ mit „schon unterwegs“ statt „Die Anmeldung klemmt“, kein Eintrag in `fehler`.
  const c2=await b.newContext({viewport:{width:393,height:852}, hasTouch:true});
  await c2.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()) && !u.toString().startsWith(S), r=>r.abort());
  await c2.route(S+'/**', mock);
  await c2.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; });
  const q=await c2.newPage(); q.on('pageerror', e=>errs.push(e.message));
  await q.clock.install();
  await q.goto(B+'party.html?thema=einhorn'); await q.waitForFunction(()=>window.Konto);
  await q.evaluate(()=>{ window.__gemeldet=[]; window.FehlerMelden=function(t){ window.__gemeldet.push(t); }; });
  const d2=q.locator('dialog.konto-dlg'), k2=q.locator('#kd-nochmal');
  // a) anderes Gerät oder gelöschter Speicher: nur die Antwort von Supabase sagt „zu früh“
  antwort=429; otp.length=0;
  await q.evaluate(()=>Konto.fenster('wichtel', {}));
  await q.fill('#kd-mail','eltern@example.org'); await q.click('#kd-los');
  await q.waitForSelector('#kd-code', {timeout:5000}).catch(()=>{});
  let t=await d2.innerText();
  ok(await q.locator('#kd-code').count()===1 && !/klemmt/.test(t), 'Zweite Anfrage zu früh (429): Code-Feld statt „Die Anmeldung klemmt“');
  ok(/Der Code ist schon unterwegs an\s+eltern@example\.org\s+Schaut/.test(t) && /Schaut in euer Postfach/.test(t), 'Satz: Der Code ist schon unterwegs');
  ok(await k2.isDisabled() && /in [45] s/.test(await k2.innerText()), 'Knopf zählt die Zeit von Supabase herunter: '+(await k2.innerText()));
  ok((await q.evaluate(()=>window.__gemeldet.length))===0, 'Kein Eintrag in den Fehlerberichten');
  ok(await q.evaluate(()=>!localStorage.getItem('sj.konto.notweg')), 'Kein Notweg gesetzt');
  await q.screenshot({path:require('path').join(process.env.BILDER||require('os').tmpdir(),'code-unterwegs.png')}).catch(()=>{});
  // b) Fenster zu und wieder auf, keine 60 Sekunden später: gleich „Code eingeben“, ohne neue Anfrage
  await q.evaluate(()=>{ document.querySelector('dialog.konto-dlg').close(); localStorage.removeItem('sj.konto.code'); });
  await q.clock.runFor(61000); antwort=200; otp.length=0;
  await q.evaluate(()=>Konto.fenster('wichtel', {}));
  ok(await q.locator('#kd-mail').count()===1, 'Ohne gemerkte Anfrage beginnt das Fenster bei der E-Mail-Adresse');
  await q.click('#kd-los'); await q.waitForSelector('#kd-code');
  ok(/Gerade an/.test(await d2.innerText()), 'Erste Anfrage: „Gerade an … geschickt“ wie bisher');
  await q.evaluate(()=>document.querySelector('dialog.konto-dlg').close());
  await q.clock.runFor(20000);
  await q.evaluate(()=>Konto.fenster('wichtel', {}));
  t=await d2.innerText();
  ok(await q.locator('#kd-code').count()===1 && /schon unterwegs/.test(t) && otp.length===1, 'Neu geöffnet nach 20 Sekunden: gleich „Code eingeben“, keine zweite Anfrage');
  ok(await k2.isDisabled() && /in (39|40) s/.test(await k2.innerText()), 'Knopf zählt ab der ersten Anfrage weiter: '+(await k2.innerText()));
  // c) „Andere E-Mail“ und dieselbe Adresse noch einmal: Supabase lehnt ab, wieder „unterwegs“
  antwort='alle';   // auch ohne „after N seconds“ im Text: Die Anfrage von eben ist gemerkt
  await q.click('#kd-zurueck'); await q.click('#kd-los'); await q.waitForSelector('#kd-code', {timeout:5000}).catch(()=>{});
  ok(await q.locator('#kd-code').count()===1 && /schon unterwegs/.test(await d2.innerText()), 'Dieselbe Adresse noch einmal: „schon unterwegs“');
  // d) Limit für alle Mails zusammen bei einer anderen Adresse: bleibt eine Störung mit Notweg
  await q.click('#kd-zurueck'); await q.fill('#kd-mail','andere@example.org'); await q.click('#kd-los');
  await q.waitForFunction(()=>/klemmt/.test(document.querySelector('dialog.konto-dlg').innerText), null, {timeout:5000}).catch(()=>{});
  ok(/klemmt/.test(await d2.innerText()) && (await q.evaluate(()=>window.__gemeldet.length))===1, 'Mail-Limit für alle: weiter „Die Anmeldung klemmt“ und ein Fehlerbericht');
  // e) nach 60 Sekunden beginnt das Fenster wieder vorn
  await q.evaluate(()=>{ document.querySelector('dialog.konto-dlg').close(); localStorage.setItem('sj.konto.email', JSON.stringify('eltern@example.org')); });
  await q.clock.runFor(61000); antwort=200;
  await q.evaluate(()=>Konto.fenster('wichtel', {}));
  ok(await q.locator('#kd-mail').count()===1 && await q.locator('#kd-code').count()===0, 'Nach 60 Sekunden: wieder bei der E-Mail-Adresse');
  ok(errs.length===0, 'Keine Skriptfehler'+(errs.length?': '+errs.join(' | '):''));
  await b.close();
  console.log(f?f+' Fehler':'Alles gut'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
