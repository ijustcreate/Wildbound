const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const player = JSON.stringify(require('../authored/rigs.json').player);
const types = {'.js':'text/javascript','.html':'text/html','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json'};
http.createServer((req,res)=>{
  const url = req.url.split('?')[0];
  if(url === '/player.json'){
    res.setHeader('Content-Type','application/json');
    return res.end(player);
  }
  const file = url === '/' ? 'item-review/index.html' : url.slice(1);
  const mime = types[path.extname(file)];
  if (!mime || !/^(item-review|src|assets)\/[\w./-]+$/.test(file) || file.includes('..')){
    res.writeHead(404).end();
    return;
  }
  fs.readFile(path.join(root,file),(error,data)=>{
    if(error) return res.writeHead(404).end();
    res.setHeader('Content-Type',mime);
    res.end(data);
  });
}).listen(4387,'127.0.0.1',()=>{
  const url = 'http://127.0.0.1:4387/';
  console.log('Wildbound items at '+url);
  if(process.argv.includes('--open') && process.platform==='win32'){
    require('node:child_process').spawn('explorer.exe',[url],{windowsHide:true});
  }
});

