// Run with electron scripts/verify-crowd-batch.cjs --mute-audio
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-batch-')));
app.commandLine.appendSwitch('mute-audio');
async function verify(url){
 const {flushHorde}=await import(url);
 function make(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas.getContext('2d');
 }
 const poses=Array.from({length:97},(_,i)=>{
  const c=make(256,320);
  c.fillStyle='rgb('+[i*17%256,i*53%256,180]+')';
  c.fillRect(16,32,224,272);
  c.fillStyle='#381f20';c.fillRect(32,64,64,32);
  return c.canvas;
 });
 const rows=[];
 for(const [count,unique] of [[8,2],[96,96],[100,8],[500,12],[97,97],[100,4]]){
  const actual=make(512,384),expected=make(512,384);
  expected.imageSmoothingEnabled=false;
  const stamps=Array.from({length:count},(_,i)=>({
   image:poses[i%unique],x:8+(i%25)*19,y:10+Math.floor(i/25)*17,w:32,h:40,
  }));
  for(const s of stamps)expected.drawImage(s.image,s.x,s.y,s.w,s.h);
  const stats={};
  flushHorde(actual,stamps,stats);
  const pixels=c=>c.getImageData(0,0,512,384).data;
  const reference=pixels(expected),output=pixels(actual);
  const mismatch=output.findIndex((x,i)=>x!==reference[i]);
  if(mismatch>=0||stamps.length)throw Error(JSON.stringify({count,unique,mismatch,stats}));
  if(unique<=96?stats.instances!==count||stats.batches!==1:stats.batches)throw Error('Unexpected GPU path '+JSON.stringify({count,unique,stats}));
  rows.push({count,unique,...stats});
 }
 return rows;
}
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false});
 win.webContents.setAudioMuted(true);
 const html=path.join(app.getPath('userData'),'check.html');
 fs.writeFileSync(html,'<!doctype html><title>Batch check</title>');
 await win.loadFile(html);
 const root=process.env.WILDBOUND_VERIFY_APP||path.resolve(__dirname,'..');
 const url=pathToFileURL(path.join(root,'src/horde-batch.mjs')).href;
 const result=await win.webContents.executeJavaScript('('+verify+')('+JSON.stringify(url)+').catch(e=>({error:String(e)}))');
 if(result.error)throw Error(result.error);
 console.log(result);
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
