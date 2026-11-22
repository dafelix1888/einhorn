// Wichtel Bommi (UNICORN-139): Erinnerung am Vorabend. Termine kommen vom Gerät, die Mail baut der Server
// (server/supabase.sql, wichtel_erinnerung), Abbestellen geht ohne Anmeldung über app/abbestellen.html.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const WK=require('../app/wichtel-kern.js');
const G=require('../app/themen/wichtel/geschichten.json');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/', S='https://test.supabase.co';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };

// ---------- Termine ----------
let t=WK.termine({nr:[1,2,8], paket:'klein', erster:'2026-12-01', letzter:'2026-12-21', eigene:{}});
ok(JSON.stringify(t)==='{"1":"2026-12-01","2":"2026-12-11","8":"2026-12-21"}', 'Termine: gleichmäßig vom ersten bis zum letzten Tag');
t=WK.termine({nr:[1,2,8], paket:'klein', erster:'2026-12-01', letzter:'2026-12-21', eigene:{2:'2026-12-05', 8:'kaputt'}});
ok(t[2]==='2026-12-05' && t[8]==='2026-12-21', 'Termine: eigener Tag gewinnt, ungültiger zählt nicht');
t=WK.termine({nr:[1,2,5,8], paket:'advent', erster:'2026-11-27', letzter:'2026-12-24', eigene:{}});
ok(t[1]==='2026-11-27' && t[8]==='2026-12-20', 'Termine: Advent wie in der Eltern-Ansicht');
const plan=WK.plan({pakete:{},szenarien:{gemischt:{kauf:[]}},artikel:[]}, G, {nr:[1,3,6,8], erster:'2026-12-01', letzter:'2026-12-24', sonntage:false, eigene:{3:'2026-12-02'}}, '2026-11-22');
t=WK.termine({nr:[1,3,6,8], paket:'ganz', erster:'2026-12-01', letzter:'2026-12-24', eigene:{3:'2026-12-02'}});
ok(plan.zeilen.every(z=>t[z.nr]===z.datum), 'Termine: dieselben Tage wie im Zeitplan der Eltern-Ansicht');
ok(WK.termine(null)===null && WK.termine({nr:[1]})===null, 'Termine: ohne vollständige Wahl nichts');

// ---------- Server ----------
const sql=fs.readFileSync(path.join(__dirname,'../server/supabase.sql'),'utf8');
const teil=sql.slice(sql.indexOf('Wichtel Bommi (UNICORN-139)'));
const block=require('../stimmen/wichtel-mail-texte.cjs').block();
ok(sql.includes(block), 'Titel und Aufbau in wichtel_texte passen zu geschichten.json (sonst: node stimmen/wichtel-mail-texte.cjs)');
ok((block.match(/^\s+\(\d, /gm)||[]).length===8, 'Alle 8 Geschichten in wichtel_texte');
ok(/w\.erinnern and w\.abbestellt is null/.test(teil), 'Nur Konten mit Häkchen und ohne Abbestellung');
ok(/insert into public\.wichtel_mails[^;]*on conflict do nothing;\s*if not found then continue;/.test(teil), 'Jede Erinnerung höchstens einmal je Konto und Geschichte');
ok(/'Morgen kommt Bommi: ' \|\| r\.titel/.test(teil), 'Betreff von Marketer: „Morgen kommt Bommi: {Titel}“');
ok(teil.includes("'List-Unsubscribe'") && (teil.match(/abbestellen/gi)||[]).length>=3, 'Abbestell-Link in Text, HTML und Kopfzeile');
ok(teil.includes('vorbereiten=') && teil.includes('utm_campaign=wichtel-erinnerung'), 'Link führt zum Aufbau der Geschichte, mit Kampagne');
ok(teil.includes("'tags', jsonb_build_array('wichtel-erinnerung')"), 'Eigener Brevo-Tag zum Zählen (geöffnet, geklickt)');
ok(/cron\.schedule\('wichtel-erinnerung', '3 17 \* \* \*'/.test(teil), 'Täglich 18:03 Uhr deutscher Zeit');
ok(/limit 150/.test(teil), 'Höchstens 150 Mails je Lauf (Brevo-Tageslimit)');
ok(!/spende/i.test(teil), 'Kein „Spende“');
ok(teil.includes("'morgen früh wartet Geschichte ' || r.nr") && teil.includes("'Leg heute Abend bereit: ' || r.material") && teil.includes('Und nicht vergessen: einen neuen Bommel dazulegen.'), 'Mail-Text von Marketer (MAR-74 4.4): Geschichte, bereitlegen, Bommel');
ok(teil.includes('In zwei Minuten aufgebaut. Hier ist, was du brauchst.'), 'Vorschau-Zeile von Marketer');
ok(teil.includes('Bommi von Schatzweg') && teil.includes('Du willst keine Erinnerung mehr?'), 'Unterschrift und Abbestell-Satz von Marketer');
ok(/where i <= 3;/.test(teil), 'Drei Aufbau-Schritte, der Bommel steht als eigene Zeile');
{ const mat=require('../stimmen/wichtel-mail-texte.cjs').material;
  ok([1,2,3,4,5,6,7,8].every(n=>/Brief von Oma Mooswinkel/.test(mat(n)) && !/\(\d+ Teile\)/.test(mat(n))), 'Material je Geschichte: Brief dabei, ohne Amazon-Klammern');
  ok(!/Umzugskarton/.test(mat(1)) && /oder: /.test(mat(1)), 'Material: Extras fehlen, Selbstmach-Weg steht dabei'); }

ok(/grant execute on function public\.wichtel_abbestellen\(uuid\) to anon/.test(teil) && /revoke all on function public\.wichtel_erinnerung\(date, uuid\) from public, anon, authenticated/.test(teil), 'Abbestellen für alle, Versand nur für den Server');

// ---------- Abbestellen im Browser ----------
const TOK='0b0e6a1c-3d4e-4f50-8a9b-112233445566', aufrufe=[];
(async()=>{
  const b=await chromium.launch(), errs=[];
  async function seite(antwort){
    const c=await b.newContext({viewport:{width:375,height:740}});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()) && !u.toString().startsWith(S), r=>r.abort());
    await c.route(S+'/**', r=>{ const req=r.request(); aufrufe.push([new URL(req.url()).pathname, JSON.parse(req.postData()||'null')]);
      return antwort==='fehler' ? r.fulfill({status:500, body:'{}'}) : r.fulfill({status:200, contentType:'application/json', body:JSON.stringify(antwort)}); });
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; });
    const p=await c.newPage(); p.on('pageerror', e=>errs.push(e.message)); return p;
  }
  const titel=p=>p.waitForFunction(()=>document.getElementById('titel').textContent!=='Einen Moment …').then(()=>p.locator('#titel').innerText());
  let p=await seite(true); await p.goto(B+'abbestellen.html?t='+TOK);
  ok(await titel(p)==='Abbestellt', 'Abbestellen: ein Klick genügt');
  ok(aufrufe[0] && aufrufe[0][0]==='/rest/v1/rpc/wichtel_abbestellen' && aufrufe[0][1].t===TOK, 'Abbestellen: Schlüssel geht an wichtel_abbestellen');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), 'Abbestellen: passt aufs Handy');
  p=await seite(false); await p.goto(B+'abbestellen.html?t='+TOK);
  ok(await titel(p)==='Link nicht gefunden', 'Unbekannter Schlüssel: freundlicher Hinweis');
  p=await seite('fehler'); await p.goto(B+'abbestellen.html?t='+TOK);
  ok(await titel(p)==='Das hat nicht geklappt', 'Server klemmt: noch einmal versuchen');
  const n=aufrufe.length; p=await seite(true); await p.goto(B+'abbestellen.html?t=abc');
  ok(await titel(p)==='Link unvollständig' && aufrufe.length===n, 'Kaputter Link: keine Anfrage');
  // Link aus der Mail öffnet den Aufbau der Geschichte
  p=await seite([]); await p.addInitScript(()=>{ localStorage.setItem('sj.wichtel', JSON.stringify({schritt:0, paket:'klein', nr:[1,2,8], szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-21', eigene:{}})); });
  await p.goto(B+'wichtel.html?vorbereiten=2&utm_source=mail'); await p.waitForSelector('section[data-schritt="6"]:not([hidden])', {timeout:10000});
  ok((await p.locator('#vg-titel').innerText()).startsWith('2. '), 'Link aus der Mail: gleich der Aufbau von Geschichte 2');
  ok(!errs.length, 'Keine Skriptfehler'+(errs.length?': '+errs.join(' | '):''));
  await b.close();
  console.log(f? f+' Fehler' : 'Alles gut'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
