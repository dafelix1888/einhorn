// Seite des Abenteuers und große Karte der Übersicht: Kleinigkeiten, über die Eltern stolpern (UNICORN-513, Felix 29. Dezember).
//   1. „Mehr anzeigen“ steht nur da, wenn der Text gekürzt ist. Bei Weltraum und Detektiv änderte der Knopf nichts.
//   2. Die Liste der Stationen und Figuren verrät die Auflösung nicht („Eine Farbe fehlt · Wo ist Blau? · Fridolin!“, „Der „Dieb““).
//   3. Der Weg auf der großen Karte: Der Ring um den aktuellen Schritt ist ganz zu sehen, das Zeichen am Ende groß genug und ohne Linie quer durch.
//   4. Kopfzeile „Alle Abenteuer“: Ist der alte Eintrag im Verlauf weg, geht der normale Link, ohne Fehler in der Konsole.
const fs=require('fs'), path=require('path');
const { chromium }=require('playwright');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/', T=path.join(__dirname,'../app/themen');
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const alle=JSON.parse(fs.readFileSync(path.join(T,'index.json'),'utf8')).themen.filter(t=>!t.nurBegonnen), themen=alle.filter(t=>t.status==='verfuegbar' && t.tour).map(t=>t.id), tour=th=>JSON.parse(fs.readFileSync(path.join(T,th,'tour.json'),'utf8'));
const tag=n=>{ const d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const plan=th=>({format:1, thema:th, variante:'a', kinder:7, adresse:'Musterweg 1', strecke:800, stand:'x', mitKarte:1, stationen:Array.from({length:7},(_,i)=>({lat:53.55+i*.0006, lng:9.95}))});
const party=th=>({format:1, thema:th, kind:{name:'Mia', alter:6}, datum:tag(9), start:'15:00', kinder:7, helfer:2, vorausgeher:true, ort:'draussen', planB:true, ausdrucke:true, material:'gemischt', erledigt:{karten:true}, einkauf:{}});
(async()=>{
  const b=await chromium.launch(), err=[];
  const auf=async(adresse, daten, breit, hoch)=>{
    const c=await b.newContext({viewport:{width:breit||390, height:hoch||844}, reducedMotion:'reduce'}); await c.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r=>r.abort());
    await c.addInitScript(d=>{ window.KONTO_TEST={url:'',key:''}; for(const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, daten||{});
    c.setDefaultTimeout(20000); const p=await c.newPage(); p.on('pageerror', e=>err.push(adresse+': '+e.message)); await p.goto(B+adresse, {waitUntil:'domcontentloaded'}); return p; };
  const liste=[
    ...alle.filter(t=>!t.ziel).map(t=>async()=>{ // 1. auf jeder Seite, schmal und breit
      for(const w of [390,1280]){ const p=await auf('#/abenteuer/'+t.id, {}, w); await p.waitForSelector('#info'); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(120);
        const m=()=>p.evaluate(()=>{ const i=document.getElementById('info'), k=document.getElementById('mehr'); return {gekuerzt:i.scrollHeight>i.clientHeight+2, knopf:!!k.offsetParent, hoch:i.clientHeight, text:k.textContent}; }), a=await m(); let gut=a.gekuerzt===a.knopf;
        if(a.knopf){ await p.click('#mehr'); const z=await m(); gut=gut && z.hoch>a.hoch+10 && z.knopf && /Weniger/.test(z.text); }
        ok(gut, t.id+' '+w+' px: '+(a.knopf ? '„Mehr anzeigen“ klappt mehr Text auf' : 'der Text steht ganz da, ohne Knopf')); await p.context().close(); } }),
    ...themen.map(th=>async()=>{ // 2. Nichts verraten
      const t=tour(th), p=await auf('#/abenteuer/'+th); await p.waitForSelector('.folgen li'); const st=await p.locator('.folgen li b').allTextContents(), rollen=await p.locator('.figuren .figur span').allTextContents();
      const andere=t.figuren.filter(x=>x.rolle!=='Hauptfigur' && !/Erzähler|Vorleser/.test(x.rolle)).map(x=>x.name.split(/\s+/).pop());
      ok(st.length===7 && st.every(x=>x.trim().length>2 && !/·/.test(x)) && !andere.some(n=>st[6].includes(n)), th+': Station 7 heißt „'+st[6]+'“, ohne Namen und ohne die ganze Kette'); ok(rollen.length>1 && !rollen.some(x=>/Dieb|Auflösung|Täter/i.test(x)), th+': Figuren ohne Auflösung ('+rollen.slice(0,4).join(' · ')+')'); await p.context().close(); }),
    async()=>{ const p=await auf('#/figur/kniffel'); await p.waitForSelector('.figur-kopf'); const t=await p.innerText('.figur-kopf'); ok(/^Figur · Die kleine Krabbe/.test(t) && !/zerschnippelt|Dieb/.test(t), 'Seite einer Figur: „Figur“ statt „Charakter“, verrät nicht, wer es war'); await p.context().close(); },
    ...themen.flatMap(th=>[[320,640],[390,844],[1280,800]].map(([w,h])=>async()=>{ // 3. Der Weg
      const p=await auf('#/', {['sj.party.'+th]:party(th), ['sj.plan.'+th]:plan(th)}, w, h); await p.waitForSelector('.sn-held .weg ol', {state:'attached'}); await p.waitForTimeout(150);
      const r=await p.evaluate(()=>{ const n=[...document.querySelectorAll('.sn-held .weg')].filter(e=>e.offsetParent)[0], q=e=>e.getBoundingClientRect(), k=q(n.closest('.sn-held')), ol=n.querySelector('ol'), d=q(n.querySelector('.dran i')), z=q(n.querySelector('.ziel i svg')), li=q(n.querySelector('li:last-child')), linie=q(ol).right-parseFloat(getComputedStyle(ol,'::before').right);
        let clip=null; for(let e=n.querySelector('.dran i').parentElement;e && e!==document.body;e=e.parentElement){ const s=getComputedStyle(e); if(s.overflowX!=='visible' || s.overflowY!=='visible'){ clip=q(e); break; } }   // der erste Kasten, der etwas abschneidet
        return {ring:!clip || d.top-5>=clip.top-.5, z:Math.round(z.width), innen:z.right<=k.right-2 && z.left>=k.left, linie:linie<=li.left+1.5, raus:document.documentElement.scrollWidth>innerWidth}; });
      ok(r.ring && r.z>=(w<360 ? 28 : 35) && r.innen && r.linie && !r.raus, th+' '+w+' px: Ring ganz zu sehen, Zeichen am Ende '+r.z+' px breit, die Linie endet davor'); await p.context().close(); })),
    async()=>{ // 4. Verlauf
      const p=await auf('#/'), leise=[]; await p.waitForSelector('#haupt .kachel, #haupt .fahrplan', {state:'attached'}); await p.goto(B+'planer.html?thema=dino'); await p.waitForSelector('.kopfzeile a.kopf-link');
      await p.evaluate(()=>{ window.addEventListener('unhandledrejection', e=>sessionStorage.setItem('leise', String(e.reason))); navigation.traverseTo=()=>{ const x=()=>Promise.reject(new DOMException('Invalid key','InvalidStateError')); return {committed:x(), finished:x()}; }; });
      await p.click('.kopfzeile a.kopf-link'); await p.waitForURL(/\/app\/$/); ok(!(await p.evaluate(()=>sessionStorage.getItem('leise'))), 'Kopfzeile: Eintrag im Verlauf weg, „Alle Abenteuer“ öffnet trotzdem, ohne Fehler in der Konsole');
      await p.context().close(); }
  ]; await Promise.all(Array.from({length:4}, async()=>{ while(liste.length) await liste.shift()(); }));   // vier Seiten gleichzeitig, sonst reicht die Zeit unter Last nicht
  ok(!err.length, 'keine JS-Fehler '+err.slice(0,3).join(' | '));
  console.log(f?f+' FEHLER':'ALLES OK'); await b.close(); process.exit(f?1:0);
})();
