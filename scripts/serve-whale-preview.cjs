const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const file=path.resolve(__dirname,'../Progress pictures/Whale Preview.html');
const server=http.createServer((req,res)=>{if(req.url!=='/'&&req.url!=='/whale'){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);});
server.listen(0,'127.0.0.1',()=>console.log('Whale preview: http://127.0.0.1:'+server.address().port+'/whale'));
