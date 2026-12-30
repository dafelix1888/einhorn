// Konto und geschützte Links gegen ein nachgebautes Supabase (im Speicher, mit Eigentümer-Prüfung wie RLS)
const { chromium } = require('playwright');
const S='https://test.supabase.co', B=''+(process.env.BASIS||'http://localhost:8765')+'/app/';
const db={parties:{}, links:{}, aufbau:{}, namen:{}, wichtel:{}}, mails=[];
require('../app/namen-kern.js'); const NK=globalThis.NamenKern, NV=JSON.parse(require('fs').readFileSync(require('path').join(__dirname,'..','app/themen/einhorn/tour.json'),'utf8')).namenSaetze;
let stimmeAus=true;   // erst ohne Schlüssel (UNICORN-8)
function nutzer(req){ const a=req.headers()['authorization']||''; return a.startsWith('Bearer AT-') ? 'U-'+a.slice(10) : null; }
async function mock(route){
  const req=route.request(), u=new URL(req.url()), m=req.method(), body=req.postData()?JSON.parse(req.postData()):null, me=nutzer(req);
  const j=(s,o)=>route.fulfill({status:s, contentType:'application/json', body:o===undefined?'':JSON.stringify(o)});
  if(req.headers()['apikey']!=='anon') return j(401,{message:'no apikey'});
  if(u.pathname==='/auth/v1/otp'){ mails.push(body.email); return j(200,{}); }
  if(u.pathname==='/auth/v1/verify'){ if(body.token!=='123456') return j(403,{msg:'Token has expired or is invalid'}); return j(200,{access_token:'AT-'+body.email, refresh_token:'RT-'+body.email, expires_in:3600, user:{id:'U-'+body.email, email:body.email}}); }
  if(u.pathname==='/auth/v1/logout') return j(204);
  if(u.pathname==='/rest/v1/rpc/link_lesen'){ const l=db.links[body.t]; return j(200, l?{rolle:l.rolle, daten:l.daten}:null); }
  if(u.pathname==='/rest/v1/rpc/aufbau_setzen'){ const l=db.links[body.t]; if(!l||l.rolle!=='vorausgeher') return j(200,null); const st={}; for(const k in body.stationen) if(/^\d{1,2}$/.test(k)&&body.stationen[k]===true) st[k]=true; db.aufbau[l.party_id]={stationen:st, aktualisiert:new Date().toISOString()}; return j(200,{stationen:st}); }
  if(u.pathname==='/rest/v1/rpc/aufbau_lesen'){ const l=db.links[body.t]; if(!l||l.rolle==='gast') return j(200,null); const a=db.aufbau[l.party_id]||{stationen:{},aktualisiert:null}; return j(200,a); }
  if(u.pathname==='/functions/v1/namen'){   // wie die Edge Function (UNICORN-49/51): erstes Einsprechen frei, danach 3-mal
    const mk=(sz,name,aus)=>{ const mp3=require('fs').readFileSync(require('path').join(__dirname,'..','app/themen/einhorn/hoerprobe.mp3')).toString('base64'); const r={}; for(const k in sz) r[k]={text:sz[k].zeigen,name,aussprache:aus,variante:sz[k].variante,b64:mp3}; return r; };
    if(body.aktion==='holen'){ const l=db.links[body.t]; if(!l||l.rolle!=='spiel') return j(404,{fehler:'Link geht nicht'}); const n=db.namen[l.party_id]; if(!n) return j(200,{hash:null}); if(body.hash===n.hash) return j(200,{hash:n.hash,gleich:true}); return j(200,{hash:n.hash,saetze:n.saetze}); }
    const p=db.parties[body.party_id]; if(!me||!p||p.owner!==me) return j(401,{fehler:'Nicht angemeldet oder fremde Party'});
    const n=db.namen[body.party_id]||{erzeugungen:0}, wahl=n.saetze?Object.fromEntries(Object.entries(n.saetze).map(([k,v])=>[k,v.variante])):{};
    const st=x=>({max:3,uebrig:NK.uebrig(n.erzeugungen),erstes:n.erzeugungen===0,...x});
    if(body.aktion==='stand') return j(200,st({hash:n.hash||null,texte:n.saetze?Object.fromEntries(Object.entries(n.saetze).map(([k,v])=>[k,v.text])):null,name:n.saetze?n.saetze.gruss.name:'',aussprache:n.saetze?n.saetze.gruss.aussprache:'',alter:n.alter||null,wahl}));
    const f=NK.pruefeName(body.name); if(f) return j(400,{fehler:f});
    const art=n.saetze&&['betonung','worte'].includes(body.art)?body.art:'neu';
    const sz=NK.bilden(NV,{name:body.name,aussprache:body.aussprache,alter:body.alter,wahl:art==='worte'?NK.naechsteWahl(NV,wahl):wahl});
    if(art==='neu' && n.saetze && n.saetze.gruss.name===body.name && n.saetze.gruss.aussprache===(body.aussprache||'') && n.alter===(body.alter||null)) return j(200,st({hash:n.hash,saetze:n.saetze,gleich:true}));   // gleicher Text kostet nichts
    if(n.erzeugungen>0 && NK.uebrig(n.erzeugungen)<=0) return j(402,st({fehler:'Alle 3 Mal neu erzeugen sind verbraucht.'}));
    if(stimmeAus) return j(503,{fehler:'Die Stimme ist noch nicht eingerichtet.'});   // wie live ohne Secret ELEVENLABS
    db.namen[body.party_id]={erzeugungen:n.erzeugungen+1,hash:'h'+(n.erzeugungen+1),alter:body.alter||null,saetze:mk(sz,body.name,body.aussprache||''),arten:(n.arten||[]).concat(art)};
    const z=db.namen[body.party_id]; return j(200,{max:3,uebrig:NK.uebrig(z.erzeugungen),hash:z.hash,saetze:z.saetze});
  }
  if(!me) return j(401,{message:'permission denied'});
  if(u.pathname==='/rest/v1/parties'){
    if(m==='POST'){ const alt=db.parties[body.id]; if(alt && alt.owner!==me) return j(403,{message:'rls'}); db.parties[body.id]={...body, owner:me, aktualisiert:Date.now()}; return j(201); }
    if(m==='GET') return j(200, Object.values(db.parties).filter(p=>p.owner===me));
    if(m==='DELETE'){ const id=u.searchParams.get('id').slice(3); if(db.parties[id]&&db.parties[id].owner===me){ delete db.parties[id]; for(const k in db.links) if(db.links[k].party_id===id) delete db.links[k]; } return j(204); }
  }
  if(u.pathname==='/rest/v1/wichtel'){   // UNICORN-211: Schalter „Bommi erinnert euch“ aus „Einstellungen“
    if(m==='PATCH'){ const o=(u.searchParams.get('owner')||'').slice(3); if(o!==me) return j(403,{message:'rls'}); if(db.wichtel[me]) Object.assign(db.wichtel[me], body); return j(204); }
    if(m==='POST'){ db.wichtel[me]={...(db.wichtel[me]||{}), ...body, owner:me}; return j(201); }
    if(m==='GET') return j(200, db.wichtel[me]?[db.wichtel[me]]:[]);
  }
  if(u.pathname==='/rest/v1/links'){
    if(m==='POST'){ for(const l of body){ const p=db.parties[l.party_id]; if(!p||p.owner!==me) return j(403,{message:'rls'}); const alt=db.links[l.token]; if(alt&&alt.owner!==me) return j(403,{}); db.links[l.token]={...l, owner:me}; } return j(201); }
    if(m==='DELETE'){ const t=u.searchParams.get('token').slice(3); if(db.links[t]&&db.links[t].owner===me) delete db.links[t]; return j(204); }
  }
  return j(404,{message:'?'});
}
let fehler=0; function pruefe(ok, t){ console.log((ok?'ok   ':'FEHLER ')+t); if(!ok) fehler++; }

(async()=>{
  const b=await chromium.launch(), errs=[];
  async function geraet(mitServer=true){
    const c=await b.newContext({viewport:{width:393,height:852}});
    await c.route('https://efdjomgubucdnvgtuqmp.supabase.co/**', r=>r.abort());   // kein echtes Marketer-Tracking aus Tests
    if(mitServer){ await c.addInitScript(()=>{ window.KONTO_TEST={url:'https://test.supabase.co', key:'anon'}; }); await c.route(S+'/**', mock); }
    else await c.addInitScript(()=>{ window.KONTO_TEST={url:'', key:''}; });
    const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); return p;
  }
  const d=new Date(Date.now()+12*864e5).toISOString().slice(0,10);
  const party={format:1,thema:'einhorn',kind:{name:'Emma',alter:5},datum:d,start:'15:00',kinder:8,helfer:2,vorausgeher:true,ort:'draussen',planB:true,ausdrucke:true,erledigt:{},einkauf:{},telefon:'01701234567',gaesteHinweis:'Matschhose'};
  const plan={format:1,thema:'einhorn',variante:'a',kinder:8,adresse:'Teststraße 1',strecke:1200,stand:'x',stationen:[{lat:53.5,lng:9.9,name:'Haustür'},{lat:53.501,lng:9.901,name:'Ecke'}]};

  // Auf das Ergebnis warten, nicht auf eine Zeit (KM-50): bis = auf dem nachgestellten Server, zeigt = Text auf der Seite. Kommt es nicht, meldet die Prüfung danach den Fehler
  const bis=async f=>{ for(let i=0;i<100 && !f();i++) await new Promise(o=>setTimeout(o,50)); }, zeigt=(p, sel, re)=>p.waitForFunction(([s, r])=>new RegExp(r).test((document.querySelector(s)||{}).innerText||''), [sel, re.source], {timeout:6000}).catch(()=>{});
  const gastHinweis=()=>((Object.values(db.links).find(l=>l.rolle==='gast')||{}).daten||{}).h;
  // Gerät A: Eltern
  const a=await geraet();
  await a.goto(B); await a.evaluate(([p,pl])=>{ localStorage.clear(); localStorage.setItem('sj.party.einhorn',JSON.stringify(p)); localStorage.setItem('sj.plan.einhorn',JSON.stringify(pl)); }, [party, plan]);
  await a.goto(B+'party.html?thema=einhorn'); await a.waitForTimeout(800);
  pruefe(await a.locator('#konto-karte').innerText().then(t=>/Noch nicht gespeichert/.test(t)), 'Karte: noch nicht gespeichert');
  pruefe(await a.evaluate(()=>Party.einladungsLink(Party.lesen('einhorn'), Party.plan('einhorn'))===null), 'ohne Speichern kein Einladungslink');
  await a.click('[data-oeffne="einladen"]');   // Einladungslink steckt im Schritt „Gäste einladen“
  await a.locator('#gast-link').click();
  pruefe(await a.locator('dialog.konto-dlg').isVisible(), 'Teilen öffnet Anmeldung');
  await a.fill('#kd-mail','eltern@test.de'); await a.click('#kd-los'); await a.waitForSelector('#kd-code');
  pruefe(mails[0]==='eltern@test.de', 'Code angefordert');
  await a.fill('#kd-code','000000'); await a.waitForFunction(()=>/stimmt nicht/.test((document.getElementById('kd-f')||{}).textContent||''), null, {timeout:8000}).catch(()=>{});
  pruefe(/stimmt nicht/.test(await a.locator('#kd-f').innerText()), 'falscher Code wird abgelehnt');
  await a.fill('#kd-code','123456'); await a.waitForSelector('#kd-teilen', {timeout:8000}).catch(()=>{});
  pruefe(await a.locator('#kd-teilen').isVisible(), 'nach Anmeldung: gespeichert, „Link jetzt teilen“ (UNICORN-36)');
  await a.click('#kd-zu'); await a.waitForTimeout(300);
  pruefe(!(await a.locator('dialog.konto-dlg').isVisible()), 'Fenster zu nach „Später“');
  await a.click('#zum-ueberblick');
  pruefe(/Geschützt gespeichert/.test(await a.locator('#konto-karte').innerText()), 'Karte: geschützt gespeichert');
  await a.screenshot({path:'konto-karte.png'});
  pruefe(Object.keys(db.parties).length===1 && Object.keys(db.links).length===3, 'Server: 1 Party, 3 Links');
  const gast=Object.values(db.links).find(l=>l.rolle==='gast');
  pruefe(!JSON.stringify(gast.daten).includes('53.5') && !gast.daten.stationen, 'Gast-Daten ohne Route');
  const links=await a.evaluate(()=>{ const p=Party.lesen('einhorn'), pl=Party.plan('einhorn'); return {e:Party.einladungsLink(p,pl), v:Party.vorausgeherLink(p,pl), s:Party.spielLink(p,pl)}; });
  pruefe(/einladung\.html\?k=[\w-]{24}$/.test(links.e) && /&k=/.test(links.v) && /&k=/.test(links.s) && !/plan=|e=/.test(links.e+links.v+links.s), 'Links nur mit Schlüssel');

  // Funkel kennt das Kind (UNICORN-33): im Überblick sichtbar, Karte oben im Schritt „Tablet startklar machen“
  pruefe(/Funkel sagt „Emma“/.test(await a.locator('.namen-pille').innerText()) && /Hörprobe/.test(await a.locator('.namen-pille').innerText()), 'Überblick: Hinweis „Funkel sagt „Emma“ · Hörprobe“');
  await a.click('.namen-pille');
  await a.evaluate(()=>{ HTMLMediaElement.prototype.play=function(){ return Promise.resolve(); }; });   // Ton im Test nicht abspielen: verhält sich lokal und in der CI gleich
  await a.waitForSelector('#namen-name', {timeout:5000}); await a.waitForTimeout(200);
  pruefe(/#namen$/.test(a.url()) && /Funkel kennt Emma/.test(await a.locator('.namen-ansicht h1').innerText()), 'Tipp öffnet die eigene Ansicht „Funkel kennt Emma“ (#namen, UNICORN-56)');
  pruefe(await a.locator('.nm-buehne .nm-funkel').count()===1 && /Emma/.test(await a.locator('#nm-untertitel').innerText()), 'Funkel erscheint, sein Satz mit Emma ist eingeblendet');
  pruefe(await a.locator('.nm-strahl .nm-p').count()>=8 && await a.locator('.nm-strahl .nm-p.nm-name').count()===3 && /Emma!/.test(await a.locator('.nm-strahl').innerText()), 'Zeitstrahl: ganze Tour, drei Namens-Stellen markiert');
  pruefe(await a.locator('.nm-moment').count()===3 && /Hallo, ihr Einhorn-Helfer/.test(await a.locator('.nm-moment').first().innerText()) && /gemopst/.test(await a.locator('.nm-moment').first().innerText()), 'Ganzer gesprochener Text: davor, Namens-Satz, danach');
  pruefe(await a.locator('.nm-satz mark').first().innerText()==='Emma', 'Name im Satz hervorgehoben');
  pruefe(await a.inputValue('#namen-name')==='Emma', 'Namens-Karte mit Vorname');
  pruefe(/Geburtstag von Emma/.test(await a.locator('#namen-karte').innerText()) && /etwa 10 Sekunden/.test(await a.locator('#namen-karte').innerText()), 'Sätze stehen sofort da (Vorschau), erstes Einsprechen frei (UNICORN-51)');
  await a.click('[data-namen-los="neu"]'); await a.waitForSelector('#namen-fehler:not([hidden])', {timeout:5000});
  pruefe(/gerade nicht erreichbar/.test(await a.locator('#namen-karte').innerText()) && Object.keys(db.namen).length===0, 'Ohne Schlüssel: verständliche Meldung, nichts verbraucht');
  stimmeAus=false;
  await a.click('[data-namen-los="neu"]'); await a.waitForSelector('[data-namen-alle]', {timeout:5000});
  const kt=await a.locator('#namen-karte').innerText();
  pruefe(/Geburtstag von Emma/.test(kt) && /5 Jahre, wie toll!/.test(kt) && /Noch 3 von 3/.test(kt), 'Sätze erzeugt, mit Alters-Satz, erstes zählt nicht: noch 3');
  pruefe(await a.locator('[data-namen-alle]').count()===1 && await a.locator('[data-namen-ganz]').count()===3, 'Danach: „Alle drei Stellen anhören“ und je Stelle „Mit Geschichte“');
  {
    await a.waitForSelector('.nm-moment.spricht', {timeout:4000}).catch(function(){});   // auf langsamen Rechnern (GitHub) startet die Wiedergabe etwas später
    pruefe(await a.locator('.nm-moment.spricht').count()===1 && /■ Stopp/.test(await a.locator('#nm-haupt').innerText()), 'Nach dem Einsprechen spricht Funkel gleich los');
    await a.click('[data-namen-alle]'); await a.waitForTimeout(100);
    pruefe(await a.locator('.nm-moment.spricht').count()===0, 'Tipp auf „Stopp“ hält an');
  }
  await a.click('[data-namen-alle]'); await a.waitForTimeout(150);
  pruefe(await a.locator('.nm-moment.spricht').count()===1 && await a.locator('.nm-p.nm-name.spricht').count()===1, 'Beim Anhören ist die Stelle im Zeitstrahl und im Text markiert');
  await a.click('[data-namen-alle]'); await a.waitForTimeout(100);
  pruefe(await a.locator('.nm-moment.spricht').count()===0, 'Zweiter Tipp hält an');
  pruefe(!(await a.evaluate(()=>Party.aufgaben(Party.lesen('einhorn'), null, null).filter(x=>x.id==='geraet')[0].fertig)), 'Extra-Teil hakt den Schritt nicht allein ab');
  pruefe(await a.locator('[data-namen-los="betonung"]').count()===1 && await a.locator('[data-namen-los="worte"]').count()===1, 'Danach: „Andere Betonung“ und „Andere Worte“');
  await a.click('[data-namen-los="worte"]'); await a.waitForFunction(()=>/Noch 2 von 3/.test(document.getElementById('namen-karte').innerText), null, {timeout:5000}).catch(()=>{});
  pruefe(/Noch 2 von 3/.test(await a.locator('#namen-karte').innerText()) && !/Wir feiern den Geburtstag von Emma/.test(await a.locator('#namen-karte').innerText()), 'Andere Worte: neue Variante, zählt einmal');
  await a.fill('#namen-name','Ida'); await a.waitForTimeout(100);
  pruefe(/Ida/.test(await a.locator('#namen-texte').innerText()) && await a.locator('[data-namen-los="neu"]').count()===1 && await a.locator('[data-namen-ganz]').count()===0, 'Name tippen: Sätze sofort mit „Ida“, Knopf „Neu einsprechen“');
  await a.fill('#namen-name','Arsch'); await a.click('[data-namen-los="neu"]'); await a.waitForTimeout(200);
  pruefe(/nicht sagen/.test(await a.locator('#namen-fehler').innerText()) && db.namen[Object.keys(db.namen)[0]].erzeugungen===2, 'Gesperrter Name: Meldung im Gerät, nichts verbraucht');
  await a.fill('#namen-name','Emma'); await a.waitForTimeout(100);
  await a.waitForTimeout(300); await a.locator('#namen').screenshot({path:'namen-karte.png'});
  await a.click('#zum-ueberblick'); await a.waitForSelector('.namen-pille.da', {timeout:3000}).catch(()=>{});
  await a.click('[data-oeffne="geraet"]'); await a.waitForSelector('.kachel[data-oeffne="namen"]', {timeout:3000});
  pruefe(/Eingesprochen/.test(await a.locator('.kachel[data-oeffne="namen"]').innerText()) && await a.locator('.teile').count()===0, 'Tablet-Schritt: Kachel „Funkel kennt Emma“ sagt „Eingesprochen“ und führt zur Ansicht, nichts doppelt (UNICORN-447)');
  await a.click('#zum-ueberblick'); await a.waitForSelector('.namen-pille', {timeout:3000});
  pruefe(/Funkel kennt Emma/.test(await a.locator('.namen-pille').innerText()) && /anhören/.test(await a.locator('.namen-pille').innerText()), 'Überblick danach: „Funkel kennt Emma · Anhören“');
  // Änderung wird nachgespeichert
  await a.click('[data-oeffne="einladen"]');
  await a.fill('#gh','Regenhose und Mütze'); await a.locator('#gh').blur(); await bis(()=>gastHinweis()==='Regenhose und Mütze');
  pruefe(Object.values(db.links).find(l=>l.rolle==='gast').daten.h==='Regenhose und Mütze', 'Änderung landet auf dem Server');

  // Gast: fremdes Gerät ohne Konto
  const g=await geraet(); await g.goto(links.e); await zeigt(g, '#seite', /Regenhose/);
  const gt=await g.locator('#seite').innerText();
  pruefe(/Emma wird 5/.test(gt) && /Regenhose und Mütze/.test(gt), 'Gast sieht Einladung mit Hinweis');
  await g.screenshot({path:'konto-gast.png'});
  pruefe(await g.evaluate(()=>!localStorage.getItem('sj.plan.einhorn') && !localStorage.getItem('sj.party.einhorn')), 'Gast-Gerät bekommt keine Route');
  const kaputt=await geraet(); await kaputt.goto(B+'einladung.html?k=AAAAAAAAAAAAAAAAAAAAAAAA'); await zeigt(kaputt, '#seite', /nicht gefunden/);
  pruefe(/nicht gefunden/.test(await kaputt.locator('#seite').innerText()), 'erfundener Schlüssel: nichts');

  // Vorausgeher
  const v=await geraet(); await v.goto(links.v); await v.waitForURL(u=>!/k=/.test(u.toString()), {timeout:8000}); await zeigt(v, '#live-hinweis', /live/);
  pruefe(await v.evaluate(()=>{ const pl=JSON.parse(localStorage.getItem('sj.plan.einhorn')); return pl.stationen.length===2 && !JSON.parse(localStorage.getItem('sj.party.einhorn')).server; }), 'Vorausgeher hat Route, keine Schlüssel');
  pruefe(await v.evaluate(()=>JSON.parse(localStorage.getItem('sj.link.einhorn')).rolle==='vorausgeher'), 'Vorausgeher-Link gemerkt');
  pruefe(/live/.test(await v.locator('#live-hinweis').innerText()), 'Vorausgeher: Hinweis live');
  // UNICORN-36: Der Schlüssel entscheidet über die Seite. Vorausgeher-Schlüssel an der Spiel-Adresse landet auf der Vorausgeher-Seite, Tablet-Schlüssel an der Vorausgeher-Adresse im Spiel.
  const kV=new URL(links.v).searchParams.get('k'), kS=new URL(links.s).searchParams.get('k');
  pruefe(/vorausgeher\.html/.test(links.v) && /spiel\.html/.test(links.s) && kV!==kS, 'Vorausgeher-Link zeigt auf die Vorausgeher-Seite, Tablet-Link aufs Spiel');
  const v2=await geraet(); await v2.goto(B+'spiel.html?thema=einhorn&k='+kV); await v2.waitForURL(u=>/vorausgeher\.html/.test(u.toString()) && !/k=/.test(u.toString()), {timeout:8000}); await v2.waitForSelector('[data-weiter]').catch(()=>{});
  pruefe(await v2.locator('#live-hinweis').count()===1 && await v2.locator('[data-weiter]').count()>0, 'Vorausgeher-Schlüssel an der Spiel-Adresse: Aufbau-Liste statt Tour-Start');
  const s2=await geraet(); await s2.goto(B+'vorausgeher.html?thema=einhorn&k='+kS); await s2.waitForURL(u=>/spiel\.html/.test(u.toString()) && !/k=/.test(u.toString()), {timeout:8000});
  pruefe(await s2.evaluate(()=>JSON.parse(localStorage.getItem('sj.link.einhorn')).rolle==='spiel'), 'Tablet-Schlüssel an der Vorausgeher-Adresse: Spiel');
  await v.locator('[data-weiter]').first().click(); await bis(()=>Object.keys((Object.values(db.aufbau)[0]||{}).stationen||{}).length>0);
  pruefe(Object.values(db.aufbau)[0] && Object.keys(Object.values(db.aufbau)[0].stationen).length===1, 'Haken landet auf dem Server');
  // Tablet
  const s=await geraet(); await s.goto(links.s); await s.waitForURL(/bereit\.html/, {timeout:8000});
  pruefe(await s.waitForFunction(()=>!!localStorage.getItem('sj.namen.einhorn'), null, {timeout:8000}).then(()=>true, ()=>false), 'Tablet-Link öffnet „Startklar“, die Namens-Sätze sind dort schon geholt (UNICORN-446)');
  await s.click('#los'); await s.waitForFunction(()=>!!window.__zs, null, {timeout:8000});
  pruefe(await s.evaluate(()=>JSON.parse(localStorage.getItem('sj.plan.einhorn')).stationen[1].name==='Ecke'), 'Tablet hat die Tour');
  await zeigt(s, '#aufbau-live', /aufgebaut/);
  const live=await s.locator('#aufbau-live').innerText().catch(()=> '');
  console.log('   Tablet zeigt:', live); pruefe(/bis Station 2 aufgebaut|alles aufgebaut/.test(live), 'Tablet sieht den Aufbau live');
  await s.screenshot({path:'konto-tablet.png'});
  await s.waitForFunction(()=>['n.gruss','n.schatz','n.alter','n.abschied'].every(x=>__zs.clips().includes(x)), null, {timeout:6000}).catch(()=>{});
  const nk=await s.evaluate(()=>{ const k=__zs.clips(); return ['n.gruss','n.schatz','n.alter','n.abschied'].map(x=>k.includes(x)); });
  pruefe(nk.every(Boolean), 'Tablet hat die drei Namens-Sätze und den Alters-Satz');
  pruefe(await s.evaluate(()=>{ const st=__zs.state(); st.phase='end'; const a=__zs.akt(); return a.zweit && a.zweit.key==='n.schatz' && a.zweit.zweit.key==='n.alter' && a.zweit.zweit.zweit.key==='ende.b'; }), 'Schatz: Namens-Satz, dann Alters-Satz in der Kette');
  pruefe(await s.evaluate(()=>{ const st=__zs.state(); st.phase='scene'; st.idx=0; st.step=0; const a=__zs.akt(); return a.zweit.key==='n.gruss' && a.zweit.zweit.key==='s0.b'; }), 'Begrüßung: Namens-Satz zwischen Teil 1 und 2');
  pruefe(await s.evaluate(()=>{ const st=__zs.state(); st.phase='heim'; st.step=1; return __zs.akt().zweit.key==='n.abschied'; }), 'Abschied: Namens-Satz am Ende');
  // UNICORN-38: Ein neuer Haken kommt ohne Neuladen in wenigen Sekunden an, auf dem Tablet und auf der Party-Seite der Eltern
  await a.goto(B+'party.html?thema=einhorn#s-partytag'); await a.waitForSelector('#vg-stand:not([hidden])', {timeout:13000}).catch(()=>{});
  pruefe(/1 Station steht/.test(await a.locator('#vg-stand').innerText().catch(()=>'')), 'Party-Seite zeigt den Aufbau-Stand');
  const pid38=Object.keys(db.aufbau)[0], lade38={a:0, s:0};
  a.on('load', ()=>lade38.a++); s.on('load', ()=>lade38.s++);
  db.aufbau[pid38]={stationen:{1:true, 2:true}, aktualisiert:new Date().toISOString()};
  const t38=Date.now();
  await Promise.all([
    a.waitForFunction(()=>/2 Stationen stehen/.test((document.getElementById('vg-stand')||{}).textContent||''), null, {timeout:9000}).catch(()=>{}),
    s.waitForFunction(()=>/bis Station 3 aufgebaut|alles aufgebaut/.test((document.getElementById('aufbau-live')||{}).textContent||''), null, {timeout:9000}).catch(()=>{})]);
  const dauer38=Date.now()-t38;
  console.log('   neuer Haken sichtbar nach', dauer38, 'ms');
  pruefe(/2 Stationen stehen/.test(await a.locator('#vg-stand').innerText()), 'Party-Seite: neuer Haken ohne Neuladen');
  pruefe(/bis Station 3 aufgebaut|alles aufgebaut/.test(await s.locator('#aufbau-live').innerText()), 'Tablet: neuer Haken ohne Neuladen');
  pruefe(dauer38<8000 && lade38.a===0 && lade38.s===0, 'in wenigen Sekunden, keine Seite neu geladen');
  await a.goto(B+'party.html?thema=einhorn#s-einladen'); await a.waitForTimeout(600);
  const g3=await geraet(); await g3.goto(B); const gastLiest=await g3.evaluate(async(t)=>{ const r=await fetch('https://test.supabase.co/rest/v1/rpc/aufbau_lesen',{method:'POST',headers:{apikey:'anon','Content-Type':'application/json'},body:JSON.stringify({t})}); return r.json(); }, links.e.split('k=')[1]);
  pruefe(gastLiest===null, 'Gast-Link liest keinen Aufbau');

  // Link sperren
  await a.click('#zum-ueberblick');
  await a.locator('#konto-karte summary').click();
  a.once('dialog', x=>x.accept()); await a.locator('[data-konto-neu="gast"]').click(); await bis(()=>!db.links[links.e.split('k=')[1]] && Object.keys(db.links).length===3);
  const neuE=await a.evaluate(()=>Party.einladungsLink(Party.lesen('einhorn'), Party.plan('einhorn')));
  pruefe(neuE!==links.e && !db.links[links.e.split('k=')[1]] && Object.keys(db.links).length===3, 'neuer Gast-Link, alter gelöscht');
  const g2=await geraet(); await g2.goto(links.e); await zeigt(g2, '#seite', /ersetzt/);
  pruefe(/ersetzt/.test(await g2.locator('#seite').innerText()), 'alter Gast-Link geht nicht mehr');
  // nach dem Sperren weiter ändern: alter Schlüssel darf nicht zurückkommen
  await a.click('[data-oeffne="einladen"]');
  await a.fill('#gh','Gummistiefel'); await a.locator('#gh').blur(); await bis(()=>gastHinweis()==='Gummistiefel');
  pruefe(!db.links[links.e.split('k=')[1]] && Object.values(db.links).find(l=>l.rolle==='gast').daten.h==='Gummistiefel', 'alter Schlüssel bleibt gesperrt');

  // Zweites Gerät der Eltern: anmelden holt die Party
  const z=await geraet(); await z.goto(B+'party.html?thema=einhorn'); await z.waitForTimeout(600);
  await z.evaluate(()=>Konto.codePruefen('eltern@test.de','123456')); await z.evaluate(()=>Konto.holen());
  pruefe(await z.evaluate(()=>{ const p=Party.lesen('einhorn'); return p && p.kind.name==='Emma' && !!p.server && Party.plan('einhorn').stationen.length===2; }), 'zweites Gerät holt Party und Route');

  // Fremde Eltern sehen nichts
  const f=await geraet(); await f.goto(B+'party.html?thema=einhorn'); await f.evaluate(()=>Konto.codePruefen('fremd@test.de','123456'));
  pruefe(await f.evaluate(()=>Konto.holen())===0, 'fremdes Konto sieht keine Party');

  // Löschen räumt den Server auf
  await a.click('#zum-ueberblick');
  await a.locator('#loeschen').click(); await a.click('#loesch-frage [data-mb="weg"]'); await a.waitForTimeout(800);
  pruefe(Object.keys(db.parties).length===0 && Object.keys(db.links).length===0, 'Party löschen löscht auch auf dem Server');

  // „Einstellungen“ → „Mails“ (UNICORN-520): je Party und für Bommi ein Schalter. Karten zum Löschen stehen unter „Meine Abenteuer“
  {
    const wahl={schritt:5, paket:'klein', nr:[1,2,3], szenario:'gemischt', erster:'2030-12-01', letzter:'2030-12-22', eigene:{}};
    const m=await geraet(); await m.goto(B);
    await m.evaluate(([p,pl,w])=>{ localStorage.clear(); localStorage.setItem('sj.party.einhorn',JSON.stringify(p)); localStorage.setItem('sj.plan.einhorn',JSON.stringify(pl)); localStorage.setItem('sj.wichtel',JSON.stringify(w)); localStorage.setItem('sj.wichtel.gespielt','[1]'); }, [party, plan, wahl]);
    await m.goto(B+'party.html?thema=einhorn'); await m.waitForTimeout(500);
    await m.evaluate(()=>Konto.codePruefen('bereich@test.de','123456')); await m.evaluate(()=>Konto.sync('einhorn', true));
    db.wichtel['U-bereich@test.de']={owner:'U-bereich@test.de', daten:{}, erinnern:false};
    await m.goto(B); await m.waitForTimeout(500);
    await m.goto(B+'einstellungen.html'); await m.waitForSelector('#mails [data-es-wichtel]', {timeout:5000});
    pruefe(await m.locator('#mails [data-es="einhorn"] input[role="switch"]').count()===2 && await m.locator('.es-konto').count()===0 && await m.locator('#mails input:checked').count()===0, 'Einstellungen: zwei Schalter für die Party, einer für den Wichtel, keiner vorausgewählt, keine Karte fürs Konto');
    await m.locator('#mb-erinnern').check(); await m.waitForTimeout(600);
    pruefe(db.wichtel['U-bereich@test.de'].erinnern===true && await m.evaluate(()=>JSON.parse(localStorage.getItem('sj.wichtel.erinnern'))===true), 'Schalter „Mail am Vorabend“ beim Wichtel speichert im Konto und auf dem Gerät');
    await m.screenshot({path:'konto-bereich.png'});
    // Meine Abenteuer: Party löschen fragt nach, „Behalten“ ändert nichts
    await m.goto(B+'index.html#/meine'); await m.waitForSelector('.ma .wm[data-welt="wichtel"]');
    pruefe(await m.locator('.ma .wm[data-welt="einhorn"]').count()===1 && /Wichtel-Plan liegt im Konto/.test(await m.locator('[data-ma="wichtel"]').innerText()) && await m.locator('[data-ma="wichtel"] [data-ma-auf="druck"]').count()===1, 'Meine Abenteuer: Karte für die Party, Karte für den Wichtel mit „Ausdrucken“');
    await m.click('.ma [data-party-weg="einhorn"]');
    pruefe(/Emmas (Einhorn-)?Party wirklich löschen\? Die Links der Gäste gehen dann nicht mehr\.[\s\S]*Route als Entwurf behalten/.test(await m.locator('.mb-frage').innerText()), 'Party löschen fragt mit Namen nach');
    await m.click('#party-weg [data-mb="behalten"]');
    pruefe(!(await m.locator('.mb-frage').isVisible()) && await m.evaluate(()=>!!Party.lesen('einhorn')) && Object.keys(db.parties).length===1, '„Behalten“ ändert nichts');
    await m.click('.ma [data-party-weg="einhorn"]'); await m.click('#party-weg [data-mb="weg"]'); await m.waitForTimeout(800);
    pruefe(await m.evaluate(()=>!Party.lesen('einhorn')) && Object.keys(db.parties).length===0, '„Löschen“ löscht die Party auf dem Gerät und im Konto');
    pruefe(/Emmas (Einhorn-)?Party gelöscht/.test(await m.locator('#entwurf-toast').innerText()) && await m.locator('.ma [data-welt="einhorn"]').count()===0 && await m.locator('.ma .wm[data-welt="wichtel"]').count()===1, 'Danach: Hinweis „gelöscht“, Bommi bleibt');
    // Nur Wichtel: kein Schalter für eine Party, der von Bommi bleibt an
    await m.goto(B+'einstellungen.html'); await m.waitForSelector('#mails [data-es-wichtel]');
    pruefe(await m.locator('[data-es]').count()===0 && await m.isChecked('#mb-erinnern'), 'Nur Wichtel: kein Schalter für eine Party');
    // Ohne Wichtel: kein Bommi-Schalter
    const n=await geraet(); await n.goto(B); await n.evaluate(([p,pl])=>{ localStorage.clear(); localStorage.setItem('sj.party.einhorn',JSON.stringify(p)); localStorage.setItem('sj.plan.einhorn',JSON.stringify(pl)); }, [party, plan]);
    await n.goto(B+'party.html?thema=einhorn'); await n.waitForTimeout(500);
    await n.evaluate(()=>Konto.codePruefen('ohnew@test.de','123456'));
    await n.goto(B+'einstellungen.html'); await n.waitForSelector('#mails [data-es]');
    pruefe(await n.locator('#mb-erinnern').count()===0 && await n.locator('[data-es-wichtel]').count()===0 && await n.locator('[data-es="einhorn"]').count()===1, 'Nur Party: kein Schalter für den Wichtel');
  }

  // Ohne Server wie bisher
  const o=await geraet(false); await o.goto(B); await o.evaluate(([p,pl])=>{ localStorage.setItem('sj.party.einhorn',JSON.stringify(p)); localStorage.setItem('sj.plan.einhorn',JSON.stringify(pl)); }, [party, plan]);
  await o.goto(B+'party.html?thema=einhorn'); await o.waitForTimeout(800);
  pruefe(await o.locator('#konto-karte').count()===0, 'ohne Server keine Konto-Karte');
  pruefe(await o.evaluate(()=>/\?e=/.test(Party.einladungsLink(Party.lesen('einhorn'), Party.plan('einhorn')))), 'ohne Server: Daten im Link wie bisher');

  console.log('Seitenfehler:', errs); console.log(fehler?fehler+' FEHLER':'ALLES OK');
  await b.close(); process.exit(fehler?1:0);
})();
