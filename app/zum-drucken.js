// Baustein „Zum Ausdrucken“ (UNICORN-181, Teil 2): je Abenteuer eine Liste mit gleichen Zeilen, gleich in allen Abenteuern.
//   Jede Zeile: Name, Seitenzahl, rechts „Öffnen“ (Link zur Druckseite oder zum PDF) oder „Drucken“ (Knopf, die Seite druckt selbst).
//   ZumDrucken.html([{ id, name, seiten, seitenText, href, aktion:'oeffnen'|'drucken' }]) → '<ul class="zum-drucken">…</ul>'
//   seiten: Zahl („1 Seite“, „8 Seiten“); seitenText ersetzt das, z. B. „1 Seite je Kind“.
//   „Öffnen“ öffnet ein PDF in einem neuen Tab, eine Druckseite der App im selben Tab (neu:false).
// Stil: .zum-drucken in basis.css. Die Wörter kommen nur von hier.
(function(wurzel){
  'use strict';
  var WORT={ oeffnen:'Öffnen', drucken:'Drucken' };
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function seitenText(z){
    if(z.seitenText) return z.seitenText;
    var n=Math.max(1, Math.round(+z.seiten||1));
    return n===1 ? '1 Seite' : n+' Seiten';
  }
  function zeile(z){
    var aktion=z.aktion==='drucken' ? 'drucken' : 'oeffnen', id=z.id ? ' id="'+esc(z.id)+'"' : '';
    var label=' aria-label="'+esc(WORT[aktion]+': '+z.name)+'"';
    var knopf=aktion==='drucken'
      ? '<button class="knopf leer klein zd-knopf" type="button"'+id+label+'>'+WORT.drucken+'</button>'
      : '<a class="knopf leer klein zd-knopf"'+id+label+' href="'+esc(z.href||'#')+'"'+(z.neu===false ? '' : ' target="_blank" rel="noopener"')+'>'+WORT.oeffnen+'</a>';
    return '<li class="zd-zeile"><span class="zd-text"><b>'+esc(z.name)+'</b><small>'+esc(seitenText(z))+'</small></span>'+knopf+'</li>';
  }
  function html(liste){ return '<ul class="zum-drucken">'+(liste||[]).map(zeile).join('')+'</ul>'; }

  var ZD={ html:html, seitenText:seitenText, WORT:WORT };
  if(typeof module!=='undefined' && module.exports) module.exports=ZD; else wurzel.ZumDrucken=ZD;
})(this);
