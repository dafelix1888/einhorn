// Zeichnet die 8 Bilder (1080 × 1350) aus karussell.html. Im Repo vorher: python3 -m http.server 8765
const {chromium}=require('playwright');const ziel=process.argv[2]||__dirname+'/../../../app/themen/einhorn/posts/karussell-1/';
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1350}});require('fs').mkdirSync(ziel,{recursive:true});
for(let n=1;n<=8;n++){await p.goto('http://localhost:8765/docs/posts/karussell-1/karussell.html?n='+n);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);
 await p.screenshot({path:ziel+'bild-'+n+'.jpg',type:'jpeg',quality:90});}
await b.close();})();
