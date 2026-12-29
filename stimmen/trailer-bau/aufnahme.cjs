// Aufnahmen aus der echten App für die Trailer (UNICORN-507): Planer, Spiel auf dem Tablet, Schatzkarte, Wegkarten, Vorlese-Blatt, Häuser der Startseite.
// Alles in der erfundenen Stadt aus docs/posts/reel-1-4/stadt.cjs: keine echte Adresse, kein Netz, kostet nichts.
// Aus derselben Route kommen die nüchterne Stadtkarte (stadtplan.svg) und die gemalte Schatzkarte (schatzkarte.jpg), beide deckungsgleich:
// Im Trailer wird vor den Augen aus der einen die andere.
//   const M = await aufnehmen(browser, 'http://localhost:1234', 'einhorn', ordner)   → {planer, karte, tablet} (Maße für die Bühne)
'use strict';
const fs=require('fs'), path=require('path'), {execFileSync}=require('child_process'), S=require('../../docs/posts/reel-1-4/stadt.cjs');
const W=p=>path.join(__dirname,'../..',p), SK=require(W('app/schatzkarte-kern.js')), K_B=1588, K_H=1123, UMLAND=420;   // Schatzkarte in Bildpunkten (A3 quer); die Stadtkarte geht ringsum weiter

// Häuser je Straßenblock, an derselben Stelle wie auf den Kacheln der erfundenen Stadt
function haeuser(){ const aus=[]; for(let i=0;i<S.N-1;i++) for(let j=0;j<S.N-1;j++){ if(S.parks.some(p=>p[0]===i && p[1]===j)) continue;
    const c=S.zelle(i,j), mix=(u,v)=>[0,1].map(k=>c[0][k]*(1-u)*(1-v)+c[1][k]*u*(1-v)+c[2][k]*u*v+c[3][k]*(1-u)*v);
    for(let a=0;a<4;a++) for(let b=0;b<2;b++){ const u=.13+a*.2, v=b ? .62 : .17, w=.11+Math.abs(S.wackel(i*5+a,j*3+b))*.1, h=.2; if(Math.abs(S.wackel(i+a*3,j+b*7))<.06) continue; aus.push([mix(u,v),mix(u+w,v),mix(u+w,v+h),mix(u,v+h)]); } }
  return aus; }
// Umgebung im Format von app/umgebung.js (sonst kommt sie als Vektorkachel aus dem Netz)
function umgebung(b){ const e=p=>[Math.round((p[0]-b.s)*1e6), Math.round((p[1]-b.w)*1e6)], ring=l=>l.reduce((a,p)=>a.concat(e(p)),[]);
  const u={v:1, b:[b.s,b.w,b.n,b.o], haus:haeuser().map(h=>[ring(h)]), wasser:[], wald:[], gruen:S.parks.map(p=>[ring(S.zelle(...p))]), acker:[], sand:[], spiel:[], sport:[], ufer:[], bach:[], wege:[], bahn:[], namen:[], orte:[]};
  S.linien.forEach(l=>{ const k=l.t.highway==='footway' ? 'fuss' : 'strasse', p=ring(l.g.map(q=>[q.lat,q.lon])); u.wege.push({k,p}); if(l.t.name) u.namen.push({n:l.t.name,k,p}); });
  S.el.filter(x=>(x.tags||{}).leisure==='playground').forEach(x=>u.orte.push({k:'spielplatz', p:e([x.lat,x.lon]), n:'Spielplatz'}));
  return u; }
// Stadtkarte wie im Planer, aber in der Lage der Schatzkarte (app/schatzkarte-kern.js, lage)
function stadtplan(plan){ const L=SK.lage(plan,7), f=K_B/420, q=p=>[+(p[0]*f).toFixed(1), +(p[1]*f).toFixed(1)], mm=p=>q(L.mm(p[0],p[1])), px=L.s*f;
  const poly=(P,a)=>'<polygon points="'+P.map(p=>mm(p).join(',')).join(' ')+'" '+a+'/>';
  let s=`<svg xmlns="http://www.w3.org/2000/svg" width="${K_B+2*UMLAND}" height="${K_H+2*UMLAND}" viewBox="${-UMLAND} ${-UMLAND} ${K_B+2*UMLAND} ${K_H+2*UMLAND}"><rect x="${-UMLAND}" y="${-UMLAND}" width="100%" height="100%" fill="#f2efe9"/>`;
  S.parks.forEach(p=>{ s+=poly(S.zelle(...p),'fill="#c3e6b4"'); }); haeuser().forEach(h=>{ s+=poly(h,'fill="#d9d0c9" stroke="#c4b8ad" stroke-width="1.5"'); });
  for(const oben of [0,1]) for(const l of S.linien){ const p=l.g.map(x=>mm([x.lat,x.lon]).join(',')).join(' '), art=l.t.highway;
    if(art==='footway'){ if(oben) s+=`<polyline points="${p}" fill="none" stroke="#fa8072" stroke-width="4" stroke-dasharray="9 7"/>`; }
    else { const breit=art==='tertiary'; s+=`<polyline points="${p}" fill="none" stroke="${oben ? (breit?'#f7fabf':'#fff') : '#c9c4bd'}" stroke-width="${((oben ? (breit?9:7) : (breit?11.4:9.2))*px).toFixed(1)}" stroke-linejoin="round"/>`; } }
  return {svg:s+'</svg>', masse:{gedreht:L.nord!==0, umland:UMLAND, stationen:L.stationen.map(q), weg:L.weg.map(q)}}; }

async function aufnehmen(b, basis, thema, D, erklaer){   // erklaer: 'schnell', 'party' oder 'digital', für die Erklärvideos (UNICORN-516)
  const U=basis+'/app/', um=fs.readFileSync(W('app/umgebung.js'),'utf8'), O=n=>path.join(D,n), fehler=[];
  async function fenster(breite, hoehe, dichte, speicher, handy){
    const c=await b.newContext({viewport:{width:breite,height:hoehe}, deviceScaleFactor:dichte, locale:'de-DE', timezoneId:'Europe/Berlin', serviceWorkers:'block', ...(handy ? {hasTouch:true, isMobile:true} : {})});
    await S.anschliessen(c); await c.route(/supabase\.co|cloudflareinsights|googletagmanager/, r=>r.abort());
    await c.route(/\/umgebung\.js/, r=>r.fulfill({contentType:'text/javascript', body:um+';window.Umgebung.laden=function(b){ return window.__umgebung(b); };'})); await c.exposeFunction('__umgebung', umgebung);
    await c.addInitScript(s=>{ window.KONTO_TEST={url:'',key:''}; window.marketer={track:()=>{}}; for(const k in s) localStorage.setItem(k, s[k]); }, speicher||{});
    await c.clock.install({time:new Date('2027-05-15T15:20:00+02:00')}); const p=await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e=>fehler.push(e.message)); return {c, p}; }
  const mitte=async (p,q)=>{ const r=await p.locator(q).first().boundingBox(); return [r.x+r.width/2, r.y+r.height/2]; };

  // 1. Planer: Adresse Buchstabe für Buchstabe, Vorschlag, fertige Route
  const {c:c1, p}=await fenster(390, 720, 2, null, true), planer={};
  await p.goto(U+'planer.html?thema='+thema); await p.waitForSelector('#adresse'); await p.waitForTimeout(400);
  await p.locator('#adresse').evaluate(e=>scrollTo(0, e.getBoundingClientRect().top+scrollY-250)); await p.waitForTimeout(150); planer.adresse=await mitte(p,'#adresse'); await p.screenshot({path:O('adr00.png')});
  await p.focus('#adresse'); const ADR='Sonnenweg 5'; for(let i=1;i<=ADR.length;i++){ await p.keyboard.type(ADR[i-1]); await p.waitForTimeout(25); await p.screenshot({path:O('adr'+String(i).padStart(2,'0')+'.png')}); }
  await p.waitForSelector('#vorschlaege li[data-i="0"]'); await p.waitForTimeout(300); planer.vorschlag=await mitte(p,'#vorschlaege li[data-i="0"]'); await p.screenshot({path:O('adr12.png')});
  await p.click('#vorschlaege li[data-i="0"]'); await p.waitForFunction(()=>{ const s=document.querySelector('#speichern'); return s && s.offsetParent; }, null, {timeout:30000}); await p.waitForTimeout(700);
  if(await p.locator('#zieh-tipp-ok').isVisible()) await p.click('#zieh-tipp-ok'); await p.click('#speichern'); await p.waitForURL(/party|papier/); await p.waitForTimeout(400);
  const speicher=await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage))); await c1.close();
  const plan=JSON.parse(speicher['sj.plan.'+thema]), SP=stadtplan(plan); fs.writeFileSync(O('stadtplan.svg'), SP.svg);

  // 2. Spiel auf dem Tablet: wach, Station 1, ohne Hinweise und ohne Figur (die spricht auf der Bühne), dazu ihr Platz
  const spiel=async ()=>{ const {c, p}=await fenster(600, 800, 1.6, speicher, true); await p.goto(U+'spiel.html?thema='+thema); await p.waitForTimeout(1000);
    if(await p.locator('#einf-nein').isVisible().catch(()=>false)) await p.click('#einf-nein'); await p.waitForTimeout(300); await p.locator('button:visible',{hasText:/aufwecken/}).first().click({noWaitAfter:true}); await p.waitForTimeout(700);
    const tipps=p.locator('button:visible,a:visible',{hasText:/Keine Tipps mehr/}).first(); if(await tipps.count()) await tipps.click({noWaitAfter:true}).catch(()=>{}); await p.waitForTimeout(500);
    const M=await p.evaluate(()=>{ [...document.querySelectorAll('body *')].forEach(e=>{ if(/^(Keine Tipps mehr\. Unter|Jetzt erklingt)/.test((e.innerText||'').trim()) && getComputedStyle(e).position==='fixed') e.style.display='none'; });
      const f=document.querySelector('canvas.figur-bild'), r=f.getBoundingClientRect(), x={hoehe:f.offsetHeight, mitte:[r.x+r.width/2, r.y+r.height/2]}; f.style.visibility='hidden'; return x; });
    await p.waitForTimeout(150); await p.screenshot({path:O('tablet.png')}); await c.close(); return M; };

  // 3. Gemalte Schatzkarte und die ersten drei Wegkarten, groß
  const karten=async ()=>{ const {c, p}=await fenster(K_B, K_H, 1, speicher); await p.goto(U+'papier.html?thema='+thema+'&teil=karte'); await p.waitForSelector('#vorschau .sk-quelle',{state:'attached'}); await p.waitForTimeout(900);
    const allein=(b2,h)=>p.evaluate(([b2,h])=>{ document.querySelectorAll('.__allein').forEach(e=>e.remove()); const s=document.querySelector('#vorschau svg').cloneNode(true); s.classList.add('__allein'); s.style.cssText=`position:fixed;left:0;top:0;width:${b2}px;height:${h}px;z-index:99999;background:#fff`; document.body.appendChild(s); },[b2,h]);
    await allein(K_B,K_H); await p.waitForTimeout(400); await p.screenshot({path:O('schatzkarte.jpg'), type:'jpeg', quality:93});
    await p.goto(U+'papier.html?thema='+thema+'&teil=karte&art=wege'); await p.waitForSelector('#vorschau .pp-blatt svg',{state:'attached'}); await p.waitForTimeout(800);
    for(const i of [0,1]){ await p.evaluate(i=>{ document.querySelectorAll('.__allein').forEach(e=>e.remove()); const s=document.querySelectorAll('#vorschau .pp-blatt')[i].querySelector('svg').cloneNode(true); s.classList.add('__allein'); s.style.cssText='position:fixed;left:0;top:0;width:1488px;height:1052px;z-index:99999;background:#fff'; document.body.appendChild(s); }, i);
      await p.waitForTimeout(150); for(const [k,x] of [[1,23],[2,768]]) if(i*2+k<=3) await p.screenshot({path:O('wegkarte'+(i*2+k)+'.png'), clip:{x, y:33, width:697, height:986}}); }   // zwei Karten je Blatt (A4 quer)
    await c.close(); };

  // 4. Blatt zum Vorlesen für Station 1
  const lesen=async ()=>{ const {c, p}=await fenster(1000, 1500, 1.4, speicher); await p.goto(U+'papier.html?thema='+thema); await p.waitForSelector('.pp-blatt.pp-karte',{state:'attached'}); await p.waitForTimeout(1200);
    await p.evaluate(()=>[...document.querySelectorAll('body *')].forEach(e=>{ if(/fixed|sticky/.test(getComputedStyle(e).position)) e.style.setProperty('display','none','important'); })); await p.locator('.pp-blatt.pp-karte').nth(1).screenshot({path:O('lesen.png')}); await c.close(); };

  // 5. Häuser der Startseite, freigestellt, ohne den Trailer-Knopf (hängt seit UNICORN-519 am Haus)
  const strasse=async ()=>{ const {c, p}=await fenster(1280, 900, 2); await p.goto(basis+'/start/index.html'); await p.waitForSelector('.haus[data-thema]'); await p.waitForTimeout(700);
    await p.addStyleTag({content:'html,body,main,section,header,div,ul,li,article{background:transparent!important;box-shadow:none!important}*{transition:none!important;animation:none!important}.trailer{display:none!important}'});
    for(const t of ['einhorn','piraten','dino','ritter']) await p.locator('.haus[data-thema="'+t+'"] .haus-flaeche').first().screenshot({path:O('haus-'+t+'.png'), omitBackground:true}); await c.close(); };

  // 6. Erklärvideos (UNICORN-516): die Blätter des Schnellstarts, die Teile zum Ausschneiden einzeln, dazu die Seiten der App am Handy
  const DINGE={ritter:['zutaten','g.pp-zutat'], einhorn:['boegen','path.pp-bogen'], piraten:['fetzen','g.pp-fetzen'], dino:['sammeln','g.pp-sammel']}[thema], teile=[];
  const blaetter=async ()=>{ const {c, p}=await fenster(1000, 1500, 1.4, speicher); await p.goto(U+'papier.html?thema='+thema+'&schnell=1&ort=draussen'); await p.waitForSelector('.pp-blatt.pp-karte',{state:'attached'}); await p.waitForTimeout(1200);
    await p.evaluate(()=>[...document.querySelectorAll('body *')].forEach(e=>{ if(/fixed|sticky/.test(getComputedStyle(e).position)) e.style.setProperty('display','none','important'); }));
    const B=t=>p.locator('#vorschau .pp-blatt[data-teil="'+t+'"]'); await B('erwachsene').first().screenshot({path:O('erwachsene.png')}); await B('stationen').nth(1).screenshot({path:O('station.png')}); await B('urkunden').first().screenshot({path:O('urkunde.png')}); await B('bildkarten').first().screenshot({path:O('bildkarten.png')});
    const D0=B(DINGE[0]).first(); await D0.screenshot({path:O('dinge.png')}); const R=await D0.boundingBox();
    // Piraten und Dino: an den gestrichelten Linien geschnitten, also Rechtecke direkt vom Blatt. Fetzen liegen wie in app/papier-kern.js (RAHMEN, reihen), Farnblätter in ihrem Kästchen
    if(thema==='piraten'||thema==='dino'){ const mm=R.width/210, q=1.4, K=thema==='dino' ? await D0.evaluate((bl,w)=>{ const o=bl.getBoundingClientRect(); return [...bl.querySelectorAll(w)].map(g=>{ const r=g.getBoundingClientRect(); return [r.x-o.x,r.y-o.y,r.width,r.height]; }); }, DINGE[1])
        : require('../../app/themen/piraten/papier.json').fetzen.reihen.flatMap((sp,z,A)=>Array.from({length:sp},(_,c)=>[(8+c*194/sp)*mm, (8+z*281/A.length)*mm, 194/sp*mm, 281/A.length*mm]));
      K.forEach(([x,y,b,h],i)=>{ execFileSync('ffmpeg', ['-nostdin','-loglevel','error','-y','-i',O('dinge.png'),'-vf','crop='+[(b-2)*q,(h-2)*q,(x+1)*q,(y+1)*q].map(Math.round).join(':'),O('ding'+(i+1)+'.png')]); teile.push({b, h, x:x+b/2, y:y+h/2}); });
      teile.blatt=[R.width,R.height]; await c.close(); return; }
    const n=await D0.locator(DINGE[1]).count(); await p.addStyleTag({content:'html,body,body *{background:transparent!important;box-shadow:none!important}.__weg{visibility:hidden!important}'});
    for(let i=0;i<n;i++){ const r=await D0.evaluate((bl,[q,i])=>{ const G=[...bl.querySelectorAll(q)], g=G[i], svg=g.ownerSVGElement; document.querySelectorAll('.__weg').forEach(e=>e.classList.remove('__weg')); [...document.querySelectorAll('body *')].forEach(e=>{ if(!g.contains(e) && e!==g) e.classList.add('__weg'); }); g.style.visibility='visible'; g.querySelectorAll('*').forEach(e=>e.style.visibility='visible'); const r=g.getBoundingClientRect(); return {x:r.x-3,y:r.y-3,width:r.width+6,height:r.height+6}; },[DINGE[1],i]);
      await p.screenshot({path:O('ding'+(i+1)+'.png'), clip:{x:r.x, y:r.y+0, width:r.width, height:r.height}, omitBackground:true}); teile.push({b:r.width, h:r.height, x:r.x-R.x+r.width/2, y:r.y-R.y+r.height/2}); await D0.evaluate((bl,[q,i])=>{ const g=bl.querySelectorAll(q)[i]; g.style.visibility=''; g.querySelectorAll('*').forEach(e=>e.style.visibility=''); },[DINGE[1],i]); }
    teile.blatt=[R.width,R.height]; await c.close(); };
  const seiten=async ()=>{ const {c, p}=await fenster(390, 780, 2, speicher, true), M={}; await p.addInitScript(()=>{ window.print=()=>window.dispatchEvent(new Event('afterprint')); });
    if(erklaer==='schnell'){ await p.goto(U+'papier.html?thema='+thema+'&schnell=1&ort=draussen'); await p.waitForSelector('#pp-alles'); await p.waitForTimeout(1500); await p.click('#pp-alles'); await p.waitForTimeout(700); M.weiter=await mitte(p,'#pp-los'); await p.screenshot({path:O('druck.png')});
      await p.click('#pp-los'); await p.waitForSelector('#vl-weiter'); await p.waitForTimeout(700); await p.click('#vl-weiter'); await p.waitForTimeout(400); await p.click('#vl-weiter'); await p.waitForTimeout(500); await p.evaluate(()=>scrollTo(0,0)); await p.screenshot({path:O('handy.png')}); }
    else { await p.goto(U+'party.html?thema='+thema); await p.waitForSelector('#name'); await p.fill('#name','Emma'); await p.fill('#alter','6'); await p.fill('#datum','2027-05-29'); await p.locator('button:has-text("Mit Tablet")').first().click(); await p.waitForTimeout(300); await p.click('#weiter'); await p.waitForTimeout(erklaer==='digital' ? 1200 : 3000);
      if(erklaer==='digital'){ await p.evaluate(()=>{ const k='sj.party.'+new URLSearchParams(location.search).get('thema'), q=JSON.parse(localStorage.getItem(k)); q.material='digital'; q.materialJe={}; localStorage.setItem(k, JSON.stringify(q)); }); await p.reload(); await p.waitForTimeout(2500); }
      await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(300); M.planHoehe=await p.evaluate(()=>document.documentElement.scrollHeight); await p.screenshot({path:O('plan.png'), fullPage:true}); const seite=async (id,name)=>{ await p.goto(U+'party.html?thema='+thema+'#s-'+id); await p.reload(); await p.waitForTimeout(900); await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(250); await p.screenshot({path:O(name)}); };
      await seite('geraet','startklar.png'); await seite('partytag','partytag.png'); await p.evaluate(()=>{ const e=[...document.querySelectorAll('h2,h3,summary,b')].find(x=>/^Packliste/.test(x.textContent.trim())); scrollTo(0, e ? e.getBoundingClientRect().top+scrollY-16 : 600); }); await p.waitForTimeout(250); const y0=await p.evaluate(()=>scrollY), voll=await p.evaluate(()=>document.documentElement.scrollHeight); await p.screenshot({path:O('packliste.png'), fullPage:true, clip:{x:0,y:y0,width:390,height:Math.min(1500,voll-y0)}}); M.packliste=Math.min(1500,voll-y0); }
    await c.close(); return M; };
  if(erklaer){ const [tb,seite]=await Promise.all([erklaer!=='schnell' ? spiel() : null, seiten(), karten(), blaetter(), strasse()]);
    const fremd=fehler.filter(x=>!/clientWidth/.test(x)); if(fremd.length) console.log('Hinweis, Seitenfehler bei der Aufnahme: '+[...new Set(fremd)].join(' | '));
    return {karte:SP.masse, tablet:tb, seite, dinge:teile.slice(), dingeBlatt:teile.blatt}; }

  const [tablet]=await Promise.all([spiel(), karten(), lesen(), strasse()]);
  const fremd=fehler.filter(x=>!/clientWidth/.test(x)); if(fremd.length) console.log('Hinweis, Seitenfehler bei der Aufnahme: '+[...new Set(fremd)].join(' | '));
  return {planer, karte:SP.masse, tablet};
}
module.exports={aufnehmen, umgebung, stadtplan};
