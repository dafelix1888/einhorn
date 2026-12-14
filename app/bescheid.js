// „Sagt mir Bescheid, wenn ein neues Abenteuer da ist“ (UNICORN-114): freiwilliges Häkchen auf „Nach der Party“
// und auf der Danke-Seite. Die Adresse geht an Marketers Schnittstelle (MAR-71) mit Bestätigungs-Mail, getrennt vom Konto.
// Solange ZIEL leer ist, zeigt die App nichts (Platzhalter bis MAR-71 steht). Nichts ist vorausgewählt.
(function(){
  'use strict';
  var ZIEL='';   // Adresse der Schnittstelle aus MAR-71, z. B. https://…/functions/v1/bescheid
  function ziel(){ return (window.BESCHEID_TEST && window.BESCHEID_TEST.ziel) || ZIEL; }
  function esc(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  var STIL='.bescheid{margin:14px 0 0;border-top:1px solid var(--linie);padding-top:12px}'+
    '.bescheid .haken{display:flex;gap:12px;align-items:flex-start;min-height:44px;cursor:pointer}'+
    '.bescheid .haken input{flex:none;width:24px;height:24px;margin:2px 0 0;accent-color:var(--akzent)}'+
    '.bescheid .haken span{flex:1}.bescheid .haken small{display:block;color:var(--leise);font-size:.9rem}'+
    '.bescheid form{margin:10px 0 0;display:flex;flex-direction:column;gap:8px}'+
    '.bescheid input[type=email]{font:inherit;font-size:1.05rem;padding:12px 14px;border-radius:12px;border:1.5px solid var(--linie);background:var(--panel);color:inherit;min-height:44px;box-sizing:border-box;width:100%}'+
    '.bescheid .bescheid-text{margin:8px 0 0;color:var(--leise)}.karte>.bescheid:first-child{border-top:0;margin-top:0;padding-top:0}';
  function stil(){ if(document.getElementById('bescheid-stil')) return; var s=document.createElement('style'); s.id='bescheid-stil'; s.textContent=STIL; document.head.appendChild(s); }
  function gemerkt(){ try{ return localStorage.getItem('sj.bescheid')==='1'; }catch(x){ return false; } }
  // HTML für die Karte; leer, wenn die Schnittstelle fehlt
  function karte(wo){
    if(!ziel()) return '';
    stil(); var w=esc(wo||'');
    if(gemerkt()) return '<div class="bescheid" data-bescheid="'+w+'"><p class="bescheid-text" role="status">Ihr bekommt Bescheid, wenn ein neues Abenteuer da ist.</p></div>';
    return '<div class="bescheid" data-bescheid="'+w+'">'+
      '<label class="haken"><input type="checkbox" data-bescheid-an><span>Sagt mir Bescheid, wenn ein neues Abenteuer da ist.<small>Höchstens eine Mail pro Abenteuer, abmelden jederzeit.</small></span></label>'+
      '<form hidden novalidate><label for="bescheid-mail-'+w+'">Eure E-Mail</label>'+
      '<input type="email" id="bescheid-mail-'+w+'" autocomplete="email" inputmode="email" required>'+
      '<button type="submit" class="knopf mittel">Bescheid geben</button></form>'+
      '<p class="bescheid-text" role="status" hidden></p></div>';
  }
  function senden(box){
    var f=box.querySelector('form'), m=f.querySelector('input[type=email]'), knopf=f.querySelector('button'), text=box.querySelector('.bescheid-text');
    var mail=(m.value||'').trim();
    function sag(t){ text.textContent=t; text.hidden=false; }
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)){ sag('Bitte eine E-Mail eintragen.'); m.focus(); return; }
    knopf.disabled=true; knopf.textContent='Wird gesendet …';
    fetch(ziel(), {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({app:'schatzweg', email:mail, quelle:box.getAttribute('data-bescheid')})})
      .then(function(r){ if(!r.ok) throw new Error(r.status);
        try{ localStorage.setItem('sj.bescheid','1'); }catch(x){}
        f.hidden=true; box.querySelector('.haken').hidden=true; sag('Fast geschafft: Bitte bestätigt den Link in der Mail.'); })
      ['catch'](function(){ knopf.disabled=false; knopf.textContent='Bescheid geben'; sag('Das ging nicht. Ist das Internet an?'); });
  }
  document.addEventListener('change', function(ev){
    var t=ev.target; if(!t.matches || !t.matches('[data-bescheid-an]')) return;
    var box=t.closest('.bescheid'), f=box.querySelector('form'); f.hidden=!t.checked;
    if(t.checked) f.querySelector('input[type=email]').focus();
  });
  document.addEventListener('submit', function(ev){
    var box=ev.target.closest && ev.target.closest('.bescheid'); if(!box) return;
    ev.preventDefault(); senden(box);
  });
  window.Bescheid={karte:karte, an:function(){ return !!ziel(); }};
})();
