// Wichtel Bommi (UNICORN-140): Messpunkte für Marketer (Namen aus MAR-77). Jedes Ereignis mit produkt 'wichtel',
// ab der Anmeldung mit `familie` (gleich auf allen Geräten des Kontos), Prüf-Markierung und Kanal bis zum signup.
const { chromium } = require('playwright');
const WK=require('../app/wichtel-kern.js');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/', S='https://test.supabase.co';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };

// ---------- Abgleich: Familien-Kennung und Prüf-Markierung wandern mit ----------
const w1={nr:[1,2,8], paket:'klein', szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-22', eigene:{}};
let r=WK.abgleich({wahl:w1, gespielt:[1], zeit:100, familie:'f-geraet', pruefung:'praxis'}, null);
ok(r.hochladen && r.daten.familie==='f-geraet' && r.daten.pruefung==='praxis', 'Abgleich: Kennung vom Gerät geht ins leere Konto');
r=WK.abgleich({wahl:w1, gespielt:[1], zeit:100, familie:'f-neu'}, {daten:{wahl:w1, gespielt:[1], zeit:100, familie:'f-konto'}});
ok(r.daten.familie==='f-konto' && !r.hochladen, 'Abgleich: Kennung im Konto gilt');
r=WK.abgleich({wahl:w1, gespielt:[1], zeit:100, familie:'f-geraet'}, {daten:{wahl:w1, gespielt:[1], zeit:100}});
ok(r.hochladen && r.daten.familie==='f-geraet', 'Abgleich: Konto ohne Kennung bekommt sie');
r=WK.abgleich({wahl:w1, gespielt:[1], zeit:100}, {daten:{wahl:w1, gespielt:[1], zeit:100}});
ok(!r.hochladen && !('familie' in r.daten), 'Abgleich: ohne Kennung unverändert');

// ---------- Nachgebautes Supabase ----------
const db={wichtel:{}};
function nutzer(req){ const a=req.headers()['authorization']||''; return a.startsWith('Bearer AT-') ? 'U-'+a.slice(10) : null; }
async function mock(route){
  const req=route.request(), u=new URL(req.url()), m=req.method(), body=req.postData()?JSON.parse(req.postData()):null, me=nutzer(req);
  const j=(s,o)=>route.fulfill({status:s, contentType:'application/json', body:o===undefined?'':JSON.stringify(o)});
  if(u.pathname==='/auth/v1/otp') return j(200,{});
  if(u.pathname==='/auth/v1/verify') return j(200,{access_token:'AT-'+body.email, refresh_token:'RT-'+body.email, expires_in:3600, user:{id:'U-'+body.email, email:body.email, created_at:new Date().toISOString()}});
  if(!me) return j(401,{message:'permission denied'});
  if(u.pathname==='/rest/v1/parties' && m==='GET') return j(200,[]);
  if(u.pathname==='/rest/v1/wichtel'){
    if(m==='GET') return j(200, db.wichtel[me] ? [{daten:db.wichtel[me].daten, erinnern:db.wichtel[me].erinnern}] : []);
    if(m==='POST'){ const alt=db.wichtel[me]||{erinnern:false}; db.wichtel[me]={...alt, ...body}; return j(201); }
  }
  return j(404,{message:'?'});
}

(async()=>{
  const b=await chromium.launch(), errs=[];
  async function geraet(lokal){
    const c=await b.newContext({viewport:{width:393,height:852}, hasTouch:true});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()) && !u.toString().startsWith(S), r=>r.abort());
    await c.route(S+'/**', mock);
    await c.addInitScript(o=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'};
      window.marketer={track:(n,p)=>{ const a=JSON.parse(localStorage.getItem('mk')||'[]'); a.push([n,p]); localStorage.setItem('mk', JSON.stringify(a)); }};
      if(!sessionStorage.getItem('x')){ sessionStorage.setItem('x','1'); for(const k in (o||{})) localStorage.setItem(k, JSON.stringify(o[k])); } }, lokal||{});
    const p=await c.newPage(); p.on('pageerror', e=>errs.push(e.message)); return p;
  }
  const mk=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('mk')||'[]'));
  const eins=(l,n)=>l.filter(e=>e[0]===n);

  // Gerät A: von der Landingpage mit Kanal, als Praxistest markiert. Eltern-Ansicht von Auswahl bis Material.
  let p=await geraet({'sj.wichtel':{...w1, schritt:2}});
  await p.goto(B+'wichtel.html?utm_source=instagram&utm_campaign=start&pruefung=praxis'); await p.waitForSelector('#s-szenario:not([hidden])', {timeout:10000});
  await p.click('#s-szenario [data-weiter]'); await p.waitForSelector('#s-plan:not([hidden])');
  await p.click('#material'); await p.waitForSelector('#s-material:not([hidden])');
  // UNICORN-259: nach dem Zeitplan einmal der Kasten „Bommi erinnert euch am Vorabend“, „Später“ schließt ihn
  ok(await p.isVisible('#erinnerung'), 'Nach dem Zeitplan: Kasten zur Erinnerung sichtbar');
  await p.waitForTimeout(700);   // Umblättern abwarten
  ok(await p.evaluate(()=>{ const k=document.getElementById('erinnerung').getBoundingClientRect(); return k.right<=innerWidth && document.documentElement.scrollWidth<=innerWidth; }), 'Kasten ohne Überstand');
  ok(eins(await mk(p),'wichtel_signup_shown').filter(e=>e[1].wo==='plan').length===1, 'wichtel_signup_shown mit wo plan');
  await p.click('#erinnerung-spaeter');
  ok(!(await p.isVisible('#erinnerung')), 'Später schließt den Kasten');
  const amz=p.locator('#kauf a.knopf').first();
  ok(await amz.count()===1, 'Material: es gibt einen Amazon-Link');
  if(await amz.count()) await amz.evaluate(a=>{ a.removeAttribute('target'); a.addEventListener('click', e=>e.preventDefault()); a.click(); });
  await p.evaluate(()=>{ const a=document.getElementById('vorlagen'); a.addEventListener('click', e=>e.preventDefault()); a.click(); });
  let l=await mk(p);
  const pc=eins(l,'wichtel_package_chosen')[0];
  ok(pc && pc[1].anzahl===3 && pc[1].material==='gemischt', 'wichtel_package_chosen mit anzahl und material');
  ok(eins(l,'wichtel_schedule_created').length===1 && eins(l,'wichtel_schedule_created')[0][1].anzahl===3, 'wichtel_schedule_created mit anzahl');
  ok(eins(l,'wichtel_shopping_list_opened').length===1, 'wichtel_shopping_list_opened');
  const ac=eins(l,'wichtel_amazon_clicked')[0];
  ok(ac && typeof ac[1].artikel==='string' && ac[1].artikel.length>0 && ac[1].geschichte>=1, 'wichtel_amazon_clicked mit artikel und geschichte');
  ok(eins(l,'wichtel_template_downloaded').length===1, 'wichtel_template_downloaded');
  // Trailer im Einstieg (UNICORN-140): Start und Ende je einmal, mit ort app
  // UNICORN-235: Stand setzen, bevor die Wichtel-Seite lädt. Vorher geschah das nach goto und reload; war die Seite
  // schon fertig, schrieb sie beim Neuladen ihre Stelle (#material) in Adresse und Verlauf, und der Einstieg kam nicht.
  await p.goto(B+'themen/wichtel/material.json');
  await p.evaluate(()=>{ const s=JSON.parse(localStorage.getItem('sj.wichtel')); s.schritt=0; localStorage.setItem('sj.wichtel', JSON.stringify(s)); });
  await p.goto(B+'wichtel.html?von=nichts'); await p.waitForSelector('#trailer', {timeout:10000});
  await p.evaluate(()=>{ const v=document.getElementById('trailer'); ['play','play','ended','ended'].forEach(n=>v.dispatchEvent(new Event(n))); });
  l=await mk(p);
  ok(eins(l,'wichtel_trailer_started').length===1 && eins(l,'wichtel_trailer_started')[0][1].ort==='app', 'wichtel_trailer_started einmal mit ort app');
  ok(eins(l,'wichtel_trailer_completed').length===1 && eins(l,'wichtel_trailer_completed')[0][1].ort==='app', 'wichtel_trailer_completed einmal mit ort app');
  // UNICORN-231 (MAR-99): Video-Fortschritt am Trailer, je Abspielen 25/50/75 % einmal, nach dem Ende wieder von vorn
  const spule=(id, schritte)=>p.evaluate(([id, schritte])=>{ const v=document.getElementById(id); let t=0;
    Object.defineProperty(v,'duration',{configurable:true, get:()=>40}); Object.defineProperty(v,'currentTime',{configurable:true, get:()=>t, set:x=>{t=x;}});
    for(const s of schritte){ if(typeof s==='number'){ t=s; v.dispatchEvent(new Event('timeupdate')); } else v.dispatchEvent(new Event(s)); } }, [id, schritte]);
  const vorher=eins(await mk(p),'wichtel_video_progress').length;
  await spule('trailer', [5, 'play', 6, 11, 21, 21, 31, 39]);
  let vp=eins(await mk(p),'wichtel_video_progress').slice(vorher);
  ok(vp.map(e=>e[1].prozent).join()==='25,50,75', 'Trailer: wichtel_video_progress 25, 50, 75 je einmal');
  ok(vp.every(e=>e[1].ort==='app' && e[1].produkt==='wichtel' && !('geschichte' in e[1])), 'Trailer: mit ort app, ohne geschichte');
  await spule('trailer', [40, 'ended', 40, 'play', 0, 12]);
  vp=eins(await mk(p),'wichtel_video_progress').slice(vorher);
  ok(vp.map(e=>e[1].prozent).join()==='25,50,75,25', 'Trailer: nach dem Ende neues Abspielen zählt wieder ab 25');
  // UNICORN-151: Trailer startet, bevor die Texte geladen sind (langsames Netz, Generalprobe) – trotzdem gemessen.
  let freigeben; const warten=new Promise(r=>freigeben=r);
  await p.route('**/themen/wichtel/geschichten.json', async rt=>{ await warten; rt.continue().catch(()=>{}); });
  await p.reload(); await p.waitForSelector('#trailer');
  await p.evaluate(()=>{ const v=document.getElementById('trailer'); v.dispatchEvent(new Event('play')); v.dispatchEvent(new Event('ended')); });
  const frueh=await mk(p); freigeben(); await p.unroute('**/themen/wichtel/geschichten.json');
  ok(eins(frueh,'wichtel_trailer_started').length===eins(l,'wichtel_trailer_started').length+1 && eins(frueh,'wichtel_trailer_completed').length===eins(l,'wichtel_trailer_completed').length+1, 'Trailer vor dem Laden der Texte: Start und Ende gemessen');
  ok(l.every(e=>e[1].produkt==='wichtel'), 'Alle Ereignisse mit produkt wichtel');
  ok(l.every(e=>e[1].pruefung==='praxis'), 'Alle Ereignisse mit pruefung praxis (Testlauf)');
  ok(l.every(e=>!('familie' in e[1])), 'Vor der Anmeldung keine familie');

  // Kinder-Ansicht: Geschichte 1 als Bildergeschichte bis zum Ende, mit Vorlesen
  await p.goto(B+'wichtel-kind.html?nr=1&ab=bilder'); await p.waitForSelector('#s-bilder:not([hidden])', {timeout:10000});
  await p.click('#vorlesen');
  for(let i=0;i<6;i++) if(await p.locator('#weiter').isEnabled()) await p.click('#weiter');
  await p.click('#zurueck'); await p.click('#weiter');   // nochmal ans Ende: zählt nicht doppelt
  l=await mk(p);
  ok(eins(l,'wichtel_story_started').filter(e=>e[1].geschichte===1 && e[1].format==='bilder').length===1, 'wichtel_story_started Bildergeschichte 1 (einmal)');
  ok(eins(l,'wichtel_story_completed').filter(e=>e[1].geschichte===1 && e[1].format==='bilder').length===1, 'wichtel_story_completed Bildergeschichte 1 (einmal)');
  ok(eins(l,'wichtel_read_aloud').filter(e=>e[1].geschichte===1).length===1, 'wichtel_read_aloud Geschichte 1');

  ok(!eins(l,'wichtel_video_progress').some(e=>e[1].geschichte), 'Bildergeschichte sendet keinen Video-Fortschritt');
  // Video von Geschichte 1 (UNICORN-231): halb gesehen → 25 und 50; weiter → 75; Pause und weiter → nichts Neues; von vorn → wieder 25
  await p.goto(B+'wichtel-kind.html?nr=1'); await p.waitForSelector('#s-video:not([hidden])', {timeout:10000});
  await spule('video', ['play', 3, 11, 21]);
  vp=eins(await mk(p),'wichtel_video_progress').filter(e=>e[1].geschichte===1);
  ok(vp.map(e=>e[1].prozent).join()==='25,50', 'Video Geschichte 1 halb: 25 und 50 mit geschichte 1');
  await spule('video', [22, 'pause', 'play', 31, 35]);
  vp=eins(await mk(p),'wichtel_video_progress').filter(e=>e[1].geschichte===1);
  ok(vp.map(e=>e[1].prozent).join()==='25,50,75', 'Video Geschichte 1: höchstens 3 je Abspielen');
  await spule('video', [0, 'play', 0.2, 12]);
  vp=eins(await mk(p),'wichtel_video_progress').filter(e=>e[1].geschichte===1);
  ok(vp.length===4 && vp[3][1].prozent===25 && vp.every(e=>!('ort' in e[1])), 'Video Geschichte 1 von vorn: zählt wieder, ohne ort');

  // Geschichte 2: Schranke, Anmeldung → signup mit familie, kanal, g1_gesehen
  await p.goto(B+'wichtel-kind.html?nr=2&ab=bilder'); await p.waitForSelector('#s-schranke:not([hidden])', {timeout:10000});
  await p.click('#anmelden');
  ok(eins(await mk(p),'wichtel_signup_shown').filter(e=>e[1].wo==='schranke').length===1, 'Schranke: wichtel_signup_shown mit wo schranke');
  await p.waitForSelector('#kd-mail'); await p.fill('#kd-mail','familie@test.de'); await p.click('#kd-los');
  await p.waitForSelector('#kd-code'); await p.fill('#kd-code','123456'); await p.click('#kd-ok');
  await p.waitForSelector('#s-bilder:not([hidden])', {timeout:10000}); await p.waitForTimeout(800);
  l=await mk(p);
  ok(eins(l,'wichtel_signup_started').filter(e=>e[1].wo==='schranke').length===1, 'Schranke: wichtel_signup_started mit wo schranke');
  const su=eins(l,'signup')[0];
  ok(su && su[1].herkunft==='wichtel' && su[1].produkt==='wichtel', 'signup mit herkunft und produkt wichtel');
  ok(su && /^f-[a-z0-9]{12}$/.test(su[1].familie||''), 'signup mit zufälliger familie (keine Adresse, keine Konto-ID)');
  ok(su && su[1].kanal==='instagram' && su[1].kampagne==='start', 'signup mit kanal aus dem ersten Besuch');
  ok(su && su[1].g1_gesehen===true, 'signup mit g1_gesehen');
  ok(su && su[1].pruefung==='praxis', 'signup mit pruefung praxis');
  ok(!JSON.stringify(l).includes('familie@test.de') && !JSON.stringify(l).includes('U-familie'), 'Keine Adresse und keine Konto-ID in der Messung');
  const fam=su && su[1].familie;
  const st2=eins(l,'wichtel_story_started').filter(e=>e[1].geschichte===2)[0];
  ok(st2 && st2[1].familie===fam, 'Nach der Anmeldung: Ereignisse mit derselben familie');
  const z=db.wichtel['U-familie@test.de'];
  ok(z && z.daten.familie===fam && z.daten.pruefung==='praxis', 'Kennung und Prüf-Markierung liegen im Konto');

  // Gerät B, gleiches Konto: gleiche familie, Prüf-Markierung aus dem Konto
  const ses={access_token:'AT-familie@test.de', refresh_token:'RT-familie@test.de', ablauf:Date.now()+36e5, email:'familie@test.de', id:'U-familie@test.de'};
  const q=await geraet({'sj.konto':ses});
  await q.goto(B+'wichtel.html'); await q.waitForSelector('#s-vorb:not([hidden])', {timeout:10000}); await q.waitForTimeout(500);
  await q.goto(B+'wichtel-kind.html?nr=3&ab=bilder'); await q.waitForSelector('#s-bilder:not([hidden])', {timeout:10000});
  const lq=await mk(q), s3=eins(lq,'wichtel_story_started').filter(e=>e[1].geschichte===3)[0];
  ok(s3 && s3[1].familie===fam, 'Zweites Gerät: dieselbe familie');
  ok(s3 && s3[1].pruefung==='praxis', 'Zweites Gerät: pruefung aus dem Konto');

  // Gerät C (UNICORN-259): im Kasten nach dem Zeitplan anmelden → Häkchen „erinnern“ im Konto, Kasten kommt nicht wieder
  const c3=await geraet({'sj.wichtel':{...w1, schritt:3}});
  await c3.goto(B+'wichtel.html'); await c3.waitForSelector('#s-plan:not([hidden])', {timeout:10000});
  await c3.click('#material'); await c3.waitForSelector('#erinnerung:not([hidden])');
  await c3.click('#erinnerung-an');
  await c3.waitForSelector('#kd-mail'); await c3.fill('#kd-mail','plan@test.de'); await c3.click('#kd-los');
  await c3.waitForSelector('#kd-code'); await c3.fill('#kd-code','123456'); await c3.click('#kd-ok');
  await c3.waitForSelector('#erinnerung', {state:'hidden', timeout:10000}); await c3.waitForTimeout(800);
  const lc=await mk(c3);
  ok(eins(lc,'wichtel_signup_started').filter(e=>e[1].wo==='plan').length===1, 'Kasten: wichtel_signup_started mit wo plan');
  ok(eins(lc,'signup').length===1, 'Kasten: signup gezählt');
  ok(db.wichtel['U-plan@test.de'] && db.wichtel['U-plan@test.de'].erinnern===true, 'Kasten: Häkchen erinnern im Konto gesetzt');
  await c3.click('#s-material [data-zurueck]'); await c3.waitForSelector('#s-plan:not([hidden])'); await c3.click('#material'); await c3.waitForSelector('#s-material:not([hidden])');
  ok(!(await c3.isVisible('#erinnerung')), 'Kasten kommt nur einmal');

  ok(!errs.length, 'Keine Skriptfehler'+(errs.length?': '+errs.join(' | '):''));
  await b.close();
  console.log(f ? f+' Fehler' : 'Alles grün'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
