// QR-Code für den freiwilligen Beitrag (UNICORN-139) als PNG für die Feedback-Mails. Mail-Programme zeigen kein SVG.
// Aufruf: node stimmen/wichtel-beitrag-qr.cjs  → app/themen/wichtel/beitrag-qr.png
const fs=require('fs'), path=require('path'), { chromium }=require('playwright');
const LINK='https://www.paypal.com/qrcodes/p2pqrc/5NZXSWFW4PQKC';
const ctx={}; new Function('root', fs.readFileSync(path.join(__dirname,'../app/qr.js'),'utf8').replace('})(this);','})(root);'))(ctx);
(async()=>{
  const b=await chromium.launch(), p=await b.newPage({viewport:{width:240,height:240}});
  await p.setContent('<body style="margin:0">'+ctx.QR.svg(LINK, 240)+'</body>');
  await p.screenshot({path:path.join(__dirname,'../app/themen/wichtel/beitrag-qr.png'), clip:{x:0,y:0,width:240,height:240}});
  await b.close();
})();
