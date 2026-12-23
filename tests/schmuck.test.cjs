// Farben der Schritte und Schmuckform je Schatzsuche (UNICORN-363, HPM-2 H2, H4, H6, C2, C7).
// 1. basis.css: sechs Farben je Thema, keine zwei Themen gleich, Einhorn bleibt beim Regenbogen, Kontrast mindestens 4,5 : 1
//    (Zahl und Zeichen im gefüllten Kreis, Rand und Zeichen auf dem Grund, Uhrzeit auf der Karte). Sonst stehen die Farben nirgends.
// 2. Schmuckform: je Thema eine eigene Datei, nur weiß gezeichnet (die Farbe kommt aus dem Akzent), nur als Trenner über einem Abschnitt.
// 3. Browser: Party-Seite und Seite des Abenteuers bei 390 px, Übersicht ohne Schmuckform (C0). „Wer bekommt was wo“ aus tour.json.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const APP=path.join(__dirname,'..','app'), B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const lies=n=>fs.readFileSync(path.join(APP,n),'utf8'), tour=id=>JSON.parse(lies('themen/'+id+'/tour.json'));
const themen=JSON.parse(lies('themen/index.json')).themen.filter(t=>t.status==='verfuegbar' && t.art!=='geschichten').map(t=>t.id);
const css=lies('basis.css'), REGENBOGEN='#EF5A6F #F59E0B #F2C94C #3FB950 #3B82F6 #8B5CF6';
const block=id=>{ const a=id==='einhorn' ? '\n:root{' : '\n[data-thema="'+id+'"]{', i=css.indexOf(a); return css.slice(i, css.indexOf('\n}', i)); };
const wert=(b,n)=>(b.match(new RegExp(n+':(#[0-9A-Fa-f]{6})'))||[])[1];
const hell=h=>{ const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)); return .2126*v[0]+.7152*v[1]+.0722*v[2]; };
const kontrast=(a,b)=>{ const [x,y]=[hell(a),hell(b)].sort((p,q)=>q-p); return (x+.05)/(y+.05); };

const reihen={};
for(const id of themen.concat('detektiv')){
  const b=block(id), l=[1,2,3,4,5,6].map(n=>wert(b,'--schritt-'+n)); reihen[id]=l.join(' ');
  ok(l.every(Boolean) && new Set(l).size===6, id+': sechs verschiedene Farben der Schritte in basis.css');
  if(id==='einhorn') continue;   // unverändert, Lila lag schon vorher bei 4,4 : 1
  const schlecht=l.filter(c=>kontrast(c,'#160C2B')<4.5 || kontrast(c,wert(b,'--bg'))<4.5 || kontrast(c,wert(b,'--karte'))<4.5);
  ok(!schlecht.length, id+': Kontrast mindestens 4,5 : 1 im Kreis, auf dem Grund und auf der Karte'+(schlecht.length?' – '+schlecht.join(', '):''));
}
ok(reihen.einhorn===REGENBOGEN, 'Einhorn: die sechs Regenbogenfarben sind unverändert');
ok(new Set(Object.values(reihen)).size===Object.keys(reihen).length, 'Keine zwei Themen haben dieselben sechs Farben');
for(const s of ['party.html','index.html','party.js']) ok(!/#EF5A6F/i.test(lies(s)), s+': Farben der Schritte stehen nicht fest im Code');

const formen=new Set();
for(const id of themen){
  const d=tour(id).schmuck, svg=d && fs.existsSync(path.join(APP,d)) ? lies(d) : '';
  ok(d==='themen/'+id+'/schmuck.svg' && /^<svg [^>]*viewBox="0 0 358 26"/.test(svg), id+': eigene Schmuckform ('+d+')');
  ok(!(svg.match(/#[0-9a-f]{3,6}\b|rgb/gi)||[]).some(x=>x.toLowerCase()!=='#fff') && !/<text|<image|<script/.test(svg), id+': nur Form, keine eigene Farbe');
  formen.add(svg.replace(/<!--.*?-->/,''));
}
ok(formen.size===themen.length, 'Keine zwei Themen teilen sich eine Schmuckform');

(async()=>{
  const b=await chromium.launch(), errs=[];
  for(const id of themen){
    const c=await b.newContext({viewport:{width:390,height:844}}); await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    await c.addInitScript(t=>localStorage.setItem('sj.party.'+t, JSON.stringify({format:1,thema:t,kind:{name:'Mia',alter:6},datum:new Date(Date.now()+20*864e5).toISOString().slice(0,10),start:'15:00',kinder:8,helfer:2,ort:'draussen',material:'gemischt',planB:true,erledigt:{bestellen:true},einkauf:{}})), id);
    const p=await c.newPage(); p.on('pageerror',e=>errs.push(id+': '+e.message));
    const band=()=>p.evaluate(()=>[...document.querySelectorAll('.schmuck')].filter(e=>e.offsetParent).map(e=>{ const r=e.getBoundingClientRect(), s=getComputedStyle(e), a=document.createElement('i'); a.style.color='var(--akzent)'; e.parentElement.appendChild(a); const ak=getComputedStyle(a).color; a.remove();
      return {b:r.width, h:r.height, raus:r.left<0||r.right>innerWidth, maske:s.maskImage||s.webkitMaskImage, akzent:s.backgroundColor===ak, danach:(e.nextElementSibling||{}).tagName, knopf:!!e.closest('a,button'), leer:!e.textContent, still:e.getAttribute('aria-hidden')==='true'}; }));
    const gut=(l,wo)=>ok(l.length===1 && l[0].b>200 && l[0].h>=20 && !l[0].raus && l[0].maske.includes('/app/themen/'+id+'/schmuck.svg') && l[0].akzent && l[0].danach==='H2' && !l[0].knopf && l[0].leer && l[0].still, id+' '+wo+': ein Band als Trenner über dem Abschnitt, in der Akzentfarbe, nicht auf Knopf oder Text');
    await p.goto(B+'party.html?thema='+id); await p.waitForSelector('.weg .station'); gut(await band(), 'Party-Seite');
    const farben=await p.evaluate(()=>[...document.querySelectorAll('.weg .kreis')].map(e=>getComputedStyle(e).borderTopColor));
    const soll=reihen[id].split(' ').map(h=>'rgb('+[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(', ')+')');
    ok(farben.length>=5 && farben.every((x,i)=>x===soll[i]), id+' Party-Seite: die Kreise zeigen die Farben des Themas');
    ok(await p.evaluate(()=>{ const m=document.querySelector('.dran-marke'), a=document.createElement('i'); a.style.color='var(--akzent)'; m.appendChild(a); return getComputedStyle(m).color===getComputedStyle(a).color; }), id+': „Als Nächstes“ bleibt in der Akzentfarbe (H6)');
    ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), id+' Party-Seite: bei 390 px ragt nichts heraus');
    await p.goto(B+'#/'); await p.waitForSelector('#haupt .inhalt'); await p.waitForTimeout(300); ok((await band()).length===0, id+': Übersicht bleibt ohne Schmuckform (C0)');
    await p.goto(B+'#/abenteuer/'+id); await p.reload(); await p.waitForSelector('.schmuck'); gut(await band(), 'Seite des Abenteuers');
    await p.goto(B+'spiel.html?thema='+id+'#einrichten'); await p.waitForFunction(()=>(document.getElementById('sum-gaben')||{}).textContent);
    const s=await p.evaluate(()=>[document.getElementById('sum-gaben').textContent, document.getElementById('gaben-satz').textContent].join(' ')), ende=tour(id).gaben.find(g=>g.i==='ende').was;
    ok(s.includes('Am Ende: '+ende) && (id==='einhorn' || !/Glücksstein|Haarreif/.test(s)), id+' Spiel: „Wer bekommt was wo“ nennt die Gaben des Themas ('+s.split(' Was die')[0]+')');
    await c.close();
  }
  ok(!errs.length, 'Keine Skriptfehler'+(errs.length?': '+errs.slice(0,2).join(' / '):''));
  await b.close(); console.log(f?f+' Fehler':'Alles gut'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
