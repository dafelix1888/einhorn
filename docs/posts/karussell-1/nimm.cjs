// Nimmt die Bildschirme für Bild 3 bis 6 aus der echten App auf (UNICORN-395).
// Ort, Karte und Adresse sind erfunden (../reel-1-4/stadt.cjs). Im Repo vorher: python3 -m http.server 8765
const {chromium}=require('playwright');const {anschliessen}=require('../reel-1-4/stadt.cjs');
const D=__dirname+'/bild/',U='http://localhost:8765/app/';
(async()=>{const b=await chromium.launch({args:['--lang=de-DE'],env:Object.assign({},process.env,{LANGUAGE:'de_DE',LANG:'de_DE.UTF-8'})}),c=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:3,locale:'de-DE',timezoneId:'Europe/Berlin',hasTouch:true,isMobile:true});await anschliessen(c);
await c.addInitScript(()=>{window.KONTO_TEST={url:'',key:''};});
await c.clock.install({time:new Date('2027-01-02T10:00:00+01:00')});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
const S=(t,o)=>p.screenshot(Object.assign({path:D+t+'.png'},o||{}));const weg=t=>p.addStyleTag({content:t});
// 3 · Adresse eingeben: Karte mit 7 Stationen
await p.goto(U+'planer.html?thema=einhorn');await p.waitForTimeout(800);if(await p.locator('[data-spielart="draussen"]').isVisible()){await p.click('[data-spielart="draussen"]');await p.waitForTimeout(400);}
await p.fill('#adresse','Sonnenweg 5');await p.waitForSelector('#vorschlaege li[data-i="0"]');await p.click('#vorschlaege li[data-i="0"]');await p.waitForTimeout(400);
// Seit UNICORN-478 plant der Planer nach der Adresswahl selbst (UNICORN-481)
if(await p.locator('#planen').isVisible())await p.click('#planen');await p.waitForFunction(()=>{const s=document.querySelector('#speichern');return s&&s.offsetParent;},null,{timeout:30000});await p.waitForTimeout(800);
if(await p.locator('#zieh-tipp-ok').isVisible())await p.click('#zieh-tipp-ok');await p.click('#griff');await p.waitForTimeout(3000);if(await p.locator('#zieh-tipp-ok').isVisible())await p.click('#zieh-tipp-ok');await weg('.kachel-dunkel{filter:invert(1) hue-rotate(180deg) brightness(1.75) contrast(.95) saturate(.9)!important}');await p.waitForTimeout(3500);await S('s3');await p.click('#griff');await p.waitForTimeout(500);
// 4 · Party anlegen: Name, Alter, Datum
await p.click('#speichern');await p.waitForURL(/party|papier/);if(/papier/.test(p.url()))await p.goto(U+'party.html?thema=einhorn');await p.waitForSelector('#name');await p.waitForTimeout(1200);
await p.fill('#name','Emma');await p.fill('#alter','6');await p.fill('#datum','2027-01-16');await p.evaluate(()=>document.activeElement.blur());
await p.locator('#name').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-120));await p.waitForTimeout(300);await S('s4a');
// „Mit Tablet“, dann ein Tipp auf „Plan erstellen“ (UNICORN-478, UNICORN-486, UNICORN-481)
const mt=p.locator('button:has-text("Mit Tablet")').first();if(await mt.count()&&await mt.isVisible()){await mt.click();await p.waitForTimeout(400);}
for(let i=0;i<4;i++){const w=p.locator('#weiter');if(!(await w.count())||!(await w.isVisible()))break;await w.click();await p.waitForTimeout(700);}
await p.waitForTimeout(3000);await p.evaluate(()=>scrollTo(0,0));await weg('#loeschen,.recht-zeile{visibility:hidden}');await p.waitForTimeout(500);await S('s4');
// 5 · Gäste einladen
await p.locator('button:has-text("Gäste einladen"),a:has-text("Gäste einladen")').first().click();await p.waitForTimeout(1200);await S('s5a');
await p.locator('#gast-link').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-300));await p.waitForTimeout(400);await S('s5b');
const link=await p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('sj.party.einhorn')||'null');return P&&Party.einladungsLink(P,Party.plan('einhorn'));}).catch(()=>null);
if(link){await p.goto(link);await p.waitForTimeout(2500);await S('s5');}
// 6 · Partytag: Spiel auf dem Tablet
const st=await c.storageState();await p.close();const t=await b.newContext({viewport:{width:820,height:1060},deviceScaleFactor:2,locale:'de-DE',timezoneId:'Europe/Berlin',hasTouch:true,isMobile:true,storageState:st});await anschliessen(t);await t.addInitScript(()=>{window.KONTO_TEST={url:'',key:''};});await t.clock.install({time:new Date('2027-01-16T15:20:00+01:00')});
const q=await t.newPage();q.on('pageerror',e=>console.log('ERR',e.message));await q.goto(U+'spiel.html?thema=einhorn');await q.waitForTimeout(3000);
const ok=q.locator('button:has-text("Überspringen")');if(await ok.count()&&await ok.first().isVisible())await ok.first().click();await q.waitForTimeout(600);await q.screenshot({path:D+'s6a.png'});
await q.locator('button:has-text("Spiegel aufwecken")').first().click().catch(e=>console.log('kein Knopf'));await q.waitForTimeout(2500);const v=q.locator('button:has-text("Verstanden"),a:has-text("Verstanden")');if(await v.count()&&await v.first().isVisible())await v.first().click();await q.waitForTimeout(1500);
// Bild 6 (UNICORN-481): das blasse Stationsbild hinter Funkel ausblenden (zweites Horn), Landschaft unter dem Text abdunkeln
await q.addStyleTag({content:'#mirror-pic{visibility:hidden!important}.landschaft{filter:brightness(.4) saturate(.8)!important}'});await q.waitForTimeout(500);await q.screenshot({path:D+'s6.png'});
console.log('fertig',!!link);await b.close();})();
