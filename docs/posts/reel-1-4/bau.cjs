const {chromium}=require('playwright'),fs=require('fs'),{spawn}=require('child_process');
(async()=>{const srv=require('http').createServer((q,r)=>{const f=__dirname+q.url.split('?')[0];if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':/html$/.test(f)?'text/html':/json$/.test(f)?'application/json':/png$/.test(f)?'image/png':'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(8790);
const b=await chromium.launch();const probe=process.argv[2]==='probe';
const eins=async(f,von,bis,aus)=>{const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://localhost:8790/reel.html?f='+f);await p.waitForFunction(()=>window.bereit);
 if(probe){for(const t of(f===1?[0,1,2.9,4,4.8,5.7,7.2,9,9.9,10.8,11.8,12.9,14.2,15,16.8,17.5,18.2,19.4,20.8,23]:[0.02,.8,1.6,2.9])){await p.evaluate(t=>seek(t),t);await p.screenshot({path:'p'+f+'-'+String(t).padStart(5,'0')+'.png'});}return p.close();}
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-crf','14','-preset','veryfast','-pix_fmt','yuv420p',aus],{stdio:['pipe','inherit','inherit']});
 for(let i=von;i<bis;i++){await p.evaluate(t=>seek(t),i/30);const s=await p.screenshot({type:'jpeg',quality:95});if(!ff.stdin.write(s))await new Promise(r=>ff.stdin.once('drain',r));}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));await p.close();};
if(probe){await eins(1);await eins(2);}else await Promise.all([eins(1,0,90,'h1.mp4'),eins(2,0,90,'h2.mp4'),eins(1,90,410,'ra.mp4'),eins(1,410,732,'rb.mp4')]);
await b.close();srv.close();})();
