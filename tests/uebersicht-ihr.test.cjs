// Übersicht spricht mit „ihr“ wie die Abenteuer (UNICORN-214, HPM-2 Regel D1). Bommi steht bei „Charaktere“.
// Solange Wichtel in der Saison-Kachel steht, zählt „Jetzt spielbar“ ihn nicht mit (Einhorn, Piraten, Dino und Drache = 4, UNICORN-286).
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
  ok(/Tippt drauf und schaut, was kommt\./.test(handy), '„Bald“: „Tippt drauf und schaut, was kommt.“');
  ok(await p.getAttribute('#suche','placeholder')==='Welches Abenteuer sucht ihr?', 'Suche: „Welches Abenteuer sucht ihr?“');
  const saison=await p.locator('.handy .saison').count();
  const sk=(await p.textContent('.start-k')).trim();
  ok(saison===0 && /Jetzt spielbar/.test(sk) && /(^|\D)4 Abenteuer/.test(sk), 'Keine Saison-Kachel (Wichtel nur begonnen), „Jetzt spielbar“ zählt nur Einhorn, Piraten, Dino und Drache: „4 Abenteuer“ ('+sk+')');
  const figuren=await p.locator('.handy .figurreihe .fig-link b').allTextContents();
  ok(figuren.length>=4 && figuren.indexOf('Bommi')<0, 'Bommi nicht bei „Charaktere“ ('+figuren.slice(0,3).join(', ')+')');
  ok(!pf.length, 'Keine Seitenfehler'+(pf.length?': '+pf.join(' | '):''));
  await b.close(); console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0); })();
