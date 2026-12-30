// Bildschirmfotos der App für Startseite, Landingpages und Ideen-Seiten (UNICORN-491), aus der echten App mit erfundener Stadt.
//   start/party.webp                                Party-Seite („Emmas Einhorn-Party“) mit Tablet (bis UNICORN-540 auf der Startseite, heute in der Kopie bei Marketer)
//   app/landing/2-party.webp                        dieselbe Seite „Auf Papier“
//   app/landing/1-planer.webp                       Planer mit fertiger Route
// app/landing/3-spiegel.webp ist die Ansicht der Kinder, sie sieht immer gleich aus und kommt nicht von hier.
// Ändert sich das Aussehen der App: im Repo `python3 -m http.server 8765`, dann `node tools/app-bilder.cjs` (kostet nichts, braucht python3 mit PIL).
// Ort, Karte und Adresse sind erfunden (docs/posts/reel-1-4/stadt.cjs). Das Datum steht fest, damit das Bild die Saison über passt:
// heute = 27. April 2027, Party am Samstag, 15. Mai 2027. Danach die Prüfsumme in tests/landing.test.cjs nachziehen.
'use strict';
const path=require('path'), fs=require('fs'), os=require('os'), {execFileSync}=require('child_process');
const {chromium}=(()=>{ try{ return require('../tests/node_modules/playwright'); }catch(e){ return require('playwright'); } })();
const W=p=>path.join(__dirname,'..',p), U=(process.env.BASIS||'http://localhost:8765')+'/app/', TMP=fs.mkdtempSync(path.join(os.tmpdir(),'app-bilder-'));
const {anschliessen}=require('../docs/posts/reel-1-4/stadt.cjs');
const webp=(von, nach)=>execFileSync('python3', ['-I','-c',"import sys; from PIL import Image; Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2], quality=88, method=6)", von, W(nach)]);
(async()=>{
  const b=await chromium.launch({args:['--lang=de-DE']}), fehler=[];
  const c=await b.newContext({viewport:{width:390, height:844}, deviceScaleFactor:2, locale:'de-DE', timezoneId:'Europe/Berlin', hasTouch:true, isMobile:true});
  await anschliessen(c);
  await c.route(/supabase\.co|cloudflareinsights\.com/, r=>r.abort());   // nichts zählen, nichts speichern; „Anmelden“ steht trotzdem oben
  await c.addInitScript(()=>{ window.marketer={track:()=>{}}; });
  await c.clock.install({time:new Date('2027-04-27T10:00:00+02:00')});
  const p=await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e=>fehler.push(e.message));

  await p.goto(U+'planer.html?thema=einhorn'); await p.waitForTimeout(800);
  await p.fill('#adresse','Sonnenweg 5'); await p.click('#vorschlaege li[data-i="0"]'); await p.waitForTimeout(400);
  if(await p.locator('#planen').isVisible()) await p.click('#planen');
  await p.waitForFunction(()=>{ const s=document.querySelector('#speichern'); return s && s.offsetParent; }, null, {timeout:30000});
  await p.waitForTimeout(3500);   // Karte geladen, kurze Meldung oben ist weg
  for(const n of ['2','3','5','7']){   // eine Station zeigen, für die der Planer einen Platz gefunden hat, und das Blatt halb zuklappen: mehr Karte
    await p.locator('.leaflet-marker-icon', {hasText:new RegExp('^'+n+'$')}).first().click({force:true}); await p.waitForTimeout(500);
    if(await p.locator('.sheet .station:not(.ersatz)').count()) break;
  }
  await p.mouse.move(200, 250); await p.waitForTimeout(600);
  await p.screenshot({path:TMP+'/planer.png'});
  await p.click('#speichern'); await p.waitForURL(/party|papier/); await p.waitForTimeout(1500);

  await p.goto(U+'party.html?thema=einhorn'); await p.waitForSelector('#name'); await p.waitForTimeout(600);
  await p.fill('#name','Emma'); await p.fill('#alter','5'); await p.fill('#datum','2027-05-15'); await p.click('#weiter'); await p.waitForTimeout(1500);
  await p.evaluate(()=>{ const k='sj.party.einhorn', x=JSON.parse(localStorage.getItem(k)); x.kinder=8; x.material='papier'; localStorage.setItem(k, JSON.stringify(x)); });
  await p.goto(U+'party.html?thema=einhorn'); await p.waitForTimeout(3500);
  await p.evaluate(()=>{ if(document.activeElement) document.activeElement.blur(); scrollTo(0, 0); }); await p.waitForTimeout(400);
  await p.screenshot({path:TMP+'/party.png'});
  const t=await p.locator('body').innerText(), fehlt=['Emmas Einhorn-Party','15. Mai','8 Kinder','Alles ausdrucken','Gäste einladen'].filter(x=>!t.includes(x));
  await p.evaluate(()=>{ const k='sj.party.einhorn', x=JSON.parse(localStorage.getItem(k)); x.material='gemischt'; localStorage.setItem(k, JSON.stringify(x)); });
  await p.goto(U+'party.html?thema=einhorn'); await p.waitForTimeout(3500);
  await p.evaluate(()=>{ if(document.activeElement) document.activeElement.blur(); scrollTo(0, 0); }); await p.waitForTimeout(400);
  await p.screenshot({path:TMP+'/party-tablet.png'});
  if(/Auf Papier/.test(await p.locator('body').innerText())) fehlt.push('Party mit Tablet (zeigt „Auf Papier“)');
  await b.close();
  if(fehlt.length || fehler.length){ console.error('Nicht geschrieben. Fehlt im Bild: '+(fehlt.join(', ')||'nichts')+' · Seitenfehler: '+(fehler.join(' | ')||'keine')); process.exit(1); }
  webp(TMP+'/planer.png','app/landing/1-planer.webp'); webp(TMP+'/party.png','app/landing/2-party.webp'); webp(TMP+'/party-tablet.png','start/party.webp');
  fs.rmSync(TMP, {recursive:true, force:true});
  console.log('Geschrieben: app/landing/1-planer.webp, app/landing/2-party.webp, start/party.webp');
})().catch(e=>{ console.error('FEHLER '+e.message); process.exit(1); });
