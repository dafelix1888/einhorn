// Wegkarten im Druck (UNICORN-442, Fund Felix 25.12., HPM-2 F7): Jede Karte passt ganz auf ihr Blatt, mit allen vier Rändern und der
// Zeile mit den Kartendaten, auch wenn der Browser beim Drucken einen eigenen Rand lässt (iPhone, Edge). Aus N Blättern werden N Seiten.
// Geprüft mit Chromium: PDF mit Rand 0 und mit erzwungenem Rand von 10 mm, je „Zwei je Blatt“ (A5) und „Eine je Blatt“ (A4).
const fs=require('fs');
const B=process.env.BASIS||'http://localhost:8765';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const pk=[[53.5500,10.0000],[53.5502,10.0015],[53.5506,10.0031],[53.5501,10.0046],[53.5507,10.0060],[53.5503,10.0075],[53.5508,10.0090]];
const plan=t=>({format:1, thema:t, variante:'a', kinder:6, stationen:pk.map((s,i)=>({lat:s[0], lng:s[1], name:'Geheimweg '+(i+1)})), route:pk, strecke:700});
const MM=96/25.4;
(async()=>{
  const { chromium } = require('playwright');
  const br=await chromium.launch(), c=await br.newContext({viewport:{width:1180,height:820}}), fehler=[];
  await c.route(x=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(x.toString()) && !/^(data|blob):/.test(x.toString()), r=>r.abort());
  await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
  const p=await c.newPage(); p.on('pageerror', e=>fehler.push(e.message));
  await p.goto(B+'/app/impressum.html');
  await p.evaluate(pl=>{ localStorage.setItem('sj.plan.piraten', JSON.stringify(pl)); localStorage.setItem('sj.party.piraten', JSON.stringify({format:1,thema:'piraten',kind:{name:'Mia',alter:6},datum:'2030-06-15',start:'15:00',kinder:6,helfer:2,ort:'draussen',erledigt:{}})); }, plan('piraten'));
  for(const [mass, name, soll] of [['a5','Zwei je Blatt',3], ['a4','Eine je Blatt',6]]){
    await p.setViewportSize({width:1180, height:820}); await p.emulateMedia({media:'screen'});
    await p.goto(B+'/app/papier.html?thema=piraten&teil=karte&art=wege'); await p.waitForSelector('#vorschau .pp-blatt', {state:'attached'});
    await p.evaluate(()=>{ const d=document.getElementById('pp-einst'); if(d && !d.open) d.querySelector('summary').click(); });   // Größe steht in der Zeile „So wird gedruckt“ (UNICORN-457)
    await p.click('[data-wegmass="'+mass+'"]'); await p.waitForTimeout(500);
    const n=await p.evaluate(()=>document.querySelectorAll('#vorschau .pp-blatt:not(.aus)').length);
    ok(n===soll, name+': '+n+' Blätter');
    for(const rand of [0, 10]){
      // Ein Rand, den der Browser selbst setzt, schlägt @page{margin:0}: hier mit !important nachgestellt
      await p.evaluate(r=>{ let e=document.getElementById('__rand'); if(!e){ e=document.createElement('style'); e.id='__rand'; document.head.appendChild(e); } e.textContent=r ? '@page{margin:'+r+'mm !important}' : ''; }, rand);
      await p.emulateMedia({media:'print'});
      const pdf=await p.pdf({format:'A4', printBackground:true}), seiten=(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length;
      ok(seiten===n, name+', Rand '+rand+' mm: '+seiten+' Seiten für '+n+' Blätter, keine leere Seite');
      // Bedruckbare Fläche als Fenster: Jedes Blatt und alles darin (Rahmen, Zeile mit den Kartendaten) liegt ganz darin
      const b=Math.floor((210-2*rand)*MM), h=Math.floor((297-2*rand)*MM);
      await p.setViewportSize({width:b, height:h});
      const m=await p.evaluate(()=>[...document.querySelectorAll('#vorschau .pp-blatt:not(.aus)')].map(bl=>{
        const r=bl.getBoundingClientRect(), svg=[...bl.querySelectorAll('svg.pp-voll')][0], s=svg.getBoundingClientRect();
        const daten=[...bl.querySelectorAll('text')].filter(t=>/OpenStreetMap/.test(t.textContent)).map(t=>t.getBoundingClientRect());
        return {b:r.width, h:r.height, svg:{l:s.left-r.left, o:s.top-r.top, r:s.right-r.left, u:s.bottom-r.top}, daten:daten.map(d=>({l:d.left-r.left, o:d.top-r.top, r:d.right-r.left, u:d.bottom-r.top}))};
      }));
      const drin=(x,bl)=>x.l>=-0.5 && x.o>=-0.5 && x.r<=bl.b+0.5 && x.u<=bl.h+0.5;
      ok(m.length===n && m.every(bl=>bl.b<=b+0.5 && bl.h<=h+0.5), name+', Rand '+rand+' mm: jedes Blatt passt in die bedruckbare Fläche ('+b+' × '+h+' px; '+(m[0] ? Math.round(m[0].b)+' × '+Math.round(m[0].h) : '–')+')');
      // Die Zeichnung skaliert mit „meet“: Liegt das SVG ganz auf dem Blatt, liegen auch alle vier Ränder darauf. Die Zeile mit den Kartendaten
      // gibt es nur mit Kartenkacheln (im Test gesperrt); ist sie da, muss sie auch ganz drauf sein.
      ok(m.length===n && m.every(bl=>drin(bl.svg, bl) && bl.daten.every(d=>drin(d, bl))), name+', Rand '+rand+' mm: Karte mit allen Rändern ganz auf dem Blatt');
      await p.setViewportSize({width:1180, height:820}); await p.emulateMedia({media:'screen'});
      if(mass==='a5' && rand===0 && process.env.PDF_ABLEGEN) fs.writeFileSync(process.env.PDF_ABLEGEN, pdf);
    }
  }
  ok(!fehler.length, 'keine Fehler im Browser'+(fehler.length ? ': '+fehler.join(' | ') : ''));
  await br.close(); console.log(f ? f+' Fehler' : 'Wegkarten im Druck: alles gut'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
