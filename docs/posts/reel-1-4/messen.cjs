// Misst die Planung im Tempo eines Menschen: liest jeden neuen Bildschirm (4 Wörter je Sekunde), tippt 3,3 Zeichen je Sekunde, 1 s je Tipp, Karte lädt 8 s.
const {chromium}=require('playwright');const {anschliessen}=require('./stadt.cjs');
(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:720},locale:'de-DE',timezoneId:'Europe/Berlin',hasTouch:true,isMobile:true});await anschliessen(c,8000);
await c.addInitScript(()=>{window.KONTO_TEST={url:'',key:''};});const p=await c.newPage();await p.goto('http://localhost:8765/app/planer.html?thema=einhorn');await p.waitForTimeout(800);
const t0=Date.now(),L=t=>console.log(((Date.now()-t0)/1000).toFixed(1).padStart(6),t);const gelesen=new Set();
const lies=async()=>{const z=await p.evaluate(()=>[...document.querySelectorAll('h1,h2,p,b,span,label,button,small,a')].filter(e=>e.offsetParent&&!e.children.length).filter(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}).map(e=>e.innerText.trim()).filter(Boolean));
 let w=0;for(const s of z)if(!gelesen.has(s)){gelesen.add(s);w+=s.split(/\s+/).length;}if(w>3)await p.waitForTimeout(3000);return w;};
const tip=async s=>{await p.waitForTimeout(1000);await p.click(s);await p.waitForTimeout(300);};
const schreib=async(s,t)=>{await tip(s);await p.locator(s).pressSequentially(t,{delay:300});};
const roll=async s=>{for(let i=0;i<20;i++){await lies();const y=await p.locator(s).evaluate(e=>e.getBoundingClientRect().bottom-innerHeight+40);if(y<=0)break;await p.evaluate(y=>scrollBy(0,y),Math.min(y,480));await p.waitForTimeout(500);}};
await lies();if(await p.locator('[data-spielart="draussen"]').isVisible())await tip('[data-spielart="draussen"]');await roll('#adresse');L('bis Adresse');await schreib('#adresse','Sonnenweg 5');await p.waitForSelector('#vorschlaege li[data-i="0"]');await tip('#vorschlaege li[data-i="0"]');L('Adresse');
await p.waitForFunction(()=>{const s=document.querySelector('#speichern');return s&&s.offsetParent;},null,{timeout:60000});L('Karte da');
await lies();if(await p.locator('#zieh-tipp-ok').isVisible())await tip('#zieh-tipp-ok');await lies();await tip('#speichern');await p.waitForURL(/party|papier/);if(/papier/.test(p.url())){L('Karten');await lies();await roll('#pr-weiter');await tip('#pr-weiter');await p.waitForURL(/party/);}await p.waitForSelector('#name');L('Party');
await lies();await schreib('#name','Emma');await schreib('#alter','6');await tip('#datum');await p.waitForTimeout(4000);await p.fill('#datum','2027-01-16');L('Daten');
// Seit UNICORN-478 und UNICORN-486: „Mit Tablet“ wählen (sonst „Auf Papier“), dann ein Tipp auf „Plan erstellen“ (UNICORN-482)
await tip('button:has-text("Mit Tablet")');await roll('#weiter');await tip('#weiter');await p.waitForTimeout(400);L('Plan erstellen');
await lies();L('Plan steht');
await p.locator('button:has-text("Gäste einladen")').first().click();await p.waitForTimeout(600);await roll('#gast-link');await tip('#gast-link');L('Einladung geteilt');await b.close();})();
