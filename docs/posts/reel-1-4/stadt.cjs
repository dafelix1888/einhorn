// Erfundene Kleinstadt für die Aufnahme: keine echte Adresse, keine echten Straßen. Kacheln als SVG.
const L0=53.55,G0=9.95,dLat=0.00080,dLng=0.00134,N=11,M=5;
const wackel=(a,b)=>Math.sin(a*12.9898+b*78.233)*0.5;
const lat=(i,j)=>L0+(i-M)*dLat+wackel(i,j)*0.00022+Math.sin(j*0.7)*0.00016, lng=(i,j)=>G0+(j-M)*dLng+wackel(j+3,i)*0.0003+Math.sin(i*0.6)*0.0002;
const namen=['Ahornweg','Amselgasse','Birkenweg','Drosselweg','Fliederweg','Sonnenweg','Gartenweg','Kastanienallee','Lindenweg','Meisenweg','Rosenweg'];
const quer=['Igelpfad','Hasenweg','Dachsweg','Fuchsweg','Eulenweg','Blumenstraße','Libellenweg','Bienenweg','Mohnweg','Kleeweg','Wiesenweg'];
const el=[];let id=1;const nid=(i,j)=>1000+i*N+j;const luecke=(i,j)=>((i*7+j*5)%13===4);
const linien=[];
for(let i=0;i<N;i++){const nodes=[],geometry=[];for(let j=0;j<N;j++){nodes.push(nid(i,j));geometry.push({lat:lat(i,j),lon:lng(i,j)});}
 const t={highway:i===7?'tertiary':'residential',name:namen[i]};el.push({type:'way',id:id++,nodes,geometry,tags:t});linien.push({g:geometry,t});}
for(let j=0;j<N;j++){const nodes=[],geometry=[];for(let i=0;i<N;i++){nodes.push(nid(i,j));geometry.push({lat:lat(i,j),lon:lng(i,j)});}
 const t={highway:j%4===2?'footway':'residential',name:j%4===2?undefined:quer[j]};el.push({type:'way',id:id++,nodes,geometry,tags:t});linien.push({g:geometry,t});}
for(let i=0;i<N;i+=2)for(let j=0;j<N;j+=3)el.push({type:'node',id:5000+i*N+j,lat:lat(i,j),lon:lng(i,j),tags:{highway:'crossing',crossing:'zebra'}});
[[1,1],[2,6],[5,2],[6,7],[7,4],[3,3],[8,6],[9,4],[8,8],[4,8]].forEach(([i,j],k)=>el.push({type:'node',id:6000+k,lat:lat(i,j)+0.00008,lon:lng(i,j)+0.0002,tags:{amenity:'bench'}}));
el.push({type:'node',id:7001,lat:53.55208,lon:9.95282,tags:{leisure:'playground',name:'Spielplatz'}});
el.push({type:'node',id:7002,lat:lat(4,3)+0.0002,lon:lng(4,3)+0.0004,tags:{leisure:'playground',name:'Spielplatz'}});
const zelle=(i,j)=>[[lat(i,j),lng(i,j)],[lat(i,j+1),lng(i,j+1)],[lat(i+1,j+1),lng(i+1,j+1)],[lat(i+1,j),lng(i+1,j)]];
const parks=[[8,5],[8,6],[4,3],[2,8],[9,1]];
parks.forEach(([i,j],k)=>{const z=zelle(i,j);el.push({type:'way',id:8001+k,center:{lat:z.reduce((a,p)=>a+p[0],0)/4,lon:z.reduce((a,p)=>a+p[1],0)/4},tags:{leisure:'park',name:'Park'}});});
const OSM={version:0.6,elements:el};
const X=(lo,z)=>(lo+180)/360*2**z*256,Y=(la,z)=>{const r=la*Math.PI/180;return(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z*256;};
function kachel(z,x,y){const px=(la,lo)=>(X(lo,z)-x*256).toFixed(1)+','+(Y(la,z)-y*256).toFixed(1);const m=2**(z-17);
 let s='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><rect width="256" height="256" fill="#f2efe9"/>';
 for(const[i,j]of parks)s+='<polygon points="'+zelle(i,j).map(p=>px(...p)).join(' ')+'" fill="#c3e6b4"/>';
 for(let i=0;i<N-1;i++)for(let j=0;j<N-1;j++){if(parks.some(p=>p[0]===i&&p[1]===j))continue;const c=zelle(i,j),mix=(u,v)=>[0,1].map(k=>c[0][k]*(1-u)*(1-v)+c[1][k]*u*(1-v)+c[2][k]*u*v+c[3][k]*(1-u)*v);
  for(let a=0;a<4;a++)for(let b=0;b<2;b++){const u=.13+a*.2,v=b?.62:.17,w=.11+Math.abs(wackel(i*5+a,j*3+b))*.1,h=.2;if(Math.abs(wackel(i+a*3,j+b*7))<.06)continue;s+='<polygon points="'+[mix(u,v),mix(u+w,v),mix(u+w,v+h),mix(u,v+h)].map(p=>px(...p)).join(' ')+'" fill="#d9d0c9" stroke="#c4b8ad" stroke-width="'+(.6*m)+'"/>';}}
 for(const pass of[0,1])for(const l of linien){const p=l.g.map(q=>px(q.lat,q.lon)).join(' '),f=l.t.highway==='footway',b=l.t.highway==='tertiary';
  if(f){if(pass)s+='<polyline points="'+p+'" fill="none" stroke="#fa8072" stroke-width="'+1.6*m+'" stroke-dasharray="'+4*m+' '+3*m+'"/>';}
  else s+='<polyline points="'+p+'" fill="none" stroke="'+(pass?(b?'#f7fabf':'#fff'):'#bbb')+'" stroke-width="'+(pass?(b?9:6.5):(b?11:8))*m+'" stroke-linejoin="round"/>';}
 for(const e of el){const a=(e.tags||{}).amenity==='bench',sp=(e.tags||{}).leisure==='playground';if(!a&&!sp||z<16)continue;const[x1,y1]=px(e.lat,e.lon).split(',').map(Number);if(sp)s+='<rect x="'+(x1-9*m)+'" y="'+(y1-6*m)+'" width="'+34*m+'" height="'+22*m+'" rx="3" fill="#b6f0d0" stroke="#5fb58a"/>';else s+='<rect x="'+(x1-3*m)+'" y="'+(y1-1.5*m)+'" width="'+6*m+'" height="'+3*m+'" fill="#734a08"/>';}
 return s+'</svg>';}
const json=(r,o)=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o),headers:{'Access-Control-Allow-Origin':'*'}});
const adresse={lat:String(lat(5,5)),lon:String(lng(5,5)),display_name:'Sonnenweg 5, Musterort'};
async function anschliessen(c,warte=0){const w=ms=>new Promise(r=>setTimeout(r,ms));
 await c.route(/^https?:\/\/(?!localhost)/,async r=>{const u=new URL(r.request().url());
  if(u.host==='tile.openstreetmap.org'){const m=u.pathname.match(/(\d+)\/(\d+)\/(\d+)/);return r.fulfill({status:200,contentType:'image/svg+xml',body:kachel(+m[1],+m[2],+m[3])});}
  if(u.pathname==='/suche')return json(r,{features:[{properties:{name:'Sonnenweg',street:'Sonnenweg',housenumber:'5',postcode:'12345',city:'Musterort'},geometry:{coordinates:[+adresse.lon,+adresse.lat]}}]});
  if(u.pathname==='/adresse')return json(r,[adresse]);
  if(u.pathname==='/overpass'){await w(warte);return json(r,OSM);}
  if(u.pathname==='/hoehe'){const n=u.searchParams.get('latitude').split(',').length;return json(r,{elevation:Array.from({length:n},(_,i)=>10+(i%5))});}
  return r.abort();});}
module.exports={anschliessen,kachel,N,lat,lng,zelle,parks,wackel,linien,el};   // Einzelteile für die Trailer (stimmen/trailer-bau/aufnahme.cjs)
