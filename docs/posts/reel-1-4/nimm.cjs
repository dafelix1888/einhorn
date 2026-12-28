const {chromium}=require('playwright');const {anschliessen}=require('./stadt.cjs');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--lang=de-DE'],env:Object.assign({},process.env,{LANGUAGE:'de_DE',LANG:'de_DE.UTF-8'})}),c=await b.newContext({viewport:{width:390,height:720},deviceScaleFactor:2.5,locale:'de-DE',timezoneId:'Europe/Berlin',hasTouch:true,isMobile:true});await anschliessen(c);
await c.addInitScript(()=>{window.KONTO_TEST={url:'',key:''};});
await c.clock.install({time:new Date('2027-01-02T10:00:00+01:00')});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));const D=__dirname+'/bild/',S=(t,o)=>p.screenshot(Object.assign({path:D+t+'.png'},o||{}));const M={};
const mitte=async(k,s)=>{const r=await p.locator(s).first().boundingBox();M[k]=[r.x+r.width/2,r.y+r.height/2];};
await p.goto('http://localhost:8765/app/planer.html?thema=einhorn');await p.waitForTimeout(800);if(await p.locator('[data-spielart="draussen"]').isVisible()){await p.click('[data-spielart="draussen"]');await p.waitForTimeout(500);}
await p.locator('#adresse').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-90));await p.waitForTimeout(400);await S('adr00');await mitte('adresse','#adresse');
await p.focus('#adresse');const T='Sonnenweg 5';for(let i=1;i<=T.length;i++){await p.keyboard.type(T[i-1]);await p.waitForTimeout(60);await S('adr'+String(i).padStart(2,'0'));}
await p.waitForSelector('#vorschlaege li[data-i="0"]');await p.waitForTimeout(500);await S('adr12');await mitte('vorschlag','#vorschlaege li[data-i="0"]');
// Seit UNICORN-478 plant der Planer nach der Adresswahl selbst, ohne „Route planen“ (UNICORN-482)
await p.click('#vorschlaege li[data-i="0"]');await p.waitForTimeout(150);await S('adr13');await p.waitForTimeout(350);await S('adr14');
await p.waitForFunction(()=>{const s=document.querySelector('#speichern');return s&&s.offsetParent;},null,{timeout:30000});await p.waitForTimeout(800);
if(await p.locator('#zieh-tipp-ok').isVisible())await p.click('#zieh-tipp-ok');await p.click('#griff');await p.waitForTimeout(3000);if(await p.locator('#zieh-tipp-ok').isVisible())await p.click('#zieh-tipp-ok');await p.addStyleTag({content:'.kachel-dunkel{filter:invert(1) hue-rotate(180deg) brightness(1.75) contrast(.95) saturate(.9)!important}'});await p.waitForTimeout(3000);
M.pins=await p.evaluate(()=>[...document.querySelectorAll('.pin')].map(e=>{const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2];}));
M.plan=await p.evaluate(()=>JSON.parse(localStorage.getItem('sj.plan.einhorn')).stationen.map(s=>[s.lat,s.lng,s.ort||s.typ||JSON.stringify(s).slice(0,160)]));
M.bereich=await p.evaluate(()=>{const r=document.querySelector('#sheet').getBoundingClientRect();return r.top;});
for(let n=0;n<=7;n++){await p.evaluate(n=>{document.querySelectorAll('.pin').forEach((e,i)=>e.style.visibility=i<n?'':'hidden');const o=document.querySelector('.leaflet-overlay-pane');o.style.visibility=n>=7?'':'hidden';},n);await S('karte'+n);}
await p.evaluate(()=>{document.querySelectorAll('.pin').forEach(e=>e.style.visibility='');});await S('karte7');
await p.click('#griff');await p.waitForTimeout(500);await p.click('#speichern');await p.waitForURL(/party|papier/);if(/papier/.test(p.url()))await p.goto('http://localhost:8765/app/party.html?thema=einhorn');await p.waitForSelector('#name');await p.waitForTimeout(1500);
await p.locator('#name').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-150));await p.waitForTimeout(300);await S('dat0');await mitte('name','#name');await mitte('alter','#alter');await mitte('datum','#datum');
let k=1;await p.focus('#name');for(const z of 'Emma'){await p.keyboard.type(z);await S('dat'+k++);}await p.focus('#alter');await p.keyboard.type('6');await S('dat'+k++);await p.fill('#datum','2027-01-16');await p.evaluate(()=>document.activeElement.blur());await S('dat'+k++);
await p.locator('button:has-text("Mit Tablet")').first().click();await p.waitForTimeout(400);await p.click('#weiter');await p.waitForTimeout(700);   // „Mit Tablet“, dann ein Tipp auf „Plan erstellen“ (UNICORN-482)
await p.waitForTimeout(5000);await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(800);M.planHoehe=await p.evaluate(()=>document.documentElement.scrollHeight);await p.addStyleTag({content:'#loeschen,.recht-zeile{visibility:hidden}'});await S('plan',{fullPage:true});
await p.locator('button:has-text("Gäste einladen"),a:has-text("Gäste einladen")').first().click();await p.waitForTimeout(1200);
await p.locator('#gast-link').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-260));await p.waitForTimeout(400);await S('ein0');await mitte('teilen','#gast-link');
const link=await p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('sj.party.einhorn')||'null');return P&&Party.einladungsLink(P,Party.plan('einhorn'));}).catch(()=>null);M.link=(link||'').slice(0,60);
if(link){await p.goto(link);await p.waitForTimeout(2500);await S('ein1');}
fs.writeFileSync(__dirname+'/mass.json',JSON.stringify(M));console.log(JSON.stringify(M,null,0));await b.close();})();
