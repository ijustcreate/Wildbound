"use strict";
// Device controller + screen, never a general file server or remote shell.
const http = require("node:http");
const os = require("node:os");
const fs = require("node:fs");
const path = require("node:path");
const {randomBytes, randomInt, timingSafeEqual} = require("node:crypto");
const {WebSocketServer, WebSocket} = require("ws");
const privateIPv4 = s => {
  if (typeof s !== "string" || !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(s)) return false;
  const [a,b,...rest] = s.split(".").map(Number);
  if ([a,b,...rest].some(n=>n<0||n>255)) return false;
  return a===10 || a===172&&b>=16&&b<=31 || a===192&&b===168 || a===169&&b===254;
};
function interfaces({test=false}={}){
  if(test)return [{name:"Loopback test",address:"127.0.0.1"}];
  let values;try{values=os.networkInterfaces();}catch{throw Error("Network interface listing unavailable. No LAN room started.");}
  return Object.entries(values).flatMap(([name,items])=>(items||[])
    .filter(i=>i.family==="IPv4" && (!i.internal&&privateIPv4(i.address)||test&&i.address==="127.0.0.1"))
    .map(i=>({name,address:i.address})));
}
const sameSecret=(a,b)=>{if(typeof a!=="string"||typeof b!=="string")return false;const aa=Buffer.from(a),bb=Buffer.from(b);return aa.length===bb.length&&timingSafeEqual(aa,bb);};
const textAssets = Object.freeze({"/":["client.html","text/html; charset=utf-8"],"/join":["client.html","text/html; charset=utf-8"],"/client.js":["client.js","text/javascript; charset=utf-8"],"/client.css":["client.css","text/css; charset=utf-8"]});
const token=()=>randomBytes(16).toString("hex");
class LanRoom {
  constructor(emit,{test=false}={}){this.emit=emit;this.test=test;this.server=null;this.peer=null;this.session=null;}
  interfaces(){return interfaces({test:this.test});}
  async host(requestedAddress){
    this.stop();
    const options=this.interfaces();
    const address=requestedAddress||options[0]?.address;
    if (!options.some(i=>i.address===address)) throw Error("Choose a private Wi-Fi, USB or Bluetooth-network interface on this PC.");
    const secret=this.code=token(), pairingCode=String(randomInt(10000000,100000000));
    const attempts=new Map();
    this.session=null;
    const server=this.server=http.createServer((req,res)=>{
      const host=address+":"+server.address()?.port;
      if(req.headers.host!==host || !["GET","HEAD"].includes(req.method)){res.writeHead(403);return res.end();}
      const asset=textAssets[req.url?.split("?")[0]];
      if(!asset){res.writeHead(404);return res.end("Not found");}
      res.writeHead(200,{"Content-Type":asset[1],"Cache-Control":"no-store","X-Content-Type-Options":"nosniff",
        "Referrer-Policy":"no-referrer","Content-Security-Policy":`default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self' ws://${host}; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`});
      if(req.method==="HEAD")return res.end();
      const stream=fs.createReadStream(path.join(__dirname,asset[0]));stream.on("error",()=>res.destroy());stream.pipe(res);
    });
    server.maxConnections=12; server.requestTimeout=5000;server.headersTimeout=5000;
    const wss=this.wss=new WebSocketServer({noServer:true,maxPayload:8192,perMessageDeflate:false});
    server.on("upgrade",(req,socket,head)=>{
      const host=address+":"+server.address()?.port;
      // Browser's own origin and the one-time capability protect against unwanted
      // cross-origin websocket attempts. No binding to all interfaces.
      const remote=req.socket.remoteAddress, now=Date.now(), previous=attempts.get(remote);
      const blocked=previous&&now-previous.start<60000&&previous.count>=8;
      const validCode=sameSecret(req.url,"/socket/"+secret)||sameSecret(req.url,"/socket/"+pairingCode);
      if(req.headers.host!==host || req.headers.origin!=="http://"+host || blocked ||
        !validCode ||
        !(privateIPv4(req.socket.remoteAddress)||this.test&&req.socket.remoteAddress==="127.0.0.1") || this.peer){
        if(!validCode){if(attempts.size>=32)attempts.clear();attempts.set(remote,previous&&now-previous.start<60000?{start:previous.start,count:previous.count+1}:{start:now,count:1});}
        socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");socket.destroy();return;
      }
      wss.handleUpgrade(req,socket,head,ws=>{this.peer=ws;this.connect(ws);});
    });
    await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,address,resolve);});
    server.on("error",()=>this.stop());
    const host=address+":"+server.address().port;
    return {address:"http://"+host+"/join#"+secret,joinUrl:"http://"+host+"/join",pairingCode,interface:address};
  }
  connect(ws){
    let accepted=false, last=0, packets=0, windowAt=0, alive=true;
    const timeout=setTimeout(()=>{if(!accepted)ws.close(1008,"Pairing required");},5000);
    const watchdog=setInterval(()=>{if(!alive){ws.terminate();return;}alive=false;ws.ping();
      if(accepted&&Date.now()-last>700)this.emit({type:"input",peer:"lan",input:{}});},500);
    ws.on("pong",()=>alive=true);
    ws.on("message",(raw,binary)=>{
      alive=true;
      if(binary||raw.length>8192)return ws.close(1008,"Invalid packet");
      const now=Date.now();if(now-windowAt>=1000){packets=0;windowAt=now;}if(++packets>80)return ws.close(1008,"Input rate");
      let data;try{data=JSON.parse(raw.toString("utf8"));}catch{return;}
      if(!data||typeof data!=="object")return;
      if(!accepted){
        if(data.type!=="hello"||typeof data.name!=="string")return ws.close(1008,"Hello required");
        if(this.session&&!sameSecret(data.resume,this.session.key))return ws.close(1008,"A guest already owns this room. Ask the host to stop and reopen it.");
        if(!this.session)this.session={key:token(),name:data.name.trim().replace(/[\u0000-\u001f]/g,"").slice(0,20)||"Explorer"};
        accepted=true;clearTimeout(timeout);last=now;
        ws.send(JSON.stringify({type:"paired",resume:this.session.key}));
        this.emit({type:"hello",peer:"lan",name:this.session.name});
        return;
      }
      if(data.type==="input"&&data.input&&typeof data.input==="object"&&!Array.isArray(data.input)){
        last=now;this.emit({type:"input",peer:"lan",input:data.input});
      }else if(data.type==="board-vote"&&typeof data.nonce==="string"&&data.nonce.length<128)
        this.emit({type:"board-vote",peer:"lan",nonce:data.nonce,ready:data.ready===true});
      else if(data.type==="character-preview-request"&&typeof data.id==="string"&&data.id.length<=128)
        this.emit({type:"character-preview-request",peer:"lan",id:data.id});
      else if(data.type==="character-select"&&(data.kind==="saved"&&typeof data.id==="string"&&data.id.length<=128||data.kind==="new"&&typeof data.name==="string"&&data.name.length<=20))
        this.emit({type:"character-select",peer:"lan",kind:data.kind,id:data.kind==="saved"?data.id:undefined,name:data.kind==="new"?data.name:undefined});
    });
    ws.on("error",()=>{});
    ws.on("close",()=>{clearTimeout(timeout);clearInterval(watchdog);if(this.peer===ws)this.peer=null;
      if(accepted&&this.server)this.emit({type:"left",peer:"lan"});});
  }
  send(data){
    if(this.peer?.readyState!==WebSocket.OPEN||!this.session||!data||!["welcome","board-invite","frame","status","closed","character-options","character-preview","character-joined","character-error"].includes(data.type))return false;
    if(data.peer&&data.peer!=="lan")return false;
    if(data.type==="frame"){
      // A slow guest cannot accumulate images or delay controls.
      if(this.peer.bufferedAmount>250000||typeof data.image!=="string"||!/^data:image\/(?:png|jpeg);base64,/.test(data.image)||data.image.length>800000)return false;
    }
    const body=JSON.stringify(data);if(body.length>950000)return false;
    this.peer.send(body);return true;
  }
  stop(){
    const peer=this.peer,server=this.server,wss=this.wss;this.server=null;this.peer=null;this.wss=null;this.session=null;this.code=null;
    if(peer){try{peer.close(1000,"Host ended the room");}catch{}}
    wss?.close();server?.close();server?.closeAllConnections?.();
  }
}
module.exports={LanRoom,privateIPv4,interfaces};
