// Nimmt zwei echte App-Bildschirme auf (UNICORN-497): den Party-Plan für drinnen mit „Räume festlegen“ und den geöffneten Schritt. Im Repo vorher: python3 -m http.server 8765
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--lang=de-DE'],env:Object.assign({},process.env,{LANGUAGE:'de_DE',LANG:'de_DE.UTF-8'})}),c=await b.newContext({viewport:{width:390,height:720},deviceScaleFactor:2.5,locale:'de-DE',timezoneId:'Europe/Berlin',hasTouch:true,isMobile:true});
await c.addInitScript(()=>{window.KONTO_TEST={url:'',key:''};});await c.clock.install({time:new Date('2027-01-02T10:00:00+01:00')});
const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/app/planer.html?thema=einhorn');await p.waitForTimeout(800);await p.click('[data-spielart="drinnen"]');await p.waitForURL(/party/);await p.waitForSelector('#name');
await p.fill('#name','Emma');await p.fill('#alter','6');await p.fill('#datum','2027-01-16');await p.locator('button:has-text("Mit Tablet")').first().click();await p.waitForTimeout(300);await p.click('#weiter');await p.waitForTimeout(3500);
const z=p.locator('a:has-text("Räume festlegen"),button:has-text("Räume festlegen")').first();
await z.evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-300));await p.waitForTimeout(500);const r=await z.boundingBox();
await p.screenshot({path:'app0.png',clip:{x:0,y:0,width:390,height:600}});
await z.click();await p.waitForTimeout(1500);await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(400);await p.screenshot({path:'app1.png',clip:{x:0,y:0,width:390,height:600}});
console.log(p.url(),JSON.stringify(r));fs.writeFileSync('mass.json',JSON.stringify({tipp:[r.x+r.width/2,r.y+r.height/2]}));
await p.screenshot({path:'ganz.png',fullPage:true});await b.close();})();
