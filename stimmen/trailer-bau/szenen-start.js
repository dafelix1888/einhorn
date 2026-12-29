// Szenen des Start-Trailers der ganzen Plattform (UNICORN-522, Felix 29.12.2026): Alle vier Figuren rufen um Hilfe, die Eltern suchen aus.
// Rufe, „weg!“, Adresse und „Zack!“ kommen aus szenen-teile.js wie in den vier Trailern, der Rest steht hier. Texte und Zahlen aus datenStart, Zeiten aus zeitenStart
// (stimmen/trailer-daten.cjs). Hier steht kein Satz und keine Zahl. Jede Szene meldet ihre Geräusche mit sfx() an (Namen in ton.py, klang()).
import * as Q from './bausteine.js';
import {werkzeug,teilen} from './szenen-teile.js';
const {el,teil,setz,bild,wort,strahlen,himmel,figur,bande,knall,regen,funkeln,wolke,stoss,klemm,anteil,raus,io,feder,mix}=Q;
const flamme='<svg width="60" height="92" viewBox="0 0 60 92"><path d="M30 2c22 26 26 40 26 54a26 26 0 0 1-52 0c0-14 8-26 26-54z" fill="#FF9B2E"/><path d="M30 34c11 14 14 22 14 30a14 14 0 0 1-28 0c0-8 5-16 14-30z" fill="#FFE48A"/></svg>';
const KERZEN=['#3B82F6','#FACC15','#3FB950','#EF5A6F','#8B5CF6'];
const TORTE='<svg width="420" height="250" viewBox="0 0 420 250"><ellipse cx="210" cy="232" rx="206" ry="17" fill="#fff" stroke="#C9D3DC" stroke-width="5"/><path d="M26 74q0-28 28-28h312q28 0 28 28v130q0 26-28 26H54q-28 0-28-26z" fill="#F7A9C4"/><path d="M26 150h368v26H26z" fill="#F28DB0"/><path d="M26 74q0-28 28-28h312q28 0 28 28v26q-15 30-31 0-15 34-31 0-15 26-30 0-16 36-31 0-15 28-31 0-15 34-30 0-16 28-31 0-15 34-31 0-15 26-30 0-16 34-31 0-15 28-31 0z" fill="#fff"/></svg>';

export async function bauen(){
  const F=await (await fetch('/aufnahme/film.json')).json(), D=F.daten, Z=F.zeit, takt=Z.schlag, T={}, PH={}, H=Z.huelle||[]; D.tafeln.forEach(t=>{ T[t.art]=t; }); Z.phrasen.forEach(p=>{ PH[p.k]=p; });
  const ALLE=T.hilfe.welten.map(x=>x.id), FIG=Object.fromEntries(await Promise.all(ALLE.map(async id=>[id, await Q.figurLaden(id)]))), welt=document.getElementById('welt'), S=[], MARKEN=[];
  // Nur wer gerade spricht, bewegt den Mund
  const mund=id=>H.map((v,i)=>{ const t=i/60; return Z.phrasen.some(p=>p.wer===id && t>=p.start-.05 && t<p.start+p.laenge) ? v : 0; });
  const W=Object.fromEntries(ALLE.map(id=>{ const x=T.hilfe.welten.find(q=>q.id===id), n={einhorn:['ruf','weg'],piraten:['ruf_p','weg_p'],dino:[null,'weg_d'],ritter:[null,'weg_r']}[id], B=F.buehne[id];   // Phrasen heißen je Welt anders, die Szenen kennen nur „ruf“ und „weg“
    return [id, werkzeug({TH:id, AUF:'/aufnahme/'+id+'/', PH:{...PH, ruf:PH[n[0]], weg:PH[n[1]]}, K:id==='ritter' ? {...B, weg:{...B.weg, zeit:PH.pfff.start}} : B, T:{geschichte:{ruf:x.ruf, fehlt:x.fehlt}, ort:T.ort}, F:F.welten[id], takt, huelle:mund(id), FIG:FIG[id], MARKEN})]; }));
  const A=k=>PH[k].start, L=k=>PH[k].laenge, {w,sfx,pille,popp}=W.piraten, spricht=(s,id,h)=>W[id].spricht(s,h);
  // art = Übergang wie in szenen.js: links, rechts, hoch (schieben), iris (Kreis), stich (Ruck nach vorn). farbe = Welt, deren Farben gelten
  const szene=(name,von,art,mach,farbe)=>{ const sec=el(welt,'section','b-szene'); sec.dataset.name=name; if(farbe) sec.dataset.welt=farbe; S.push({name,von,art,sec,male:mach(sec,von)}); };
  const medaillon=(s,id,g)=>{ const e=teil(s,'',`<div data-welt="${id}" style="position:relative;width:${g}px;height:${g}px;border-radius:50%;overflow:hidden;background:radial-gradient(circle,var(--a2),var(--a1))"></div>`), r=e.firstChild, K=F.buehne[id].schluss, f=spricht(r,id,K.h*g/400); r.style.boxShadow='0 0 0 9px #fff,0 16px 34px rgba(18,38,58,.4)'; e.f=f; e.o=[g/2+K.x*g/400, g*.6+(K.y-446)*g/400]; return e; };
  const knopf=(s,txt,b=650)=>teil(s,'b-vorn',`<div style="display:flex;align-items:center;justify-content:center;width:${b}px;height:120px;border-radius:999px;background:var(--sonne);color:var(--tinte);font-size:41px;white-space:nowrap;box-shadow:0 12px 0 #D9A400,0 26px 50px rgba(18,38,58,.4);padding-top:6px">${txt}</div>`);
  const ring=s=>teil(s,'','<span class="b-ring" style="width:88px;height:88px;box-shadow:0 0 0 9px #fff,0 8px 20px rgba(18,38,58,.35)"></span>');

  // ───────── 1 bis 6 Vier Hilferufe, jeder in seiner Welt
  szene('ruf',0,'',W.einhorn.ruf,'einhorn'); szene('weg',A('weg'),'stich',W.einhorn.weg,'einhorn');
  szene('ruf_p',A('ruf_p'),'links',W.piraten.ruf,'piraten'); szene('weg_p',A('weg_p'),'stich',W.piraten.weg,'piraten');
  szene('weg_d',A('weg_d'),'rechts',W.dino.weg,'dino'); szene('weg_r',A('weg_r'),'hoch',W.ritter.weg,'ritter'); ['ruf_p','weg_d','weg_r'].forEach(k=>sfx(A(k),'wusch',.7)); sfx(A('pfff'),'pfff',.8);

  // ───────── 7 Wem helft ihr zuerst? Vier Kacheln fliegen ein
  szene('frage',A('frage'),'',(s,t0)=>{ s.style.background='#8FD3F4'; const ORT=[[176,316],[544,316],[176,964],[544,964]], NAH={einhorn:[560,186,430],piraten:[540,180,410],dino:[560,186,380],ritter:[600,214,420]};
    const K=ALLE.map((id,i)=>{ const e=teil(s,'','<div style="position:relative;width:358px;height:638px;overflow:hidden"></div>'), r=e.firstChild; r.dataset.welt=id; const g=strahlen(r,'var(--a1)','var(--a2)','50% 60%'); return {e, g, f:spricht(r,id,NAH[id][0]), n:NAH[id], ab:t0+i*takt/4}; });
    const kl=wort(s,T.frage.worte[0],620,120), gr=wort(s,T.frage.worte[1],560,200,'gelb'), tz=w('frage','zuerst',.5), fr=[[72,226,-16],[650,170,14],[70,1180,-12],[650,1190,16]].map((p,i)=>Object.assign(wort(s,'?',160,150,i%2?'':'gelb'),{p}));
    K.forEach((k,i)=>sfx(k.ab,'schlag',.45+.1*i,i%2?.4:-.4)); sfx(tz,'schlag',.9); fr.forEach((e,i)=>sfx(tz+.1+i*.09,'plopp',.5,i%2?.5:-.5,{ton:i}));
    return t=>{ K.forEach((k,i)=>{ const u=raus((t-k.ab+.05)/.17), [x,y]=ORT[i], v=stoss(t,k.ab+.1,8,.2), q=t-t0; k.g(t,179,360,i%2?-22:22); setz(k.e,{x:x+(i%2?1:-1)*(1-u)*420+v[0],y:y+(i<2?-1:1)*(1-u)*300+v[1],o:t<k.ab-.05?0:1});
        k.f.male(t,{lid:0}); setz(k.f,{x:k.n[1],y:k.n[2]-Math.abs(Math.sin(q/takt*Math.PI+i*.8))*20,s:1+.03*q+.05*k.f.laut(t),r:4*Math.sin(q*7+i*1.7)}); });
      popp(kl,t,t0+.1,{y:566,r:-3,hoch:-60}); popp(gr,t,tz-.04,{y:706+4*Math.sin(t*9),r:3,s:1+.02*Math.sin((t-tz)/takt*Math.PI*2)}); fr.forEach((e,i)=>popp(e,t,tz+.1+i*.09,{x:e.p[0],y:e.p[1]+10*Math.sin(t*6+i),r:e.p[2]})); }; });

  // ───────── 8 Vier Schatzsuchen: ein Haus nach dem anderen, mit Titel
  szene('auswahl',A('auswahl'),'hoch',(s,t0)=>{ const h=himmel(s), ts=w('auswahl','Schatz',.2), tk=w('auswahl','Kinder',.55), k1=wort(s,T.auswahl.kopf[0],640,128,'gelb'), k2=wort(s,T.auswahl.kopf[1],640,84), ab=[0,1,2,3].map(i=>t0+.03+i*takt/3);
    const HS=T.auswahl.titel.map((x,i)=>{ const e=teil(s,'',`<img src="/aufnahme/piraten/haus-${x.id}.png" style="width:352px;height:403px">`); e.style.width='352px'; e.style.height='403px'; const n=pille(s,x.titel,'',28); n.style.padding='12px 18px 9px'; return {e,n}; }), C=T.auswahl.chips.map(c=>pille(s,c,'gelb',35));
    ab.forEach((x,i)=>{ sfx(x,'stempel',.8,i%2?.4:-.4); sfx(x,'ton',.8,0,{ton:i*2}); }); sfx(ts,'schlag',.6); C.forEach((c,i)=>sfx(tk+.02+i*.14,'plopp',.7,i?.3:-.3,{ton:i+2}));
    return t=>{ h(t); popp(k1,t,t0-.02,{y:164,r:-2,hoch:-60}); popp(k2,t,tk-.05,{y:268,hoch:-40});
      HS.forEach(({e,n},i)=>{ const u=feder(t-ab[i]+.05,2.3,8), x=i%2?541:179, y=i<2?536:936, wipp=t>ab[3]+.3?Math.abs(Math.sin((t-t0)/takt*Math.PI+(i%3?1.57:0)))*9:0; setz(e,{x,y:y+(1-u)*220-wipp,sx:.6+.4*u,sy:(.4+.6*u)*(1+wipp*.002),o:t<ab[i]-.05?0:1}); popp(n,t,ab[i]+.12,{x:i%2?534:181,y:y+172,r:i%2?1.5:-1.5}); });
      C.forEach((c,i)=>popp(c,t,tk+.02+i*.14,{x:[168,500][i],y:1206,r:i?2:-2,hoch:50})); }; });

  // ───────── 9 und 10 Adresse eintippen, „Zack!“: die echte App mit der Karte der Piraten, Kringel spricht
  szene('adresse',A('adresse'),'hoch',W.piraten.adresse,'piraten'); szene('karte',A('zack'),'stich',W.piraten.karte,'piraten');

  // ───────── 11 Zwei Wege: oben das Tablet, aus dem alle vier sprechen, dann schiebt sich unten das Papier dazu
  szene('wege',A('mit'),'links',(s,t0)=>{ const ti=A('wir'), ta=w('mit','Tablet',.4), to=A('ohne'), tl=A('ihr'), feld=(cls)=>{ const e=el(s,'div'); e.style.cssText='position:absolute;inset:0'; return e; }, grund=feld(), ob=feld(), un=feld(), welle=ti+.02, dt=Math.min(.24,(to-welle)/ALLE.length), k=.5, B=600*k, HH=800*k;
    const g1=himmel(grund), g2=strahlen(un,'#F6B73C','#FFF1B8','40% 78%');
    const dev=teil(ob,'',`<div style="position:relative;width:${B+30}px;height:${HH+30}px;border-radius:38px;background:#101318;box-shadow:0 0 0 3px #3A4350,0 26px 60px rgba(18,38,58,.5)"><div style="position:absolute;left:15px;top:15px;width:${B}px;height:${HH}px;border-radius:24px;overflow:hidden;background:#05070B">${ALLE.map(id=>`<div class="w" style="position:absolute;inset:0;display:none"><img src="/aufnahme/${id}/tablet.png" style="position:absolute;inset:0;width:100%;height:100%"></div>`).join('')}<div class="aus" style="position:absolute;inset:0;background:#05070B"></div></div></div>`);
    const Sch=[...dev.querySelectorAll('.w')], aus=dev.querySelector('.aus'), TF=ALLE.map((id,i)=>{ const M=F.welten[id].tablet, f=figur(Sch[i],FIG[id],H,M.hoehe*k); f.style.webkitMaskImage=f.style.maskImage='linear-gradient(#000 88%,transparent 99%)'; return Object.assign(f,{M}); });
    const dodo=spricht(ob,'ritter',560), prof=spricht(un,'dino',540), mk1=pille(ob,T.wege.mit.marke,'gelb weg-marke mit',42), mk2=pille(un,T.wege.ohne.marke,'weg-marke ohne',42), w1=wort(ob,T.wege.mit.text,540,112), w2=wort(un,T.wege.ohne.text,600,112,'gelb');
    const Bl=[W.ritter.blatt(un,'wegkarte1.png',214,303),W.einhorn.blatt(un,'wegkarte2.png',214,303),W.piraten.blatt(un,'wegkarte1.png',214,303),W.dino.blatt(un,'lesen.png',262,371)], lage=[[338,1000,13],[276,984,5],[200,984,-5],[216,1010,-3]];
    sfx(t0,'wusch',.8); sfx(ta,'an',.9); ALLE.forEach((id,i)=>sfx(welle+i*dt,'plopp',.8,[-.3,.3,-.3,.3][i],{ton:i+1})); sfx(ta,'funkeln',.6); sfx(to-.02,'wusch',.9); sfx(to,'papier',1); sfx(tl,'schlag',.7); sfx(tl,'papier',.6);
    return t=>{ const z=io(anteil(t,to-.16,to+.16)), an=t>=ta, i=t<welle?0:Math.floor((t-welle)/dt), j=i<ALLE.length?i:Math.floor((t-welle)/(dt*2.2))%ALLE.length, u=feder(t-t0+.05,2,6.5), letzter=welle+Math.max(0,i)*dt, ruck=t>=welle&&i<ALLE.length?.05*Math.exp(-9*(t-letzter)):an?.06*Math.exp(-9*(t-ta)):0;
      ob.style.transformOrigin='360px 330px'; ob.style.transform=`translateY(${((1-z)*300).toFixed(1)}px) scale(${mix(1.24,1,z).toFixed(4)})`; ob.style.clipPath=grund.style.clipPath=z>=1?'polygon(0 0,100% 0,100% 49%,0 54%)':'none'; un.style.visibility=z<=0?'hidden':'visible'; un.style.transform=`translateY(${((1-z)*760).toFixed(1)}px)`; un.style.clipPath='polygon(0 51.4%,100% 46.4%,100% 100%,0 100%)';
      g1(t); g2(t,300,1000,-16); Sch.forEach((e,n)=>{ e.style.display=n===(t<welle?ALLE.length-1:j)?'block':'none'; }); aus.style.opacity=an?1-raus((t-ta)/.14):.94;
      setz(dev,{x:mix(-300,204,u),y:404,s:1+ruck,r:mix(-26,-5,u)+1.2*Math.sin(t*2.4)}); TF.forEach(f=>{ f.male(t); setz(f,{x:f.M.mitte[0]*k,y:f.M.mitte[1]*k-4*Math.sin(t*6),s:1+.05*f.laut(t),r:2.5*Math.sin(t*3.3)}); });
      dodo.male(t); setz(dodo,{x:mix(1000,560,u),y:486-8*Math.abs(Math.sin(t*6))+z*20,s:1+.03*dodo.laut(t),r:2*Math.sin(t*4)}); popp(mk1,t,t0+.14,{x:242-z*36,y:642-z*24,r:-5}); popp(w1,t,ti,{x:372,y:152,r:-3,hoch:-60});
      if(an) funkeln(t,[[60,250,26,0],[370,300,30,.35],[52,540,24,.7],[366,560,24,.5]]);
      const l=Bl.map((e,n)=>feder(t-to-n*.05,2,7)); Bl.forEach((e,n)=>{ const [x,y,r]=lage[n], vor=n===3?io(anteil(t,tl-.05,tl+.25)):0; setz(e,{x:mix(-260,x,l[n]),y:mix(1300,y,l[n]),r:mix(-50,r+1.6*Math.sin(t*2.2+n),l[n]),s:1+.1*vor}); });
      prof.male(t); setz(prof,{x:mix(1000,556,feder(t-to,2,7)),y:1080-8*Math.abs(Math.sin(t*6)),s:1+.03*prof.laut(t),r:-2+2*Math.sin(t*4.4)}); popp(mk2,t,to+.1,{x:190,y:762,r:-5}); popp(w2,t,tl,{x:350,y:1210,r:-3,hoch:70}); }; });

  // ───────── 12 Preis und Adresse, alle vier in einer Reihe
  szene('start',A('preis'),'iris',(s,t0)=>{ const ta=A('auf'), PW=T.start.preis.split(' '), tk=w('preis','kostenlos',.3), tn=w('preis','ohne',.6), tb=ta+L('auf')*.45, g=strahlen(s,'#2F86C8','#BDE5F8','50% 24%'), M=ALLE.map(id=>medaillon(s,id,id==='piraten'?206:150)), X=[92,262,466,630];
    const P=PW.map((q,i)=>wort(s,q,PW.length>1&&!i?420:640,PW.length>1?(i?172:112):184,'gelb')), ko=pille(s,T.start.konto,'',42), ad=wort(s,T.start.adresse,486,128), rg=ring(s), kn=knopf(s,T.start.knopf);
    const KI=[['ritter',3,64],['dino',0,660],['einhorn',4,214],['piraten',2,508]].map(([id,i,x],n)=>bande(s,[{i,x,y:1350+(n>1?22:0),s:1.05,ph:n*.27,hut:1}],id));
    sfx(t0,'wusch',.7); sfx(t0,'schlag',.8); M.forEach((m,i)=>sfx(t0+.06+i*.07,'plopp',.6,(i-1.5)*.3,{ton:i})); sfx(tk,'schlag',.8); sfx(tn,'plopp',.8,0,{ton:3}); sfx(ta,'schlag',.8); sfx(tb,'plopp',.9,0,{ton:5});
    return t=>{ g(t,360,330,18); M.forEach((m,i)=>{ popp(m,t,t0+.04+i*.07,{x:X[i],y:258-Math.abs(Math.sin((t-t0)/takt*Math.PI+i*.8))*18,r:4*Math.sin(t*3+i),dr:-60}); m.f.male(t); setz(m.f,{x:m.o[0],y:m.o[1],s:1+.05*m.f.laut(t),r:4*Math.sin(t*6+i)}); });
      P.forEach((e,i)=>popp(e,t,i?tk-.03:t0+.02,{y:PW.length>1?[466,588][i]:540,r:-3,hoch:50})); popp(ko,t,tn-.03,{y:716,r:2}); popp(ad,t,ta+.02,{x:424,y:868,hoch:60}); popp(rg,t,ta+.1,{x:112,y:870,dr:-200}); popp(kn,t,tb,{y:1020,hoch:80,s:1+(t>tb+.4?.035*Math.max(0,Math.sin((t-tb)/takt*Math.PI*2)):0)});
      KI.forEach((b,n)=>b(t,takt,0,feder(t-t0-.2-n*.06,1.8,6))); }; });

  // ───────── 13 Wer macht die Kerzen an? Dodo pustet, nur Rauch, dann rutscht ihm doch ein Feuerstrahl heraus: Sein Feuer ist wieder da
  szene('kerzen',A('kerzen'),'rechts',(s,t0)=>{ const td=A('ich'), tp=A('puste'), tl=Z.licht, h=himmel(s), tw=w('kerzen','die',.45), k1=wort(s,T.kerzen.worte[0],600,112), k2=wort(s,T.kerzen.worte[1],640,132,'gelb'), fu=spricht(s,'einhorn',500), to=teil(s,'',TORTE), dodo=spricht(s,'ritter',680), fl=bild(s,'themen/ritter/bilder/flamme.webp',300,446), ich=wort(s,PH.ich.text,300,170,'gelb');
    const X=[126,184,242,300,358], KZ=X.map((x,i)=>{ const e=teil(s); e.style.cssText+=`width:18px;height:92px;border-radius:7px;background:repeating-linear-gradient(160deg,${KERZEN[i]} 0 14px,#fff 14px 22px)`; return e; }), FL=X.map(()=>teil(s,'',flamme)), an=X.map((x,i)=>tl+.1+(X.length-1-i)*takt/7), tf=tl+takt*1.1, maul=[452,850];
    sfx(t0,'wusch',.7); sfx(td-.02,'stampf',.8,.4); sfx(td,'plopp',.7,.4,{ton:4}); sfx(tp,'pfff',1); an.forEach((x,i)=>sfx(x,'ton',.9,0,{ton:7-i})); sfx(tl-.02,'feuer',1.1); sfx(tl,'schlag',1.1); sfx(tl+.05,'jubel',.8); sfx(tl,'funkeln',1);
    return t=>{ h(t); const u=feder(t-t0-.05,2,7), hops=t>td-.05?Math.sin(klemm((t-td+.05)/.3)*Math.PI)*70:0, luft=t>tp-.18&&t<tp?anteil(t,tp-.18,tp):0, froh=t>=tl?Math.abs(Math.sin((t-tl)/takt*Math.PI))*26:0, v=stoss(t,td+.22,12,.25);
      popp(k1,t,t0+.02,{y:178,r:-2,hoch:-60}); popp(k2,t,tw-.03,{y:306,r:2,hoch:-40}); setz(to,{x:242+v[0],y:1096+v[1]+(1-u)*300,s:1}); KZ.forEach((e,i)=>setz(e,{x:X[i]+v[0],y:950+(1-u)*300+v[1]}));
      FL.forEach((e,i)=>{ const q=t-an[i]; setz(e,{x:X[i],y:872-(q>0?6*Math.exp(-6*q):0),sx:q<0?0:feder(q+.04,2.6,8)*(1+.07*Math.sin(t*27+i*2)),sy:q<0?0:feder(q+.04,2.4,7)*(1+.1*Math.sin(t*21+i)),r:4*Math.sin(t*13+i)}); });
      fu.male(t,{lid:t>tp&&t<tl?0:-1}); setz(fu,{x:mix(-240,150,u),y:mix(760,706,u)-froh,r:-4+3*Math.sin(t*5),s:.92}); dodo.male(t,{offen:t>=tp&&t<tp+.3?.8:luft?.15:t>=tl-.03&&t<tl+.5?1:t>=tl+.5?.6:-1,lid:t>=tp&&t<tl-.1?1:t>=tl?0:-1}); setz(dodo,{x:618+luft*22-(t>=tp&&t<tp+.3?14:0),y:mix(1500,972,u)-hops-froh*.7,s:1+.03*luft,r:(t>=tp&&t<tl?-4:t>=tl&&t<tl+.5?-7:0)+1.5*Math.sin(t*4)});
      const lang=raus((t-tl+.03)/.12)*(1-io(anteil(t,tl+.42,tl+.62)))*(1+.08*Math.sin(t*23)); setz(fl,{x:maul[0]+14-160*lang,y:maul[1]+16-5*Math.sin(t*19),sx:.5*(1+.08*Math.sin(t*31)),sy:.74*lang,r:-94,o:t>tl-.03&&lang>.02?1:0}); popp(ich,t,td-.03,{x:560,y:t<tp?486:486-40*raus((t-tp)/.3),r:6,o:1-anteil(t,tp+.05,tp+.25)});
      for(let i=0;i<6;i++) wolke(t,tp+.02+i*.06,maul[0]-20-i*44-110*(t-tp),maul[1]-i*16-60*(t-tp),26+i*8,'#EEF2F5',8,.75);
      knall(t,tf,{x:250,y:800,n:46,art:'stern',farben:Q.BUNT,kraft:1500,dauer:1.1,ring:120,von:10,bis:170}); regen(t,tf-.1,tf+1,{n:70,v:900}); if(t>tf) funkeln(t,[[90,820,28,0],[430,760,32,.4],[250,740,26,.7]]); }; });

  // ───────── 14 Schluss: alle vier jubeln, Adresse und „Sucht euch …“ bleiben stehen
  szene('schluss',Z.licht+takt*1.5,'iris',(s,t0)=>{ const h=himmel(s), M=ALLE.map(id=>medaillon(s,id,id==='einhorn'||id==='ritter'?270:290)), O=[[190,330],[530,330],[190,640],[530,640]], ad=wort(s,T.kerzen.adresse,520,136,'dunkel'), rg=ring(s), kn=knopf(s,T.kerzen.knopf), tz=Z.schluss;
    const KI=[['piraten',1,60],['einhorn',5,664],['ritter',2,206],['dino',0,520]].map(([id,i,x],n)=>bande(s,[{i,x,y:1352+(n>1?20:0),s:1.08,ph:n*.3,hut:1}],id)); sfx(t0,'wusch',.6); sfx(t0+.05,'jubel',.7); sfx(tz-takt,'plopp',.8,0,{ton:4}); sfx(tz,'schlag',1.1); sfx(tz,'funkeln',.9);
    return t=>{ h(t); M.forEach((m,i)=>{ popp(m,t,t0-.12+i*.05,{x:O[i][0],y:O[i][1]-Math.abs(Math.sin((t-t0)/takt*Math.PI+i*1.57))*22,r:5*Math.sin(t*4+i)}); m.f.male(t,{offen:.35+.35*Math.abs(Math.sin(t*9+i))}); setz(m.f,{x:m.o[0],y:m.o[1],s:1.04,r:5*Math.sin(t*7+i)}); });
      popp(ad,t,t0+.02,{x:420,y:880,hoch:50}); popp(rg,t,t0+.08,{x:104,y:882,dr:-200}); popp(kn,t,t0+.18,{y:1030,hoch:70,s:1+.035*Math.max(0,Math.sin((t-t0)/takt*Math.PI*2))}); KI.forEach((b,n)=>b(t,takt,0,feder(t-t0+.1-n*.04,1.8,6))); regen(t,t0-.4,tz,{n:110,v:900}); knall(t,tz,{y:480,n:60,art:'stern',farben:Q.BUNT,kraft:1700,dauer:1.05,ring:260}); }; });

  // ───────── Zusammenspiel: Übergänge, Teilchen, Leiste oben (wie szenen.js)
  S.sort((a,b)=>a.von-b.von); S.forEach((o,i)=>{ o.bis=i+1<S.length ? S[i+1].von : 1e9; });
  const TEIL=['ruf','frage','adresse','wege','start','kerzen'].map(n=>S.find(o=>o.name===n).von), LEISTE=TEIL.map(()=>el(el(document.getElementById('leiste'),'i'),'b')), TE=document.getElementById('teilchen');
  await document.fonts.load('800 100px "Baloo 2"'); await document.fonts.ready; await Promise.all([...document.images].map(i=>i.complete ? i.decode().catch(()=>{}) : new Promise(r=>{ i.onload=i.onerror=r; })));
  const fehlt=[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src); if(fehlt.length) throw new Error('Bild fehlt: '+fehlt.join(', ')); Q.anpassen();
  window.MARKEN=MARKEN.sort((a,b)=>a.t-b.t); window.SZENEN=S.map(o=>({name:o.name,von:+o.von.toFixed(3)})); window.GESAMT=Z.gesamt;
  return function seek(t){ Q.leeren(); const jetzt=S.find(o=>t>=o.von-1e-6&&t<o.bis-1e-6)||S[0]; if(TE.parentNode!==jetzt.sec) jetzt.sec.appendChild(TE);
    S.forEach((o,i)=>{ const n=S[i+1], darunter=n && /links|rechts|hoch|iris/.test(n.art) && t<n.von+.24, da=t>=o.von-1e-6 && (t<o.bis-1e-6||darunter); o.sec.style.display=da?'block':'none'; if(!da) return;
      const u=raus((t-o.von)/.22), weg=1-u; o.sec.style.zIndex=i; o.sec.style.clipPath=o.art==='iris'&&u<1 ? `circle(${(u*860).toFixed(1)}px at 360px 660px)` : 'none';
      o.sec.style.transform=o.art==='links' ? `translateX(${weg*720}px)` : o.art==='rechts' ? `translateX(${-weg*720}px)` : o.art==='hoch' ? `translateY(${weg*1280}px)` : o.art==='stich' ? `scale(${(1+.09*(1-raus((t-o.von)/.2))).toFixed(4)})` : '';
      Q.stummschalten(o!==jetzt); o.male(t); }); Q.stummschalten(false);
    const teilNr=TEIL.filter(x=>t>=x-1e-6).length-1; LEISTE.forEach((b,i)=>{ b.style.width=(i<teilNr?100:i>teilNr?0:100*anteil(t,TEIL[i],TEIL[i+1]??Z.schluss)).toFixed(1)+'%'; }); }; }
