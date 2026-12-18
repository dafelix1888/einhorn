// Hänger auf schatzweg.de festhalten (UNICORN-329, PBIM-65). Genutzt von live-pruefung.cjs und generalprobe/wichtel.cjs.
// Bleibt ein Abruf ohne Antwort: Adresse, Startzeit (UTC), Dauer und – wenn schon eine Antwort kam – Status und cf-ray
// festhalten, nach rund 10 Sekunden genau ein neuer Versuch. Jeder Hänger geht an die Tabelle „fehler“, auch wenn der
// zweite Versuch klappt. Die Startzeit steht in der Meldung, damit jeder Hänger eine eigene Zeile bekommt.
'use strict';
const SUPA='https://fsqnzmwuojngopffcxso.supabase.co', KEY='sb_publishable_mD1QtSgNGkljx0XrBMfvgQ_tL0vOGku'; // öffentlich, wie app/fehler.js
const PAUSE=10000, HOECHSTENS=10;   // höchstens 10 Meldungen je Lauf
const warte=ms=>new Promise(r=>setTimeout(r,ms));
const istZeit=e=>!!e && (e.name==='AbortError' || e.name==='TimeoutError' || /Timeout \d+ms exceeded/.test(e.message||''));

async function melden(seite, meldung, quelle, stapel){
  try{
    await fetch(SUPA+'/rest/v1/rpc/fehler_melden', {method:'POST', signal:AbortSignal.timeout(10000), headers:{apikey:KEY,'Content-Type':'application/json'},
      body:JSON.stringify({seite, meldung:meldung.slice(0,500), quelle, zeile:0, stapel:stapel||'', version:(process.env.GITHUB_SHA||'').slice(0,7), geraet:'GitHub Actions'})});
  }catch(e){ console.log('Melden nicht möglich: '+e.message); }
}

// Eine Zeile je hängender Datei. d = {url, start (ms), ende (ms), status, ray}
function beschreibe(d){
  return d.url.replace(/[?#].*$/,'')+' · Start '+new Date(d.start).toISOString()+' · '+((d.ende-d.start)/1000).toFixed(1)+' s · '+
    (d.status ? 'Status '+d.status+', cf-ray '+(d.ray||'fehlt')+', Inhalt kam nicht zu Ende' : 'keine Antwort');
}

// sammler({seite, quelle, an}): merkt sich Hänger eines Laufs; an=true schreibt sie in „fehler“.
function sammler({seite, quelle, an, senden=melden}){
  const liste=[];
  return { liste, async fest(d){
    const text=beschreibe(d); liste.push(text); console.log('HÄNGER '+text);
    if(an && liste.length<=HOECHSTENS) await senden(seite, 'Hänger: '+text, quelle, '');
    return text;
  } };
}

// einmal(n) wirft bei Zeitüberschreitung; dann fest(e) aufrufen, warten und genau einmal neu versuchen.
async function zweimal(einmal, fest, pause=PAUSE){
  try{ return await einmal(1); }
  catch(e){ if(!istZeit(e)) throw e; await fest(e); await warte(pause); return einmal(2); }
}

// Ein Abruf mit fetch samt Inhalt. Wirft bei Zeitüberschreitung einen Fehler mit e.haenger (Angaben für beschreibe).
async function abruf(url, {zeit=20000, text=false, headers}={}){
  const d={url, start:Date.now()}, ctl=new AbortController(), t=setTimeout(()=>ctl.abort(), zeit);
  try{
    const r=await fetch(url, {redirect:'follow', signal:ctl.signal, headers});
    d.status=r.status; d.ray=r.headers.get('cf-ray')||'';
    const inhalt=text ? await r.text() : (await r.arrayBuffer(), '');
    return {status:r.status, url:r.url, typ:r.headers.get('content-type')||'', text:inhalt};
  }catch(e){ if(istZeit(e)){ d.ende=Date.now(); e.haenger=d; } throw e; }
  finally{ clearTimeout(t); }
}

// Playwright: Seite so ergänzen, dass goto und request.fetch/get einen Hänger festhalten und einmal neu versuchen.
// goto wartet auf alle Dateien der Seite. Darum merkt sich „offen“, welche Datei noch keine (volle) Antwort hat.
function seiteBeobachten(p, S, {pause=PAUSE}={}){
  const offen=new Map();
  p.on('request', q=>offen.set(q, {url:q.url(), start:Date.now()}));
  p.on('response', r=>{ const d=offen.get(r.request()); if(d){ d.status=r.status(); d.ray=r.headers()['cf-ray']||''; } });
  for(const n of ['requestfinished','requestfailed']) p.on(n, q=>offen.delete(q));
  // Was beim Ablauf der Zeit noch unterwegs ist und mindestens „seit“ ms läuft
  const haengend=(seit=0)=>{ const ende=Date.now(); return [...offen.values()].filter(d=>/^https?:/.test(d.url) && ende-d.start>=seit).map(d=>({...d, ende})); };
  const goto=p.goto.bind(p);
  p.goto=(url, o)=>{ let start;
    return zweimal(()=>{ offen.clear(); start=Date.now(); return goto(url, o); },
      async()=>{ const h=haengend(1000); for(const d of h.length ? h.slice(0,3) : [{url, start, ende:Date.now()}]) await S.fest(d); }, pause); };
  if(!p.request.__haenger){   // gilt je Gerät (BrowserContext), nicht je Seite
    p.request.__haenger=true;
    for(const art of ['fetch','get']){
      const alt=p.request[art].bind(p.request);
      p.request[art]=(url, o)=>{ let start; return zweimal(()=>{ start=Date.now(); return alt(url, o); }, ()=>S.fest({url:String(url), start, ende:Date.now()}), pause); };
    }
  }
  return {haengend};
}

module.exports={melden, beschreibe, sammler, zweimal, abruf, seiteBeobachten, istZeit};
