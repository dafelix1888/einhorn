// Übersicht spricht mit „ihr“ wie die Abenteuer (UNICORN-214, HPM-2 Regel D1). Bommi steht nicht bei „Figuren“.
// Auf dem Start stehen die vier spielbaren Schatzsuchen vor denen, die bald kommen, Wichtel nicht (UNICORN-286, UNICORN-541).
const fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
let fehler=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHL ')+t); if(!b) fehler++; };
const DU=/\b(du|dir|dich|dein|deine|deinen|deiner|deines|deinem)\b/i;

// Statisch: keine Du-Form in Texten der Übersicht (Kommentare ausgenommen)
const roh=fs.readFileSync(path.join(__dirname,'..','app','index.html'),'utf8');
const ohneKommentare=roh.replace(/<!--[\s\S]*?-->/g,'').replace(/\/\*[\s\S]*?\*\//g,'').split('\n').map(z=>z.replace(/(^|[^:'"\\])\/\/.*$/,'$1')).join('\n');
const treffer=(ohneKommentare.match(/'[^'\n]*'|"[^"\n]*"|>[^<\n]+</g)||[]).filter(s=>DU.test(s));
ok(!treffer.length, 'index.html: kein du/dir/dein in Texten'+(treffer.length?': '+treffer.slice(0,5).join(' | '):''));
const konto=fs.readFileSync(path.join(__dirname,'..','app','konto.js'),'utf8');
ok(/Wie gefällt euch Schatzweg\?/.test(konto) && !/gefällt dir/.test(konto), 'Feedback-Fenster fragt „Wie gefällt euch Schatzweg?“');

(async()=>{ const b=await chromium.launch(), c=await b.newContext({viewport:{width:390,height:844}});
  await c.addInitScript(()=>{ window.KONTO_TEST={url:'',key:''}; });
  // Uhr auf die Saison gestellt (UNICORN-345: Saison-Kachel endet am 27.12.2026)
  await c.addInitScript(()=>{ const E=Date, T=new E('2026-12-20T09:00:00').getTime(); const D=function(...a){ return a.length? new E(...a) : new E(T); }; D.now=()=>T; D.UTC=E.UTC; D.parse=E.parse; D.prototype=E.prototype; window.Date=D; });
  await c.route(/^https?:\/\/(?!localhost)/, r=>r.abort());
  const p=await c.newPage(); const pf=[]; p.on('pageerror',e=>pf.push(e.message));
  await p.goto('http://localhost:8765/app/#/'); await p.evaluate(()=>localStorage.clear()); await p.reload(); await p.waitForSelector('#haupt .inhalt');
  const handy=await p.locator('.handy').innerText();
  ok(!DU.test(handy), 'Handy-Übersicht ohne du/dir/dein'+(DU.test(handy)?': '+(handy.match(new RegExp('.{0,30}'+DU.source+'.{0,30}','i'))||[''])[0]:''));
  ok(/Sucht unten ein Abenteuer für das Geburtstagskind aus\./.test(handy) && !/Sagt uns/.test(handy), 'Start: „Sucht unten ein Abenteuer für das Geburtstagskind aus.“');   // Satz seit UNICORN-570, vorher „Sagt uns, wo ihr feiert.“
  ok(await p.getAttribute('#suche','placeholder')==='Welches Abenteuer sucht ihr?', 'Suche: „Welches Abenteuer sucht ihr?“');
  const saison=await p.locator('.handy .saison').count();
  const da=await p.locator('.handy .kachel:not(.bald)').evaluateAll(l=>l.map(k=>k.dataset.welt));
  ok(saison===0 && da.join()==='einhorn,piraten,dino,ritter', 'Keine Saison-Kachel (Wichtel nur begonnen), spielbar sind nur Einhorn, Piraten, Dino und Drache ('+da.join()+')');
  await p.goto('http://localhost:8765/app/#/figur/kringel'); await p.waitForSelector('.figurreihe .fig-link b');
  const figuren=await p.locator('.figurreihe .fig-link b').allTextContents();
  ok(figuren.length>=4 && figuren.indexOf('Bommi')<0, 'Bommi nicht bei „Weitere Figuren“ ('+figuren.slice(0,3).join(', ')+')');
  ok(!pf.length, 'Keine Seitenfehler'+(pf.length?': '+pf.join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0); })();
