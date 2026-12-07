// Wichtel Bommi: In „Vorbereiten“ (wichtel.html) hat jede Geschichte „Ansehen: Video · Bildergeschichte“, ein Tipp bis
// zur Kinder-Ansicht (wichtel-kind.html). Angemeldet alle Geschichten, ohne Anmeldung nur Geschichte 1 (Schranke ab Nr. 2).
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/', S='https://test.supabase.co';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const WAHL={schritt:5, paket:'klein', nr:[1,2,8], szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-22', eigene:{}};
async function seite(b, angemeldet){
  const c=await b.newContext({viewport:{width:390,height:844}});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  await c.addInitScript(([w, an, S])=>{ window.KONTO_TEST={url:S, key:'anon'};
    if(!sessionStorage.getItem('x')){ sessionStorage.setItem('x','1'); localStorage.setItem('sj.wichtel', JSON.stringify(w));
      if(an) localStorage.setItem('sj.konto', JSON.stringify({access_token:'AT-1', refresh_token:'RT-1', expires_at:Math.floor(Date.now()/1000)+3600, email:'eltern@example.org', user_id:'U-1'})); } }, [WAHL, angemeldet, S]);
  const p=await c.newPage(), errs=[]; p.on('pageerror', e=>errs.push(e.message));
  await p.goto(B+'wichtel.html'); await p.waitForSelector('#vorb li');
  return {c, p, errs};
}
(async()=>{
  const b=await chromium.launch();
  // angemeldet: jede Geschichte hat beide Wege
  let {c, p, errs}=await seite(b, true);
  ok(await p.locator('#vorb .ansehen').count()===3, 'Angemeldet: „Ansehen“ bei allen 3 Geschichten');
  const l=await p.locator('#vorb li:nth-child(2) .ansehen a').evaluateAll(a=>a.map(x=>[x.textContent, x.getAttribute('href'), x.getBoundingClientRect().height]));
  ok(l.length===2 && l[0][0]==='Video' && l[0][1]==='wichtel-kind.html?nr=2', 'Geschichte 2: „Video“ öffnet wichtel-kind.html?nr=2');
  ok(l[1][0]==='Bildergeschichte' && l[1][1]==='wichtel-kind.html?nr=2&ab=bilder', 'Geschichte 2: „Bildergeschichte“ öffnet gleich das Buch');
  ok(l.every(x=>x[2]>=44), 'Tippflächen mindestens 44 px');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), '390 px: nichts ragt seitlich heraus');
  await p.screenshot({path:require('path').join(process.env.BILDER||require('os').tmpdir(),'wichtel-ansehen.png')}).catch(()=>{});
  await p.click('#vorb button[data-nr="2"]'); await p.waitForSelector('#vg-titel:not(:empty)');
  ok((await p.locator('#vg-titel').innerText()).startsWith('2. '), 'Die Zeile selbst öffnet weiter den Aufbau');
  await p.goBack(); await p.waitForSelector('#vorb li');
  await p.click('#vorb li:nth-child(3) .ansehen a:nth-child(3)'); await p.waitForURL(/wichtel-kind\.html\?nr=8&ab=bilder/);
  await p.waitForSelector('#s-bilder:not([hidden])', {timeout:15000});
  ok(true, 'Ein Tipp: Bildergeschichte von Geschichte 8 ist offen');
  ok(!errs.length, 'Keine Skriptfehler'+(errs.length?': '+errs.join(' | '):''));
  await c.close();
  // ohne Anmeldung: nur Geschichte 1
  ({c, p, errs}=await seite(b, false));
  ok(await p.locator('#vorb .ansehen').count()===1 && await p.locator('#vorb li:nth-child(1) .ansehen').count()===1, 'Ohne Anmeldung: „Ansehen“ nur bei Geschichte 1');
  ok(!errs.length, 'Ohne Anmeldung: keine Skriptfehler'+(errs.length?': '+errs.join(' | '):''));
  await b.close(); console.log(f?f+' FEHLER':'ALLES OK'); process.exit(f?1:0);
})();
