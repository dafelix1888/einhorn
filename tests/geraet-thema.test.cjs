// Das Gerät in der Geschichte kommt aus dem Thema (UNICORN-267): Einhorn „Spiegel“, Piraten „Fernrohr“.
// tour.json „spiel.geraet“ (Wort) und „spiel.geraetDer“ (mit Artikel); ohne Angabe bleibt es der Spiegel.
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const R=path.join(__dirname,'..');
const B=(process.env.BASIS||'http://localhost:8765')+'/app/';
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };

const spiel=fs.readFileSync(path.join(R,'app/spiel.html'),'utf8');
const piraten=JSON.parse(fs.readFileSync(path.join(R,'app/themen/piraten/tour.json'),'utf8'));

// 1. Kein fester „Spiegel aufwecken“ mehr im Spiel, Piraten nennen das Fernrohr
ok(!/„Spiegel aufwecken“|'Spiegel aufwecken'/.test(spiel), 'spiel.html nennt „Spiegel aufwecken“ nicht fest');
ok(/SPIEL\.geraet/.test(spiel), 'spiel.html nimmt das Gerät aus tour.json „spiel.geraet“');
ok(piraten.spiel.geraet==='Fernrohr' && piraten.spiel.geraetDer==='Das Fernrohr', 'Piraten: Gerät „Fernrohr“');
ok(!/Spiegel/.test(JSON.stringify(piraten.spiel)+JSON.stringify(piraten.info||{})), 'Piraten: kein „Spiegel“ in Spiel-Texten und Hinweisen');

// 1b. Auch die Party-Seite nennt das Gerät des Themas (UNICORN-276, dritter Teil)
{
  const vm=require('vm'), box={localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, location:{href:'http://x/app/'}, console, TextEncoder, btoa, atob};
  vm.runInNewContext(fs.readFileSync(path.join(R,'app/party.js'),'utf8'), box);
  const G=box.Party.geraet, tour=id=>JSON.parse(fs.readFileSync(path.join(R,'app/themen/'+id+'/tour.json'),'utf8'));
  ok(G(tour('einhorn'))==='Zauberspiegel' && G(tour('einhorn'),'den')==='den Zauberspiegel', 'Party, Einhorn: „Zauberspiegel“, „den Zauberspiegel“');
  ok(G(piraten)==='Fernrohr' && G(piraten,'den')==='das Fernrohr', 'Party, Piraten: „Fernrohr“, „das Fernrohr“');
  ok(G(tour('dino'),'den')==='die Lupe' && G(tour('ritter'),'den')==='das Zauberbuch', 'Party, Dino und Drache: „die Lupe“, „das Zauberbuch“');
  const tag=new Date(Date.now()+10*86400000).toISOString().slice(0,10);
  const start=id=>{ const p={format:1,thema:id,kind:{name:'emma',alter:5},datum:tag,start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}}; return JSON.stringify(box.Party.aufgaben(p, tour(id), null)); };
  ok(/Fernrohr aufwecken/.test(start('piraten')) && !/Zauberspiegel/.test(start('piraten')), 'Party, Piraten: Zeitplan weckt das Fernrohr, kein „Zauberspiegel“');
  ok(/den Zauberspiegel aufwecken/.test(start('einhorn')), 'Party, Einhorn: Zeitplan wie bisher');
  ok(G(piraten,'der')==='das Fernrohr' && G(piraten,'Der')==='Das Fernrohr' && G(piraten,'kurz')==='Fernrohr' && G(tour('einhorn'),'der')==='der Spiegel' && G(tour('einhorn'),'Der')==='Der Spiegel' && G(tour('einhorn'),'kurz')==='Spiegel', 'Party: „der Spiegel“ und „das Fernrohr“ in allen Formen');
  for(const id of ['piraten','dino','ritter']) ok(!/Spiegel/.test(start(id)), 'Party, '+id+': Schritte ohne „Spiegel“');
  ok(/Spiegel starten/.test(start('einhorn')), 'Party, Einhorn: Schritte nennen weiter den Spiegel');
  // „zum“ oder „zur“ passend zu geraetDer, für jedes Thema im Ordner (UNICORN-338)
  for(const id of fs.readdirSync(path.join(R,'app/themen')).filter(d=>fs.existsSync(path.join(R,'app/themen',d,'tour.json')))){
    const t=tour(id), sp=t.spiel||{}, soll=(/^Die /.test(sp.geraetDer||'') ? 'zur ' : 'zum ');
    ok(box.Party.zumGeraet(t)===soll+(sp.geraet||'Zauberspiegel'), id+': „Das Tablet wird '+box.Party.zumGeraet(t)+'“');
  }
  ok(box.Party.zumGeraet(tour('dino'),'sprechenden')==='zur sprechenden Lupe', 'Dino: „zur sprechenden Lupe“');
  // Nur die Piraten zeigen Strand, Palme und Schiff bei „Draußen“ (UNICORN-338)
  const drau=id=>fs.readFileSync(path.join(R,'app/themen',id,'spielart/draussen.svg'),'utf8').trim();
  for(const id of fs.readdirSync(path.join(R,'app/themen')).filter(d=>d!=='piraten' && fs.existsSync(path.join(R,'app/themen',d,'spielart/draussen.svg')))) ok(drau(id)!==drau('piraten'), id+': eigenes Bild für „Draußen“, nicht das der Piraten');
  const seite=fs.readFileSync(path.join(R,'app/party.html'),'utf8');
  ok(!/wird zum Zauberspiegel|weckt ihr den Zauberspiegel|der Spiegel/.test(seite) && /Party\.zumGeraet\(tour\)/.test(seite), 'party.html nennt den Zauberspiegel nicht mehr fest');
}

// 2. Im Browser
(async()=>{
  const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();
  const fe=[]; p.on('pageerror',e=>fe.push(e.message));
  const lesen=async thema=>{
    await p.goto(B+'spiel.html?thema='+thema); await p.waitForFunction(()=>window.__BILDER, null, {timeout:8000});
    await p.waitForTimeout(300);
    return p.evaluate(()=>({
      knopf:document.getElementById('btn-main').textContent.trim(), text:document.body.innerText,
      kamera:document.querySelector('label[for=kamera-an]').textContent
    }));
  };
  const e=await lesen('einhorn');
  ok(e.knopf==='Spiegel aufwecken', 'Einhorn: Knopf „Spiegel aufwecken“ ('+e.knopf+')');
  ok(e.text.includes('Der Spiegel schläft'), 'Einhorn: „Der Spiegel schläft“');
  ok(e.kamera.includes('der Spiegel zeigt nur'), 'Einhorn: Kamera-Zauber wie vorher');
  const pi=await lesen('piraten');
  ok(pi.knopf==='Fernrohr aufwecken', 'Piraten: Knopf „Fernrohr aufwecken“ ('+pi.knopf+')');
  ok(pi.text.includes('Das Fernrohr schläft'), 'Piraten: „Das Fernrohr schläft“');
  ok(pi.kamera.includes('das Fernrohr zeigt nur'), 'Piraten: Kamera-Zauber nennt das Fernrohr');
  ok(!/Spiegel/.test(pi.text), 'Piraten: sichtbarer Text ohne „Spiegel“');
  // 3. Startklar und Planer nennen das Gerät des Themas (UNICORN-289)
  const bereitSrc=fs.readFileSync(path.join(R,'app/bereit.html'),'utf8'), planerSrc=fs.readFileSync(path.join(R,'app/planer.html'),'utf8');
  ok(!/Spiegel/.test(bereitSrc.replace('>Zauberspiegel starten<','><')), 'bereit.html nennt den Spiegel nicht mehr fest (nur der Knopf vor dem Laden)');
  ok(!/Spiegel/.test(planerSrc.replace(/<span data-geraet="[a-z]+">[^<]*<\/span>/g,'')), 'planer.html nennt den Spiegel nur noch in den Stellen, die das Thema füllt');
  const tag2=new Date(Date.now()+86400000).toISOString().slice(0,10);
  const seite=async (thema, datei)=>{
    const c=await b.newContext({viewport:{width:390,height:844}});
    await c.addInitScript(x=>{ localStorage.setItem('sj.party.'+x.thema, JSON.stringify(x.p)); }, {thema, p:{format:1,thema,kind:{name:'emma',alter:5},datum:tag2,start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{}}});
    const q=await c.newPage(); q.on('pageerror',e=>fe.push(datei+' '+thema+': '+e.message));
    await q.goto(B+datei+'?thema='+thema); await q.waitForTimeout(900);
    const r=await q.evaluate(()=>({text:document.body.innerText, los:(document.getElementById('los')||{}).textContent||'', ger:Array.prototype.map.call(document.querySelectorAll('[data-geraet]'), e=>e.textContent)}));
    await c.close(); return r;
  };
  // „Eure Party“ → „So spielt ihr“, draußen und drinnen (UNICORN-338)
  for(const [id,soll] of [['einhorn','zum Zauberspiegel'],['piraten','zum Fernrohr'],['dino','zur Lupe'],['ritter','zum Zauberbuch'],['detektiv','zur Lupe']]) for(const ort of ['draussen','drinnen']){
    const c=await b.newContext({viewport:{width:390,height:844}});
    await c.addInitScript(x=>{ window.KONTO_TEST={url:'',key:''}; localStorage.setItem('sj.party.'+x.thema, JSON.stringify(x.p)); }, {thema:id, p:{format:1,thema:id,kind:{name:'emma',alter:5},datum:tag2,start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort,planB:true,ausdrucke:true,erledigt:{},einkauf:{}}});
    const q=await c.newPage(); q.on('pageerror',e=>fe.push('party '+id+': '+e.message));
    await q.goto(B+'party.html?thema='+id); await q.locator('[data-oeffne="spiel"]').first().click(); await q.waitForSelector('#so-spielt-ihr');
    ok((await q.textContent('#so-spielt-ihr')).includes('Das Tablet wird '+soll), id+', '+ort+': „Das Tablet wird '+soll+'“');
    if(process.env.BILDER && ort==='draussen') await q.screenshot({path:process.env.BILDER+'/'+id+'.png', fullPage:true});
    await c.close();
  }
  const WORT={piraten:['Fernrohr','im Fernrohr','das Fernrohr'], dino:['Lupe','in der Lupe','die Lupe'], ritter:['Zauberbuch','im Zauberbuch','das Zauberbuch']};
  for(const id of Object.keys(WORT)){
    const s1=await seite(id,'bereit.html'), s2=await seite(id,'planer.html');
    ok(s1.los===WORT[id][0]+' starten' && !/Spiegel/.test(s1.text), 'Startklar, '+id+': Knopf „'+WORT[id][0]+' starten“, kein „Spiegel“ ('+s1.los+')');
    ok(s2.ger.length===2 && s2.ger[0]===WORT[id][1] && s2.ger[1]===WORT[id][2], 'Planer, '+id+': „'+WORT[id][1]+'“ und „'+WORT[id][2]+'“ ('+s2.ger.join(' | ')+')');
  }
  const e1=await seite('einhorn','bereit.html'), e2=await seite('einhorn','planer.html');
  ok(e1.los==='Zauberspiegel starten', 'Startklar, Einhorn: Knopf „Zauberspiegel starten“ wie vorher');
  ok(e2.ger.join('|')==='im Spiegel|der Spiegel', 'Planer, Einhorn: „im Spiegel“ und „der Spiegel“ wie vorher');
  // 4. Heimweg in den Worten des Themas (UNICORN-267): Einhorn hüpft und zählt Sprünge, Piraten schaukeln und zählen Wellen
  ok(/SPIEL\.heim/.test(spiel) && !/GER_DER\.toLowerCase\(\)/.test(spiel), 'spiel.html nimmt die Heimweg-Wörter aus tour.json „spiel.heim“ und schreibt das Gerät nicht klein');
  const heim=async (thema, mitTuer)=>{
    const tour=JSON.parse(fs.readFileSync(path.join(R,'app/themen/'+thema+'/tour.json'),'utf8'));
    const c=await b.newContext({viewport:{width:390,height:844}, permissions:['geolocation'], geolocation:{latitude:53.5, longitude:9.9, accuracy:8}});
    await c.addInitScript(x=>{ window.KONTO_TEST={url:'',key:''}; localStorage.setItem('sj.einfuehrung','fertig');
      localStorage.setItem(x.speicher+'.v1', JSON.stringify({points:[0,1,2,3,4,5,6].map(i=>({lat:53.5+i*0.0004,lng:9.9})), radius:15, showTest:true, autoSag:false, variante:'a', step:0, idx:6, phase:'heim', heim:x.mitTuer ? {lat:53.503, lng:9.9} : null})); }, {speicher:tour.speicher, mitTuer});
    await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
    const q=await c.newPage(); q.on('pageerror',e=>fe.push('Heimweg '+thema+': '+e.message));
    await q.goto(B+'spiel.html?thema='+thema); await q.waitForSelector('#scene-say', {state:'attached'});
    if(mitTuer) await q.waitForFunction(()=>/ m\b/.test(document.getElementById('mirror-read').textContent), null, {timeout:8000}).catch(()=>{});
    await q.waitForTimeout(600);
    await q.evaluate(()=>{ const m=[].find.call(document.querySelectorAll('button'), e=>e.textContent.trim()==='Mehr' && e.getClientRects().length); if(m) m.click(); }); await q.waitForTimeout(300);
    const kopf=await q.evaluate(()=>{ const R=e=>{ if(!e.getClientRects().length) return null; const r=document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
      const n=R(document.getElementById('station-nr')), h=R(document.querySelector('.top h1')), m=document.getElementById('btn-erw').getBoundingClientRect();
      return {mehr:document.body.classList.contains('mehr'), frei:!!n && n.right<=m.left && (!h || h.left>=n.right || h.right<=n.left), zeilen:n ? Math.floor(n.height/parseFloat(getComputedStyle(document.getElementById('station-nr')).fontSize)) : 0}; });
    const r=await q.evaluate(()=>({text:document.body.innerText, zahl:document.getElementById('mirror-read').textContent, titel:document.getElementById('scene-title').textContent, st:__zs.state().phase,
      skala:(()=>{ const k=document.getElementById('skala'), f=document.getElementById('skala-fuell'); return {da:!k.hidden && k.getBoundingClientRect().height>100, form:k.querySelector('svg').getAttribute('data-form')||'horn', horn:!!k.querySelector('#hornform'), regen:!!k.querySelector('#regen'), taler:k.querySelectorAll('clipPath circle').length, fuell:!!f && f.getAttribute('fill'), hoehe:f ? +f.getAttribute('height') : -1, name:k.getAttribute('aria-label')}; })()}));
    r.kopf=kopf; await c.close(); return r;
  };
  const hp=await heim('piraten', true), hp0=await heim('piraten', false), he=await heim('einhorn', true);
  ok(hp.st==='heim' && hp.titel==='Segelt nach Hause!', 'Piraten, Heimweg: Titel „Segelt nach Hause!“');
  ok(/Wellen, noch \d+ m/.test(hp.zahl), 'Piraten, Heimweg: zählt Wellen ('+hp.zahl+')');
  ok(/Alle schaukeln nach Hause, das Fernrohr zählt die Wellen bis zur Haustür\. Dort öffnet es sich von selbst/.test(hp.text), 'Piraten, Heimweg: Hinweis für Erwachsene mit „das Fernrohr“ und „es“');
  ok(/Alle schaukeln nach Hause\. Das Fernrohr kennt die Haustür nicht/.test(hp0.text), 'Piraten, Heimweg ohne Haustür: Hinweis mit „schaukeln“');
  ok(!/hüpf|Hüpf|Sprünge|fernrohr /.test(hp.text+hp0.text+hp.zahl), 'Piraten, Heimweg: kein „hüpfen“, keine „Sprünge“, kein klein geschriebenes „fernrohr“');
  ok(he.titel==='Hüpft nach Hause!' && /Sprünge, noch \d+ m/.test(he.zahl), 'Einhorn, Heimweg: „Hüpft nach Hause!“ und Sprünge wie vorher ('+he.zahl+')');
  for(const [name, x] of [['Piraten', hp], ['Piraten ohne Haustür', hp0], ['Einhorn', he]]) ok(x.kopf.mehr && x.kopf.frei && x.kopf.zeilen<=1, name+', Heimweg mit „Mehr“ am Handy: „Heimweg“ steht frei in einer Zeile, der Name liegt nicht darüber');
  ok(/Alle hüpfen nach Hause, der Spiegel zählt die Sprünge bis zur Haustür\. Dort öffnet er sich von selbst/.test(he.text), 'Einhorn, Heimweg: Hinweis nennt „der Spiegel“ groß geschrieben');
  // 5. Skala neben dem Gerät in der Form des Themas (UNICORN-305): Piraten Goldtaler, Einhorn weiter das Horn mit Regenbogen
  ok(/SKALA_FORMEN\[SPIEL\.skalaForm\]/.test(spiel), 'spiel.html nimmt die Form der Skala aus tour.json „spiel.skalaForm“');
  ok(hp.skala.da && hp.skala.form==='taler' && hp.skala.taler===6 && !hp.skala.horn && !hp.skala.regen, 'Piraten: Skala aus sechs Goldtalern, kein Horn, kein Regenbogen ('+JSON.stringify(hp.skala)+')');
  ok(hp.skala.fuell==='url(#skalafarbe)' && hp.skala.hoehe>=0 && hp.skala.hoehe<=244 && /^Piratenskala/.test(hp.skala.name), 'Piraten: Skala füllt sich in Gold und heißt „Piratenskala“');
  ok(he.skala.da && he.skala.form==='horn' && he.skala.horn && he.skala.regen && he.skala.fuell==='url(#regen)', 'Einhorn: Skala bleibt das Horn mit Regenbogen');
  ok(!fe.length, 'keine Skriptfehler'+(fe.length?': '+fe.join(' | '):''));
  await b.close();
  console.log(fehler ? fehler+' Fehler' : 'Alles grün'); process.exit(fehler?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
