// Drei Stolperstellen (UNICORN-459, Felix, 27. Dezember):
// 1. Party-Formular: „Plan erstellen“ mit leeren Feldern markiert alle fehlenden Felder auf einmal (vorher eins nach dem anderen).
// 2. „Urkunden und Einladung“ (druck.html): Zurück führt zum Schritt der Party, nicht zu ihrem Überblick.
// 3. Übersicht am Handy, abgemeldet: Der Hinweis „Nur auf diesem Gerät“ steht unter der Karte der eigenen Party.
const { chromium }=require('playwright');
const B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const iso=n=>new Date(Date.now()+n*864e5).toLocaleDateString('sv', {timeZone:'Europe/Berlin'});
const PLAN=th=>({format:1, thema:th, variante:'a', kinder:7, adresse:'Musterweg 1', strecke:800, stand:'x', stationen:Array.from({length:7},(_,i)=>({lat:53.55+i*.0006, lng:9.95, name:i?'Platz '+i:'Haustür'}))});
const PARTY=th=>({format:1, thema:th, kind:{name:'Emma',alter:6}, datum:iso(14), start:'15:00', kinder:7, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, erledigt:{}, einkauf:{}, material:'gemischt'});

(async()=>{
  const b=await chromium.launch();
  async function geraet(daten){
    const c=await b.newContext({viewport:{width:390,height:664}, timezoneId:'Europe/Berlin', reducedMotion:'reduce'});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.addInitScript(d=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; window.marketer={track:()=>{}};
      if(!sessionStorage.getItem('__da')){ sessionStorage.setItem('__da','1'); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); } }, daten||{});
    const p=await c.newPage(); p.fehler=[]; p.on('pageerror', e=>p.fehler.push(e.message)); return p;
  }
  const lage=p=>p.evaluate(()=>({satz:document.getElementById('fehler').innerText, marken:[...document.querySelectorAll('#seite [aria-invalid="true"]')].map(e=>e.id), fokus:document.activeElement.id}));

  // Die Fälle laufen gleichzeitig, jeder in seinem eigenen Browser-Kontext.
  // 1. Formular: alle fehlenden Felder auf einmal
  const faelle=['einhorn','piraten'].map(th=>async()=>{
    const p=await geraet({['sj.plan.'+th]:PLAN(th)});
    await p.goto(B+'party.html?thema='+th); await p.waitForSelector('#weiter', {timeout:15000}); await p.click('#weiter'); await p.waitForTimeout(300);
    let s=await lage(p);
    ok(s.marken.join()==='name,alter,datum' && s.satz==='Es fehlen noch: Vorname, Alter (bei „Wird“) und Datum.' && s.fokus==='name', th+': ein Tipp, drei Felder markiert, ein Satz („'+s.satz+'“), Fokus im ersten Feld');
    await p.fill('#name','Emma'); await p.waitForTimeout(150); s=await lage(p);
    ok(s.marken.join()==='alter,datum' && s.satz==='Es fehlen noch: Alter (bei „Wird“) und Datum.', th+': Nach dem Vornamen verliert er die Marke, der Satz nennt den Rest');
    await p.fill('#alter','6'); await p.waitForTimeout(150); s=await lage(p);
    ok(s.marken.join()==='datum' && s.satz==='Bitte ein Datum wählen.', th+': Fehlt nur noch eins, steht der bekannte Satz („'+s.satz+'“)');
    await p.fill('#datum', iso(14)); await p.waitForTimeout(150); s=await lage(p);
    ok(!s.marken.length && !s.satz, th+': Alles da, keine Marke und kein Satz mehr');
    ok(p.fehler.length===0, th+': Formular ohne JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  });

  // 2. Urkunden und Einladung: Zurück zum Schritt
  faelle.push(async()=>{
    const p=await geraet({'sj.plan.piraten':PLAN('piraten'), 'sj.party.piraten':PARTY('piraten')});
    await p.goto(B+'druck.html?thema=piraten#urkunden'); await p.waitForSelector('#zurueck', {timeout:15000});
    ok(await p.getAttribute('#zurueck','href')==='party.html?thema=piraten#s-karten', 'Urkunden direkt geöffnet: Zurück zeigt auf den Schritt, in dem gedruckt wird');
    await p.goto(B+'druck.html?thema=piraten#einladung'); await p.reload(); await p.waitForSelector('#zurueck');
    ok(await p.getAttribute('#zurueck','href')==='party.html?thema=piraten#einladung', 'Einladung direkt geöffnet: Zurück zeigt auf den Schritt „Gäste einladen“');
    await p.goto(B+'party.html?thema=piraten#s-basteln'); await p.waitForSelector('a[href*="druck.html"]', {timeout:15000}); await p.locator('a[href*="druck.html"]').first().click();
    await p.waitForURL('**/druck.html**'); await p.waitForSelector('#zurueck'); await p.click('#zurueck'); await p.waitForURL('**/party.html**');
    ok(/#s-basteln$/.test(p.url()), 'Aus dem Schritt geöffnet: Zurück führt wieder in den Schritt ('+p.url().replace(B,'')+')');
    ok(p.fehler.length===0, 'Urkunden: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  });

  // 3. Übersicht am Handy, abgemeldet mit eigener Party: erst die Party, dann der Hinweis
  faelle.push(async()=>{
    const p=await geraet({'sj.plan.piraten':PLAN('piraten'), 'sj.party.piraten':PARTY('piraten')});
    await p.goto(B); await p.waitForSelector('.handy .nur-hier', {timeout:15000});
    const s=await p.evaluate(()=>{ const h=document.querySelector('.handy .nur-hier').getBoundingClientRect(), k=document.querySelector('.handy .sn-held, .handy .wm').getBoundingClientRect(); return {hinweis:Math.round(h.top), karte:Math.round(k.top), unter:h.top>=k.bottom-1, text:document.querySelector('.handy .nur-hier').innerText, hoch:document.querySelector('.handy .nur-hier button').getBoundingClientRect().height}; });
    ok(s.unter && s.karte<200, 'Handy: Die Karte der eigenen Party steht oben (bei '+s.karte+' px), der Hinweis darunter (bei '+s.hinweis+' px)');
    ok(/Nur auf diesem Gerät/.test(s.text) && /Anmelden und sichern/.test(s.text) && s.hoch>=44, 'Handy: Hinweis und Knopf „Anmelden und sichern“ bleiben, Knopf mindestens 44 px hoch');
    ok(p.fehler.length===0, 'Übersicht: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  });

  (await Promise.allSettled(faelle.map(f=>f()))).forEach((t,i)=>{ if(t.status==='rejected') ok(false, 'Fall '+(i+1)+' bricht ab: '+String(t.reason && t.reason.message||t.reason).split('\n')[0]); });
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Stolperstellen: alles grün');
  process.exit(fehler?1:0);
})();
