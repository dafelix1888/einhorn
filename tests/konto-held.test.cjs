// UNICORN-246: Das Fenster zum Anmelden und Speichern zeigt oben die Figur des Abenteuers.
// Vorher stand nur beim Einhorn Funkel im Kreis, bei den Piraten blieb er leer. Das Bild ist dasselbe
// wie `heldBild` in app/themen/index.json; Wichtel bleibt ohne Figur.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const idx=JSON.parse(fs.readFileSync(path.join(__dirname,'..','app','themen','index.json'),'utf8'));
const liste=Array.isArray(idx)?idx:(idx.themen||[]);
const held=id=>(liste.find(t=>t.id===id)||{}).heldBild;
(async()=>{
  const b=await chromium.launch(), errs=[];
  const c=await b.newContext({viewport:{width:393,height:852}, hasTouch:true});
  await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r=>r.abort());
  await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; });
  const p=await c.newPage(); p.on('pageerror', e=>errs.push(e.message));
  // Jedes Abenteuer mit eigener Tour und Figur in index.json
  const themen=fs.readdirSync(path.join(__dirname,'..','app','themen'))
    .filter(n=>n!=='probe' && fs.existsSync(path.join(__dirname,'..','app','themen',n,'tour.json')) && held(n));
  ok(themen.includes('einhorn') && themen.includes('piraten'), 'Abenteuer gefunden: '+themen.join(', '));
  for(const th of themen){
    await p.goto(B+'party.html?thema='+th); await p.waitForFunction(()=>window.Konto);
    await p.evaluate(t=>Konto.fenster(t, {}), th);
    const img=p.locator('dialog.konto-dlg .kd-held img');
    ok(await img.count()===1 && await img.getAttribute('src')===held(th), th+': Figur oben im Fenster ist heldBild ('+held(th)+')');
    if(th==='piraten'){
      await p.waitForFunction(()=>{ const i=document.querySelector('dialog.konto-dlg .kd-held img'); return i && i.complete && i.naturalWidth>0; }, null, {timeout:5000}).catch(()=>{});
      ok(await img.evaluate(i=>i.naturalWidth>0), 'piraten: Bild von Käpt’n Kringel lädt');
      const r=await img.evaluate(i=>{ const q=i.getBoundingClientRect(); return {w:q.width, h:q.height}; });
      ok(r.w>0 && r.w<=80 && r.h<=80, 'piraten: Bild passt in den Kreis ('+Math.round(r.w)+' × '+Math.round(r.h)+')');
      await p.screenshot({path:path.join(process.env.BILDER||require('os').tmpdir(),'konto-held-piraten.png')}).catch(()=>{});
    }
    await p.evaluate(()=>{ const d=document.querySelector('dialog.konto-dlg'); if(d && d.open) d.close(); });
  }
  // Wichtel bleibt ohne Figur
  await p.goto(B+'party.html?thema=einhorn'); await p.waitForFunction(()=>window.Konto);
  await p.evaluate(()=>Konto.fenster('wichtel', {}));
  ok(await p.locator('dialog.konto-dlg .kd-held img').count()===0, 'wichtel: kein Bild oben, wie bisher');
  ok(!errs.length, 'Keine Fehler auf der Seite'+(errs.length?': '+errs.join(' | '):''));
  await b.close();
  console.log(f?f+' Fehler':'Alles grün'); process.exit(f?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
