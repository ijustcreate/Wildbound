// Disposable loopback-only bridge for source-browser QA. Production uses native Electron IPC.
const path=require('node:path'),http=require('node:http'),fs=require('node:fs');
const {LanRoom}=require('../lan/room.cjs');
const queue=[],room=new LanRoom(d=>queue.push(d),{test:true});
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.wav':'audio/wav','.ogg':'audio/ogg'};
const json=(res,value)=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value));};
const server=http.createServer(async(req,res)=>{
 try{const url=new URL(req.url,'http://localhost'),p=url.pathname;
 if(p==='/__qa/events')return json(res,queue.splice(0));
 if(p==='/__qa/room')return json(res,await room.host('127.0.0.1'));
 if(p==='/__qa/stop'){room.stop();return json(res,true);}
 if(p==='/__qa/send'){let raw='';for await (const c of req){raw+=c;if(raw.length>1000000){req.destroy();return;}}room.send(JSON.parse(raw));return json(res,true);}
 const file=path.resolve(root,'.'+(p==='/'?'/index.html':decodeURIComponent(p)));
 if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 const stat=await fs.promises.stat(file);if(!stat.isFile())throw new Error('not file');
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.setHeader('Cache-Control','no-store');
 fs.createReadStream(file).pipe(res);
 }catch{res.writeHead(404);res.end('not found');}
});
server.listen(0,'127.0.0.1',()=>console.log('TEST_URL=http://127.0.0.1:'+server.address().port));
process.on('SIGTERM',()=>{room.stop();server.close();});
