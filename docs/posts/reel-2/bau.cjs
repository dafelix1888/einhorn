// Zeichnet Reel 2 Bild für Bild (UNICORN-394). node bau.cjs probe = nur Standbilder
const {chromium}=require('playwright'),fs=require('fs'),{spawn}=require('child_process');
(async()=>{const srv=require('http').createServer((q,r)=>{const f=__dirname+q.url.split('?')[0];if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':/html$/.test(f)?'text/html':/json$/.test(f)?'application/json':/png$/.test(f)?'image/png':'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(8791);
const b=await chromium.launch();const probe=process.argv[2]==='probe';
const seite=async()=>{const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://localhost:8791/reel.html');await p.waitForFunction(()=>window.bereit);return p;};
if(probe){const p=await seite();for(const t of process.argv.slice(3).map(Number)){await p.evaluate(t=>seek(t),t);await p.screenshot({path:'p-'+t.toFixed(2)+'.png',scale:'css'});}await b.close();srv.close();return;}
const p0=await seite();const N=Math.round(await p0.evaluate(()=>window.ENDE)*30);await p0.close();const teile=4,je=Math.ceil(N/teile);
await Promise.all([...Array(teile)].map(async(_,n)=>{const p=await seite();const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-crf','16','-preset','veryfast','-pix_fmt','yuv420p','teil'+n+'.mp4'],{stdio:['pipe','inherit','inherit']});
 for(let i=n*je;i<Math.min(N,(n+1)*je);i++){await p.evaluate(t=>seek(t),i/30);const s=await p.screenshot({type:'jpeg',quality:93});if(!ff.stdin.write(s))await new Promise(r=>ff.stdin.once('drain',r));}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));await p.close();}));
fs.writeFileSync('teile.txt',[...Array(teile)].map((_,n)=>`file 'teil${n}.mp4'`).join('\n'));await b.close();srv.close();})();
