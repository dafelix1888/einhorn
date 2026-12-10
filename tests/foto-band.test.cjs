// Foto-Rahmen (UNICORN-299): Der Name des Teams steht in einem hellen Band. Die Schrift darin ist dunkle Tinte,
// in jedem Thema gleich, und hat mindestens 4,5 : 1 zum Band (HPM-2 C2). Gilt für das Gruppenfoto am Schluss und das
// Team-Foto am Start, in der Vorschau (SVG) und auf dem fertigen Foto (Leinwand).
// Gerechnet wird mit dem dunkelsten Band, das es geben kann: das halb durchsichtige Weiß über einem schwarzen Foto.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const ids=fs.readdirSync(path.join(R,'app/themen')).filter(n=>fs.existsSync(path.join(R,'app/themen',n,'tour.json')) && JSON.parse(fs.readFileSync(path.join(R,'app/themen',n,'tour.json'),'utf8')).texte && JSON.parse(fs.readFileSync(path.join(R,'app/themen',n,'tour.json'),'utf8')).texte.foto);
const hell=c=>{ const k=[0,1,2].map(i=>c[i]/255).map(v=>v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4)); return 0.2126*k[0]+0.7152*k[1]+0.0722*k[2]; };
const kontrast=(a,b)=>{ const x=hell(a), y=hell(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); };
const hex=h=>{ const m=/^#([0-9a-f]{6})$/i.exec(h||''); return m ? [0,2,4].map(i=>parseInt(m[1].substr(i,2),16)) : null; };

const seite=fs.readFileSync(path.join(R,'app/spiel.html'),'utf8');
const knips=seite.slice(seite.indexOf('function fotoKnips('), seite.indexOf('function fotoKnips(')+3000);
ok(/cx2\.fillStyle=FOTO_TINTE;\s*cx2\.fillText\(FOTO_TEXT/.test(knips.replace(/\n\s*/g,' ')), 'Fertiges Foto: Die Schrift im Band nimmt die dunkle Tinte');
ok(!/FOTO_TEXT[^\n]*farbe\('--magic|farbe\('--magic[^\n]*FOTO_TEXT/.test(seite), 'Die Schrift im Band nimmt keine Themenfarbe mehr');
ok(ids.length>=4 && ['einhorn','piraten','dino','ritter'].every(i=>ids.indexOf(i)>=0), 'Geprüft werden alle Themen mit Foto: '+ids.join(', '));

(async()=>{
  const b=await chromium.launch(), pf=[];
  for(const id of ids){
    const c=await b.newContext({viewport:{width:393,height:852}});
    await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const p=await c.newPage(); p.on('pageerror', e=>pf.push(id+': '+e.message));
    const tour=JSON.parse(fs.readFileSync(path.join(R,'app/themen',id,'tour.json'),'utf8'));
    const pl={format:1,thema:id,variante:'a',kinder:6,adresse:'Teststraße 1',strecke:800,stand:'2026-12-07T10:00:00Z',stationen:tour.stationen.map((x,i)=>({lat:53.5+i*0.0004,lng:9.9,name:'Punkt '+(i+1)}))};
    await p.goto(B+'recht.js');
    await p.evaluate(([pl, id])=>{ localStorage.clear(); localStorage.setItem('sj.plan.'+id, JSON.stringify(pl)); }, [pl, id]);
    await p.goto(B+'spiel.html?thema='+id); await p.waitForFunction(()=>window.__zs && typeof __zs.fotoRahmenSVG==='function', null, {timeout:10000});
    for(const f of [[1000,2000,'hoch'],[2000,1000,'quer']]){
      const m=await p.evaluate(([w,h,TEXT])=>{ const d=new DOMParser().parseFromString(__zs.fotoRahmenSVG(w,h), 'image/svg+xml'), t=[].filter.call(d.documentElement.children, e=>e.tagName==='text')[0], r=[].filter.call(d.documentElement.children, e=>e.tagName==='rect')[0];
        return {thema:document.documentElement.getAttribute('data-thema')||'', text:t && t.textContent, tinte:t && t.getAttribute('fill'), band:r && r.getAttribute('fill'), fs:t && +t.getAttribute('font-size'), bh:r && +r.getAttribute('height'), soll:TEXT}; }, [f[0], f[1], tour.texte.foto]);
      const a=/^rgba\(255,255,255,([.\d]+)\)$/.exec(m.band||''), tinte=hex(m.tinte), dunkel=a ? Math.round(255*parseFloat(a[1])) : 0;
      const k=tinte && a ? Math.min(kontrast(tinte,[255,255,255]), kontrast(tinte,[dunkel,dunkel,dunkel])) : 0;
      ok(!!m.text && m.text===m.soll && m.tinte==='#241A3D' && k>=4.5, id+' '+f[2]+': „'+m.text+'“ im Band mit '+k.toFixed(1)+' : 1 (Tinte '+m.tinte+', Band '+m.band+')');
      ok(m.fs>0 && m.fs<=m.bh*0.5+0.01, id+' '+f[2]+': Die Schrift passt in die Höhe des Bands');
    }
    await c.close();
  }
  ok(pf.length===0, 'Keine Fehler auf der Seite '+pf.join(' | '));
  await b.close();
  console.log(fehler ? '\n'+fehler+' FEHLER' : '\nAlles gut');
  process.exit(fehler?1:0);
})();
