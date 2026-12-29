// Randfälle gehören zu jeder Änderung (Felix, 29.12.2026, UNICORN-510). Läuft im Grundcheck an jedem Pull Request, ohne Browser.
// Jede neue Datei docs/stand/<Ticket>.md nennt in einer Zeile „**Randfälle:**“ den Test dazu oder „keine, weil …“.
// Liste der Fragen: docs/randfaelle.md. Die Dateien von vor dieser Regel stehen in ALT und bleiben, wie sie sind; dort kommt nichts dazu.
const fs=require('fs'), path=require('path');
const W=path.join(__dirname,'..'), lies=n=>fs.readFileSync(path.join(W,n),'utf8'), da=n=>fs.existsSync(path.join(W,n));
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
const ALT=new Set(('MAR-188 PBIM-69 PBIM-72 PBIM-74 '+('336 378 384-387 389-407 409-415 417 419-421 426-436 438-451 453-459 464 465 477-479 482 483 486 491 492 494-497 502-508'
  .split(' ').flatMap(x=>{ const [a,b]=x.split('-').map(Number); return Array.from({length:(b||a)-a+1}, (_,i)=>'UNICORN-'+(a+i)); }).join(' '))).split(' '));

// '' = in Ordnung, sonst der Satz, was fehlt
function pruefen(text, testDa){
  const z=(/^[\s>*-]*\*\*Randfälle:\*\*[ \t]*(.*)$/m.exec(text)||[])[1];
  if(z===undefined) return 'Zeile „**Randfälle:**“ fehlt';
  const grund=/^keine, weil (.+)/i.exec(z.trim());
  if(grund) return grund[1].trim().length>=10 ? '' : 'nach „keine, weil“ fehlt der Grund';
  const tests=z.match(/tests\/[\w/-]+\.test\.cjs/g)||[];
  if(!tests.length) return 'kein Test genannt (tests/….test.cjs), auch nicht „keine, weil …“';
  const weg=tests.filter(t=>!testDa(t)); return weg.length ? 'Test gibt es nicht: '+weg.join(', ') : '';
}

// Die Prüfung selbst
const gibt=t=>t==='tests/a.test.cjs';
ok(!pruefen('# X\n\n- **Randfälle:** leer, zwei Tabs (`tests/a.test.cjs`)\n', gibt), 'Zeile mit Test gilt');
ok(!pruefen('**Randfälle:** keine, weil nur ein Bild getauscht ist', gibt), '„keine, weil …“ mit Grund gilt');
ok(pruefen('# X\n- **Test:** `tests/a.test.cjs`', gibt) && pruefen('', gibt), 'Ohne Zeile: rot');
ok(pruefen('**Randfälle:** alles geprüft', gibt) && pruefen('**Randfälle:**\ntests/a.test.cjs', gibt), 'Ohne Test und ohne Grund: rot');
ok(pruefen('**Randfälle:** keine', gibt) && pruefen('**Randfälle:** keine, weil so', gibt), '„keine“ ohne richtigen Grund: rot');
ok(/gibt es nicht/.test(pruefen('**Randfälle:** `tests/b.test.cjs`', gibt)), 'Genannter Test fehlt im Repo: rot');

// Alle neuen Dateien
const neu=fs.readdirSync(path.join(W,'docs/stand')).filter(n=>/^[A-Z]+-\d+\.md$/.test(n) && !ALT.has(n.replace('.md','')));
neu.forEach(n=>{ const m=pruefen(lies('docs/stand/'+n), da); ok(!m, 'docs/stand/'+n+(m ? ': '+m+'. So geht es: docs/randfaelle.md' : ': Randfälle genannt')); });
ok(ALT.size<=110, 'Liste der alten Dateien wächst nicht ('+ALT.size+')');

// Die Liste der Fragen stimmt noch
const l=lies('docs/randfaelle.md'), genannt=[...new Set(l.split('## Die Fragen')[1].match(/tests\/[\w/-]+\.test\.cjs/g)||[])], fehlt=genannt.filter(t=>!da(t));
ok(genannt.length>=10 && !fehlt.length, 'docs/randfaelle.md nennt nur Tests, die es gibt'+(fehlt.length ? ' (fehlt: '+fehlt.join(', ')+')' : ''));
const fragen=l.split('\n').filter(z=>/^\| \d+ \|/.test(z)); ok(fragen.length>=11 && fragen.every(z=>/tests\//.test(z)), 'Jede Frage hat einen Test ('+fragen.length+' Fragen)');
ok(/docs\/randfaelle\.md/.test(lies('CLAUDE.md')) && /\*\*Randfälle:\*\*/.test(lies('docs/stand/README.md')), 'CLAUDE.md und docs/stand/README.md zeigen darauf');
console.log(f ? f+' FEHLER' : 'ALLES OK'); process.exit(f?1:0);
