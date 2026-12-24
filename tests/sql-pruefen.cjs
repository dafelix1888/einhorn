// Was hält eine Datenbank-Änderung an? (UNICORN-414, gleiche Regeln wie scripts/migrationen.py im Repo Marketer, MAR-167)
// Kommentare zählen nicht, Text in Anführungszeichen schon (execute 'drop table …').
const HALT=[
  [/\bdrop\s+(table|schema|column|database|owned|type|domain|sequence|materialized\s+view|extension|role|user)\b/i, 'löscht'],
  [/\balter\s+table\b[^;]*\bdrop\s+(?!constraint\b|default\b|not\s+null\b|expression\b|identity\b)/i, 'löscht eine Spalte'],
  [/\bdrop\b[^;]*\bcascade\b/i, 'löscht alles, was daran hängt'],
  [/\btruncate\b/i, 'leert eine Tabelle'],
  [/\bdelete\s+from\b/i, 'löscht Zeilen'],
  [/\b(disable|no\s+force)\s+row\s+level\s+security\b/i, 'schaltet den Zeilen-Schutz ab'],
  // Lesen und Functions für Gäste sind in der App normal, Schreiben direkt in Tabellen nicht
  [/\bgrant\b[^;]*\b(all|insert|update|delete|truncate)\b[^;]*\bto\b[^;]*\b(anon|public)\b/i, 'lässt Fremde schreiben'],
  [/\b(create|alter)\s+(role|user)\b/i, 'ändert einen Datenbank-Zugang'],
  [/(^|;)\s*(begin|commit|rollback|start\s+transaction)\s*;/i, 'steuert die Transaktion selbst'],
  [/\b(concurrently|vacuum)\b/i, 'läuft nicht als ein Ganzes'],
];

function ohneKommentare(sql){
  let aus='', i=0; const n=sql.length;
  while(i<n){
    const c=sql[i], zwei=sql.slice(i,i+2);
    if(c==="'" || c==='"'){
      let j=i+1;
      while(j<n){ if(sql[j]===c){ if(sql[j+1]===c){ j+=2; continue; } break; } j++; }
      aus+=sql.slice(i,j+1); i=j+1;
    }else if(zwei==='--'){ const j=sql.indexOf('\n',i); i=j<0?n:j; }
    else if(zwei==='/*'){
      let tiefe=1; i+=2;
      while(i<n && tiefe){ const z=sql.slice(i,i+2); if(z==='/*'){ tiefe++; i+=2; } else if(z==='*/'){ tiefe--; i+=2; } else i++; }
      aus+=' ';
    }else{ aus+=c; i++; }
  }
  return aus;
}
const kurz=s=>s.replace(/\s+/g,' ').replace(/^[ ;]+|[ ;]+$/g,'').slice(0,80);

// Gründe zum Anhalten; leer = darf von selbst in die Datenbank.
function pruefen(sql){
  const code=ohneKommentare(sql), gruende=[];
  for(const [re,warum] of HALT){ const m=code.match(re); if(m) gruende.push(warum+': '+kurz(m[0])); }
  for(const b of code.split(';')) if(/^\s*update\s+\S/i.test(b) && !/\bwhere\b/i.test(b)) gruende.push('überschreibt alle Zeilen: '+kurz(b));
  for(const m of code.matchAll(/\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?("?[a-z0-9_]+"?)\s*\(/gi)){
    if(!new RegExp('alter\\s+table\\s+(only\\s+)?(public\\.)?'+m[1]+'\\s+enable\\s+row\\s+level\\s+security','i').test(code)) gruende.push('Tabelle ohne Zeilen-Schutz: '+m[1]);
  }
  return gruende;
}
module.exports={pruefen, ohneKommentare};
if(require.main===module){   // node tests/sql-pruefen.cjs supabase/migrations/<datei>.sql
  for(const f of process.argv.slice(2)){ const g=pruefen(require('fs').readFileSync(f,'utf8')); console.log(f+': '+(g.length?'hält an, '+g.join('; '):'darf durch')); }
}
