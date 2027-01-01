// Lädt das Thema (tour.json) und den Tourplan aus dem Planer, dann startet das Spiel.
//   spiel.html?thema=einhorn            Plan aus diesem Gerät (vom Planer gespeichert)
//   spiel.html?thema=einhorn&plan=…     Plan als geteilter Link, wird auf dem Gerät gespeichert
//   spiel.html?thema=einhorn&test=1     Station 1 ausprobieren: ohne Plan, Party, GPS, Kamera, nichts wird gespeichert (UNICORN-447)
(function(){
  'use strict';
  var q=new URLSearchParams(location.search);
  var thema=(q.get('thema')||'einhorn').replace(/[^a-z0-9-]/gi,'');
  var PLAN_KEY='sj.plan.'+thema, weiterZu='', TEST=q.get('test')==='1';
  if(!TEST && window.Konto && Konto.einloesen(thema)) return;      // ?k=… (geschützter Link): erst holen, dann neu laden

  function planAusCode(code){                // base64url → JSON (siehe planer.js: planCode)
    var b=code.replace(/-/g,'+').replace(/_/g,'/'); while(b.length%4) b+='=';
    var bin=atob(b), a=new Uint8Array(bin.length); for(var i=0;i<bin.length;i++) a[i]=bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(a));
  }
  function planLesen(){
    var p=null; if(TEST) return p;
    if(q.get('plan')){
      try{
        p=planAusCode(q.get('plan'));
        if(p.party && p.party.thema===thema){ var alt=null; try{ alt=JSON.parse(localStorage.getItem('sj.party.'+thema)||'null'); }catch(e){}   // Party-Angaben mitnehmen, Haken des Geräts behalten
          p.party.erledigt=(alt&&alt.erledigt)||{}; p.party.einkauf=(alt&&alt.einkauf)||{}; p.party.aufgebaut=(alt&&alt.aufgebaut)||{}; if(alt&&alt.server) p.party.server=alt.server; localStorage.setItem('sj.party.'+thema, JSON.stringify(p.party)); }
        var mitParty=!!p.party; delete p.party; localStorage.setItem(PLAN_KEY, JSON.stringify(p));
        if(mitParty && !q.has('probe') && window.Party && Party.tabletZiel && Party.tabletZiel(thema)==='bereit.html') weiterZu='bereit.html?thema='+thema;   // Tablet-Link ohne Server: zuerst „Startklar“ (UNICORN-446)
      }catch(e){ p=null; }
      try{ q.delete('plan'); history.replaceState(null,'',location.pathname+'?'+q.toString()+location.hash); }catch(e){}
    }
    if(!p){ try{ p=JSON.parse(localStorage.getItem(PLAN_KEY)||'null'); }catch(e){ p=null; } }
    return p && p.thema===thema ? p : null;
  }
  function fuellen(t, w){ return String(t).replace(/\{(\w+)\}/g, function(m,k){ return w[k]!=null ? w[k] : m; }); }

  function anwenden(tour, plan, config){
    var tp={stand:'', punkteCode:null, variante:null, erz:null, erzStand:'', liveUrl:config.liveUrl||''};
    if(TEST) testVorbereiten(tour, tp);
    if(window.Party && Party.materialFest){ var pa=TEST ? tp.testParty : Party.lesen(thema); tp.material=Party.spielMaterial ? Party.spielMaterial(pa, tour) : Party.material(pa, tour); tp.matFest=Party.materialFest(pa, tour); }   // Material-Variante (UNICORN-272): feste Texte der Variante
    var kinder=(plan && plan.kinder) || tour.kinder.standard;
    function liste(l){ return l.map(function(g){ return {t:g.t, items:g.items.map(function(x){ return fuellen(x,{kinder:kinder}); })}; }); }
    tour.vorbereitung.gemeinsam=liste(tour.vorbereitung.gemeinsam);
    var vl=tour.vorbereitung.liste||{}; Object.keys(vl).forEach(function(k){ ['vorher','mit'].forEach(function(g){ (vl[k][g]||[]).forEach(function(i){ i.x=fuellen(i.x,{kinder:kinder}); if(i.ding!=null) i.ding=fuellen(i.ding,{kinder:kinder}); }); }); (vl[k].stationen||[]).forEach(function(r){ r.d.forEach(function(i){ i.x=fuellen(i.x,{kinder:kinder}); if(i.ding!=null) i.ding=fuellen(i.ding,{kinder:kinder}); }); }); });
    ['noetig','extras'].forEach(function(k){ (tour.vorbereitung[k]||[]).forEach(function(x){ x.x=fuellen(x.x,{kinder:kinder}); }); });
    Object.keys(tour.vorbereitung.variante).forEach(function(k){ tour.vorbereitung.variante[k]=liste(tour.vorbereitung.variante[k]); });
    tour.gaben.forEach(function(g){ g.wie=fuellen(g.wie,{kinder:kinder}); });
    if(plan){
      tp.stand=plan.stand||''; tp.variante=plan.variante||null;   // liveUrl nur aus config.json, nie aus einem Plan oder Link (UNICORN-572)
      tp.erz=plan.erz||null; tp.erzSelbst=!!plan.erzSelbst; tp.erzStand=plan.erzStand||'';        // Erzähler aus der Party (UNICORN-54)
      var st=plan.stationen||[], code=[];
      tour.stationen.forEach(function(s,i){
        var p=st[i]; if(i===0) return;
        code.push(p && typeof p.lat==='number' ? [p.lat,p.lng] : null);
        if(!p) return;
        if(p.name){ s.name=p.name; s.wo=p.wo||''; }   // geplanter Ort hat Vorrang, die feste Ortszeile stammt vom Original (UNICORN-78)
        else if(p.wo) s.wo=p.wo;
        if(s.ansage && (p.an || p.zu)) s.ansageText=fuellen(s.ansage,{an:p.an||p.zu, zu:p.zu||p.an});
      });
      if(code.some(Boolean)) tp.punkteCode=JSON.stringify(code);
    }
    return tp;
  }
  // Ausprobieren: „Ganz digital“, damit niemand etwas in der Hand haben muss. Das Team-Foto fällt weg, sonst fragt der Browser nach der Kamera.
  function testVorbereiten(tour, tp){
    tp.test=true; tp.testParty={format:1, thema:thema, material:'digital', ort:'draussen', ausdrucke:true, kinder:tour.kinder.standard, erledigt:{}, einkauf:{}};
    var d=tour.stationen[0].digital; if(!d || !d.teamfoto) return;
    var t=String(d.task||''), i=t.indexOf('„'+d.teamfoto.go+'“'); delete d.teamfoto;
    if(i>=0){ var von=t.lastIndexOf('. ', i)+2, bis=t.indexOf('. ', i); d.task=t.slice(0, von<2 ? 0 : von)+(bis<0 ? '' : t.slice(bis+2)); }   // den Satz zum Team-Foto auch
  }
  function fehler(e){                          // ein Satz ohne Fachwort und „Noch einmal versuchen“, rohe Meldung nur an fehler.js (UNICORN-182)
    var m=String(e && (e.message||e) || ''), weg=navigator.onLine===false || /Failed to fetch|NetworkError|Load failed/i.test(m);
    if(!weg){ try{ if(window.FehlerMelden) FehlerMelden('Spiel laden: '+m.slice(0,280), 'tour-laden.js'); }catch(x){} }
    var satz=weg ? 'Ohne Internet lässt sich die Tour hier noch nicht öffnen.' : 'Die Tour lässt sich gerade nicht öffnen.';
    var text=weg ? 'Öffnet sie einmal mit Internet, danach geht sie auch ohne.' : 'Versucht es bitte noch einmal.';
    document.body.innerHTML='<main class="zustand-fehler" role="alert" style="font:19px/1.45 system-ui,sans-serif;padding:32px;max-width:32rem;margin:auto"><h1>'+satz+'</h1><p>'+text+'</p>'+
      '<p><button type="button" id="nochmal" style="font:inherit;font-weight:700;min-height:48px;padding:0 20px;border-radius:999px;border:0;cursor:pointer">Noch einmal versuchen</button></p>'+
      '<p><a href="'+(window.Weg?Weg.heim():'/einhorn/')+'">Zurück</a></p></main>';
    var b=document.getElementById('nochmal'); if(b) b.onclick=function(){ location.reload(); };
  }
  function json(u){ return fetch(u,{cache:'no-cache'}).then(function(r){ if(!r.ok) throw new Error(u+': HTTP '+r.status); return r.json(); }); }
  function bilder(){                           // Bilder der Stationen gehören zum Thema (UNICORN-247): themen/<thema>/bilder.js füllt PIC und SPUR
    return new Promise(function(fertig){
      var s=document.createElement('script'); s.src='themen/'+thema+'/bilder.js';
      s.onload=fertig; s.onerror=fertig;       // ein Thema ohne eigene Bilder startet trotzdem
      document.head.appendChild(s);
    });
  }

  try{ if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('sw.js'); }catch(e){}
  Promise.all([
    json('themen/'+thema+'/tour.json'),
    json('config.json')['catch'](function(){ return {}; }),
    bilder()
  ]).then(function(r){
    var tour=r[0], plan=planLesen(); if(weiterZu){ location.replace(weiterZu); return; }
    var tp=anwenden(tour, plan, r[1]||{});
    window.__TOUR=tour; window.__TPLAN=tp;
    window.__START(tour, tp);
  })['catch'](fehler);
})();
