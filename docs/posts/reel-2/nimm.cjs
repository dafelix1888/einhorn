// Nimmt den echten App-Bildschirm „Wo spielt ihr? Drinnen“ auf (UNICORN-394). Im Repo vorher: python3 -m http.server 8765
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:720},deviceScaleFactor:2.5,locale:'de-DE',hasTouch:true,isMobile:true});
await c.addInitScript(()=>{window.KONTO_TEST={url:'',key:''};});
const p=await c.newPage();await p.goto('http://localhost:8765/app/planer.html?thema=einhorn');await p.waitForTimeout(900);
await p.screenshot({path:'app0.png',clip:{x:0,y:0,width:390,height:570}});
await p.click('[data-spielart="drinnen"]');await p.waitForTimeout(900);await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(300);
await p.screenshot({path:'app1.png',clip:{x:0,y:0,width:390,height:570}});await b.close();})();
