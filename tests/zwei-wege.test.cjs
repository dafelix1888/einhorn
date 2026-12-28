// Zwei Wege, ein roter Faden (UNICORN-506, Felix 28. Dezember; HPM-2 A3, A11, A13):
// „Ohne Tablet, ihr lest vor“ (Ausdrucken und losgehen) und „Mit Tablet, die Figur spricht“ (Ganze Party planen).
// Von der Startseite über Landingpage, Übersicht, Steckbrief und Seite des Abenteuers bis zu Planer und Tour steht dieselbe Marke mit Zeichen da,
// am Handy genauso wie am Rechner, und ein Satz sagt, für wen der Weg passt.
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const W=''+(process.env.BASIS||'http://localhost:8765')+'/', B=W+'app/', OHNE='Ohne Tablet, ihr lest vor', MIT='Mit Tablet, die Figur spricht';
const themen=JSON.parse(fs.readFileSync(path.join(__dirname,'../app/themen/index.json'),'utf8')).themen.filter(t=>t.status==='verfuegbar' && t.papier && t.druckkarte).map(t=>t.id);
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const PLAN=(th,mehr)=>Object.assign({format:1, thema:th, variante:'a', kinder:7, adresse:'Musterweg 1', strecke:800, stand:'x', stationen:Array.from({length:7},(_,i)=>({lat:53.55+i*.0006, lng:9.95, name:i?'Platz '+i:'Haustür'}))}, mehr);

(async()=>{
  const b=await chromium.launch();
  async function geraet(w,h,daten){
    const c=await b.newContext({viewport:{width:w,height:h}, reducedMotion:'reduce'}); await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.addInitScript(d=>{ window.KONTO_TEST={url:'',key:''}; for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, daten||{});
    const p=await c.newPage(); p.fehler=[]; p.on('pageerror', e=>p.fehler.push(e.message)); return p;
  }
  // Alle sichtbaren Marken in einem Bereich, mit Text, Zeichen und Lage
  const marken=(p,wo)=>p.evaluate(s=>[...document.querySelectorAll(s+' .weg-marke')].filter(e=>e.offsetParent).map(e=>{ const r=e.getBoundingClientRect(), z=getComputedStyle(e,'::before');
    return {t:e.innerText.replace(/\s+/g,' ').trim(), art:e.classList.contains('ohne')?'ohne':'mit', zeichen:/^url/.test(z.maskImage||z.webkitMaskImage) && parseFloat(z.width)>10, oben:r.top, unten:r.bottom, px:parseFloat(getComputedStyle(e).fontSize)}; }), wo);
  const paar=l=>l.length===2 && l[0].art==='ohne' && l[0].t===OHNE && l[1].art==='mit' && l[1].t===MIT && l.every(x=>x.zeichen);
  const frei=p=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);

  // 1. Startseite: im Kopf und an den beiden Zielen
  const start=async(w,h)=>{
    const p=await geraet(w,h); await p.goto(W); await p.waitForTimeout(200);
    const l=await marken(p,'.kopf-teil'), k=await p.evaluate(()=>{ const q=s=>document.querySelector(s).getBoundingClientRect(), a=q('[data-hauptknopf]'), n=q('.neben');
      return {a:a.top, au:a.bottom, n:n.top, nu:n.bottom, strasse:q('.haus').top, saetze:[...document.querySelectorAll('.tuer .bei')].filter(e=>e.offsetParent && e.getBoundingClientRect().bottom<=innerHeight).map(e=>e.innerText)}; });
    ok(paar(l) && l.every(x=>x.px>=19) && l[0].unten<=k.a && l[1].unten<=k.n && k.nu<=h, w+' px Startseite: „'+OHNE+'“ groß über „Ausdrucken und losgehen“, „'+MIT+'“ über „Ganze Party planen“, ohne Scrollen');
    ok(k.saetze.length===2 && k.saetze.every(x=>/^Gut, wenn ihr /.test(x)) && /ohne Einkauf, ohne Anmeldung/.test(k.saetze[0]) && /Einladungen, Checkliste und GPS/.test(k.saetze[1]), w+' px Startseite: je ein Satz, für wen der Weg passt ('+k.saetze.join(' | ')+')');
    ok(w>640 ? Math.abs(k.a-k.n)<4 : k.n>k.au && k.strasse<h-80, w+' px Startseite: '+(w>640 ? 'beide Knöpfe auf einer Höhe' : 'untereinander, die Straße fängt darunter noch an'));
    for(const [ziel,text,hin] of [['schnellstart',OHNE,'#party'],['party',MIT,'#schnellstart']]){
      const m=await marken(p,'#'+ziel); ok(m.length===1 && m[0].t===text && m[0].zeichen && await p.getAttribute('#'+ziel+' .hinueber a','href')===hin, w+' px Startseite, #'+ziel+': dieselbe Marke, am Ende der Weg zum anderen'); }
    ok(await frei(p) && !p.fehler.length, w+' px Startseite: nichts ragt heraus, keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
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
  // 3. App: Übersicht, Steckbrief, Seite des Abenteuers
  const app=async()=>{
    const p=await geraet(390,844); await p.goto(B); await p.waitForSelector('.handy .fahrplan .weg-marke'); const l=await marken(p,'.handy .fahrplan[data-welt="einhorn"]');
    ok(l.length===2 && l[0].t===OHNE && l[1].art==='mit' && /^Mit Tablet: ganze Party planen$/.test(l[1].t) && l.every(x=>x.zeichen), 'Übersicht: „'+l.map(x=>x.t).join('“ und „')+'“');
    await p.evaluate(()=>UebSpalte.oeffnen('dino')); await p.waitForSelector('.sb-schnell'); const s=await marken(p,'.sb-inhalt'); ok(paar(s), 'Steckbrief: beide Marken ('+s.map(x=>x.t).join(' | ')+')');
    for(const th of themen){ await p.goto(B+'#/abenteuer/'+th); await p.reload(); await p.waitForSelector('.aktion .wege-zwei'); const a=await marken(p,'.aktion');
      ok(paar(a) && /Gut, wenn ihr einfach loslegen wollt/.test(await p.innerText('.wege-zwei')) && await p.locator('.aktion a.voll').innerText()==='Route planen' && (await marken(p,'.schnell-box'))[0].t===OHNE && await frei(p), th+' Seite des Abenteuers: beide Wege mit Marke und Satz'); }
    ok(!p.fehler.length, 'App: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
    // Wer schon die ganze Party plant, hat gewählt
    const q=await geraet(390,844,{'sj.plan.dino':PLAN('dino')}); await q.goto(B+'#/abenteuer/dino'); await q.waitForSelector('.aktion .voll'); ok(!(await q.$('.aktion .wege-zwei')) && /^Weiter/.test(await q.innerText('.aktion a.voll')), 'Route der ganzen Party: „Weiter“, keine Wahl mehr'); await q.context().close();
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
    ok(await p.getAttribute('[data-womit="tablet"]','aria-pressed')==='true', 'Party anlegen: „Mit Tablet“ ist vorgewählt, wie es der Knopf auf der Startseite verspricht');
    ok(!p.fehler.length, 'Danach: keine JS-Fehler '+p.fehler.join(' | ')); await p.context().close();
  };
  const teile=await Promise.allSettled([start(390,664), start(1440,900), landing(390,664), landing(1440,900), app(), danach()]);
  teile.forEach((t,i)=>{ if(t.status==='rejected') ok(false, 'Teil '+(i+1)+' bricht ab: '+String(t.reason && t.reason.message||t.reason).split('\n')[0]); });
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Zwei Wege: alles grün'); process.exit(fehler?1:0);
})();
