// Hörprobe mit „Emma“ (UNICORN-511, Felix 29. Dezember): Der Knopf steht nur da, wo es die Aufnahme gibt. Vorher blieb er bei
// Piraten, Dino und Ritter stumm, ohne Meldung. Ohne Netz sagt die Seite, woran es liegt.
// Gibt es für ein Abenteuer eine Aufnahme: „beispiel“ in tour.json unter „namenSaetze“ setzen und beide Dateien dazulegen.
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/', T=path.join(__dirname,'../app/themen');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const themen=JSON.parse(fs.readFileSync(path.join(T,'index.json'),'utf8')).themen.filter(t=>t.status==='verfuegbar' && t.tour).map(t=>t.id);
const tour=th=>JSON.parse(fs.readFileSync(path.join(T,th,'tour.json'),'utf8')), da=(th,n)=>fs.existsSync(path.join(T,th,n));

// 1. Daten: „beispiel“ steht genau dort, wo Ton und Text liegen, auch bei Abenteuern, die erst kommen
for(const th of fs.readdirSync(T).filter(n=>da(n,'tour.json'))){
  const an=!!(tour(th).namenSaetze||{}).beispiel, ton=da(th,'namen-beispiel.mp3'), text=da(th,'namen-beispiel.json');
  ok(an===ton && an===text, th+': '+(an ? 'Aufnahme eingetragen und vorhanden' : 'keine Aufnahme, nichts eingetragen'));
}
ok(themen.some(th=>da(th,'namen-beispiel.mp3')), 'Mindestens eine Schatzsuche hat eine Hörprobe');

const iso=n=>{ const d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const party=th=>({format:1, thema:th, kind:{name:'Mia', alter:6}, datum:iso(9), start:'15:00', kinder:7, helfer:2, vorausgeher:true, ort:'drinnen', planB:true, ausdrucke:true, material:'gemischt', erledigt:{}, einkauf:{}});
(async()=>{
  const b=await chromium.launch(), err=[];
  await Promise.all(themen.map(async th=>{
    const c=await b.newContext({viewport:{width:390,height:844}}), fehlt=[]; let stumm=false;
    await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>r.abort());
    await c.route(/namen-beispiel\./, r=>stumm ? r.abort() : r.continue());
    await c.addInitScript(([k,p])=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; localStorage.setItem(k, JSON.stringify(p)); }, ['sj.party.'+th, party(th)]);
    const p=await c.newPage(); p.on('pageerror', e=>err.push(th+': '+e.message)); p.on('response', r=>{ if(/namen-beispiel/.test(r.url()) && r.status()>=400) fehlt.push(r.url()); });
    const hat=da(th,'namen-beispiel.mp3');
    // Überblick und „So spielt ihr“
    await p.goto(B+'party.html?thema='+th); await p.waitForSelector('.namen-pille');
    ok(/Hörprobe/.test(await p.innerText('.namen-pille'))===hat, th+': Überblick verspricht die Hörprobe '+(hat?'':'nicht'));
    await p.goto(B+'party.html?thema='+th+'#so-spielt-ihr'); await p.waitForSelector('#namen-block');
    const satz=await p.evaluate(()=>document.querySelector('#namen-block+p').innerText);
    ok(await p.locator('.namen-zeile [data-namen-beispiel]').count()===(hat?1:0) && await p.locator('.namen-zeile [data-oeffne="namen"]').count()===1 && /Hört rein/.test(satz)===hat, th+': „So spielt ihr“ '+(hat?'mit':'ohne')+' Hörprobe, Einsprechen bleibt');
    // Eigene Ansicht: Knopf und Tipp auf die Figur
    await p.goto(B+'party.html?thema='+th+'#namen'); await p.waitForSelector('.nm-strahl'); await p.waitForTimeout(150);
    ok(await p.locator('#nm-haupt [data-namen-beispiel]').count()===(hat?1:0) && await p.locator('#nm-haupt [data-konto="anmelden"]').count()===1, th+': Ansicht „… kennt Mia“ '+(hat?'mit':'ohne')+' Hörprobe, Hauptknopf bleibt');
    await p.click('.nm-funkel'); await p.waitForTimeout(350);
    ok(await p.locator('.nm-buehne.spricht').count()===(hat?1:0) && await p.evaluate(()=>getComputedStyle(document.querySelector('.nm-funkel')).cursor)===(hat?'pointer':'auto') && !fehlt.length, th+': Tipp auf die Figur '+(hat?'spielt':'tut nichts und sieht nicht wie ein Knopf aus')+', keine fehlende Datei '+fehlt.join());
    if(hat){
      await p.click('#nm-haupt [data-namen-beispiel]'); stumm=true; await p.goto(B+'party.html?thema='+th+'#so-spielt-ihr'); await p.reload(); await p.waitForSelector('#namen-block');
      await p.click('.namen-zeile [data-namen-beispiel]'); await p.waitForSelector('#toast:not([hidden])', {timeout:4000}).catch(()=>{});
      ok(/Hörprobe braucht Internet/.test(await p.innerText('#toast').catch(()=>'')), th+': ohne Netz ein Satz statt Stille („So spielt ihr“)');
      await p.goto(B+'party.html?thema='+th+'#namen'); await p.reload(); await p.waitForSelector('.nm-strahl'); await p.click('#nm-haupt [data-namen-beispiel]'); await p.waitForSelector('#namen-fehler:not([hidden])', {timeout:4000}).catch(()=>{});
      ok(/Hörprobe braucht Internet/.test(await p.innerText('#namen-fehler').catch(()=>'')) && !(await p.locator('.nm-buehne.spricht').count()), th+': ohne Netz ein Satz in der Ansicht, die Figur steht still');
      stumm=false; await p.click('#nm-haupt [data-namen-beispiel]'); await p.waitForTimeout(350);
      ok(await p.locator('#namen-fehler').isHidden() && await p.locator('.nm-buehne.spricht').count()===1, th+': wieder Netz: Der Satz verschwindet, die Hörprobe spielt');
    }
    await c.close();
  }));
  ok(!err.length, 'keine JS-Fehler '+err.slice(0,3).join(' | '));
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
