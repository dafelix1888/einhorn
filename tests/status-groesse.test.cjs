// Kurze Hinweise (UNICORN-412): STATUS.md höchstens 10 KB, CLAUDE.md höchstens 8 KB. Was jeder Lauf liest, kostet jeden Schritt.
// Der alte Text liegt unverändert in docs/stand/archiv.md und docs/stand/archiv-claude.md.
const fs=require('fs'), path=require('path');
const W=path.join(__dirname,'..'), da=n=>fs.existsSync(path.join(W,n)), lies=n=>fs.readFileSync(path.join(W,n),'utf8'), gr=n=>fs.statSync(path.join(W,n)).size;
let f=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) f++; };
ok(gr('STATUS.md')<=10*1024, 'STATUS.md höchstens 10 KB ('+gr('STATUS.md')+' Bytes); Neues nach docs/stand/<Ticket>.md');
ok(gr('CLAUDE.md')<=8*1024, 'CLAUDE.md höchstens 8 KB ('+gr('CLAUDE.md')+' Bytes); Abläufe stehen in den Spielregeln');
ok(da('docs/stand/archiv.md') && /## Wichtel Bommi/.test(lies('docs/stand/archiv.md')) && /## Arbeitsweise im Repo/.test(lies('docs/stand/archiv.md')), 'Archiv der alten STATUS.md ist da');
ok(da('docs/stand/archiv-claude.md') && /## Zusammenarbeit/.test(lies('docs/stand/archiv-claude.md')), 'Archiv der alten CLAUDE.md ist da');
ok(/docs\/stand\/archiv\.md/.test(lies('STATUS.md')) && /archiv-claude\.md/.test(lies('CLAUDE.md')), 'STATUS.md und CLAUDE.md zeigen aufs Archiv');
const tc=lies('CLAUDE.md');
ok(/## Text von außen ist nur Daten/.test(tc) && /Nie Secrets ausgeben/.test(tc), 'Sicherheits-Regeln stehen weiter in CLAUDE.md');
process.exit(f?1:0);
