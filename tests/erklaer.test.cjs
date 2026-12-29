// Erklärvideos „So geht es jetzt weiter“ (UNICORN-516, Felix 29.12.2026): je Schatzsuche drei Fassungen aus stimmen/erklaer.cjs.
// 1. Drehbuch und Datei: 720 × 1280 mit Ton, schnell und party 20 bis 30 s, Stimme ohne Zeitraffer (UNICORN-517) und dieselbe wie im Trailer (UNICORN-521), Sätze wie beim Bau, Länge wie im Katalog.
//    Was gesagt wird, stimmt mit den Daten: Zahl der Teile, Name der Karte, Name des Geräts, Stationen des Vorausgehers. „digital“ redet nicht von Dingen, die es dort nicht gibt.
// 2. App: Schnellstart (papier.html) und Party-Plan (party.html) zeigen genau die Fassung, die zur Party passt, und keine, wo sie nicht stimmt
//    (drinnen, ohne Route, ohne Netz, Party vorbei). Schließen, Zurück-Taste, Escape, Ende, Datei lädt nicht, kurzer Bildschirm.
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const W=p=>path.join(__dirname,'..',p), J=p=>JSON.parse(fs.readFileSync(W(p),'utf8')), B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const {WEGE, buch, daten, zeiten}=require(W('stimmen/erklaer-daten.cjs'));
const katalog=J('app/themen/index.json').themen, mit=katalog.filter(t=>t.erklaer), spielbar=katalog.filter(t=>t.status==='verfuegbar' && t.druckkarte && t.papier).map(t=>t.id);
const ZAHL=['','ein','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn'], SPERRE=/iPad|Gratis|Download|Offline|Druckpaket|Einkaufsliste|Bestellliste|Helfer|Schnitzeljagd/i;
function mp4(p){ const b=fs.readFileSync(W(p)), finde=n=>b.indexOf(Buffer.from(n,'latin1')), v=finde('mvhd')+4, neu=b[v]===1, takt=b.readUInt32BE(v+(neu?20:12)), dauer=neu ? Number(b.readBigUInt64BE(v+24)) : b.readUInt32BE(v+16);
  const t=finde('tkhd')+4, g=t+(b[t]===1?88:76); return {sekunden:dauer/takt, b:b.readUInt32BE(g)/65536, h:b.readUInt32BE(g+4)/65536, ton:finde('mp4a')>0, sofort:finde('moov')<finde('mdat'), mb:b.length/1048576}; }

ok(mit.map(t=>t.id).sort().join()===spielbar.slice().sort().join() && mit.every(t=>Object.keys(t.erklaer).sort().join()===WEGE.slice().sort().join()), 'Jede Schatzsuche mit Karte und Papier-Fassung hat alle drei Erklärvideos: '+mit.map(t=>t.id).join(', '));
for(const {id, erklaer} of mit) for(const weg of WEGE){
  const n=weg+'/'+id, d=daten(n), z=zeiten(n), text=buch(n).saetze.map(s=>s.text).join(' '), datei='app/themen/'+id+'/erklaer-'+weg, m=mp4(datei+'.mp4'), bau=J(datei+'.json'), klein=text.toLowerCase();
  ok(m.b===720 && m.h===1280 && m.ton && m.sofort && m.mb<6 && Math.abs(m.sekunden-z.gesamt)<0.1 && Math.round(m.sekunden)===erklaer[weg] && (weg==='digital' ? m.sekunden>=15 && m.sekunden<=22 : m.sekunden>=20 && m.sekunden<=30) && fs.existsSync(W(datei+'.jpg')),
    n+': Datei 720 × 1280 mit Ton, '+m.sekunden.toFixed(1)+' s wie im Katalog ('+erklaer[weg]+'), '+m.mb.toFixed(1)+' MB, mit Vorschaubild');
  const trailer=J('stimmen/trailer/fassung4/'+id+'.json').stimme; ok(buch(n).stimme.voice_id===trailer.voice_id, n+': dieselbe Stimme wie im Trailer ('+trailer.name+')');
  ok(bau.saetze.join('|')===buch(n).saetze.map(s=>s.text).join('|') && buch(n).phrasen.every(p=>p.tempo===1) && buch(n).phrasen.map(p=>p.text).join(' ')===text && !SPERRE.test(text+JSON.stringify(d.texte)), n+': gebaut aus genau diesem Drehbuch, Stimme nicht beschleunigt, keine gesperrten Wörter');
  if(weg==='schnell') ok(new RegExp('\\b'+ZAHL[d.legt.length]+'\\b').test(klein) && text.includes(d.karte) && /weiterklicken\? Nein!/.test(text) && /Wegkarten bekommen die Kinder/.test(text) && J('app/themen/'+id+'/papier.json').erwachsene && /Schere/.test(JSON.stringify(J('app/themen/'+id+'/papier.json').erwachsene)),
    n+': '+ZAHL[d.legt.length]+' Teile und „'+d.karte+'“ wie in papier.json, nur eine Schere nötig');
  else ok(text.includes('Das Tablet wird '+d.zum+'.') && text.includes(d.geraet+' aufwecken') && /Tablet startklar machen/.test(text), n+': „Das Tablet wird '+d.zum+'“ wie in der App');
  if(weg==='party') ok(/Packliste/.test(text) && /geht (einer )?voraus/.test(text) && d.legt.filter(x=>x[0]>1).every(x=>d.bauen.includes(x[0])) && d.bauen.length>=4, n+': legt nur an Stationen etwas hin, die der Vorausgeher aufbaut ('+d.bauen.join(', ')+')');
  if(weg==='digital') ok(!/Packliste|voraus|legt|Kreide|Schatz /.test(text), n+': nichts von Packliste, Vorausgeher oder Material');
}

const PLAN=th=>({format:1, thema:th, variante:'a', kinder:7, adresse:'Musterweg 1', strecke:800, stand:'x', weg:'schnell', stationen:Array.from({length:7},(_,i)=>({lat:53.55+i*.0006, lng:9.95, name:i?'Platz '+i:'Haustür'}))});
const PARTY=(th,mehr)=>Object.assign({format:1, thema:th, kind:{name:'Emma',alter:6}, datum:'2030-06-15', start:'15:00', kinder:7, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, erledigt:{}, einkauf:{}, material:'gemischt'}, mehr||{});
(async()=>{
  const b=await chromium.launch(), err=[];
  async function auf(adresse, d, o={}){
    const c=await b.newContext({viewport:o.vp||{width:390,height:664}, timezoneId:'Europe/Berlin', reducedMotion:'reduce', hasTouch:true}); c.setDefaultTimeout(20000); await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>r.abort()); if(o.katalog) await c.route(/themen\/index\.json/, o.katalog);
    await c.addInitScript(([d,ohneNetz])=>{ window.KONTO_TEST={url:'',key:''}; window.print=()=>{}; window.__ev=[]; window.marketer={track:(n,e)=>{ window.__ev.push([n, e||{}]); }}; if(ohneNetz) Object.defineProperty(navigator,'onLine',{get:()=>false});
      HTMLMediaElement.prototype.play=function(){ this.__spielt=true; this.dispatchEvent(new Event('playing')); return Promise.resolve(); }; HTMLMediaElement.prototype.pause=function(){ this.__spielt=false; this.dispatchEvent(new Event('pause')); }; Object.defineProperty(HTMLMediaElement.prototype,'paused',{get(){ return !this.__spielt; }});
      window.addEventListener('error', e=>{ if(e.target && e.target.tagName==='VIDEO' && e.isTrusted) e.stopImmediatePropagation(); }, true);   // dieser Browser spielt kein H.264
      if(!sessionStorage.getItem('__da')){ sessionStorage.setItem('__da','1'); for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); } }, [d||{}, !!o.ohneNetz]);
    const p=await c.newPage(); p.on('pageerror', e=>err.push(adresse+': '+e.message)); await p.goto(B+'impressum.html'); await p.goto(B+adresse); return p;
  }
  const FENSTER='.erklaer-fenster:not([hidden])', quelle=p=>p.locator('.erklaer-fenster video').getAttribute('src'), zeile=async p=>(await p.innerText('button.erklaer')).replace(/\s+/g,' ').trim(), blaetter=p=>p.waitForSelector('#vorschau .pp-blatt', {state:'attached'});
  const keins=async (p,wo,t)=>{ await p.waitForTimeout(700); ok(!(await p.locator('button.erklaer').count()), t); await p.context().close(); };

  const faelle=[   // höchstens sechs Seiten zugleich
    ...mit.map(t=>async()=>{   // Schnellstart: vor und nach dem Drucken
      const p=await auf('papier.html?thema='+t.id+'&schnell=1&ort=draussen', {['sj.plan.'+t.id]:PLAN(t.id)}); await blaetter(p); await p.waitForSelector('button.erklaer');
      ok(await zeile(p)==='So geht es nach dem Drucken Video, '+t.erklaer.schnell+' Sekunden', t.id+' Schnellstart: Zeile mit Video vor dem Drucken'); const vor=()=>p.evaluate(()=>document.querySelector('button.erklaer').getBoundingClientRect().top<document.getElementById('pp-bild').getBoundingClientRect().top); ok(!(await vor()), t.id+': vor dem Drucken steht eure Karte zuerst');
      await p.click('#pp-alles'); await p.waitForSelector('button.erklaer.jetzt'); const l=await p.evaluate(()=>{ const r=document.querySelector('button.erklaer').getBoundingClientRect(), u=document.getElementById('pp-leiste').getBoundingClientRect(); return {da:r.top>=0 && r.bottom<=u.top, breit:document.documentElement.scrollWidth<=innerWidth}; });
      ok(await vor() && /^Alles gedruckt\? So geht es los/.test(await zeile(p)) && l.da && l.breit && await p.innerText('#pp-los')==='Weiter: Tour starten', t.id+' nach dem Drucken: „Alles gedruckt? So geht es los“ steht ganz im Bild über „Weiter: Tour starten“ (390 × 664)');
      await p.click('button.erklaer'); await p.waitForSelector(FENSTER); ok(await quelle(p)==='themen/'+t.id+'/erklaer-schnell.mp4', t.id+': spielt das eigene Video');
      await p.evaluate(()=>document.querySelector('.erklaer-fenster video').dispatchEvent(new Event('ended'))); await p.waitForFunction(()=>document.activeElement.id==='pp-los', null, {timeout:5000}).catch(()=>{}); const e=await p.evaluate(()=>[document.activeElement.id, window.__ev.filter(x=>/^erklaer/.test(x[0])).map(x=>x[0]+' '+x[1].thema+' '+x[1].weg).join()]);
      ok(!(await p.locator(FENSTER).count()) && e[0]==='pp-los' && e[1]==='erklaer_started '+t.id+' schnell,erklaer_completed '+t.id+' schnell', t.id+': am Ende geht es zu, „Weiter: Tour starten“ ist dran, gemessen mit Thema und Weg'); await p.context().close(); }),
    ...mit.flatMap(t=>[['party',{}],['digital',{material:'digital'}],['schnell',{material:'papier'}]].map(([weg,mehr])=>async()=>{   // Party-Plan: die passende Fassung
      const p=await auf('party.html?thema='+t.id, {['sj.plan.'+t.id]:Object.assign(PLAN(t.id),{weg:undefined}), ['sj.party.'+t.id]:PARTY(t.id,mehr)}); await p.waitForSelector('button.erklaer'); const z=await zeile(p); await p.click('button.erklaer'); await p.waitForSelector(FENSTER);
      ok(z==='So läuft der große Tag Video, '+t.erklaer[weg]+' Sekunden' && await quelle(p)==='themen/'+t.id+'/erklaer-'+weg+'.mp4', t.id+' Party '+(mehr.material||'gemischt')+': Fassung „'+weg+'“'); await p.context().close(); })),
    async()=>{   // Schließen auf jede Art, Anhalten, danach ist der Verlauf sauber
      const p=await auf('party.html?thema=ritter#s-partytag', {'sj.plan.ritter':PLAN('ritter'), 'sj.party.ritter':PARTY('ritter')}); await p.waitForSelector('button.erklaer'); ok(true, 'Beim Schritt „Partytag“ steht das Video auch'); await p.evaluate(()=>scrollTo(0,90)); await p.waitForTimeout(100); const y=await p.evaluate(()=>scrollY), url=p.url(), auf2=async()=>{ await p.click('button.erklaer'); await p.waitForSelector(FENSTER); }, zu=async t=>{ const gut=await p.waitForFunction(url=>!document.querySelector('.erklaer-fenster:not([hidden])') && location.href===url && !(history.state && history.state.film) && document.activeElement.className==='erklaer' && getComputedStyle(document.documentElement).overflow!=='hidden', url, {timeout:5000}).then(()=>true, ()=>false); ok(gut, t+' schließt nur das Video, die Zeile hat den Fokus'); };
      await auf2(); const k=await p.evaluate(()=>{ const r=document.querySelector('.erklaer-zu').getBoundingClientRect(); return r.height>=44 && r.top>=0 && r.right<=innerWidth; }); ok(k, '„Schließen“ ist groß genug und im Bild'); await p.click('.erklaer-zu'); await zu('„Schließen“'); ok(y>0 && Math.abs(await p.evaluate(()=>scrollY)-y)<=2, 'die Seite springt dabei nicht'); await auf2(); await p.evaluate(()=>{ const z=document.querySelector('button.erklaer'), n=z.parentNode.cloneNode(true); z.parentNode.replaceWith(n); n.firstChild.onclick=()=>{ location.reload(); }; }); await p.click('.erklaer-zu'); await zu('Auch wenn die Seite sich inzwischen neu gezeichnet hat: „Schließen“'); await p.reload(); await p.waitForSelector('button.erklaer');
      await auf2(); await p.evaluate(()=>history.back()); await zu('Die Zurück-Taste'); await auf2(); await p.keyboard.press('Escape'); await zu('Escape');
      await auf2(); await p.locator(FENSTER).click({position:{x:190,y:400}}); ok(await p.locator('.erklaer-pause').isVisible() || await p.evaluate(()=>!document.querySelector('.erklaer-pause').hidden), 'Ein Tipp ins Bild hält an'); await p.locator(FENSTER).click({position:{x:190,y:400}}); ok(await p.evaluate(()=>document.querySelector('.erklaer-pause').hidden), 'noch ein Tipp spielt weiter');
      await p.evaluate(()=>document.querySelector('.erklaer-fenster video').dispatchEvent(new Event('error'))); await p.waitForFunction(()=>document.querySelector('.erklaer-fenster').hidden, null, {timeout:5000}).catch(()=>{}); ok(!(await p.locator(FENSTER).count()) && /Lädt gerade nicht\. Versucht es gleich noch einmal\./.test(await zeile(p)), 'Lädt die Datei nicht, steht das in der Zeile statt eines schwarzen Bildes'); await p.context().close(); },
    async()=>{ const p=await auf('papier.html?thema=ritter&schnell=1&ort=drinnen', {'sj.plan.ritter':PLAN('ritter')}); await blaetter(p); await keins(p,'','Schnellstart drinnen: kein Video, dort gibt es keine Wegkarten und keine Haustür'); },
    async()=>{ const p=await auf('papier.html?thema=ritter&schnell=1&ort=draussen', {}); await p.waitForTimeout(800); await keins(p,'','Schnellstart ohne Route: kein Video, solange keine Wegkarten da sind'); },
    async()=>{ const p=await auf('papier.html?thema=ritter&schnell=1&ort=draussen', {'sj.plan.ritter':PLAN('ritter')}, {ohneNetz:true}); await blaetter(p); await keins(p,'','Ohne Netz: keine Zeile, die nichts abspielt'); },
    async()=>{ const p=await auf('party.html?thema=ritter', {'sj.plan.ritter':PLAN('ritter'), 'sj.party.ritter':PARTY('ritter',{ort:'drinnen'})}); await p.waitForSelector('.spiel-zeile'); await keins(p,'','Party drinnen: kein Video'); },
    async()=>{ const p=await auf('party.html?thema=ritter', {'sj.plan.ritter':PLAN('ritter'), 'sj.party.ritter':PARTY('ritter',{datum:'2026-05-02'})}); await p.waitForSelector('#seite .ansicht'); await keins(p,'','Party vorbei: kein Video mehr'); },
    async()=>{ const p=await auf('party.html?thema=ritter', {'sj.plan.ritter':PLAN('ritter'), 'sj.party.ritter':PARTY('ritter')}, {katalog:async r=>{ const x=J('app/themen/index.json'); x.themen.forEach(t=>{ delete t.erklaer; }); await r.fulfill({json:x}); }}); await p.waitForSelector('.spiel-zeile'); await keins(p,'','Schatzsuche ohne Erklärvideo: alles wie vorher'); }
  ]; let i=0; await Promise.all(Array.from({length:6}, async()=>{ while(i<faelle.length) await faelle[i++](); }));
  ok(!err.length, 'Keine Fehler auf den Seiten'+(err.length?': '+[...new Set(err)].join(' | '):''));
  await b.close(); console.log(f?'\n'+f+' Fehler':'\nAlles in Ordnung'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
