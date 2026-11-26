// Wichtel Bommi (UNICORN-219): Aufbau-Bild „So könnte es aussehen“ über „Startklar für morgen?“.
// Regeln: `aufbauBild` in geschichten.json ⇔ Datei gN-aufbau.jpg da ⇔ in dateien.json (Alles herunterladen).
// Ohne Bild bleibt der Platz leer (nie ein Bild aus der Geschichte). Handy 390 px: nichts ragt heraus, Bild lädt lazy.
const fs=require('fs'), path=require('path');
const WK=require('../app/wichtel-kern.js'), WL=require('../app/wichtel-laden.js');
const A=path.join(__dirname,'..','app'), W=path.join(A,'themen','wichtel');
const G=JSON.parse(fs.readFileSync(path.join(W,'geschichten.json'),'utf8'));
const D=JSON.parse(fs.readFileSync(path.join(W,'dateien.json'),'utf8'));
const B=(process.env.BASIS||'http://localhost:8765');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };

// Daten und Dateien passen zusammen
for(const g of G.geschichten){
  const u=WK.medien(g.nr).aufbau, da=fs.existsSync(path.join(A,u));
  ok(u==='themen/wichtel/'+(g.nr===1?'muster':'g'+g.nr)+'/g'+g.nr+'-aufbau.jpg', 'Nr. '+g.nr+': Pfad '+u);
  ok(!!g.aufbauBild===da, 'Nr. '+g.nr+': aufbauBild '+(g.aufbauBild?'gesetzt':'fehlt')+' und Datei '+(da?'da':'nicht da'));
  ok(!!D.dateien[u]===da, 'Nr. '+g.nr+': dateien.json '+(da?'kennt':'ohne')+' das Aufbau-Bild');
  const l=WL.liste([g.nr], WK, D).map(x=>x.u);
  ok(l.includes(u)===da, 'Nr. '+g.nr+': Alles herunterladen '+(da?'lädt':'überspringt')+' das Aufbau-Bild');
}
ok(WL.liste([2], WK, null).some(x=>x.u==='themen/wichtel/g2/g2-aufbau.jpg'), 'Ohne dateien.json (Erzeuger) steht das Aufbau-Bild in der Liste');

// Seite
const html=fs.readFileSync(path.join(A,'wichtel.html'),'utf8');
const fig=/<figure class="aufbau-bild"[\s\S]*?<\/figure>/.exec(html);
ok(fig && /loading="lazy"/.test(fig[0]) && /width="768" height="1376"/.test(fig[0]), 'Bild mit loading=lazy und fester Größe (kein Springen)');
ok(fig && fig[0].includes('So könnte es aussehen. Macht es gern ganz anders.'), 'Satz unter dem Bild');
ok(html.indexOf('id="vg-aufbau-bild"')<html.indexOf('<h3>Startklar für morgen?</h3>'), 'Bild steht über „Startklar für morgen?“');

(async()=>{
  let chromium; try{ ({chromium}=require('playwright')); }catch(e){ console.log('ohne Playwright: Browser-Teil übersprungen'); return ende(); }
  const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:390,height:844}});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  // Geschichte 2 bekommt zum Prüfen ein Bild (echte Datei aus Bild 1), Geschichte 1 nicht.
  const geholt=[];
  await c.route('**/themen/wichtel/geschichten.json', async r=>{
    const j=JSON.parse(JSON.stringify(G)); j.geschichten.forEach(g=>{ g.aufbauBild = g.nr===2; });
    r.fulfill({status:200, contentType:'application/json', body:JSON.stringify(j)});
  });
  await c.route('**/g2-aufbau.jpg', r=>{ geholt.push(r.request().url()); r.fulfill({status:200, contentType:'image/jpeg', body:fs.readFileSync(path.join(W,'g2','g2-bild1.jpg'))}); });
  await c.addInitScript(()=>{ if(!sessionStorage.getItem('x')){ sessionStorage.setItem('x','1'); localStorage.setItem('sj.wichtel', JSON.stringify({schritt:3, paket:'klein', nr:[1,2,8], szenario:'gemischt', erster:'2026-12-01', letzter:'2026-12-22', eigene:{}})); } });
  const p=await c.newPage(), errs=[]; p.on('pageerror', e=>errs.push(e.message));

  await p.goto(B+'/app/wichtel.html#geschichte-1'); await p.waitForSelector('#s-geschichte:not([hidden])', {timeout:15000});
  ok(await p.locator('#vg-aufbau-bild').isHidden(), 'Nr. 1 ohne Bild: Platz bleibt leer');
  ok(!(await p.getAttribute('#vg-aufbau-img','src')), 'Nr. 1: kein Ersatzbild aus der Geschichte');

  await p.goto(B+'/app/wichtel.html#geschichte-2'); await p.waitForSelector('#s-geschichte:not([hidden])', {timeout:15000});
  await p.waitForFunction(()=>!document.getElementById('vg-aufbau-bild').hidden, null, {timeout:5000}).catch(()=>{});
  ok(await p.locator('#vg-aufbau-bild').isVisible(), 'Nr. 2 mit Bild: Bild ist da');
  const src=await p.getAttribute('#vg-aufbau-img','src'), alt=await p.getAttribute('#vg-aufbau-img','alt');
  ok(src==='themen/wichtel/g2/g2-aufbau.jpg', 'Nr. 2: richtiges Bild ('+src+')');
  ok(/^Beispiel für den Aufbau\. .+\.$/.test(alt||''), 'Alt-Text nennt den Aufbau ('+alt+')');
  await p.locator('#vg-aufbau-img').scrollIntoViewIfNeeded();
  await p.waitForFunction(()=>{ const i=document.getElementById('vg-aufbau-img'); return i.complete && i.naturalWidth>0; }, null, {timeout:5000}).catch(()=>{});
  const m=await p.evaluate(()=>{ const f=document.getElementById('vg-aufbau-bild').getBoundingClientRect(), s=document.getElementById('s-geschichte').getBoundingClientRect(), h=[...document.querySelectorAll('#s-geschichte h3')].find(x=>/Startklar/.test(x.textContent)).getBoundingClientRect();
    return { l:f.left, r:f.right, sl:s.left, sr:s.right, h:f.height, unten:f.bottom, start:h.top, breit:document.documentElement.scrollWidth, vh:innerHeight }; });
  ok(m.l>=m.sl-0.5 && m.r<=m.sr+0.5 && m.breit<=390, 'Handy 390 px: Bild nicht breiter als die Spalte, nichts ragt heraus');
  ok(m.h<m.vh*0.75, 'Bild nimmt nicht den ganzen Bildschirm ('+Math.round(m.h)+' von '+m.vh+' px)');
  ok(m.unten<=m.start, 'Bild steht über „Startklar für morgen?“');
  ok(geholt.length>0, 'Bild wird geladen');
  ok(errs.length===0, 'keine JS-Fehler '+errs.slice(0,2).join(' | '));
  await b.close(); ende();
})().catch(e=>{ console.log('FEHLER '+e.message); f++; ende(); });
function ende(){ console.log(f?f+' FEHLER':'ALLES OK'); process.exit(f?1:0); }
