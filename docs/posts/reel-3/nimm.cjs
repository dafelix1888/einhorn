// Bildschirme der echten App für Reel 3 (UNICORN-396). Ort und Karte erfunden (stadt.cjs aus reel-1-4).
const {chromium}=require('playwright');const {anschliessen}=require('../reel-1-4/stadt.cjs');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--lang=de-DE']}),c=await b.newContext({viewport:{width:390,height:720},deviceScaleFactor:2.5,locale:'de-DE',timezoneId:'Europe/Berlin',hasTouch:true,isMobile:true});await anschliessen(c);
await c.addInitScript(()=>{window.KONTO_TEST={url:'',key:''};});
await c.clock.install({time:new Date('2027-01-02T10:00:00+01:00')});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));const D=__dirname+'/bild/',S=(t,o)=>p.screenshot(Object.assign({path:D+t+'.png'},o||{}));const M={};
await p.goto('http://localhost:8765/app/planer.html?thema=einhorn');await p.waitForTimeout(800);await p.click('[data-spielart="draussen"]');await p.waitForTimeout(500);
await p.focus('#adresse');await p.keyboard.type('Sonnenweg 5');await p.waitForSelector('#vorschlaege li[data-i="0"]');await p.click('#vorschlaege li[data-i="0"]');await p.waitForTimeout(500);
await p.click('#planen');await p.waitForFunction(()=>{const s=document.querySelector('#speichern');return s&&s.offsetParent;},null,{timeout:30000});await p.waitForTimeout(800);
if(await p.locator('#zieh-tipp-ok').isVisible())await p.click('#zieh-tipp-ok');await p.click('#griff');await p.waitForTimeout(3000);if(await p.locator('#zieh-tipp-ok').isVisible())await p.click('#zieh-tipp-ok');await p.addStyleTag({content:'.kachel-dunkel{filter:invert(1) hue-rotate(180deg) brightness(1.75) contrast(.95) saturate(.9)!important}'});await p.waitForTimeout(3000);
M.pins=await p.evaluate(()=>[...document.querySelectorAll('.pin')].map(e=>{const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2];}));
await p.evaluate(()=>{document.querySelectorAll('.pin').forEach(e=>e.style.visibility='hidden');document.querySelector('.leaflet-overlay-pane').style.visibility='hidden';});await S('karte0');
await p.evaluate(()=>{document.querySelectorAll('.pin').forEach(e=>e.style.visibility='');document.querySelector('.leaflet-overlay-pane').style.visibility='';});await S('karte7');
await p.click('#griff');await p.waitForTimeout(500);await p.click('#speichern');await p.waitForURL(/party/);await p.waitForSelector('#name');await p.waitForTimeout(1500);
await p.fill('#name','Emma');await p.fill('#alter','6');await p.fill('#datum','2027-01-16');
for(let i=0;i<4;i++){await p.click('#weiter');await p.waitForTimeout(700);}await p.waitForTimeout(4000);await p.locator('text=So spielt ihr').first().click();await p.waitForTimeout(1500);for(let i=0;i<0;i++){const k=p.locator('text=Ganz digital').first();if(await k.isVisible().catch(()=>false))break;const w=p.locator('#weiter');if(await w.isVisible().catch(()=>false)){await w.click();await p.waitForTimeout(900);}else break;}
const k=p.locator('text=Ganz digital').first();
if(await k.count()){await k.evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-150));await p.waitForTimeout(500);await S('weg');const r=await k.boundingBox();M.weg=[r.x+r.width/2,r.y+r.height/2];}else{console.log('kein Weg-Text');await S('weg');}
const sp=await c.newPage();sp.on('pageerror',e=>console.log('ERR',e.message));await sp.goto('http://localhost:8765/app/spiel.html?thema=einhorn');await sp.waitForTimeout(1500);
const weg=sp.locator('#einf-nein');if(await weg.isVisible().catch(()=>false))await weg.click();await sp.waitForTimeout(900);await sp.screenshot({path:D+'spiel.png'});
fs.writeFileSync(__dirname+'/mass.json',JSON.stringify(M));console.log(JSON.stringify(M));await b.close();})();
