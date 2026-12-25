// Gedruckte Schatzkarte als PDF (UNICORN-434): macht aus fertigen SVG-Blättern eine PDF-Datei in echter Größe (A3 quer oder A4),
// ganz im Browser, ohne Bibliothek. So geht A3 auch an Geräten, deren Druckfenster nur A4 kennt, und für den Copyshop.
//   KartePdf.machen([{svg, b, h}], {titel}) → Promise<Blob>   b und h in Millimetern
//   KartePdf.sichern(blob, dateiname)
//   KartePdf.zeichnen(svg, px, py) → Promise<canvas>   (Urkunde als Bild, danke.html)
(function(wurzel){
  'use strict';
  var FONTS={ 'SW Pirata':'pergament/schrift/pirata.woff2', 'SW Almendra':'pergament/schrift/almendra.woff2', 'SW Ranchers':'pergament/schrift/ranchers.woff2', 'SW Berkshire':'pergament/schrift/berkshire.woff2', 'SW Elite':'pergament/schrift/elite.woff2', 'SW Fondamento':'pergament/schrift/fondamento.woff2', 'Baloo 2':'schrift/baloo2.woff' };
  var speicher={};
  function daten(url){   // Datei als data:-Adresse: Ein SVG im Bild darf nichts nachladen
    if(!speicher[url]) speicher[url]=fetch(url).then(function(r){ if(!r.ok) throw new Error(url+': '+r.status); return r.blob(); }).then(function(b){ return new Promise(function(ja, nein){ var l=new FileReader(); l.onload=function(){ ja(l.result); }; l.onerror=nein; l.readAsDataURL(b); }); });
    return speicher[url];
  }
  function einbetten(svg){
    var bilder={}, fonts=Object.keys(FONTS).filter(function(n){ return svg.indexOf(n)>=0; });
    svg.replace(/href="([^"#][^"]*)"/g, function(m, u){ if(u.indexOf('data:')!==0) bilder[u]=1; return m; });
    return Promise.all([Promise.all(Object.keys(bilder).map(function(u){ return daten(u.replace(/&amp;/g, '&')).then(function(d){ bilder[u]=d; }, function(){ bilder[u]=''; }); })), Promise.all(fonts.map(function(n){ return daten(FONTS[n]).then(function(d){ return '@font-face{font-family:"'+n+'";src:url('+d+');font-weight:400 800}'; }, function(){ return ''; }); }))]).then(function(r){
      return svg.replace(/href="([^"#][^"]*)"/g, function(m, u){ return bilder[u] ? 'href="'+bilder[u]+'"' : m; }).replace(/(<svg[^>]*>)/, '$1<style>'+r[1].join('')+'</style>');
    });
  }
  function leinwand(svg, px, py){   // SVG mit eingebetteten Bildern und Schriften auf eine Zeichenfläche
    var s=svg.replace(/<svg /, '<svg width="'+px+'" height="'+py+'" '), u=URL.createObjectURL(new Blob([s], {type:'image/svg+xml;charset=utf-8'}));
    return new Promise(function(ja, nein){ var i=new Image(); i.onload=function(){ ja(i); }; i.onerror=function(){ nein(new Error('Bild lässt sich nicht zeichnen')); }; i.src=u; }).then(function(i){
      var c=document.createElement('canvas'); c.width=px; c.height=py; var x=c.getContext('2d');
      function malen(){ x.fillStyle='#fff'; x.fillRect(0, 0, px, py); x.drawImage(i, 0, 0, px, py); }
      malen();
      return new Promise(function(ja){ setTimeout(ja, 350); }).then(function(){ malen(); URL.revokeObjectURL(u); return c; });   // Safari zeigt eingebettete Bilder erst beim zweiten Mal
    });
  }
  function bild(svg, px, py){
    return leinwand(svg, px, py).then(function(c){
      return new Promise(function(ja, nein){ c.toBlob(function(b){ if(!b) return nein(new Error('Kein Speicher für die Karte')); b.arrayBuffer().then(function(a){ c.width=c.height=0; ja(new Uint8Array(a)); }, nein); }, 'image/jpeg', .9); });
    });
  }
  function pdf(seiten, titel){   // eine JPEG-Datei je Seite, sonst nichts
    var teile=[], laenge=0, orte=[], enc=new TextEncoder();
    function schreib(x){ var b=typeof x==='string' ? enc.encode(x) : x; teile.push(b); laenge+=b.length; }
    function objekt(nr, x){ orte[nr]=laenge; schreib(nr+' 0 obj\n'); x(); schreib('\nendobj\n'); }
    function hex(t){ var h='FEFF', i; for(i=0;i<t.length;i++) h+=('000'+t.charCodeAt(i).toString(16)).slice(-4); return '<'+h.toUpperCase()+'>'; }
    var n=seiten.length, pt=72/25.4;
    schreib('%PDF-1.4\n'); schreib(new Uint8Array([37,226,227,207,211,10]));
    objekt(1, function(){ schreib('<</Type/Catalog/Pages 2 0 R>>'); });
    objekt(2, function(){ schreib('<</Type/Pages/Count '+n+'/Kids['+seiten.map(function(s, i){ return (4+i*3)+' 0 R'; }).join(' ')+']>>'); });
    objekt(3, function(){ schreib('<</Title '+hex(titel||'Schatzkarte')+'/Creator '+hex('schatzweg.de')+'>>'); });
    seiten.forEach(function(s, i){ var a=4+i*3, b=(s.b*pt).toFixed(2), h=(s.h*pt).toFixed(2), inhalt='q '+b+' 0 0 '+h+' 0 0 cm /B Do Q';
      objekt(a, function(){ schreib('<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+b+' '+h+']/Resources<</XObject<</B '+(a+1)+' 0 R>>>>/Contents '+(a+2)+' 0 R>>'); });
      objekt(a+1, function(){ schreib('<</Type/XObject/Subtype/Image/Width '+s.px+'/Height '+s.py+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+s.jpg.length+'>>\nstream\n'); schreib(s.jpg); schreib('\nendstream'); });
      objekt(a+2, function(){ schreib('<</Length '+inhalt.length+'>>\nstream\n'+inhalt+'\nendstream'); }); });
    var start=laenge, anzahl=4+n*3;
    schreib('xref\n0 '+anzahl+'\n0000000000 65535 f \n'); for(var k=1;k<anzahl;k++) schreib(('000000000'+orte[k]).slice(-10)+' 00000 n \n');
    schreib('trailer\n<</Size '+anzahl+'/Root 1 0 R/Info 3 0 R>>\nstartxref\n'+start+'\n%%EOF');
    return new Blob(teile, {type:'application/pdf'});
  }
  function machen(blaetter, o){
    var fertig=[];
    return blaetter.reduce(function(p, s){ return p.then(function(){
      var dpi=s.b*s.h>90000 ? 225 : 290, px=Math.round(s.b/25.4*dpi), py=Math.round(s.h/25.4*dpi);   // unter 12 Millionen Punkten, mehr schafft ein Handy nicht sicher
      return einbetten(s.svg).then(function(t){ return bild(t, px, py); }).then(function(j){ fertig.push({b:s.b, h:s.h, px:px, py:py, jpg:j}); });
    }); }, Promise.resolve()).then(function(){ return pdf(fertig, (o||{}).titel); });
  }
  function sichern(blob, name){ var u=URL.createObjectURL(blob), a=document.createElement('a'); a.href=u; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); }, 60000); }

  function zeichnen(svg, px, py){ return einbetten(svg).then(function(t){ return leinwand(t, px, py); }); }

  var API={machen:machen, sichern:sichern, pdf:pdf, zeichnen:zeichnen, FONTS:FONTS};
  if(typeof module!=='undefined' && module.exports) module.exports=API; else wurzel.KartePdf=API;
})(this);
