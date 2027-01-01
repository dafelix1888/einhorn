// Freischalten der Drachen-Schatzsuche (UNICORN-286): Muster tests/piraten-freischalten.test.cjs.
// Geprüft: Katalog und Detailseite sprechen von Dodo und dem Zauberbuch, nicht vom Einhorn; die Hörprobe spielt.
// Dazu die Aufnahmen: jeder Satz ist ähnlich laut, keiner geht draußen unter.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const FREIGABE={status:'verfuegbar', preis:'Vorerst kostenlos', dauer:'etwa 60 Minuten plus Heimweg', tour:'themen/ritter/tour.json', hoerprobe:'themen/ritter/hoerprobe.mp3', hoerprobeSek:17};
const liste=JSON.parse(fs.readFileSync(path.join(R,'app/themen/index.json'),'utf8'));
const eintrag=liste.themen.find(t=>t.id==='ritter');
if(eintrag.status==='verfuegbar') for(const k of Object.keys(FREIGABE)) ok(eintrag[k]===FREIGABE[k], 'Freigeschaltet: „'+k+'“ steht wie geprobt in index.json');
Object.assign(eintrag, FREIGABE);

(async()=>{
  const b=await chromium.launch(), c=await b.newContext({viewport:{width:390,height:844}, serviceWorkers:'block'}), pf=[];
  await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
  await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
  await c.route('**/themen/index.json*', r=>r.fulfill({json:liste}));
  const p=await c.newPage(); p.on('pageerror', e=>pf.push(e.message));
  const seite=async h=>{ await p.goto('about:blank'); await p.goto(B+'index.html'+h); await p.waitForSelector(h ? '#info' : '.handy .kachel'); await p.waitForTimeout(400); return p.evaluate(()=>(document.querySelector('main')||document.body).innerText); };

  const start=await seite('');
  ok(/Diese Abenteuer passen[\s\S]*Der Drache ohne Feuer[\s\S]*Mission Mondkäse/.test(start), 'Übersicht: Drache steht bei den spielbaren, vor denen, die bald kommen');

  let t=await seite('#/abenteuer/ritter');
  ok(/Das Tablet wird zum sprechenden Zauberbuch: Es erzählt/.test(t), 'Detailseite: „zum sprechenden Zauberbuch: Es erzählt“');
  const fremd=t.match(/Zauberspiegel|Funkel|Einhorn|Regenbogen|Haarreif/);
  ok(!fremd, 'Detailseite: nichts vom Einhorn'+(fremd ? ' („'+fremd[0]+'“)' : ''));
  ok(/Eure nächste Tour\s+Der Drache ohne Feuer/.test(t), 'Detailseite: „Eure nächste Tour“ bietet den Drachen an, nicht das Einhorn');
  ok(!/Alles in einer Box/.test(t), 'Detailseite: keine Box, solange es für den Drachen keine gibt');
  { const ti=await p.getAttribute('#probe','title'); ok(/Trailer: Drache Dodo stellt sich vor/.test(ti) && ti.includes(JSON.parse(fs.readFileSync(path.join(R,'app/themen/index.json'),'utf8')).themen.find(x=>x.id==='ritter').trailerSek+' Sek.') && /Trailer ansehen/.test(t), 'Detailseite: „Trailer ansehen“ oben, Hinweis mit Dodo und seiner Länge (UNICORN-403, UNICORN-417)'); }
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), 'Detailseite: nichts ragt am Handy seitlich heraus');
  const dauer=await p.evaluate(u=>new Promise(r=>{ const a=new Audio(u); a.onloadedmetadata=()=>r(a.duration); a.onerror=()=>r(0); }), FREIGABE.hoerprobe);
  ok(Math.floor(dauer)===FREIGABE.hoerprobeSek, 'Hörprobe lädt und ist '+FREIGABE.hoerprobeSek+' Sekunden lang ('+dauer.toFixed(1)+')');

  t=await seite('#/abenteuer/einhorn');
  ok(/Das Tablet wird zum sprechenden Zauberspiegel: Er erzählt/.test(t) && /Trailer: Funkel, das Einhorn stellt sich vor/.test(await p.getAttribute('#probe','title')) && /Haarreifen, Holz-Regenbogen, Glückssteine, Zaubertafeln und Sticker für \d+ Kinder\./.test(t), 'Einhorn: Detailseite wie bisher');

  // Lautstärke je Aufnahme (Effektivwert der lauten Teile), ohne Netz und ohne Guthaben
  const clips=JSON.parse(fs.readFileSync(path.join(R,'stimmen/pakete/ritter-basis.json'),'utf8')).clips;
  const laut=await p.evaluate(async clips=>{ const o={}; for(const k in clips){ const r=atob(clips[k]), a=new Uint8Array(r.length); for(let i=0;i<r.length;i++) a[i]=r.charCodeAt(i);
    const d=(await new OfflineAudioContext(1,44100,44100).decodeAudioData(a.buffer)).getChannelData(0), f=[]; for(let i=0;i+4410<=d.length;i+=4410){ let s=0; for(let j=i;j<i+4410;j++) s+=d[j]*d[j]; f.push(s/4410); }
    const m=Math.max(...f), l=f.filter(x=>x>m/100); o[k]=10*Math.log10(l.reduce((x,y)=>x+y,0)/l.length); } return o; }, Object.fromEntries(Object.entries(clips).map(([k,c])=>[k,c.b64])));
  const w=Object.values(laut).sort((x,y)=>x-y), mitte=w[w.length>>1], leise=Object.keys(laut).filter(k=>laut[k]<mitte-3.5);
  ok(w.length>=28 && !leise.length, 'Aufnahmen: alle '+w.length+' ähnlich laut (Mitte '+mitte.toFixed(1)+' dB, leiseste '+w[0].toFixed(1)+')'+(leise.length ? ' zu leise: '+leise.join(', ') : ''));

  ok(!pf.length, 'Keine Fehler in der Seite'+(pf.length ? ' · '+pf.slice(0,3).join(' | ') : ''));
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Alles grün');
  process.exit(fehler?1:0);
})();
