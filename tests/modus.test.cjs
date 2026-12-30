// Aussehen (UNICORN-491, HPM-2 C0 bis C2): „Frühling“ ist Standard, „Dunkelmodus“ sind die Farben bis zum 28.12.2026.
// 1. Jede Eltern-Seite lädt modus.js direkt vor basis.css; ohne Wahl hell, Kopfzeile überall in der Farbe der Startseite.
// 2. „Einstellungen“ → „Aussehen“: ein Tipp schaltet sofort um, gilt nach dem Neuladen, auf anderen Seiten und in anderen Tabs.
//    Startseite, Wichtel und die Bühne der Kinder bleiben, wie sie sind.
// 3. Lesbar: Text auf allen Eltern-Seiten und Landingpages in beiden Aussehen mindestens 4,5 : 1 (große Schrift 3 : 1), am Handy und am Rechner.
//    Frühling zählt bei Verläufen die ungünstigste Farbe. Im Dunkelmodus gelten die Farben von vorher unverändert, dort nur einfarbige Flächen.
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const B=(process.env.BASIS||'http://localhost:8765'), W=p=>path.join(__dirname,'..',p);
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const HIMMEL='rgb(189, 229, 248)';
const tag=n=>{ const d=new Date(Date.now()+n*864e5); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); };
const plan=t=>({format:1, thema:t, variante:'a', kinder:6, strecke:1200, mitKarte:true, stationen:[0,1,2,3,4,5,6].map(i=>({lat:53.55+i*.001, lng:10+i*.001, name:'Ort '+i}))});
const party=(t, n, mehr)=>Object.assign({format:1, thema:t, kind:{name:n, alter:5}, datum:tag(40), start:'15:00', kinder:6, helfer:2, vorausgeher:true, ort:'draussen', material:'papier', planB:true, ausdrucke:true, erledigt:{}, einkauf:{}}, mehr);
const STAND={'sj.plan.piraten':plan('piraten'), 'sj.party.piraten':party('piraten','Maxi'), 'sj.party.dino':party('dino','Lia',{material:'kauf', datum:tag(60)}), 'sj.plan.einhorn':plan('einhorn')};

const seiten=fs.readdirSync(W('app')).filter(n=>/\.html$/.test(n) && !/^(spiel|landing|abbestellen|wichtel.*)\.html$/.test(n));
for(const n of seiten) ok(fs.readFileSync(W('app/'+n),'utf8').includes('<script src="modus.js"></script><link rel="stylesheet" href="basis.css">'), n+': modus.js direkt vor basis.css');
for(const t of ['einhorn','piraten','dino','ritter']) ok(fs.readFileSync(W(t+'/index.html'),'utf8').includes('<script src="/app/modus.js"></script><link rel="stylesheet" href="/app/basis.css">'), '/'+t+'/: modus.js direkt vor basis.css');
ok(fs.readFileSync(W('app/sw.js'),'utf8').includes("'./modus.js'"), 'sw.js: modus.js liegt für unterwegs bereit');

const URLS=['/app/','/app/#/alle','/app/#/meine','/app/#/abenteuer/piraten','/app/#/abenteuer/einhorn','/app/#/abenteuer/dino','/app/#/abenteuer/ritter','/app/einstellungen.html','/app/planer.html?thema=einhorn','/app/planer.html?thema=dino',
  '/app/party.html?thema=piraten','/app/party.html?thema=dino','/app/party.html?thema=einhorn','/app/party.html?thema=ritter','/app/party.html?thema=piraten#s-karten','/app/party.html?thema=piraten#einladung','/app/party.html?thema=dino#s-route','/app/party.html?thema=dino#einkauf','/app/party.html?thema=dino#s-partytag',
  '/app/papier.html?thema=piraten&teil=route','/app/papier.html?thema=einhorn&schnell=1','/app/vorlesen.html?thema=ritter','/app/bereit.html?thema=dino','/app/druck.html?thema=piraten','/app/vorausgeher.html?thema=dino','/app/impressum.html','/app/datenschutz.html','/einhorn/','/piraten/','/dino/','/ritter/','/404.html'];

// Läuft in der Seite: Text mit zu wenig Kontrast. Verläufe zählen mit ihrer ungünstigsten Farbe, Bilder als Grund werden übersprungen.
function messen(nurFlach){
  const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
  const rgba=s=>{ cv.clearRect(0,0,1,1); cv.fillStyle='#000'; cv.fillStyle=s; cv.fillRect(0,0,1,1); const d=cv.getImageData(0,0,1,1).data; return [d[0],d[1],d[2],d[3]/255]; };
  const lum=c=>c.slice(0,3).map(x=>{ x/=255; return x<=.03928 ? x/12.92 : Math.pow((x+.055)/1.055,2.4); }).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
  const k=(a,b)=>{ const x=lum(a), y=lum(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }, ueber=(v,h)=>[0,1,2].map(i=>v[i]*v[3]+h[i]*(1-v[3])).concat(1);
  const farben=img=>{ const l=[], re=/(rgba?\([^)]*\)|color\([^)]*\)|#[0-9a-f]{3,8})/gi; let m; while((m=re.exec(img))) l.push(rgba(m[1])); return l; };
  const grund=e=>{ const st=[]; for(let x=e;x;x=x.parentElement){ const s=getComputedStyle(x); if(s.backgroundImage.includes('url(')) return null; const g=/gradient/.test(s.backgroundImage) ? farben(s.backgroundImage) : [], c=rgba(s.backgroundColor);
      if(g.length) st.push(g); if(c[3]>0) st.push([c]); if(c[3]>=.99 || (g.length && g.every(q=>q[3]>=.99))) break; }
    let r=[[255,255,255,1]]; for(let i=st.length-1;i>=0;i--){ const n=[]; st[i].forEach(v=>r.forEach(h=>n.push(ueber(v,h)))); r=n.slice(0,12); } return r; };
  const aus={}, tw=document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n=0;
  while(tw.nextNode()){ const t=tw.currentNode.textContent.trim(), e=tw.currentNode.parentElement; if(!t || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(e.tagName) || e.closest('.pp-blatt,.blatt,svg,[hidden],[aria-disabled=true],:disabled')) continue;   // gedruckte Blätter haben eigene Farben
    const r=e.getBoundingClientRect(), s=getComputedStyle(e); if(r.width<2 || r.height<2 || s.visibility==='hidden') continue; let op=1; for(let x=e;x;x=x.parentElement) op*=+getComputedStyle(x).opacity; if(op<.05) continue;
    const g=grund(e); if(!g || (nurFlach && g.length>1)) continue; n++; const v=rgba(s.color); v[3]*=op; const wert=Math.min(...g.map(h=>k(ueber(v,h),h))), px=parseFloat(s.fontSize), gross=px>=24 || (px>=18.6 && +s.fontWeight>=700);
    if(wert<(gross ? 3 : 4.5)) aus[(e.className||e.tagName)+' in '+(e.parentElement.className||e.parentElement.tagName)]=wert.toFixed(2)+' „'+t.slice(0,30)+'“'; }
  return {n, aus};
}

(async()=>{
  const b=await chromium.launch(), fehler=[];
  async function neu(modus, breite){
    const c=await b.newContext({viewport:{width:breite||390, height:844}, locale:'de-DE', timezoneId:'Europe/Berlin', reducedMotion:'reduce'});
    await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
    await c.addInitScript(([d, m])=>{ window.KONTO_TEST={url:'',key:''}; if(localStorage.getItem('__da')) return; localStorage.setItem('__da','1'); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); if(m) localStorage.setItem('sj.modus', m); }, [STAND, modus||'']);
    return c;
  }
  const farben=p=>p.evaluate(()=>{ const k=document.querySelector('.kopfzeile'); return {bg:getComputedStyle(document.body).backgroundColor, kopf:k && getComputedStyle(k).backgroundColor, tc:document.querySelector('meta[name=theme-color]').content, modus:document.documentElement.getAttribute('data-modus')}; });

  // 1. und 2. Standard und Umschalten
  {
    const c=await neu(), p=await c.newPage(), q=await c.newPage(); p.on('pageerror', e=>fehler.push(e.message));
    const hell=[]; for(const u of ['/app/','/app/party.html?thema=piraten','/app/impressum.html','/einhorn/','/dino/']){ await p.goto(B+u); await p.waitForTimeout(250); hell.push(await farben(p)); }
    ok(hell.every(x=>!x.modus && x.kopf===HIMMEL && x.tc==='#BDE5F8'), 'Ohne Wahl: Frühling, Kopfzeile auf jeder Seite im Himmel der Startseite');
    ok(new Set(hell.map(x=>x.bg)).size>=4, 'Jedes Abenteuer behält seinen eigenen hellen Grund ('+hell.map(x=>x.bg).join(', ')+')');
    await q.goto(B+'/app/party.html?thema=piraten');
    await p.goto(B+'/app/einstellungen.html'); await p.waitForSelector('#es-aussehen');
    const wahl=()=>p.evaluate(()=>[...document.querySelectorAll('[data-modus-wahl]')].map(x=>x.querySelector('b').textContent+':'+x.getAttribute('aria-pressed')).join(' '));
    ok(await wahl()==='Frühling:true Dunkelmodus:false Wie euer Gerät:false', 'Einstellungen: „Aussehen“ mit „Frühling“ (gewählt), „Dunkelmodus“ und „Wie euer Gerät“');
    await p.click('[data-modus-wahl="dunkel"]'); let x=await farben(p);
    ok(x.modus==='dunkel' && x.bg==='rgb(20, 20, 22)' && x.tc==='#141416' && await wahl()==='Frühling:false Dunkelmodus:true Wie euer Gerät:false', 'Ein Tipp: sofort dunkel, ohne neu zu laden ('+JSON.stringify(x)+')');
    await q.waitForTimeout(300); x=await farben(q); ok(x.modus==='dunkel' && x.bg==='rgb(8, 20, 28)', 'Ein anderer offener Tab zieht mit ('+x.bg+')');
    await p.goto(B+'/piraten/'); x=await farben(p); ok(x.bg==='rgb(8, 20, 28)' && x.kopf==='rgb(8, 20, 28)', 'Dunkelmodus: Landingpage in den bisherigen Farben ('+x.bg+')');
    await p.goto(B+'/'); ok(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor)==='rgb(189, 229, 248)', 'Startseite bleibt Frühling');
    await p.goto(B+'/app/wichtel.html'); const w1=await p.evaluate(()=>getComputedStyle(document.body).backgroundColor); await p.goto(B+'/app/spiel.html?thema=piraten&probe=1'); const s1=await p.evaluate(()=>getComputedStyle(document.body).backgroundColor);
    await p.goto(B+'/app/einstellungen.html'); await p.click('[data-modus-wahl="fruehling"]');
    ok(!(await farben(p)).modus && await p.evaluate(()=>localStorage.getItem('sj.modus'))===null, 'Zurück auf „Frühling“');
    // „Wie euer Gerät“ (UNICORN-520): folgt dem Gerät, auch wenn es bei offener Seite umschaltet. Ohne diese Wahl ändert das Gerät nichts.
    await p.emulateMedia({colorScheme:'dark'}); await p.waitForTimeout(100); ok(!(await farben(p)).modus, 'Gerät dunkel, Wahl „Frühling“: bleibt hell');
    await p.click('[data-modus-wahl="geraet"]'); x=await farben(p); ok(x.modus==='dunkel' && x.tc==='#141416' && await wahl()==='Frühling:false Dunkelmodus:false Wie euer Gerät:true', '„Wie euer Gerät“ bei dunklem Gerät: sofort dunkel');
    await p.emulateMedia({colorScheme:'light'}); await p.waitForFunction(()=>!document.documentElement.hasAttribute('data-modus'), null, {timeout:3000}).catch(()=>{}); x=await farben(p); ok(!x.modus && x.tc==='#BDE5F8', 'Gerät schaltet auf hell: die offene Seite zieht mit');
    await p.emulateMedia({colorScheme:'dark'}); await p.goto(B+'/piraten/'); ok((await farben(p)).modus==='dunkel', 'Gilt auch auf den Landingpages');
    await p.emulateMedia({colorScheme:null}); await p.goto(B+'/app/einstellungen.html'); await p.click('[data-modus-wahl="fruehling"]');
    await p.goto(B+'/app/wichtel.html'); const w2=await p.evaluate(()=>getComputedStyle(document.body).backgroundColor); await p.goto(B+'/app/spiel.html?thema=piraten&probe=1'); const s2=await p.evaluate(()=>getComputedStyle(document.body).backgroundColor);
    ok(w1===w2 && w1==='rgb(29, 23, 18)' && s1===s2, 'Wichtel (Winternacht) und die Bühne der Kinder sind in beiden Aussehen gleich ('+w1+', '+s1+')');
    await c.close();
  }

  // 3. Kontrast, drei Durchgänge gleichzeitig. Dunkelmodus nur am Handy: dieselben Werte wie am Rechner, und sie sind seit UNICORN-491 unverändert
  await Promise.all([['',390],['',1280],['dunkel',390]].map(async ([modus, breite])=>{
    const c=await neu(modus, breite), rot=[], liste=URLS.slice(); let n=0;
    await Promise.all([1,2,3].map(async()=>{ const p=await c.newPage(); while(liste.length){ const u=liste.shift(); await p.goto('about:blank'); await p.goto(B+u, {waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>document.body.innerText.length>300 && !document.querySelector('.zustand-laedt'), null, {timeout:4000, polling:50}).catch(()=>{}); await p.waitForTimeout(150);
      const r=await p.evaluate(messen, modus==='dunkel'); n+=r.n; for(const k in r.aus) rot.push(u+' '+k+': '+r.aus[k]); } }));
    ok(n>800 && !rot.length, (modus==='dunkel' ? 'Dunkelmodus' : 'Frühling')+', '+breite+' px: '+n+' Texte auf '+URLS.length+' Seiten lesbar'+(rot.length ? ' · '+rot.slice(0,12).join(' | ') : ''));
    await c.close();
  }));
  ok(!fehler.length, 'keine Seitenfehler'+(fehler.length ? ': '+fehler.join(' | ') : ''));
  await b.close(); console.log(f ? f+' Fehler' : 'alles ok'); process.exit(f ? 1 : 0);
})().catch(e=>{ console.log('FEHLER '+e.message); process.exit(1); });
