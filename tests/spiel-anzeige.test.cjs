// Was im Spiel groß dasteht, stimmt und ist zu sehen (UNICORN-511, UNICORN-513, Felix 29. Dezember).
//   1. „Station 1 testen“ (Einhorn): Nur die gefundene Farbe leuchtet. Vorher stand ein ganzer Regenbogen über „1 von 5 Farben ist zurück. Noch 4.“
//   2. Drinnen steht groß „Nächster Ort: Küche“. Vorher „Ohne Route unterwegs“, wohin es geht, stand nur im kleinen Hinweis.
//   3. Kurzer Handy-Bildschirm (390 × 664), Station 1: Der Hauptknopf ist ohne Scrollen zu sehen, die Meldung „Nichts zu hören?“ verdeckt
//      weder Text noch Knopf. Vorher lag er knapp 190 px unter dem Rand.
//   4. Tablet: Der Text über dem gemalten Bild ist in jeder Zeile zu lesen (Kontrast ab 4,5; vorher bei Piraten und Dino bis 3,3 hinunter).
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/', T=path.join(__dirname,'../app/themen');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const themen=JSON.parse(fs.readFileSync(path.join(T,'index.json'),'utf8')).themen.filter(t=>t.status==='verfuegbar' && t.tour).map(t=>t.id);
const party=(th,ort)=>({format:1, thema:th, kind:{name:'Mia', alter:6}, datum:new Date().toLocaleDateString('sv'), start:'15:00', kinder:7, helfer:2, vorausgeher:true, ort, planB:true, ausdrucke:true, material:'digital', erledigt:{}, einkauf:{}});
(async()=>{
  const b=await chromium.launch(), err=[];
  const auf=async(adresse, daten, breit, hoch)=>{
    const c=await b.newContext({viewport:{width:breit||390, height:hoch||844}, reducedMotion:'reduce'}); await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>r.abort());
    await c.addInitScript(d=>{ window.KONTO_TEST={url:'',key:''}; for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, daten||{});
    c.setDefaultTimeout(20000); const p=await c.newPage(); p.on('pageerror', e=>err.push(adresse+': '+e.message)); await p.goto(B+adresse, {waitUntil:'domcontentloaded'}); await p.waitForFunction(()=>window.__zs); return p; };
  // Farben des Regenbogens: welche leuchten (deckend), welche sind nur angedeutet
  const bogen=(p,wo)=>p.evaluate(s=>{ const l=[...document.querySelectorAll(s+' .arc')].map(e=>({da:e.classList.contains('da'), hell:+getComputedStyle(e).opacity})); return {alle:l.length, leuchtet:l.filter(x=>x.hell>.9).length, da:l.filter(x=>x.da).length, blass:l.filter(x=>x.hell<.4).length}; }, wo);

  const liste=[
    ...[[390,844],[820,1180]].map(([w,h])=>async()=>{ // 1. Station 1 testen
      const p=await auf('spiel.html?thema=einhorn&test=1', {}, w, h);
      for(let i=0;i<20 && !(await p.locator('#test-titel').count());i++){ await p.locator('#btn-main').click({timeout:1500}).catch(()=>{}); await p.waitForTimeout(200); }
      await p.waitForSelector('#abschluss-bogen .arc', {state:'attached'}); const r=await bogen(p,'#abschluss-bogen'), t=await p.innerText('.ab-zahl');
      ok(/^1 von 5 Farben ist zurück\. Noch 4\.$/.test(t) && r.da>0 && r.leuchtet===r.da && r.blass===r.alle-r.da && r.blass>r.leuchtet, w+' px, Station 1 testen: '+r.leuchtet+' von '+r.alle+' Bögen leuchten, darunter „'+t+'“'); await p.context().close(); }),
    async()=>{ // 1. bleibt: am Ende der Tour leuchten alle
      const p=await auf('spiel.html?thema=einhorn', {'sj.party.einhorn':Object.assign(party('einhorn','drinnen'),{material:'kauf'})});
      await p.evaluate(()=>{ const l=__zs.texte(); let n=l.length-1; while(n>0 && l[n].phase!=='heim') n--; __zs.gehZu(n); }); await p.waitForSelector('#abschluss-bogen .arc', {state:'attached'});
      const r=await bogen(p,'#abschluss-bogen'); ok(r.alle>5 && r.leuchtet===r.alle, 'Ende der ganzen Tour: Der Regenbogen ist ganz ('+r.leuchtet+' von '+r.alle+')'); await p.context().close(); },
    ...themen.map(th=>async()=>{ // 2. Drinnen, jede Station
      const p=await auf('spiel.html?thema='+th, {['sj.party.'+th]:party(th,'drinnen'), ['sj.plan.'+th]:{format:1, thema:th, variante:'c', kinder:7, stationen:[], stand:'x'}}), gesehen=[];
      const l=await p.evaluate(()=>__zs.texte());
      for(let n=0;n<l.length;n++) if(l[n].phase==='seek' && !gesehen.some(x=>x.i===l[n].i)){
        await p.evaluate(n=>__zs.gehZu(n), n);
        gesehen.push(Object.assign({i:l[n].i}, await p.evaluate(()=>{ const r=document.getElementById('mirror-read'), q=r.getBoundingClientRect(); return {t:r.innerText.trim(), klein:document.getElementById('jetzt-was').textContent, sichtbar:q.height>15 && q.left>=0 && q.right<=innerWidth, px:parseFloat(getComputedStyle(r.querySelector('.lab')).fontSize)}; })));
      }
      const falsch=gesehen.filter(x=>!/^Nächster Ort: [^,]{3,}$/.test(x.t) || !x.klein.includes(x.t) || !x.sichtbar || x.px<18);   // derselbe Ort wie im kleinen Hinweis, ohne den Zusatz für Erwachsene
      ok(gesehen.length===6 && !falsch.length, th+' drinnen: groß steht, wohin es geht ('+gesehen.map(x=>x.t.replace('Nächster Ort: ','')).join(' · ')+')'+(falsch.length?' FALSCH: '+JSON.stringify(falsch):'')); await p.context().close(); }),
    ...themen.map(th=>async()=>{ // 3. Kurzer Bildschirm, beim Ausprobieren und in der echten Tour
      for(const [adresse,daten,wie] of [['spiel.html?thema='+th+'&test=1',{},'Station 1 testen'],['spiel.html?thema='+th,{['sj.party.'+th]:party(th,'drinnen')},'Tour']]){
        const p=await auf(adresse, daten, 390, 664); const u=p.locator('text=Überspringen').first(); if(await u.isVisible().catch(()=>false)) await u.click();
        for(let i=0;i<6 && !(await p.evaluate(()=>__zs.state().phase==='scene'));i++){ await p.locator('#btn-main').click({timeout:1500}).catch(()=>{}); await p.waitForTimeout(150); }
        const r=await p.evaluate(()=>{ scrollTo(0,0); const q=s=>{ const e=document.querySelector(s); return e && !e.hidden && e.getClientRects().length ? e.getBoundingClientRect() : null; }, k=q('#btn-main'), t=q('#scene-say'), m=q('#toast'), g=q('.spiegel-ecke'); const trifft=(a,b)=>a && b && a.top<b.bottom && b.top<a.bottom;
          return {unten:Math.round(k.bottom), oben:t.top>0, hoch:Math.round(k.height*10)/10 /* beim Einblenden misst der Browser auch 59,99997 statt 60 (UNICORN-523) */, frei:!trifft(m,k) && !trifft(m,t), meldung:!!m, geraet:Math.round(g.width), px:parseFloat(getComputedStyle(document.getElementById('scene-say')).fontSize)}; });
        ok(r.unten<=664 && r.oben && r.hoch>=60 && r.frei && r.geraet>=200 && r.px>=16, th+', '+wie+', 390 × 664 px: Hauptknopf ganz im Bild (bis '+r.unten+' px)'+(r.meldung ? ', die Meldung verdeckt nichts' : '')); await p.context().close(); } }),
    ...['piraten','dino','einhorn'].filter(th=>themen.includes(th)).map(th=>async()=>{ // 4. Kontrast: Bild mit und ohne Schrift, gemessen wird der Grund an den Buchstaben
      const p=await auf('spiel.html?thema='+th+'&test=1', {}, 820, 1180); await p.click('#btn-main'); await p.waitForFunction(()=>__zs.state().phase==='scene'); await p.addStyleTag({content:'.toast{display:none!important}*{animation:none!important;transition:none!important}'}); await p.waitForTimeout(900);
      const o=await p.evaluate(()=>{ const e=document.getElementById('scene-say'), r=document.createRange(); r.selectNodeContents(e); const z=[...r.getClientRects()].map(q=>[q.left,q.top,q.width,q.height]); return {zeilen:z, farbe:getComputedStyle(e).color.match(/[\d.]+/g).slice(0,3).map(Number)}; });
      const mit=(await p.screenshot()).toString('base64'); await p.addStyleTag({content:'#scene-say{color:transparent!important}'}); await p.waitForTimeout(120); const ohne=(await p.screenshot()).toString('base64');
      const k=await p.evaluate(async([mit,ohne,o])=>{ const lade=async b=>{ const i=new Image(); i.src='data:image/png;base64,'+b; await i.decode(); const c=document.createElement('canvas'); c.width=i.width; c.height=i.height; const x=c.getContext('2d'); x.drawImage(i,0,0); return x; }, A=await lade(mit), B=await lade(ohne);
        const L=c=>{ const v=c.map(x=>{ x/=255; return x<=.03928 ? x/12.92 : Math.pow((x+.055)/1.055,2.4); }); return .2126*v[0]+.7152*v[1]+.0722*v[2]; }, t=L(o.farbe);
        return o.zeilen.map(z=>{ const [x,y,w,h]=z.map(Math.round), a=A.getImageData(x,y,w,h).data, b=B.getImageData(x,y,w,h).data, l=[]; for(let i=0;i<a.length;i+=4) if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>150) l.push(L([b[i],b[i+1],b[i+2]])); l.sort((x,y)=>x-y); const g=l[l.length>>1]; return l.length>40 ? Math.round((Math.max(t,g)+.05)/(Math.min(t,g)+.05)*10)/10 : 99; }); }, [mit,ohne,o]);
      ok(k.length>=4 && Math.min(...k)>=4.5, th+' am Tablet: Kontrast je Zeile '+k.join(' · ')); await p.context().close(); }),
    async()=>{ // 2. bleibt: draußen ohne Route
      const p=await auf('spiel.html?thema=piraten', {'sj.party.piraten':party('piraten','draussen')}); await p.evaluate(()=>__zs.gehZu(__zs.texte().findIndex(x=>x.phase==='seek')));
      ok(await p.innerText('#mirror-read')==='Ohne Route unterwegs', 'Draußen ohne Route bleibt „Ohne Route unterwegs“'); await p.context().close(); }
  ]; await Promise.all(Array.from({length:4}, async()=>{ while(liste.length) await liste.shift()(); }));   // vier Seiten gleichzeitig, sonst reicht die Zeit unter Last nicht
  ok(!err.length, 'keine JS-Fehler '+err.slice(0,3).join(' | '));
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
