// Weitermachen (UNICORN-346, HPM-2 A9): je Abenteuer merken, wann es zuletzt benutzt wurde, und für alle Seiten
// die letzte Stelle jedes begonnenen Abenteuers liefern, zuletzt Benutztes zuerst.
// Gemerkt wird beim Öffnen einer Eltern-Seite (Planer, Party, Wichtel) in sj.zuletzt: { <thema>: <Zeit in ms> }.
// Adressen sind relativ zu /app/. Startadresse, Übersicht und Landingpages nutzen liste() (UNICORN-347, MAR-150).
(function(wurzel){
  'use strict';
  var ZULETZT='sj.zuletzt';
  function speicher(){ try{ return wurzel.localStorage || null; }catch(e){ return null; } }
  function lies(k){ var s=speicher(); if(!s) return null; try{ return JSON.parse(s.getItem(k)||'null'); }catch(e){ return null; } }
  function gueltig(id){ return typeof id==='string' && /^[a-z0-9-]+$/.test(id); }
  function zeiten(){ var z=lies(ZULETZT); return z && typeof z==='object' && !Array.isArray(z) ? z : {}; }
  function merken(id, jetzt){
    if(!gueltig(id)) return;
    var s=speicher(); if(!s) return;
    var z=zeiten(); z[id]=+(jetzt||Date.now());
    try{ s.setItem(ZULETZT, JSON.stringify(z)); }catch(e){}
  }
  function heute(){ var d=new Date(); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
  // Wichtel begonnen: nach „Los geht's“ (Schritt > 0) oder schon etwas gespielt.
  function wichtel(){
    var w=lies('sj.wichtel'), g=lies('sj.wichtel.gespielt')||[];
    if(!(w && +w.schritt>0) && !(Array.isArray(g) && g.length)) return null;
    var text='Begonnen', W=wurzel.WichtelKern;
    if(W && W.stand){ try{ var st=W.stand(w, g, heute()); if(st && st.text) text=st.text; }catch(e){} }
    return { id:'wichtel', titel:'Wichtel Bommi', text:text, adresse:'wichtel.html' };
  }
  // Schatzsuchen: mit Party oder begonnener Route (mehr als eine Station) weiter auf der Party-Seite.
  function schatzsuchen(){
    var s=speicher(), l=[], ids=[]; if(!s) return l;
    try{
      for(var i=0;i<s.length;i++){ var k=s.key(i), m=/^sj\.(party|plan)\.([a-z0-9-]+)$/.exec(k||''); if(m && ids.indexOf(m[2])<0) ids.push(m[2]); }
    }catch(e){ return l; }
    // Feste Reihenfolge wie bisher, wenn nichts gemerkt ist: erst Abenteuer mit Party, dann mit Route.
    var mitParty=[], mitRoute=[];
    ids.forEach(function(id){
      var pa=lies('sj.party.'+id), pl=lies('sj.plan.'+id);
      if(pa && pa.thema) mitParty.push({ id:id, text:'Party geplant', adresse:'party.html?thema='+id });
      else if(pl && pl.stationen && pl.stationen.length>1) mitRoute.push({ id:id, text:'Route geplant · als Nächstes: Party', adresse:'party.html?thema='+id });
    });
    return mitParty.concat(mitRoute);
  }
  // Alle begonnenen Abenteuer mit letzter Stelle, zuletzt Benutztes zuerst. Ohne gemerkte Zeit: Party, Route, Wichtel.
  function liste(){
    var z=zeiten(), l=schatzsuchen(), w=wichtel(); if(w) l.push(w);
    l.forEach(function(x, i){ x.zeit=+z[x.id]||0; x.rang=i; });
    l.sort(function(a,b){ return (b.zeit-a.zeit) || (a.rang-b.rang); });
    l.forEach(function(x){ delete x.rang; });
    return l;
  }
  function erstes(){ return liste()[0] || null; }
  // Beim Öffnen einer Eltern-Seite von selbst merken.
  function seite(){
    try{
      var p=wurzel.location && wurzel.location.pathname || '';
      if(/\/wichtel\.html$/.test(p)) return 'wichtel';
      if(/\/(planer|party)\.html$/.test(p)) return new URLSearchParams(wurzel.location.search).get('thema') || 'einhorn';
    }catch(e){}
    return null;
  }
  var WM={ merken:merken, liste:liste, erstes:erstes, seite:seite, ZULETZT:ZULETZT };
  if(typeof module!=='undefined' && module.exports) module.exports=WM;
  else {
    wurzel.Weitermachen=WM; var s=seite();
    if(s){
      // Wechsel zu einem anderen Abenteuer (UNICORN-350): zuletzt benutzt war ein anderes. Gemeldet nach dem Laden, wenn Konto.mkMelden da ist.
      var z=zeiten(), von=null, t=0; for(var k in z) if(gueltig(k) && +z[k]>t){ t=+z[k]; von=k; }
      merken(s);
      if(von && von!==s && wurzel.addEventListener) wurzel.addEventListener('load', function(){
        var K=wurzel.Konto; if(K && K.mkMelden) try{ K.mkMelden('abenteuer_gewechselt', {thema:s, von:von, nach:s}); }catch(e){}
      });
    }
  }
})(this);
