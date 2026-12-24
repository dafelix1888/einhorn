// Datenschutz: Satz zum gemeinsamen Stimmen-Speicher für Vornamen (UNICORN-303, ADR-28, LEG-4 Nr. 8).
// Gesprochene Vornamen bleiben dauerhaft im Speicher stimm_cache, ohne Bezug zu Party oder Konto. Das muss in der Datenschutzerklärung stehen,
// solange die Funktion „namen“ in den Speicher schreibt. Ohne Browser und ohne Netz.
const fs=require('fs'), path=require('path');
let fehler=0; const ok=(b,t)=>{ console.log((b?'ok   ':'FEHL ')+t); if(!b) fehler++; };
const ds=fs.readFileSync(path.join(__dirname,'..','app','datenschutz.html'),'utf8');
const fn=fs.readFileSync(path.join(__dirname,'..','supabase','functions','namen','index.ts'),'utf8');
const eleven=(ds.match(/<li><b>ElevenLabs<\/b>[\s\S]*?<\/li>/)||[''])[0];
ok(/stimm_cache/.test(fn), 'Funktion „namen“ nutzt den gemeinsamen Speicher (sonst diesen Test anpassen)');
ok(/dauerhaft/.test(eleven) && /gemeinsamen Speicher/.test(eleven), 'Abschnitt ElevenLabs: Aufnahme bleibt dauerhaft im gemeinsamen Speicher');
ok(/ohne Bezug zu eurer Party, eurem Konto oder einer Person/.test(eleven), 'Abschnitt ElevenLabs: ohne Bezug zu Party, Konto oder Person');
ok(/anderen Familien mit gleichem Namen/.test(eleven), 'Abschnitt ElevenLabs: auch anderen Familien vorgespielt');
ok(/Verknüpfung zu eurer Party löschen wir mit der Party/.test(eleven), 'Abschnitt ElevenLabs: Verknüpfung geht mit der Party');
ok(/Aussprache/.test(eleven), 'Abschnitt ElevenLabs: Schreibweise für die Aussprache genannt');
console.log(fehler?fehler+' Fehler':'alles gut'); process.exit(fehler?1:0);
