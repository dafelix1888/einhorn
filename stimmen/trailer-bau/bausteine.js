// Werkzeug der Trailer-Bühne (UNICORN-507): Kurven, Elemente, Hintergründe, sprechende Figur, Teilchen, Kinder, kleine Zeichnungen.
// Alles hängt nur an der Zeit t in Sekunden: gleiche Zeit, gleiches Bild.

// ---------- Kurven ----------
export const klemm=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const anteil=(t,a,b)=>klemm((t-a)/(b-a));
export const raus=x=>1-Math.pow(1-klemm(x),3), rein=x=>Math.pow(klemm(x),3), io=x=>{ x=klemm(x); return x<.5 ? 4*x*x*x : 1-Math.pow(-2*x+2,3)/2; };
export const feder=(s,f=2.7,d=7.5)=>s<=0 ? 0 : 1-Math.exp(-d*s)*Math.cos(2*Math.PI*f*s);   // 0 → 1 mit Überschwingen, s in Sekunden
export const mix=(a,b,x)=>a+(b-a)*x;
export const wurf=n=>{ const x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); };   // fester „Zufall“
export const stoss=(t,t0,staerke=14,dauer=.34)=>{ const u=(t-t0)/dauer; if(u<0||u>1) return [0,0]; const a=staerke*Math.pow(1-u,2); return [Math.sin(t*97)*a,Math.cos(t*83)*a*.8]; };   // Wackeln der Kamera

// ---------- Elemente ----------
export function el(eltern, tag='div', cls='', html=''){ const e=document.createElement(tag); if(cls) e.className=cls; if(html) e.innerHTML=html; eltern.appendChild(e); return e; }
export function teil(eltern, cls='', html=''){ return el(eltern,'div','b-teil '+cls,html); }
// Mittelpunkt x,y, Größe s (auch sx,sy), Drehung r und ry in Grad, Deckkraft o
export function setz(e,{x=360,y=640,s=1,sx,sy,r=0,o=1,ry=0}={}){
  e.style.transform=`translate(${x.toFixed(2)}px,${y.toFixed(2)}px) translate(-50%,-50%) ${ry ? `perspective(1300px) rotateY(${ry.toFixed(2)}deg) ` : ''}rotate(${r.toFixed(2)}deg) scale(${(sx??s).toFixed(4)},${(sy??s).toFixed(4)})`;
  e.style.opacity=o.toFixed(3); e.style.visibility=o<=0.002||(sx??s)===0 ? 'hidden' : 'visible'; }
export function bild(eltern, src, b, h, cls=''){ const e=teil(eltern,cls), i=el(e,'img'); i.src=src; e.style.width=b+'px'; e.style.height=(h||b)+'px'; i.style.width='100%'; i.style.height='100%'; if(!cls) i.style.objectFit='contain'; return e; }
// Wort oder Zeile, so groß, dass sie in „breite“ passt (anpassen() misst, sobald die Schrift da ist)
export function wort(eltern, text, breite=640, max=200, cls=''){ const e=teil(eltern,'b-wort '+cls); e.textContent=text; e.style.fontSize='100px'; e.dataset.breite=breite; e.dataset.max=max; e.dataset.passt='1'; return e; }
export function anpassen(){ document.querySelectorAll('[data-passt]').forEach(e=>{ const sz=e.closest('.b-szene'), alt=sz.style.display; sz.style.display='block';
  const g=Math.min(+e.dataset.max, 100*(+e.dataset.breite)/e.offsetWidth); e.style.fontSize=g.toFixed(1)+'px'; e.style.webkitTextStrokeWidth=Math.max(8,Math.min(20,g*.13))+'px'; sz.style.display=alt; }); }
// Gemaltes Bild auf Papiergrund freistellen: Was vom Rand aus papierfarben ist, wird durchsichtig
export async function freistellen(src, nah=12){ const i=new Image(); i.src=src; await i.decode(); const b=i.naturalWidth, h=i.naturalHeight, c=document.createElement('canvas'); c.width=b; c.height=h; const x=c.getContext('2d'); x.drawImage(i,0,0);
  const D=x.getImageData(0,0,b,h), d=D.data, P=[d[0],d[1],d[2]], weg=new Uint8Array(b*h), L=[], papier=k=>Math.max(Math.abs(d[k*4]-P[0]),Math.abs(d[k*4+1]-P[1]),Math.abs(d[k*4+2]-P[2]))<=nah, nimm=k=>{ if(!weg[k]&&papier(k)){ weg[k]=1; L.push(k); } };
  for(let a=0;a<b;a++){ nimm(a); nimm((h-1)*b+a); } for(let a=0;a<h;a++){ nimm(a*b); nimm(a*b+b-1); }
  while(L.length){ const k=L.pop(), q=k%b; if(q) nimm(k-1); if(q<b-1) nimm(k+1); if(k>=b) nimm(k-b); if(k<b*(h-1)) nimm(k+b); }
  for(let k=0;k<b*h;k++) if(weg[k]) d[k*4+3]=0; else if(k>=b && k<b*(h-1) && (weg[k-1]||weg[k+1]||weg[k-b]||weg[k+b])) d[k*4+3]=120;
  x.putImageData(D,0,0); return c.toDataURL('image/png'); }

// ---------- Hintergründe ----------
export function strahlen(eltern, a='var(--a1)', b='var(--a2)', mitte='50% 52%'){ const g=el(eltern,'div'); g.style.cssText=`position:absolute;inset:0;background:radial-gradient(circle at ${mitte},${b} 0,${a} 78%)`;
  const s=teil(eltern), M='radial-gradient(circle,rgba(0,0,0,.35) 0,#000 34%,#000 100%)'; s.style.cssText=`width:2000px;height:2000px;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.2) 0 10deg,transparent 10deg 20deg);-webkit-mask:${M};mask:${M}`;
  return (t,x=360,y=660,v=16)=>setz(s,{x,y,r:t*v}); }
// Himmel und Wiese der Startseite
export function himmel(eltern){ const g=el(eltern,'div'); g.style.cssText='position:absolute;inset:0;background:linear-gradient(180deg,#8FD3F4 0,#BDE5F8 40%,#E8F6FD 72%)';
  const w=[0,1,2].map(()=>teil(eltern,'','<svg width="260" height="130" viewBox="0 0 60 30"><path d="M10 28a10 10 0 0 1 1-20 15 15 0 0 1 28-3 12 12 0 0 1 16 10 7 7 0 0 1-1 13z" fill="#fff" opacity=".88"/></svg>'));
  const h=el(eltern,'div'); h.style.cssText='position:absolute;inset:0'; h.innerHTML='<svg width="720" height="1280" viewBox="0 0 720 1280"><ellipse cx="120" cy="1190" rx="560" ry="250" fill="#BFE5A9"/><ellipse cx="640" cy="1270" rx="620" ry="250" fill="#A9DB8F"/></svg>';
  return t=>{ setz(w[0],{x:90+t*9%700,y:300}); setz(w[1],{x:620-t*7%600,y:210,s:.75}); setz(w[2],{x:560+t*5,y:480,s:1.15,o:.8}); }; }

// ---------- Figur, die spricht: Mund folgt der Lautstärke der Stimme (Bilder wie in app/figur-gemalt.js) ----------
export async function figurLaden(thema){
  const name={einhorn:'funkel',piraten:'kringel',dino:'knochenfeld',ritter:'dodo'}[thema]; if(!name) throw new Error('Figur für „'+thema+'“ fehlt in bausteine.js');
  const pfad='themen/'+thema+'/figuren/', js=await (await fetch(pfad+name+'.js')).text(); let F=null;
  new Function('figur', js.replace(/^import .*$/m,'').replace(/import\.meta\.url/g,'location.href'))(x=>{ F=x; });
  const lade=d=>new Promise((ok,nein)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=()=>nein(new Error('Bild fehlt: '+i.src)); i.src=pfad+String(d).split('/').pop(); });
  const [grund,mund,lider]=await Promise.all([lade(F.bild),lade(F.mund.datei),lade(F.lider.datei)]);
  return {grund, m:mund, l:lider, mund:F.mund, lider:F.lider, b:grund.naturalWidth, h:grund.naturalHeight}; }
// e.male(t): Mund nach der Stimme, Lidschlag alle 2,7 s. offen (0 bis 1) und lid (0 bis 2) setzen beides von Hand.
export function figur(eltern, F, huelle, hoehe){ const e=teil(eltern), c=el(e,'canvas'), M=F.mund, L=F.lider, x=c.getContext('2d'); c.width=F.b; c.height=F.h; let zuletzt='';
  e.style.height=hoehe+'px'; e.style.width=(hoehe*F.b/F.h)+'px'; c.style.width='100%'; c.style.height='100%';
  const laut=t=>{ let s=0,n=0; for(let k=-1;k<=1;k++){ const v=huelle[Math.round(t*60)+k]; if(v!=null){ s+=v; n++; } } return n ? s/n : 0; };
  const setze=(streifen,box,k)=>{ const [a,o,a2,o2]=box, w=a2-a, h=o2-o; x.clearRect(a,o,w,h); x.drawImage(streifen,0,k*h,w,h,a,o,w,h); };
  e.male=(t,{lid=-1,offen=-1}={})=>{ const kiefer=offen>=0 ? offen : Math.max(laut(t),laut(t-.035)*.7), stufe=kiefer<.05 ? M.ruhe||0 : Math.min(M.stufen,Math.round(kiefer*M.stufen*1.05));
    const z=(t+1.1)%2.7, b=lid>=0 ? lid : z<.05 ? 1 : z<.13 ? 2 : z<.18 ? 1 : 0, stand=stufe+'/'+b; if(stand===zuletzt) return; zuletzt=stand;
    x.clearRect(0,0,F.b,F.h); x.drawImage(F.grund,0,0); const zeile=M.lacht ? stufe : stufe-1; if(zeile>=0&&zeile<M.stufen) setze(F.m,M.box,zeile); if(b) setze(F.l,L.box,b-1); };
  e.laut=laut; return e; }

// ---------- Teilchen: Konfetti, Sterne, Taler, Funken (eine Leinwand über der laufenden Szene) ----------
let stumm=false, leer=null;
export function stummschalten(x){ stumm=x; }   // die alte Szene unter einem Übergang malt keine Teilchen mehr
const leinwand=()=>{ if(!stumm) return document.getElementById('teilchen').getContext('2d'); if(!leer){ const c=document.createElement('canvas'); c.width=c.height=1; leer=c.getContext('2d'); } return leer; };
export function leeren(){ stumm=false; leinwand().clearRect(0,0,720,1280); }
export const BUNT=['#EF5A6F','#F59E0B','#FFD23F','#3FB950','#3B82F6','#8B5CF6','#FFFFFF'];
function stern(c,x,y,r,dreh,farbe,zacken=5,innen=.45){ c.save(); c.translate(x,y); c.rotate(dreh); c.beginPath(); for(let i=0;i<zacken*2;i++){ const q=i%2 ? r*innen : r, a=i*Math.PI/zacken-Math.PI/2; c[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q); } c.closePath(); c.fillStyle=farbe; c.fill(); c.restore(); }
function form(c,art,x,y,g,dreh,farbe,kipp){ if(art==='stern') return stern(c,x,y,g*1.05,dreh,farbe);
  c.save(); c.translate(x,y); c.rotate(dreh);
  if(art==='taler'){ c.scale(Math.max(.12,Math.abs(kipp)),1); c.beginPath(); c.arc(0,0,g,0,7); c.fillStyle='#F4B52E'; c.fill(); c.lineWidth=g*.2; c.strokeStyle='#C98512'; c.stroke(); c.beginPath(); c.arc(0,0,g*.56,0,7); c.strokeStyle='#FFE08A'; c.lineWidth=g*.13; c.stroke(); }
  else if(art==='blatt'){ c.beginPath(); c.moveTo(0,-g); c.quadraticCurveTo(g*.8,0,0,g); c.quadraticCurveTo(-g*.8,0,0,-g); c.fillStyle=farbe; c.fill(); }
  else if(art==='funke'){ c.beginPath(); c.arc(0,0,g*.5,0,7); c.fillStyle=farbe; c.fill(); }
  else { c.scale(1,Math.max(.15,Math.abs(kipp))); c.fillStyle=farbe; c.fillRect(-g*.5,-g*.32,g,g*.64); } c.restore(); }
// Stoß aus einem Punkt; „ring“ = Abstand am Anfang, damit die Teilchen nicht als Klumpen starten
export function knall(t,t0,{x=360,y=640,n=44,art='konfetti',farben=BUNT,kraft=900,g0=13,g1=26,dauer=1.3,schwere=1500,von=0,bis=360,saat=1,ring=46}={}){ const s=t-t0; if(s<0||s>dauer) return; const c=leinwand();
  for(let i=0;i<n;i++){ const z=k=>wurf(saat*97+i*7.3+k), a=(von+(bis-von)*z(1))*Math.PI/180, v=kraft*(.35+.75*z(2)), weit=ring*(.5+z(10))+v*(1-Math.exp(-2.4*s))/2.4, px=x+Math.cos(a)*weit, py=y-Math.sin(a)*weit+schwere*s*s/2*(.5+.5*z(3))*.55; c.globalAlpha=klemm((dauer-s)/.35);
    form(c,art,px,py,mix(g0,g1,z(4)),z(5)*7+s*(z(6)-.5)*14,farben[Math.floor(z(7)*farben.length)],Math.cos(s*(6+9*z(8))+z(9)*6)); } c.globalAlpha=1; }
// Regen von oben
export function regen(t,t0,t1,{n=70,farben=BUNT,v=620,g0=13,g1=25}={}){ if(t<t0) return; const c=leinwand(); for(let i=0;i<n;i++){ const z=k=>wurf(93+i*5.7+k), s=t-t0-z(1)*(t1-t0); if(s<0) continue; const y=-40+v*(.6+.6*z(2))*s; if(y>1330) continue;
    form(c,'konfetti',z(3)*760-20+Math.sin(s*3+z(4)*6)*34,y,mix(g0,g1,z(5)),s*(z(6)-.5)*9,farben[Math.floor(z(7)*farben.length)],Math.cos(s*(5+7*z(8)))); } }
// Glitzern an festen Stellen: [x, y, Größe, Versatz]
export function funkeln(t,stellen,farbe='#fff'){ const c=leinwand(); stellen.forEach(([x,y,r,ph])=>{ const u=((t*1.35+ph)%1+1)%1, a=Math.sin(u*Math.PI); c.globalAlpha=a; stern(c,x,y,r*(.4+.6*a),u*1.4,farbe,4,.26); }); c.globalAlpha=1; }
export function wolke(t,t0,x,y,g=60,farbe='#fff',n=9,dauer=.5){ const s=(t-t0)/dauer; if(s<0||s>1) return; const c=leinwand(); c.globalAlpha=(1-s)*.95; for(let i=0;i<n;i++){ const a=i/n*6.283, d=g*(.5+1.5*raus(s)); c.beginPath(); c.arc(x+Math.cos(a)*d,y+Math.sin(a)*d*.8,g*(.62-.4*s)*(.8+.4*wurf(i+3)),0,7); c.fillStyle=farbe; c.fill(); } c.globalAlpha=1; }
// Tempo-Striche am Bildrand
export function tempo(t,n=26,farbe='rgba(255,255,255,.5)'){ const c=leinwand(), takt=Math.floor(t*15); c.save(); c.translate(360,640); for(let i=0;i<n;i++){ const a=Math.PI+wurf(i+11+takt*2.3)*Math.PI, r0=500+150*wurf(i+takt*3), l=260, d=10+8*wurf(i); c.rotate(a); c.beginPath(); c.moveTo(r0,-3); c.lineTo(r0+l,-d); c.lineTo(r0+l,d); c.lineTo(r0,3); c.fillStyle=farbe; c.fill(); c.rotate(-a); } c.restore(); }

// ---------- Geburtstagsbande: Kinder von hinten, Arme hoch ----------
const HAUT=['#F6C9A4','#C98B5E','#8A5A3C','#FBD9BD','#E0A878','#6F4630'], HAAR=['#5B3A22','#E8B04A','#1F1A18','#B5482B','#3A2A20','#0F0D0C'], HEMD=['#EF5A6F','#3B82F6','#FFB020','#3FB950','#8B5CF6','#F472B6'], PARTYHUT=[['#FFD23F','#EF5A6F'],['#3B82F6','#fff'],['#EF5A6F','#FFD23F'],['#3FB950','#fff'],['#8B5CF6','#FFD23F'],['#F59E0B','#fff']];
function kind(i, hut){ const haut=HAUT[i%6], haar=HAAR[i%6], hemd=HEMD[i%6], hf=PARTYHUT[i%6], l=(d,s,w)=>`<path d="${d}" stroke="${s}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const hand=(x,y,sp)=>`<g fill="${haut}" stroke="${haut}" stroke-linecap="round"><circle cx="${x}" cy="${y}" r="17"/>`+[-26,-9,9,26].map((w,k)=>{ const a=(w-90)*Math.PI/180, q=k%3 ? 33 : 29; return `<path d="M${x} ${y}L${(x+Math.cos(a)*q).toFixed(1)} ${(y+Math.sin(a)*q).toFixed(1)}" stroke-width="10"/>`; }).join('')+`<path d="M${x} ${y+3}l${22*sp} -9" stroke-width="11"/></g>`;
  const arm=sp=>{ const x=sp<0?58:142, hx=sp<0?2:198; return `<g class="arm" data-sp="${sp}" style="transform-origin:${x}px 214px">${l(`M${x} 214Q${x+sp*40} 150 ${hx} 50`,haut,24)}${l(`M${x} 214Q${x+sp*30} 178 ${x+sp*42} 128`,hemd,37)}${hand(hx,24,-sp)}</g>`; };
  const frisur=[`<path d="M50 118a50 52 0 0 1 100 0v22q-50 26-100 0z" fill="${haar}"/>`,
    `<path d="M50 118a50 52 0 0 1 100 0v18q-50 22-100 0z" fill="${haar}"/><ellipse cx="38" cy="150" rx="17" ry="34" fill="${haar}"/><ellipse cx="162" cy="150" rx="17" ry="34" fill="${haar}"/><circle cx="46" cy="121" r="8" fill="#EF5A6F"/><circle cx="154" cy="121" r="8" fill="#EF5A6F"/>`,
    `<g fill="${haar}">${[[58,112,25],[82,84,27],[116,82,27],[142,110,25],[66,142,23],[100,150,25],[134,142,23],[100,112,36]].map(c=>`<circle cx="${c[0]}" cy="${c[1]}" r="${c[2]}"/>`).join('')}</g>`,
    `<path d="M48 118a52 54 0 0 1 104 0l6 82q-58 20-116 0z" fill="${haar}"/>`,
    `<path d="M50 116a50 52 0 0 1 100 0v20q-50 24-100 0z" fill="${haar}"/><path d="M100 130q26 34 4 82q-30-40-4-82" fill="${haar}"/><circle cx="100" cy="134" r="10" fill="#FFD23F"/>`,
    `<path d="M50 118a50 52 0 0 1 100 0v20q-50 24-100 0z" fill="${haar}"/><g fill="none" stroke="#3a322d" stroke-width="5">${[70,85,100,115,130].map(x=>`<path d="M${x} 74v76"/>`).join('')}</g>`][i%6];
  const kopf=hut ? `<image href="${hut.src}" x="${hut.x}" y="${hut.y}" width="${hut.b}" height="${hut.h}"/>` : `<path d="M62 84L100 0l38 84q-38 14-76 0z" fill="${hf[0]}"/><path d="M75 56l50 0M68 72l64 0" stroke="${hf[1]}" stroke-width="7"/><circle cx="100" cy="0" r="12" fill="${hf[1]}"/>`;
  return `<svg viewBox="0 0 200 420" width="200" height="420" style="overflow:visible">${arm(-1)}${arm(1)}<path d="M44 430V236q2-46 56-46t56 46v194z" fill="${hemd}"/><rect x="84" y="160" width="32" height="42" rx="14" fill="${haut}"/><circle cx="51" cy="126" r="12" fill="${haut}"/><circle cx="149" cy="126" r="12" fill="${haut}"/>${frisur}${kopf}</svg>`; }
// Hut je Abenteuer: Horn, Piratenhut, Forscherhut, Helm; die anderen Kinder tragen Partyhüte
const PIRATENHUT='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 100"><path d="M8 78Q14 34 46 40 90-24 134 40q32-6 38 38Q90 52 8 78z" fill="#1D2B3A" stroke="#E8B04A" stroke-width="7" stroke-linejoin="round"/><circle cx="90" cy="38" r="12" fill="none" stroke="#E8B04A" stroke-width="7"/></svg>');
const HUT={einhorn:{src:'themen/einhorn/bilder/horn-frei.webp',x:64,y:-46,b:72,h:122},piraten:{src:PIRATENHUT,x:10,y:8,b:180,h:100},dino:{src:'themen/dino/bilder/hut.webp',x:-10,y:-14,b:220,h:152},ritter:{src:'themen/ritter/bilder/helm.webp',x:32,y:-66,b:136,h:157}};
// wer: [{i: Kind 0 bis 5, x, y, s: Größe, ph: Versatz im Takt, hut: 1}]
export function bande(eltern, wer, thema){ const K=wer.map(o=>{ const e=teil(eltern,'',kind(o.i,o.hut ? HUT[thema] : null)); return Object.assign(e,{o,arme:[...e.querySelectorAll('.arm')]}); });
  return (t,takt,y0=0,ein=1)=>K.forEach(e=>{ const o=e.o, u=((t/takt+o.ph)%1+1)%1, st=1-Math.pow(1-Math.sin(u*Math.PI),2); setz(e,{x:o.x,y:o.y+y0-st*46*ein+(1-raus(ein))*420,sx:o.s*(1-.04*(st-.5)),sy:o.s*(1+.05*(st-.5)),r:Math.sin(t*5+o.ph*6)*3});
    e.arme.forEach(a=>{ const sp=+a.dataset.sp; a.style.transform=`rotate(${(sp*(6+Math.sin(t*13+o.ph*9+sp)*13)).toFixed(1)}deg)`; }); }); }
// Straße der Startseite, das Haus des Abenteuers in der Mitte
export function strasse(eltern, thema){ const R=['einhorn','piraten','dino','ritter'], m=R.indexOf(thema), e=teil(eltern), b=560, h=b*1101/960; e.style.width=3*b+'px'; e.style.height=h+'px';
  [-1,0,1].forEach(k=>{ const i=el(e,'img'); i.src='/aufnahme/haus-'+R[(m+k+4)%4]+'.png'; i.style.cssText=`position:absolute;left:${(k+1)*(b-1)}px;top:0;width:${b}px;height:${h}px`; });
  return (t,t0,lauf)=>{ const u=t-t0; setz(e,lauf ? {y:760-u*10,s:1+u*.34} : {y:800,s:mix(1.12,1,raus(u/.5))+u*.03}); }; }
// Karte in sieben Fetzen mit gezackten Rändern. e.o = Mitte des Fetzens (0 bis 1) und nach welchem Schnitt er lose ist
export function fetzen(eltern, src, b, h){ const J=(p,q,n,k)=>Array.from({length:n+1},(_,i)=>{ const u=i/n, a=i%n ? (wurf(k*13+i)-.5)*.07 : 0; return [p[0]+(q[0]-p[0])*u+(q[1]-p[1])*a, p[1]+(q[1]-p[1])*u+(q[0]-p[0])*a]; });
  const O=[[0,0],[.35,0],[.68,0],[1,0]], M=[[0,.5],[.27,.46],[.37,.52],[.52,.47],[.64,.53],[.76,.48],[1,.52]], U=[[0,1],[.26,1],[.5,1],[.77,1],[1,1]], m=[0,1,2,3,4,5].map(i=>J(M[i],M[i+1],3,i)), mitte=(a,c)=>{ let r=[]; for(let i=a;i<c;i++) r=r.concat(m[i].slice(i>a?1:0)); return r; }, rueck=a=>a.slice().reverse();
  const v1=J(O[1],M[2],5,21), v2=J(O[2],M[4],5,22), w1=J(M[1],U[1],5,23), w2=J(M[3],U[2],5,24), w3=J(M[5],U[3],5,25);
  const P=[[O[0],...v1,...rueck(mitte(0,2))],[v1[0],...v2,...rueck(mitte(2,4)),...rueck(v1)],[v2[0],O[3],...rueck(mitte(4,6)),...rueck(v2)],[...mitte(0,1),...w1,U[0]],[...mitte(1,3),...w2,U[1],...rueck(w1)],[...mitte(3,5),...w3,U[2],...rueck(w2)],[...mitte(5,6),U[4],U[3],...rueck(w3)]], nach=[1,2,2,3,1,2,3];
  return P.map((p,i)=>{ const e=teil(eltern,'','<img src="'+src+'" style="width:100%;height:100%">'), mx=p.reduce((a,q)=>a+q[0],0)/p.length, my=p.reduce((a,q)=>a+q[1],0)/p.length; e.style.width=b+'px'; e.style.height=h+'px'; e.style.transformOrigin=(mx*100)+'% '+(my*100)+'%'; e.style.filter='drop-shadow(0 10px 14px rgba(18,38,58,.35))';
    e.firstChild.style.clipPath='polygon('+p.map(q=>(q[0]*100).toFixed(2)+'% '+(q[1]*100).toFixed(2)+'%').join(',')+')'; e.o={mx,my,nach:nach[i]}; return e; }); }

// ---------- Kleine Zeichnungen ----------
export const SCHERE=`<svg width="250" height="250" viewBox="0 0 100 100"><g class="kl" style="transform-origin:50px 50px"><path d="M50 50L58 3q6 10 1 28z" fill="#E8EEF3" stroke="#12263A" stroke-width="3" stroke-linejoin="round"/><circle cx="38" cy="78" r="13" fill="none" stroke="#E23A3F" stroke-width="8"/><path d="M50 50L43 67" stroke="#E23A3F" stroke-width="8"/></g><g class="kl" style="transform-origin:50px 50px"><path d="M50 50L42 3q-6 10-1 28z" fill="#CBD6DF" stroke="#12263A" stroke-width="3" stroke-linejoin="round"/><circle cx="62" cy="78" r="13" fill="none" stroke="#E23A3F" stroke-width="8"/><path d="M50 50L57 67" stroke="#E23A3F" stroke-width="8"/></g><circle cx="50" cy="50" r="4" fill="#12263A"/></svg>`;
export const DRUCKER=`<svg width="620" height="330" viewBox="0 0 620 330"><path d="M150 100V20h320v80z" fill="#fff" stroke="#C9D3DC" stroke-width="6"/><rect x="20" y="86" width="580" height="196" rx="44" fill="#2B3644"/><rect x="20" y="86" width="580" height="92" rx="44" fill="#3B495A"/><rect x="84" y="212" width="452" height="26" rx="13" fill="#0E141B"/><circle cx="530" cy="134" r="15" fill="#5BE27A"/><circle cx="484" cy="134" r="11" fill="#FFD23F"/><rect x="66" y="122" width="170" height="24" rx="12" fill="#5E7086"/></svg>`;
export const BUSCH=`<svg width="820" height="520" viewBox="0 0 820 520"><g fill="#3E9146"><circle cx="150" cy="310" r="140"/><circle cx="330" cy="220" r="160"/><circle cx="520" cy="240" r="165"/><circle cx="690" cy="320" r="140"/><rect x="20" y="310" width="780" height="420" rx="80"/></g><g fill="#5BB85F"><circle cx="210" cy="300" r="70"/><circle cx="400" cy="200" r="76"/><circle cx="590" cy="280" r="80"/></g><g fill="#E5484D">${[[170,260],[300,330],[470,290],[640,230],[560,380],[380,150],[720,350]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="13"/>`).join('')}</g></svg>`;
export const AUGEN=`<svg width="180" height="80" viewBox="0 0 180 80"><g fill="#fff" stroke="#12263A" stroke-width="5"><ellipse cx="50" cy="40" rx="32" ry="34"/><ellipse cx="128" cy="40" rx="32" ry="34"/></g><circle cx="60" cy="36" r="14" fill="#12263A"/><circle cx="138" cy="36" r="14" fill="#12263A"/><circle cx="65" cy="31" r="5" fill="#fff"/><circle cx="143" cy="31" r="5" fill="#fff"/></svg>`;
export const ETIKETT=`<svg width="660" height="470" viewBox="0 0 660 470" style="filter:drop-shadow(0 24px 34px rgba(18,38,58,.4))"><path d="M120 20h500q24 0 24 24v382q0 24-24 24H120L16 250q-8-15 0-30z" fill="#FFD23F" stroke="#fff" stroke-width="16" stroke-linejoin="round"/><circle cx="96" cy="235" r="24" fill="#fff" stroke="#D9A400" stroke-width="8"/></svg>`;
export const FINGER=`<svg width="190" height="230" viewBox="0 0 95 115"><path d="M34 60V16a9 9 0 0 1 18 0v32l22 5q13 3 11 17l-4 26q-2 13-15 13H46q-8 0-13-7L14 76q-5-8 2-13 7-4 13 2z" fill="#F6C9A4" stroke="#12263A" stroke-width="4.5" stroke-linejoin="round"/><path d="M52 50v12M63 53v10M74 56v9" stroke="#12263A" stroke-width="3.5" stroke-linecap="round"/></svg>`;
export const ZACKEN=`<svg width="760" height="524" viewBox="0 0 900 620"><path d="M450 20l60 130 120-90-20 140 180-40-110 120 190 50-190 50 100 120-170-30 10 140-120-100-60 110-60-110-120 100 10-140-170 30 100-120-190-50 190-50-110-120 180 40-20-140 120 90z" fill="var(--a1)" stroke="#fff" stroke-width="16" stroke-linejoin="round"/></svg>`;
export const KREUZ='<svg width="230" height="230" viewBox="0 0 100 100"><path d="M18 18L82 82M82 18L18 82" stroke="#fff" stroke-width="30" stroke-linecap="round"/><path d="M18 18L82 82M82 18L18 82" stroke="#D7261E" stroke-width="19" stroke-linecap="round"/></svg>';
export const RISS='<svg width="400" height="400" viewBox="0 0 400 400"><path d="M96 210l40-34 26 40 38-46 34 44 36-38 34 36" fill="none" stroke="#3E3322" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/><path d="M200 168l-14-40M234 214l22 34M150 214l-18 36" stroke="#3E3322" stroke-width="7" stroke-linecap="round"/></svg>';
