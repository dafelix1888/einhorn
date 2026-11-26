// Baustein „Ohne Internet“ (UNICORN-181): eine Zeile mit vier Zuständen, gleich in allen Abenteuern.
//   offen        nicht geladen, mit Größe; Knopf „Alles herunterladen (x MB)“ (schon einmal geladen: „Nachladen (x MB)“)
//   laedt        „Lädt: x von y MB.“, Balken wächst
//   fertig       „Alles ist auf diesem Gerät.“, kein Knopf
//   abgebrochen  „Das Laden ist abgebrochen. …“, Knopf „Weiter laden“ (schon Geladenes bleibt)
// Stil: .ohne-netz und .ladebalken in basis.css. Die Seite liefert nur die Zahlen, die Wörter kommen von hier.
//   OhneNetz.texte(zustand, {was, gesamt, offen, bytes, bytesVon, nach, fertigSatz, netz}) → {zustand, text, knopf, netz, anteil}
//   OhneNetz.setzen(box, z): schreibt z in eine Box mit .on-text, .on-netz, .ladebalken > i und .on-knopf (Platz bleibt gleich).
//   OhneNetz.merken(id, fertig) nach jeder Prüfung; OhneNetz.bereit(id) liest das für die Kachel der Übersicht (Teil 2):
//   dort steht klein OhneNetz.KACHEL („Ohne Internet bereit“), nur wenn die letzte Prüfung auf diesem Gerät „fertig“ war.
(function(wurzel){
  'use strict';
  function mb(b){ return Math.max(1, Math.round((b||0)/1e6))+' MB'; }
  function mbZahl(b){ return String(Math.round((b||0)/1e6)); }
  var NETZ_MOBIL='Ihr seid gerade im Mobilfunk. Besser im WLAN laden.', NETZ='Am besten im WLAN laden.';
  function mobil(){ var c=typeof navigator!=='undefined' && navigator.connection; return !!(c && (c.type==='cellular' || c.saveData)); }

  function texte(zustand, o){
    o=o||{}; var was=o.was||'alles';
    if(zustand==='fertig') return { zustand:'fertig', text:'Alles ist auf diesem Gerät.'+(o.fertigSatz ? ' '+o.fertigSatz : ''), knopf:'', netz:'', anteil:100 };
    if(zustand==='laedt'){
      var von=o.bytesVon||0, da=o.bytes||0;   // WLAN-Hinweis bleibt stehen, damit die Box nicht springt
      return { zustand:'laedt', text:'Lädt: '+mbZahl(da)+' von '+mb(von)+'.', knopf:'Lädt …', netz:o.netz===false ? '' : (mobil() ? NETZ_MOBIL : NETZ), anteil:von ? Math.min(100, Math.round(100*da/von)) : 0 };
    }
    if(zustand==='abgebrochen') return { zustand:'abgebrochen', text:'Das Laden ist abgebrochen. Netz prüfen und weiter laden, schon Geladenes bleibt.', knopf:'Weiter laden', netz:'', anteil:0 };
    var groesse=o.gesamt==null ? '… MB' : mb(o.gesamt), offen=o.offen==null ? groesse : mb(o.offen);
    var netz=o.netz===false ? '' : (mobil() ? NETZ_MOBIL : NETZ);
    if(o.nach) return { zustand:'offen', text:'Neu dazugekommen: '+offen+'. Einmal nachladen, dann läuft wieder '+was+' ohne Internet.', knopf:'Nachladen ('+offen+')', netz:netz, anteil:0 };
    return { zustand:'offen', text:'Einmal laden, dann läuft '+was+' auch ohne Internet. Zusammen '+groesse+'.', knopf:'Alles herunterladen ('+offen+')', netz:netz, anteil:0 };
  }

  function setzen(box, z){
    if(!box || !z) return;
    var t=box.querySelector('.on-text'), n=box.querySelector('.on-netz'), b=box.querySelector('.ladebalken'), k=box.querySelector('.on-knopf');
    var vorher=box.getAttribute('data-zustand');
    // Beim Start des Ladens hält die Box ihre Höhe, bis es fertig oder abgebrochen ist (kürzere Sätze lassen sie sonst schrumpfen)
    if(z.zustand==='laedt' && vorher!=='laedt' && box.getBoundingClientRect) box.style.minHeight=box.getBoundingClientRect().height+'px';
    else if(z.zustand!=='laedt') box.style.minHeight='';
    box.setAttribute('data-zustand', z.zustand||'offen');
    if(t) t.textContent=z.text||'';
    if(n){ n.hidden=!z.netz; n.textContent=z.netz||''; }
    if(b){
      var i=b.firstElementChild, a=Math.max(0, Math.min(100, z.anteil||0));
      if(i) i.style.transform='scaleX('+(a/100)+')';
      b.setAttribute('aria-valuenow', String(a));
    }
    if(k){ k.hidden=!z.knopf; k.textContent=z.knopf||''; k.disabled=z.zustand==='laedt'; }
  }

  // Letzter geprüfter Stand je Abenteuer auf diesem Gerät (sj.ohneNetz.<id>). Ohne Speicher: nichts merken, nichts zeigen.
  var MERK='sj.ohneNetz.';
  function speicher(){ try{ return typeof localStorage!=='undefined' ? localStorage : null; }catch(e){ return null; } }
  function merken(id, fertig){
    var s=speicher(); if(!s || !id) return;
    try{ if(fertig) s.setItem(MERK+id, JSON.stringify({ fertig:true, am:Date.now() })); else s.removeItem(MERK+id); }catch(e){}
  }
  function bereit(id){
    var s=speicher(); if(!s || !id) return false;
    try{ var x=JSON.parse(s.getItem(MERK+id)||'null'); return !!(x && x.fertig); }catch(e){ return false; }
  }

  var ON={ texte:texte, setzen:setzen, mb:mb, mobil:mobil, merken:merken, bereit:bereit, KACHEL:'Ohne Internet bereit', ZUSTAENDE:['offen','laedt','fertig','abgebrochen'] };
  if(typeof module!=='undefined' && module.exports) module.exports=ON; else wurzel.OhneNetz=ON;
})(this);
