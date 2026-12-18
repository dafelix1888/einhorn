// Hänger festhalten (UNICORN-329): Eine absichtlich hängende Adresse liefert Adresse, Startzeit, Dauer, Status und cf-ray,
// bekommt genau einen neuen Versuch und steht danach in „fehler“ (hier abgefangen, nichts geht ins Netz).
const http=require('http');
const { chromium }=require('playwright');
let fehler=0; const ok=(c,t)=>{ console.log((c?'ok   ':'FEHLER ')+t); if(!c) fehler++; };
const H=require('./haenger.cjs'), { holen }=require('./live-pruefung.cjs');
const zahl={};
const srv=http.createServer((q,r)=>{
  const u=q.url.split('?')[0]; const n=zahl[u]=(zahl[u]||0)+1;
  const gut=(typ,t)=>{ r.writeHead(200,{'content-type':typ}); r.end(t); };
  if(u==='/stumm') return;                                       // nie eine Antwort
  if(u==='/halb'){ r.writeHead(200,{'content-type':'text/html','cf-ray':'abc123-HAM'}); r.write('<html>'); return; }   // Kopf kommt, Inhalt nicht
  if(u==='/einmal' && n===1) return;                             // hängt nur beim ersten Mal
  if(u==='/bild.png' && n===1) return;
  if(u==='/seite') return gut('text/html','<html><body><img src="/bild.png">da</body></html>');
  gut('text/html','<html>ok</html>');
});
(async()=>{
  await new Promise(r=>srv.listen(0,r)); const B='http://localhost:'+srv.address().port;
  const post=[]; const neu=()=>H.sammler({seite:'/live-pruefung', quelle:'test', an:true, senden:async(seite,meldung)=>{ post.push({seite,meldung}); }});
  const O={zeit:400, pause:50};

  let S=neu(), r=await holen(B+'/stumm', true, {...O, sammler:S});
  ok(r.status===0 && /Zeitüberschreitung, auch beim zweiten Versuch/.test(r.fehler), 'Hängt zweimal: bleibt rot');
  ok(zahl['/stumm']===2, 'Genau ein neuer Versuch ('+zahl['/stumm']+' Abrufe)');
  ok(/\/stumm · Start \d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z · 0\.\d s · keine Antwort/.test(r.fehler), 'Angaben: Adresse, Startzeit (UTC), Dauer');
  ok(post.length===2 && post.every(p=>/^Hänger: /.test(p.meldung)), 'Beide Hänger gehen an „fehler“');

  post.length=0; S=neu(); r=await holen(B+'/halb', true, {...O, sammler:S});
  ok(/Status 200, cf-ray abc123-HAM, Inhalt kam nicht zu Ende/.test(r.fehler), 'Antwort angefangen: Status und cf-ray stehen dabei');

  post.length=0; S=neu(); r=await holen(B+'/einmal', true, {...O, sammler:S});
  ok(r.status===200 && r.hinweis===' · Hänger, zweiter Versuch ok', 'Zweiter Versuch klappt: grün mit Hinweis');
  ok(post.length===1 && /\/einmal/.test(post[0].meldung), 'Auch dann steht der Hänger in „fehler“');

  post.length=0; r=await holen(B+'/gut', true, {...O, sammler:neu()});
  ok(r.status===200 && !r.hinweis && !post.length && zahl['/gut']===1, 'Ohne Hänger: ein Abruf, keine Meldung');
  r=await holen('http://localhost:1/', true, {...O, sammler:neu()});
  ok(r.status===0 && !post.length && !/Zeitüberschreitung/.test(r.fehler), 'Anderer Fehler: kein neuer Versuch, kein Hänger');

  // Generalprobe: Seite wartet auf eine Datei, die hängt → die Datei wird genannt, nicht nur die Seite
  const b=await chromium.launch(), p=await (await b.newContext()).newPage();
  S=neu(); post.length=0; const w=H.seiteBeobachten(p, S, {pause:50});
  r=await p.goto(B+'/seite?pruefung=praxis', {timeout:2000});
  ok(r.ok() && zahl['/seite']===2, 'Generalprobe: goto klappt beim zweiten Versuch');
  ok(S.liste.length===1 && /\/bild\.png · Start/.test(S.liste[0]) && post.length===1, 'Generalprobe: nennt die hängende Datei ('+S.liste[0]+')');
  ok(!w.haengend(0).length, 'Danach ist nichts mehr offen');
  S.liste.length=0; let wurf=null; try{ await p.request.fetch(B+'/stumm', {method:'HEAD', timeout:300}); }catch(e){ wurf=e; }
  ok(wurf && H.istZeit(wurf) && S.liste.length===1 && zahl['/stumm']===4, 'Generalprobe: Datei-Abruf hängt zweimal, Grenze gilt je Datei, bleibt rot');
  await b.close(); srv.closeAllConnections(); srv.close();
  console.log(fehler?fehler+' FEHLER':'ALLES OK'); process.exit(fehler?1:0);
})();
