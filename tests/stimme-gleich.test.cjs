// „Station 1 testen“ bei schwachem Netz: Die Figur spricht mit ihrer Stimme, nicht mit der Computerstimme (UNICORN-512, Felix 29. Dezember).
// Vorher musste erst die ganze Stimmen-Datei da sein (2,5 bis 4 MB, dazu die Erzähler), bei 5 Mbit/s dauerte das länger als die 9 Sekunden Geduld.
// Jetzt gibt es je Thema ein kleines Paket nur mit Station 1 (stimmen/start-paket.mjs), aus denselben Aufnahmen.
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/', P=path.join(__dirname,'../stimmen/pakete');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const themen=JSON.parse(fs.readFileSync(path.join(__dirname,'../app/themen/index.json'),'utf8')).themen.filter(t=>t.status==='verfuegbar' && t.tour).map(t=>t.id);
const lies=n=>JSON.parse(fs.readFileSync(path.join(P,n),'utf8')).clips, da=n=>fs.existsSync(path.join(P,n));

// 1. Das kleine Paket passt zum großen: neue Aufnahmen ohne neues Startpaket werden hier rot (dann: node stimmen/start-paket.mjs)
for(const n of fs.readdirSync(P).filter(n=>n.endsWith('-basis.json'))){
  const th=n.replace('-basis.json',''), start=da(th+'-start.json') ? lies(th+'-start.json') : {}, basis=lies(n), k=Object.keys(start);
  const soll=['start','s0.a','s0.b'].map(x=>basis[x+'.digital'] ? x+'.digital' : x).filter(x=>basis[x]), kb=da(th+'-start.json') ? Math.round(fs.statSync(path.join(P,th+'-start.json')).size/1024) : 0;
  ok(k.join()===soll.join() && k.length===3 && k.every(x=>start[x].h===basis[x].h && start[x].b64===basis[x].b64) && kb<450, th+'-start.json: dieselben Aufnahmen wie im großen Paket ('+k.join(', ')+', '+kb+' KB)');
}

(async()=>{
  const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), err=[];
  // zu: welche Dateien nie ankommen (schwaches Netz), weg: welche es nicht gibt
  const auf=async(adresse, o)=>{ o=o||{};
    const c=await b.newContext({viewport:{width:390, height:844}, serviceWorkers:'block', reducedMotion:'reduce'}); await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>r.abort());
    const geholt=[]; await c.route(/stimmen\/pakete\//, r=>{ const n=r.request().url().split('/').pop(); geholt.push(n); if(o.zu && o.zu.test(n)) return; if(o.weg && o.weg.test(n)) return r.fulfill({status:404, body:'x'}); return r.continue(); });
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; window.__computer=[]; if(window.speechSynthesis) speechSynthesis.speak=u=>{ window.__computer.push(u.text); setTimeout(()=>u.onend && u.onend(), 50); };
      window.__aufnahme=[]; const s=AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start=function(){ if(this.buffer && this.buffer.duration>3.5){ window.__aufnahme.push(this.buffer.duration); setTimeout(()=>this.onended && this.onended(), 120); } return s.apply(this, arguments); }; });   // Sätze im Schnelldurchlauf: gleich „zu Ende“
    c.setDefaultTimeout(20000); const p=await c.newPage(); p.geholt=geholt; p.on('pageerror', e=>err.push(adresse+': '+e.message)); await p.goto(B+adresse, {waitUntil:'domcontentloaded'}); await p.waitForFunction(()=>window.__zs && document.getElementById('btn-main').offsetParent); return p; };
  const spricht=(p,ms)=>p.waitForFunction(()=>window.__aufnahme.length || window.__computer.length, null, {timeout:ms}).then(()=>true, ()=>false), stand=p=>p.evaluate(()=>({a:window.__aufnahme.length, c:window.__computer.slice(0,1).join(), k:__zs.clips().sort().join()}));

  const liste=[
    ...themen.map(th=>async()=>{ // 2. Alles Große hängt: Station 1 spricht trotzdem
      const p=await auf('spiel.html?thema='+th+'&test=1', {zu:/basis|index|alfonso|bruno|charly|dagobert|kakapups|rudi/}), t0=Date.now(); await p.click('#btn-main'); await spricht(p,8000); const r=await stand(p), s=((Date.now()-t0)/1000).toFixed(1);
      ok(r.a>0 && !r.c, th+': die eigene Stimme spricht nach '+s+' s'+(r.c?' (Computerstimme: '+r.c.slice(0,40)+')':'')); ok(p.geholt.join()===th+'-start.json', th+': geladen ist nur das kleine Paket ('+p.geholt.join(', ')+')');
      await p.waitForFunction(()=>window.__aufnahme.length>1 || window.__computer.length, null, {timeout:4000}).catch(()=>{}); const n=await stand(p);
      for(let i=0;i<6 && !(await p.locator('#test-titel').count());i++){ await p.locator('#btn-main').click({timeout:1500}).catch(()=>{}); await p.waitForTimeout(180); }
      ok(n.a>1 && !n.c && await p.locator('#test-titel').count()===1, th+': auch der zweite Satz mit der eigenen Stimme, danach „Station 1 geschafft!“'); await p.context().close(); }),
    async()=>{ // 3. Paket fehlt (altes Gerät, neues Thema): wie früher das große
      const p=await auf('spiel.html?thema=ritter&test=1', {weg:/start\.json/}); await p.click('#btn-main'); await spricht(p,12000); const r=await stand(p); ok(r.a>0 && !r.c && p.geholt.includes('ritter-basis.json'), 'Kleines Paket fehlt: das große springt ein'); await p.context().close(); },
    async()=>{ // 4. bleibt: Die echte Tour lädt alles
      const p=await auf('spiel.html?thema=dino'); await p.waitForFunction(()=>__zs.clips().length>25); ok(p.geholt.includes('dino-basis.json') && !p.geholt.some(n=>/start/.test(n)), 'Echte Tour: lädt wie bisher alle Sätze'); await p.context().close(); }
  ]; await Promise.all(Array.from({length:4}, async()=>{ while(liste.length) await liste.shift()(); }));   // vier Seiten gleichzeitig, sonst reicht die Zeit unter Last nicht
  ok(!err.length, 'keine JS-Fehler '+err.slice(0,3).join(' | '));
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
