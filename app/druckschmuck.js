// Schmuck für Einladung und Urkunde (UNICORN-434): Rahmen, Band, Landschaft, Figur und Siegel wie auf der gedruckten Schatzkarte.
// Braucht schatzkarte-welten.js und schatzkarte-kern.js. Genutzt von druck.html und danke.html.
//   var s=Druckschmuck(thema, papierJson.karte oder null, eintrag aus themen/index.json);
//   s.rahmen(b, h) · s.szene(nr) · s.band(text, …) · s.figurTag() · s.siegel() · s.urkunde() → ein SVG 210 × 280 ohne Namen
// Ohne Welt (z. B. Prüf-Abenteuer): Pergament und das Bild aus dem Katalog.
(function(wurzel){
  'use strict';
  function esc(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function Druckschmuck(thema, karte, info){
    var nr=0, SchatzWelten=wurzel.SchatzWelten, SchatzKarte=wurzel.SchatzKarte;
    function wk(){ var n=(karte && karte.welt)||'pergament', W=SchatzWelten.holen(n); return {n:n, W:W, F:function(c){ return c; }, ink:W.ink, ohne:karte && karte.figur && karte.figur.datei, bild:function(b){ return 'themen/'+thema+'/karte/'+b+'.webp'; }}; }
    function rahmen(b, h){ var k=wk(), q=297/Math.min(b, h), B=Math.round(b*q), H=Math.round(h*q), e=Math.max(0, Math.round((5*q-6.5)*10)/10);   // Rahmen 5 mm vom Blattrand, das kann jeder Drucker
      return '<svg class="dw-voll" viewBox="0 0 '+B+' '+H+'" aria-hidden="true"><rect width="'+B+'" height="'+H+'" fill="#FFFBF0"/>'+(B>H ? '<image href="pergament/papier.webp" width="'+B+'" height="'+H+'" preserveAspectRatio="none" opacity=".5"/>' : '<g transform="translate('+B+' 0) rotate(90)"><image href="pergament/papier.webp" width="'+H+'" height="'+B+'" preserveAspectRatio="none" opacity=".5"/></g>')+'<g transform="translate('+e+' '+e+')">'+k.W.rahmen(B-2*e, H-2*e, k.F, k.ink)+'</g></svg>'; }
    function szene(i){ var k=wk(); return '<svg class="dw-szene" viewBox="0 0 180 62" preserveAspectRatio="xMidYMax meet" aria-hidden="true">'+SchatzWelten.szene(k.n, k, i)+'</svg>'; }
    function band(text, breit, hoch, cy, h, max){   // Text auf dem Band, mittig; so groß, wie er passt
      var k=wk(), W=k.W, gr=Math.min(h*.86, max/(Math.max(3, text.length)*W.titelBreite)), b=text.length*gr*W.titelBreite+h*1.3, q=h/21, id='dw-b'+(++nr), m=cy+gr*.33, cx=breit/2;
      return '<svg class="dw-band" viewBox="0 0 '+breit+' '+hoch+'" aria-hidden="true"><g transform="translate('+cx+' '+(cy-h/2)+') scale('+q+')">'+SchatzKarte.band(0, 0, b/q, h/q, {F:k.F, W:W, ink:k.ink})+'</g><path id="'+id+'" d="M'+(cx-b/2)+' '+m+' Q'+cx+' '+(m-6*q)+' '+(cx+b/2)+' '+m+'" fill="none"/>'+
        '<text font-family="\''+W.schrift+'\',\'Baloo 2\',Arial,sans-serif" font-size="'+gr.toFixed(2)+'" fill="'+W.bannerSchrift+'" stroke="'+W.bannerRand+'" stroke-width="'+(gr*.05).toFixed(2)+'" stroke-linejoin="round" paint-order="stroke"><textPath href="#'+id+'" startOffset="50%" text-anchor="middle">'+esc(text)+'</textPath></text></svg>'; }
    function figurTag(){ var f=karte && karte.figur; return f && f.datei ? '<img class="dw-figur" src="'+esc(f.datei)+'" alt="">' : info && info.cover ? '<img class="dw-cover" src="'+esc(info.cover)+'" alt="">' : ''; }
    function siegel(){ var k=wk(); return '<svg class="dw-siegel" viewBox="0 0 36 44" aria-hidden="true">'+SchatzWelten.teile.siegel(k.F, k.W.akzent, k.ink)+'</svg>'; }
    function setzen(svg, x, y, b, h){ return svg.replace(/^<svg class="[^"]*" /, '<svg x="'+x+'" y="'+y+'" width="'+b+'" height="'+h+'" '); }
    function urkunde(){   // für das Bild, das Gäste speichern (danke.html): alles außer Name und Text
      var f=karte && karte.figur && karte.figur.datei, c=info && (info.heldBild || info.cover);
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 280">'+setzen(rahmen(210, 280), 0, 0, 210, 280)+setzen(szene(1), 9, 204.8, 192, 66.2)+setzen(band('Urkunde', 210, 62, 34, 28, 128), 0, 0, 210, 62)+
        (f || c ? '<image href="'+esc(f || c)+'" x="65" y="55" width="80" height="58" preserveAspectRatio="xMidYMax meet"/>' : '')+setzen(siegel(), 150, 166, 34, 41.6)+'</svg>'; }
    return {welt:wk().W, rahmen:rahmen, szene:szene, band:band, figurTag:figurTag, siegel:siegel, urkunde:urkunde};
  }
  wurzel.Druckschmuck=Druckschmuck;
})(window);
