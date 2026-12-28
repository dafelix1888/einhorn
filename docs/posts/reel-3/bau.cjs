// Zeichnet reel.html Bild für Bild (30 fps) zu bild.mp4. „node bau.cjs probe“: nur Standbilder zum Ansehen.
const {chromium}=require('playwright'),fs=require('fs'),{spawn}=require('child_process');
(async()=>{const srv=require('http').createServer((q,r)=>{const f=__dirname+decodeURIComponent(q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':/html$/.test(f)?'text/html':/png$/.test(f)?'image/png':/webp$/.test(f)?'image/webp':/woff$/.test(f)?'font/woff':'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(8791);
const b=await chromium.launch();const probe=process.argv[2]==='probe',ENDE=27.5;
const eins=async(von,bis,aus)=>{const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://localhost:8791/reel.html');await p.waitForFunction(()=>window.bereit);
 if(probe){for(const t of[0.2,1.5,3.6,4.2,5.2,6,8,9,11,12,14.5,15.5,17.5,19,20,21.5,23,23.8,25,27]){await p.evaluate(t=>seek(t),t);await p.screenshot({path:'p-'+String(t).padStart(4,'0')+'.png',scale:'css'});}return p.close();}
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-crf','14','-preset','veryfast','-pix_fmt','yuv420p',aus],{stdio:['pipe','inherit','inherit']});
 for(let i=von;i<bis;i++){await p.evaluate(t=>seek(t),i/30);const s=await p.screenshot({type:'jpeg',quality:95});if(!ff.stdin.write(s))await new Promise(r=>ff.stdin.once('drain',r));}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));await p.close();};
const N=Math.round(ENDE*30),T=4,st=Math.ceil(N/T);
if(probe)await eins();else await Promise.all([...Array(T)].map((_,j)=>eins(j*st,Math.min(N,(j+1)*st),'b'+j+'.mp4')));
await b.close();srv.close();})();
