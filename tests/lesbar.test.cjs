// Lesen und Bedienen ohne Maus (UNICORN-513, Felix 29. Dezember), gefunden mit einer automatischen Prüfung auf Barrieren.
//   1. Landingpages: Die Reihe „Wer mitspielt“ rollt am Handy seitlich. Dann muss sie auch mit der Tastatur zu erreichen sein.
//   2. Blätter zum Ausdrucken: Die kleine Beschriftung über dem Text zum Vorlesen („Funkel sagt“) hat auf ihrem Grund mindestens Kontrast 4,5.
//   3. Wichtel nach dem Advent: Die App verspricht vom 27. Dezember bis Ende Oktober nicht mehr „euren Dezember“.
//   4. Party anlegen: Am Zähler steht, dass das Geburtstagskind mitzählt.
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const W=(process.env.BASIS||'http://localhost:8765')+'/', R=path.join(__dirname,'..');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const themen=JSON.parse(fs.readFileSync(path.join(R,'app/themen/index.json'),'utf8')).themen.filter(t=>t.status==='verfuegbar' && t.tour).map(t=>t.id);
(async()=>{
  const b=await chromium.launch(), err=[];
  const auf=async(adresse, o)=>{ o=o||{}; const c=await b.newContext({viewport:{width:o.breit||390, height:844}, reducedMotion:'reduce'}); await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>r.abort());
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; }); c.setDefaultTimeout(20000); const p=await c.newPage(); if(o.tag) await p.clock.setFixedTime(new Date(o.tag+'T12:00:00')); p.on('pageerror', e=>err.push(adresse+': '+e.message)); await p.goto(W+adresse, {waitUntil:'domcontentloaded'}); return p; };
  const liste=[
    ...themen.map(th=>async()=>{ // 1.
      for(const w of [320,390]){ const p=await auf(th+'/', {breit:w}); await p.waitForSelector('.figuren .reihe'); await p.waitForTimeout(250);
        const r=await p.evaluate(()=>{ const l=document.querySelector('.figuren .reihe'), rollt=l.scrollWidth>l.clientWidth+1; if(!rollt) return {rollt}; const innen=l.querySelector('a,button'); if(!innen) l.focus(); return {rollt, geht:!!innen || document.activeElement===l, name:l.getAttribute('aria-label')||!!innen}; });
        ok(!r.rollt || r.geht && r.name, th+' Landingpage '+w+' px: '+(r.rollt ? 'Reihe rollt und ist mit der Tastatur erreichbar' : 'alle Figuren passen nebeneinander')); await p.context().close(); } }),
    ...themen.map(th=>async()=>{ // 2.
      const p=await auf('app/papier.html?thema='+th, {breit:1000}); await p.waitForSelector('#vorschau .pp-vor .pp-marke', {state:'attached'});
      const k=await p.evaluate(()=>{ const x=document.createElement('canvas').getContext('2d',{willReadFrequently:true}), rgb=c=>{ x.clearRect(0,0,1,1); x.fillStyle=c; x.fillRect(0,0,1,1); return [...x.getImageData(0,0,1,1).data].slice(0,3); }, L=c=>{ const v=c.map(z=>{ z/=255; return z<=.03928 ? z/12.92 : Math.pow((z+.055)/1.055,2.4); }); return .2126*v[0]+.7152*v[1]+.0722*v[2]; };
        return Math.min(...[...document.querySelectorAll('#vorschau .pp-vor .pp-marke')].map(e=>{ const a=L(rgb(getComputedStyle(e).color)), g=L(rgb(getComputedStyle(e.closest('.pp-vor>div')).backgroundColor)); return (Math.max(a,g)+.05)/(Math.min(a,g)+.05); })); });
      ok(k>=4.5, th+' auf Papier: kleine Beschriftung mit Kontrast '+k.toFixed(1)); await p.context().close(); }),
    ...[['2026-12-20',true],['2026-12-26',true],['2026-12-27',false],['2027-01-10',false],['2027-10-31',false],['2027-11-01',true]].map(([tag,advent])=>async()=>{ // 3.
      const p=await auf('app/wichtel.html', {tag}); await p.waitForSelector('#s-start h1'); const t=await p.innerText('#s-start'); ok(/euren Dezember zusammen/.test(t)===advent && /kommt im Advent wieder/.test(t)===!advent && await p.locator('#los').isVisible(), 'Wichtel am '+tag+': '+(advent ? '„euren Dezember“' : '„Bommi kommt im Advent wieder“')+', planen geht immer'); await p.context().close(); }),
    async()=>{ const p=await auf('app/party.html?thema=einhorn'); await p.waitForSelector('.zaehlzeile'); ok(/^Kinder\s+mit Geburtstagskind/.test(await p.innerText('.zaehlzeile')), 'Party anlegen: „Kinder, mit Geburtstagskind“'); await p.context().close(); }   // 4.
  ]; await Promise.all(Array.from({length:4}, async()=>{ while(liste.length) await liste.shift()(); }));   // vier Seiten gleichzeitig, sonst reicht die Zeit unter Last nicht
  ok(!err.length, 'keine JS-Fehler '+err.slice(0,3).join(' | '));
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
