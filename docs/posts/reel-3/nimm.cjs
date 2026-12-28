// Bildschirme der echten App für Reel 3 (UNICORN-396, neu UNICORN-483). Ort und Karte erfunden (stadt.cjs aus reel-1-4).
// Weg seit UNICORN-478: Draußen vorgewählt, Planer plant nach der Adresswahl selbst, nach „Route übernehmen“ erst die Karten, dann die Party.
const {chromium}=require('playwright');const {anschliessen}=require('../reel-1-4/stadt.cjs');const fs=require('fs');
const U='http://localhost:8765/app/',D=(process.argv[2]||__dirname)+'/bild/';
(async()=>{const b=await chromium.launch({args:['--lang=de-DE']}),c=await b.newContext({viewport:{width:390,height:720},deviceScaleFactor:2.5,locale:'de-DE',timezoneId:'Europe/Berlin',hasTouch:true,isMobile:true});await anschliessen(c);
await c.addInitScript(()=>{window.KONTO_TEST={url:'',key:''};});
await c.clock.install({time:new Date('2027-01-02T10:00:00+01:00')});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));const S=(t,o)=>p.screenshot(Object.assign({path:D+t+'.png'},o||{}));const M={};
await p.goto(U+'planer.html?thema=einhorn');await p.waitForTimeout(800);if(await p.locator('[data-spielart="draussen"]').isVisible()){await p.click('[data-spielart="draussen"]');await p.waitForTimeout(500);}
await p.focus('#adresse');await p.keyboard.type('Sonnenweg 5');await p.waitForSelector('#vorschlaege li[data-i="0"]');await p.click('#vorschlaege li[data-i="0"]');await p.waitForTimeout(500);
await p.waitForFunction(()=>{const s=document.querySelector('#speichern');return s&&s.offsetParent;},null,{timeout:30000});await p.waitForTimeout(800);
if(await p.locator('#zieh-tipp-ok').isVisible())await p.click('#zieh-tipp-ok');await p.click('#griff');await p.waitForTimeout(3000);if(await p.locator('#zieh-tipp-ok').isVisible())await p.click('#zieh-tipp-ok');await p.addStyleTag({content:'.kachel-dunkel{filter:invert(1) hue-rotate(180deg) brightness(1.75) contrast(.95) saturate(.9)!important}'});await p.waitForTimeout(3000);
await p.evaluate(()=>{document.querySelectorAll('.pin').forEach(e=>e.style.visibility='hidden');document.querySelector('.leaflet-overlay-pane').style.visibility='hidden';});await S('karte0');
await p.evaluate(()=>{document.querySelectorAll('.pin').forEach(e=>e.style.visibility='');document.querySelector('.leaflet-overlay-pane').style.visibility='';});await S('karte7');
await p.click('#griff');await p.waitForTimeout(500);await p.click('#speichern');await p.waitForURL(/party|papier/);if(/papier/.test(p.url()))await p.goto(U+'party.html?thema=einhorn');await p.waitForSelector('#name');await p.waitForTimeout(1500);
await p.fill('#name','Emma');await p.fill('#alter','6');await p.fill('#datum','2027-01-16');await p.evaluate(()=>document.activeElement.blur());
// Material-Weg: die Karten „Mit Tablet“ wie auf der Einhorn-Seite, „Ganz digital“ mit 0 €
await p.goto(U+'landing.html');await p.waitForTimeout(1500);const k=p.locator('[data-abschnitt="material-wege"] [data-weg="digital"]');
await k.evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-260));await p.waitForTimeout(1500);await S('weg');const r=await k.boundingBox();M.weg=[r.x,r.y,r.width,r.height];
const sp=await c.newPage();sp.on('pageerror',e=>console.log('ERR',e.message));await sp.goto(U+'spiel.html?thema=einhorn');await sp.waitForTimeout(1500);
const weg=sp.locator('#einf-nein');if(await weg.isVisible().catch(()=>false))await weg.click();await sp.waitForTimeout(2500);await sp.screenshot({path:D+'spiel.png'});
fs.writeFileSync(D+'../mass.json',JSON.stringify(M));console.log(JSON.stringify(M));await b.close();})();
