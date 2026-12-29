// Hörprobe mit „Emma“ (UNICORN-511, UNICORN-514, Felix 29. Dezember): Jede freigeschaltete Schatzsuche hat eine, in der Stimme ihrer Figur.
// Der Knopf steht nur da, wo es die Aufnahme gibt. Vorher blieb er bei Piraten, Dino und Ritter stumm. Ohne Netz sagt die Seite, woran es liegt.
// Neue Aufnahme: „beispiel“: true in tour.json unter „namenSaetze“, dann „Stimmen erzeugen“ mit dem Thema auf dem Branch starten.
const fs=require('fs'), path=require('path'), { spawnSync }=require('child_process');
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
const ohne=themen.filter(th=>!da(th,'namen-beispiel.mp3')); ok(!ohne.length, 'Jede freigeschaltete Schatzsuche hat eine Hörprobe'+(ohne.length ? ', es fehlt: '+ohne.join(', ') : ' ('+themen.join(', ')+')'));
// 1b. Die Aufnahme passt zu den Sätzen von heute: Ändert jemand Text oder Stimme, braucht es eine neue. Fremde Namen nimmt das Skript nicht an.
const skript=(...a)=>spawnSync(process.execPath, [path.join(__dirname,'../stimmen/beispiel.mjs'), ...a, '--neu'], {encoding:'utf8', env:{PATH:process.env.PATH}});
for(const th of themen){ const r=skript('--thema',th), j=da(th,'namen-beispiel.json') ? JSON.parse(fs.readFileSync(path.join(T,th,'namen-beispiel.json'),'utf8')) : {};
  ok(r.status===0 && /Hörprobe aktuell/.test(r.stdout) && j.name==='Emma' && (j.text||'').split('Emma').length===5 && !/[{}\[\]]/.test(j.text), th+': Aufnahme passt zu Text und Stimme der Namens-Sätze ('+r.stdout.trim().slice(0,60)+')'); }
// 1c. Alle gleich laut (Käpt’n Kringel kam 9 dB lauter aus der Aufnahme als Funkel). Braucht ffmpeg, sonst übersprungen.
if(spawnSync('ffmpeg',['-version']).status===0){ const laut=themen.map(th=>{ const e=spawnSync('ffmpeg',['-hide_banner','-nostats','-i',path.join(T,th,'namen-beispiel.mp3'),'-af','loudnorm=print_format=json','-f','null','-'],{encoding:'utf8'}).stderr||'', z=n=>+(new RegExp('"'+n+'" : "(-?[\\d.]+)"').exec(e)||[])[1]; return {th, i:z('input_i'), tp:z('input_tp')}; });
  ok(laut.every(x=>Math.abs(x.i+20)<=1.2 && x.tp<=-.9), 'Alle Hörproben gleich laut, −20 LUFS ± 1, Spitzen unter −1 dB ('+laut.map(x=>x.th+' '+x.i).join(', ')+')'); }
else console.log('übersprungen: Lautstärke, ffmpeg fehlt');
ok(skript('--thema','detektiv').status===0 && /nichts zu tun/.test(skript('--thema','detektiv').stdout), 'Detektiv ohne Eintrag: Das Skript nimmt nichts auf, kostet nichts');
ok([['--thema','../einhorn'],['--thema'],['--thema','gibtsnicht']].every(a=>skript(...a).status===1), 'Falsches Thema: Das Skript hört auf, bevor es etwas aufnimmt');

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
