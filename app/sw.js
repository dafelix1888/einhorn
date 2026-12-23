// Schnitzeljagd: hält Spiel, Thema, Stimmen und Funkel in 3D für unterwegs ohne Empfang bereit.
var CACHE='schnitzeljagd-v351';
<<<<<<< HEAD
var DATEIEN=['./','./spiel.html','./tour-laden.js','./config.json','./themen/index.json','./themen/einhorn/tour.json','./themen/einhorn/bilder.js','./themen/einhorn/cover.svg','./themen/einhorn/figuren/funkel.svg','./themen/einhorn/figuren/kakapups.svg','./stil.css','./planer.html','./planer.js','./planer-kern.js','./spielart.js','./erzaehler.js','./themen/einhorn/spielart/draussen.svg','./themen/einhorn/spielart/drinnen.svg','./themen/einhorn/spielart/hinweise.svg','../stimmen/pakete/einhorn-basis.json','../stimmen/pakete/einhorn-kakapups.json','./party.html','./party.js','./partner.js','./konto.js','./namen-kern.js','./namen.js','./landing.html','./funkel-buehne.js','./danke.html','./bescheid.js','./recht.js','./einfuehrung.js','./weg.js','./weitermachen.js','./fehler.js','./impressum.html','./datenschutz.html','./schrift/baloo2.woff','./schrift/atkinson-regular.woff','./schrift/atkinson-bold.woff','./bereit.html','./vorausgeher.html','./einladung.html','./druck.html','./qr.js','./dunkel.css','./basis.css','./bewegung.js','./welt.js','./kopf.js','./zustand.js','./ohne-netz.js','./zum-drucken.js','./papier.html','./papier-kern.js','./themen/einhorn/papier.json','./themen/piraten/papier.json','../funkel3d.js','../three.module.min.js','./buch.js','./buch.css','./kino.js','./wichtel.webmanifest','./symbol/wichtel-180.png','./symbol/wichtel-192.png'];
=======
var DATEIEN=['./','./spiel.html','./tour-laden.js','./config.json','./themen/index.json','./themen/einhorn/tour.json','./themen/einhorn/bilder.js','./themen/einhorn/cover.svg','./themen/einhorn/figuren/funkel.svg','./themen/einhorn/figuren/kakapups.svg','./stil.css','./planer.html','./planer.js','./planer-kern.js','./spielart.js','./erzaehler.js','./themen/einhorn/spielart/draussen.svg','./themen/einhorn/spielart/drinnen.svg','./themen/einhorn/spielart/hinweise.svg','../stimmen/pakete/einhorn-basis.json','../stimmen/pakete/einhorn-kakapups.json','./party.html','./party.js','./partner.js','./konto.js','./namen-kern.js','./namen.js','./landing.html','./funkel-buehne.js','./danke.html','./bescheid.js','./recht.js','./einfuehrung.js','./weg.js','./weitermachen.js','./fehler.js','./impressum.html','./datenschutz.html','./schrift/baloo2.woff','./schrift/atkinson-regular.woff','./schrift/atkinson-bold.woff','./bereit.html','./vorausgeher.html','./einladung.html','./druck.html','./qr.js','./dunkel.css','./basis.css','./bewegung.js','./welt.js','./kopf.js','./zustand.js','./ohne-netz.js','./zum-drucken.js','./papier.html','./papier-kern.js','./themen/einhorn/papier.json','../funkel3d.js','../three.module.min.js','./buch.js','./buch.css','./kino.js','./wichtel.webmanifest','./symbol/wichtel-180.png','./symbol/wichtel-192.png'];
>>>>>>> 424f84a (UNICORN-358: Service Worker v350 nach Rebase)
// Umgeleitete Antworten (z. B. /app/index.html → /app/) dürfen nicht an eine Seitennavigation gehen,
// sonst brechen Safari und Chrome mit ERR_FAILED ab (PBIM-19). Deshalb ohne Umleitungs-Kennung neu verpacken.
function sauber(r){
  if(!r || !r.redirected) return r;
  return r.blob().then(function(b){ return new Response(b, {status:r.status, statusText:r.statusText, headers:r.headers}); });
}
// Wichtel Bommi (UNICORN-145): „Alles herunterladen“ legt die Dateien in einen eigenen Speicher (wichtel-laden.js), der beim
// Versionswechsel bleibt. Ohne Netz zuerst der eigene Vorrat, dann alle anderen Speicher.
function vorrat(c, req){ return c.match(req, {ignoreSearch:true}).then(function(h){ return h || caches.match(req, {ignoreSearch:true}); }); }
// Videos und Ton fragt der Browser stückweise an (Range). Aus dem Speicher kommt die ganze Datei, daraus das Stück schneiden,
// sonst spielt Safari das Video ohne Netz nicht ab.
function teil(r, range){
  var m=/^bytes=(\d*)-(\d*)$/.exec(String(range).trim()); if(!m || (m[1]==='' && m[2]==='')) return r;
  return r.blob().then(function(b){
    var n=b.size, von, bis;
    if(m[1]===''){ von=Math.max(0, n-(+m[2])); bis=n-1; } else { von=+m[1]; bis=m[2]==='' ? n-1 : Math.min(+m[2], n-1); }
    if(von>=n || von>bis) return new Response(null, {status:416, headers:{'Content-Range':'bytes */'+n}});
    return new Response(b.slice(von, bis+1), {status:206, statusText:'Partial Content', headers:{'Content-Type':r.headers.get('Content-Type')||'', 'Content-Range':'bytes '+von+'-'+bis+'/'+n, 'Content-Length':String(bis-von+1), 'Accept-Ranges':'bytes'}});
  });
}
self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(DATEIEN.map(function(u){ return fetch(u, {cache:'no-cache'}).then(sauber).then(function(r){ if(r.ok) return c.put(u, r); })['catch'](function(){}); }));
  }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k.indexOf('schnitzeljagd-')===0 && k!==CACHE; }).map(function(k){ return caches['delete'](k); })); }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e){
  var url=new URL(e.request.url);
  if(e.request.method!=='GET' || url.origin!==location.origin) return;     // Karten, OSM und Worker gehen immer direkt ins Netz
  var frisch = /\.(html|json|js|css)$/.test(url.pathname) || url.pathname.endsWith('/');   // Seiten, Daten, Skripte und Stile immer zusammen aktuell, sonst passt neues HTML nicht zum alten Stil
  if(frisch){                                  // erst Netz (neue Fassung), nach 4 s oder ohne Empfang Vorrat
    e.respondWith(caches.open(CACHE).then(function(c){
      // no-cache: beim Server nachfragen statt den Browser-Zwischenspeicher (bis 10 Min.) zu nehmen, sonst passt neues HTML nicht zum alten Skript
      var netz=fetch(url.href, {cache:'no-cache', credentials:'same-origin'}).then(sauber).then(function(r){ if(r.ok) c.put(e.request, r.clone()); return r; });
      var spaeter=new Promise(function(ok){ setTimeout(ok, 4000); }).then(function(){ return vorrat(c, e.request); });
      return Promise.race([netz['catch'](function(){ return vorrat(c, e.request); }), spaeter.then(function(h){ return h || netz; })])
        .then(function(r){ return r || netz; });
    }));
  } else {
    var range=e.request.headers.get('range');
    e.respondWith(caches.match(e.request).then(function(hit){
      if(hit && range && hit.status===200) return teil(hit, range);
      var netz=fetch(e.request).then(sauber).then(function(r){ if(r.status===200){ var k=r.clone(); caches.open(CACHE).then(function(c){ c.put(e.request, k); })['catch'](function(){}); } return r; })['catch'](function(){ return hit; });
      return hit || netz;
    }));
  }
});
