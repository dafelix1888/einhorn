// Zwei Wege, ein roter Faden (UNICORN-506, Felix 28. Dezember; HPM-2 A3, A11, A13):
// „Ohne Tablet, ihr lest vor“ (Ausdrucken und losgehen) und „Mit Tablet, die Figur spricht“ (Ganze Party planen).
// Von der Startseite über Landingpage, Übersicht, Steckbrief und Seite des Abenteuers bis zu Planer und Tour steht dieselbe Marke mit Zeichen da,
// am Handy genauso wie am Rechner, und ein Satz sagt, für wen der Weg passt. Ein weiterer sagt, wo man Gäste einlädt und selbst vorliest (UNICORN-546).
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const W=''+(process.env.BASIS||'http://localhost:8765')+'/', B=W+'app/', OHNE='Ohne Tablet, ihr lest vor', MIT='Mit Tablet, die Figur spricht', SELBST=/Gäste einladen und selbst vorlesen\? Das wählt ihr bei „Ganze Party planen“\./;
const themen=JSON.parse(fs.readFileSync(path.join(__dirname,'../app/themen/index.json'),'utf8')).themen.filter(t=>t.status==='verfuegbar' && t.papier && t.druckkarte).map(t=>t.id);
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const PLAN=(th,mehr)=>Object.assign({format:1, thema:th, variante:'a', kinder:7, adresse:'Musterweg 1', strecke:800, stand:'x', stationen:Array.from({length:7},(_,i)=>({lat:53.55+i*.0006, lng:9.95, name:i?'Platz '+i:'Haustür'}))}, mehr);

(async()=>{
  const b=await chromium.launch();
  async function geraet(w,h,daten){
    const c=await b.newContext({viewport:{width:w,height:h}, reducedMotion:'reduce'}); await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.addInitScript(d=>{ window.KONTO_TEST={url:'',key:''}; if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1'); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, daten||{});   // nur einmal, sonst ist jede Wahl beim nächsten Seitenwechsel wieder weg
    const p=await c.newPage(); p.fehler=[]; p.on('pageerror', e=>p.fehler.push(e.message)); return p;
  }
  // Alle sichtbaren Marken in einem Bereich, mit Text, Zeichen und Lage
  const marken=(p,wo)=>p.evaluate(s=>[...document.querySelectorAll(s+' .weg-marke')].filter(e=>e.offsetParent).map(e=>{ const r=e.getBoundingClientRect(), z=getComputedStyle(e,'::before');
    return {t:e.innerText.replace(/\s+/g,' ').trim(), art:e.classList.contains('ohne')?'ohne':'mit', zeichen:/^url/.test(z.maskImage||z.webkitMaskImage) && parseFloat(z.width)>10, oben:r.top, unten:r.bottom, px:parseFloat(getComputedStyle(e).fontSize)}; }), wo);
  const paar=l=>l.length===2 && l[0].art==='ohne' && l[0].t===OHNE && l[1].art==='mit' && l[1].t===MIT && l.every(x=>x.zeichen);
  const frei=p=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);

  // 1. Startseite (UNICORN-540): Sie fragt nicht nach Papier oder Tablet, sie zeigt beides. Gefragt wird, wenn die Route steht, unter der eigenen Karte
  //    (papier.html?teil=route), mit denselben zwei Marken, Knöpfen und Sätzen wie auf den Landingpages. Drinnen gibt es keine Karte, dort stehen nur die Türen.
  const start=async(w,h)=>{
    let p=await geraet(w,h); await p.goto(W); await p.waitForTimeout(200);
    ok(!(await marken(p,'body')).length && /Ihr lest vor\. Oder die Figur spricht\./.test(await p.innerText('.art h2')) && /Wählen könnt ihr später, wenn eure Route steht/.test(await p.innerText('.art')), w+' px Startseite: zeigt beide Wege, gewählt wird nach der Route');
    ok(await frei(p) && !p.fehler.length, w+' px Startseite: nichts ragt heraus, keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
    for(const innen of [false,true]){ const plan={format:1, thema:'piraten', variante:innen?'c':'a', kinder:8, adresse:'Teststraße 1', strecke:900, stand:'x', offen:1, mitKarte:innen?undefined:1, stationen:innen?[]:[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*.0007,lng:9.9+(i%3)*.0009,name:'Ecke '+(i+1)}))};
      p=await geraet(w,h,{'sj.plan.piraten':plan}); await p.goto(B+'papier.html?thema=piraten&teil=route&ort='+(innen?'drinnen':'draussen')); await p.waitForSelector('#pr-wahl:not([hidden])',{timeout:15000}); await p.waitForTimeout(200);
      const l=await marken(p,'#pr-wahl'), k=await p.evaluate(()=>{ const q=s=>document.querySelector(s).getBoundingClientRect(), a=q('#pr-ohne'), n=q('#pr-mit'), da=s=>{ const e=document.querySelector(s); return !!e && !!e.offsetParent; }; return {a:a.top, n:n.top, h:Math.min(a.height,n.height), ha:document.querySelector('#pr-ohne').getAttribute('href'), hn:document.querySelector('#pr-mit').getAttribute('href'), saetze:[...document.querySelectorAll('.pr-tuer p:last-child')].map(e=>e.innerText), karte:da('#pr-karte'), wege:da('#pr-wege'), leiste:da('#pr-leiste'), schnell:da('#pr-schnell'), titel:document.getElementById('pp-titel').innerText}; });
      const wo=w+' px nach der Route, '+(innen?'drinnen':'draußen'); ok(paar(l) && l[0].unten<=k.a && l[1].unten<=k.n && k.h>=48 && (w>640 ? Math.abs(k.a-k.n)<4 : k.n>k.a), wo+': „'+OHNE+'“ und „'+MIT+'“, je mit Knopf');
      ok(k.saetze.length===2 && k.saetze.every(x=>/^Gut, wenn ihr /.test(x)) && k.ha==='papier.html?thema=piraten&schnell=1&ort='+(innen?'drinnen':'draussen') && k.hn==='party.html?thema=piraten', wo+': je ein Satz und das richtige Ziel');
      ok(await p.evaluate(()=>{ const e=document.getElementById('pr-selbst'), r=e.getBoundingClientRect(), m=document.getElementById('pr-mit-satz').getBoundingClientRect(); return e.innerText==='Gäste einladen und selbst vorlesen? Das wählt ihr bei „Ganze Party planen“.' && r.top>=m.bottom && r.right<=innerWidth; }) && /GPS/.test(await p.innerText('main'))===!innen, wo+': Einladen geht auch ohne Tablet, ein Satz sagt wo; '+(innen?'kein Wort von GPS':'GPS steht dabei'));
      ok(k.karte===!innen && k.wege===!innen && !k.leiste && !k.schnell && (innen ? k.titel==='Wie wollt ihr spielen?' : /Route/.test(k.titel)), wo+': '+(innen?'keine Karte, nur die Frage':'zuerst die eigene Karte, kein dritter Weg daneben'));
      const pl=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sj.plan.piraten'))); await p.click('#pr-ohne'); await p.waitForURL('**schnell=1**'); ok((await pl()).weg==='schnell', wo+': „Alles ausdrucken“ macht später im Schnellstart weiter');
      await p.goBack(); await p.waitForSelector('#pr-wahl:not([hidden])'); await p.click('#pr-mit'); await p.waitForURL('**/party.html**'); const x=await pl(); ok(!x.weg && !x.offen, wo+': Zurück und umentschieden, die Frage ist beantwortet');
      ok(await frei(p) && !p.fehler.length, wo+': keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close(); }
    // Weggegangen, bevor gewählt ist: Übersicht und Startseite führen zurück zur Frage. Mit Party auf dem Gerät ist nichts offen.
    if(w>640){ p=await geraet(390,664,{'sj.plan.dino':{format:1,thema:'dino',variante:'a',kinder:8,strecke:900,offen:1,mitKarte:1,kartenDa:1,stationen:[{lat:53.5,lng:9.9},{lat:53.501,lng:9.901}]}}); await p.goto(W); await p.click('#kopf-konto'); const z='papier.html?thema=dino&teil=route&ort=draussen';
      ok(/Papier oder Tablet/.test(await p.innerText('[data-weiter]')) && await p.getAttribute('[data-weiter] a','href')==='/app/'+z, 'Noch nicht gewählt: Das Menü der Startseite führt zur Frage'); await p.goto(B+'#/abenteuer/dino'); await p.waitForSelector('a[href="'+z+'"]',{timeout:15000}).catch(()=>{}); ok(await p.locator('a[href="'+z+'"]').count()>0, 'Noch nicht gewählt: Die Übersicht führt zur Frage'); await p.context().close(); }
  };
  // 2. Landingpages: oben und am Schluss beide Wege; wer schon angefangen hat, sieht nur „Weiter“
  const landing=async(w,h)=>{
    const p=await geraet(w,h);
    for(const th of themen){ await p.goto(W+th+'/'); await p.waitForTimeout(150);
      const oben=await marken(p,'.held'), unten=await marken(p,'.schluss'), t=await p.innerText('.held .wege-zwei');
      ok(paar(oben) && paar(unten) && (t.match(/Gut, wenn ihr /g)||[]).length===2 && await frei(p), th+' '+w+' px Landingpage: beide Marken oben und am Schluss, je ein Satz „Gut, wenn …“'); }
    await p.context().close();
    const q=await geraet(w,h,{'sj.plan.piraten':PLAN('piraten',{weg:'schnell'})}); await q.goto(W+'piraten/'); await q.waitForTimeout(150);
    ok(!(await marken(q,'.held')).length && !(await marken(q,'.schluss')).length && /^Weiter/.test(await q.innerText('[data-hauptknopf]')), w+' px Landingpage, schon angefangen: „Weiter“, keine Wahl mehr'); await q.context().close();
  };
  // 3. App: Steckbrief, Seite des Abenteuers (auf dem Start stehen nur Kacheln, UNICORN-541)
  const app=async()=>{
    const p=await geraet(390,844); await p.goto(B); await p.waitForSelector('.handy .kachel');
    await p.evaluate(()=>UebSpalte.oeffnen('dino')); await p.waitForSelector('.sb-schnell'); const s=await marken(p,'.sb-inhalt'); ok(paar(s) && SELBST.test(await p.innerText('.sb-inhalt')) && /GPS/.test(await p.innerText('.sb-schnell[data-ganze-party]')), 'Steckbrief: beide Marken ('+s.map(x=>x.t).join(' | ')+') und wo man ohne Tablet einlädt');
    for(const th of themen){ await p.goto(B+'#/abenteuer/'+th); await p.reload(); await p.waitForSelector('.aktion .wege-zwei'); const a=await marken(p,'.aktion');
      ok(paar(a) && /Gut, wenn ihr einfach loslegen wollt/.test(await p.innerText('.wege-zwei')) && await p.locator('.aktion a.voll').innerText()==='Route planen' && (await marken(p,'.schnell-box'))[0].t===OHNE && await frei(p), th+' Seite des Abenteuers: beide Wege mit Marke und Satz');
      ok(SELBST.test(await p.innerText('.wege-zwei')) && /Checkliste und GPS\./.test(await p.innerText('.wege-zwei')), th+' Seite des Abenteuers: Einladen geht auch ohne Tablet, ein Satz sagt wo'); }
    ok(!p.fehler.length, 'App: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
    // Wer schon die ganze Party plant, hat gewählt
    const q=await geraet(390,844,{'sj.plan.dino':PLAN('dino')}); await q.goto(B+'#/abenteuer/dino'); await q.waitForSelector('.aktion .voll'); ok(!(await q.$('.aktion .wege-zwei')) && /^Weiter/.test(await q.innerText('.aktion a.voll')), 'Route der ganzen Party: „Weiter“, keine Wahl mehr'); await q.context().close();
  };
  // Drinnen gibt es kein GPS (UNICORN-546): Es steht weder auf der Seite des Abenteuers noch im Steckbrief, in der Party oder im Menü des Spiels
  const drinnen=async()=>{
    const p=await geraet(390,664,{'sj.plan.dino':PLAN('dino',{variante:'c', weg:'schnell', stationen:[], strecke:0, adresse:''})}); await p.goto(B+'#/abenteuer/dino'); await p.waitForSelector('.aktion .wege-zwei');
    ok(/mit Einladungen und Checkliste\./.test(await p.innerText('.wege-zwei')) && !/GPS/.test(await p.innerText('.aktion')) && !/GPS/.test(await p.innerText('.mobil-jetzt')), 'Drinnen, Seite des Abenteuers: „mit Einladungen und Checkliste“, ohne GPS');
    ok(/führt draußen per GPS/.test(await p.evaluate(()=>document.getElementById('info').textContent)), 'Drinnen, Informationen: GPS nur für draußen');
    await p.evaluate(()=>UebSpalte.oeffnen('dino')); await p.waitForSelector('.sb-selbst'); ok(!/GPS/.test(await p.innerText('.sb-inhalt')), 'Drinnen, Steckbrief: ohne GPS');
    ok(!p.fehler.length, 'Drinnen: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
    const PA={format:1, thema:'dino', kind:{name:'Mia', alter:5}, datum:'2030-06-01', start:'15:00', kinder:6, helfer:2, vorausgeher:false, ort:'drinnen', material:'digital', erledigt:{}, einkauf:{}};
    const q=await geraet(390,664,{'sj.plan.dino':PLAN('dino',{variante:'c', stationen:[], strecke:0, adresse:''}), 'sj.party.dino':PA}); await q.goto(B+'party.html?thema=dino'); await q.waitForSelector('.held');
    await q.click('[data-oeffne="spiel"]'); await q.waitForSelector('#so-spielt-ihr'); ok(!/GPS/.test(await q.evaluate(()=>[...document.querySelectorAll('#so-spielt-ihr .wozu, #so-spielt-ihr ol')].map(e=>e.innerText).join(' '))), 'Drinnen, Party: „So spielt ihr“ ohne GPS');
    await q.goto(B+'party.html?thema=dino#s-partytag'); await q.waitForSelector('.probe-tablet'); const t=await q.innerText('.probe-tablet'); ok(/Einrichten/.test(t) && !/GPS/.test(t), 'Drinnen, Partytag: '+t.split('. ').pop());
    await q.goto(B+'spiel.html?thema=dino'); await q.waitForSelector('#btn-erw'); await q.waitForFunction(()=>document.getElementById('erw-gps').hidden, null, {timeout:15000}).catch(()=>{}); await q.click('#btn-erw'); ok(!/GPS/.test(await q.innerText('#erw-menu')) && await q.evaluate(()=>document.getElementById('k-punkte').hidden), 'Drinnen, Spiel: im Menü und unter „Einrichten“ keine GPS-Punkte');
    ok(!q.fehler.length, 'Drinnen, Party und Spiel: keine JS-Fehler '+q.fehler.join(' | ')); await q.context().close();
  };
  // 4. Danach: „Ohne Tablet“ auf allen drei Seiten des Schnellstarts, die Party sagt, was kommt, und fragt „Wer erzählt?“
  const danach=async()=>{
    const p=await geraet(390,664,{'sj.plan.ritter':PLAN('ritter',{weg:'schnell'})});
    for(const [seite,nr] of [['planer.html?thema=dino&ziel=karten',1],['papier.html?thema=ritter&schnell=1&ort=draussen',2],['vorlesen.html?thema=ritter&schnell=1&ort=draussen',3]]){
      await p.goto(B+seite); await p.waitForSelector('.schnell-titel',{timeout:15000}); const m=(await marken(p,'body')).filter(x=>/Schritt/.test(x.t));
      ok(m.length===1 && m[0].art==='ohne' && m[0].zeichen && m[0].t==='Ohne Tablet Schnellstart · Schritt '+nr+' von 3' && await frei(p), 'Schnellstart, Schritt '+nr+': „'+(m[0]||{}).t+'“'); }
    await p.goto(B+'planer.html?thema=piraten'); await p.waitForSelector('#party-satz',{timeout:15000});
    ok(/^Zuerst eure Route\. Danach ladet ihr Gäste ein und wählt, wer erzählt: Käpt’n Kringel auf dem Tablet oder ihr selbst\.$/.test(await p.innerText('#party-satz')) && !(await p.$('.schnell-titel')), 'Ganze Party, Schritt 1: '+await p.innerText('#party-satz'));
    ok(/Schritt 1 von 9/.test(await p.innerText('.wegweiser')), 'Ganze Party: neun Schritte, mit Material und Tablet');
    ok(await p.evaluate(()=>document.getElementById('adresse').getBoundingClientRect().bottom<innerHeight), 'Ganze Party, Schritt 1: Das Adressfeld steht ohne Scrollen da');
    await p.goto(B+'party.html?thema=ritter'); await p.waitForSelector('[data-womit]'); ok(await p.innerText('#womit-frage')==='Wer erzählt?' && (await marken(p,'.womit')).map(x=>x.art+':'+x.t).join()==='ohne:Auf Papier,mit:Mit Tablet', 'Party anlegen: „Wer erzählt?“ mit denselben Zeichen');
    ok(await p.getAttribute('[data-womit="tablet"]','aria-pressed')==='true', 'Party anlegen: „Mit Tablet“ ist vorgewählt, wie es der Knopf „Ganze Party planen“ verspricht');
    ok(!p.fehler.length, 'Danach: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  };
  const teile=await Promise.allSettled([start(390,664), start(1440,900), landing(390,664), landing(1440,900), app(), drinnen(), danach()]);
  teile.forEach((t,i)=>{ if(t.status==='rejected') ok(false, 'Teil '+(i+1)+' bricht ab: '+String(t.reason && t.reason.message||t.reason).split('\n')[0]); });
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Zwei Wege: alles grün'); process.exit(fehler?1:0);
})();
