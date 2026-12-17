// Run with muted Electron, two numbered packages or a package and source.
const {app,BrowserWindow,net,session}=require('electron');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output');
const versions=process.argv.slice(2).filter(a=>!a.startsWith('--'));
if(versions.length!==2)throw Error('Supply control and trial');
const urls=versions.map(v=>pathToFileURL(path.resolve(root,v==='source'?'.':'dist/'+v+'/Wildbound-win32-x64/resources/app','src/wildbound-twilight-edge.mjs')).href);
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'pan-')));
app.commandLine.appendSwitch('mute-audio');
async function compare(urls){
 const mods=await Promise.all(urls.map(u=>import(u)));
 const canvas=document.createElement('canvas'),game={time:0,trainTest:{}};
 canvas.width=1762;canvas.height=938;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 const samples=[[],[]];
 function draw(i,k){
  const mod=mods[i],time=game.time=k/9+3.5;
  const p=mod.TWILIGHT_WATERFALL,x=p.x+k*8,y=p.y+235*Math.sin(k/5);
  const bounds={left:x-440.5,top:y-234.5,right:x+440.5,bottom:y+234.5};
  c.resetTransform();c.fillStyle='#235765';c.fillRect(0,0,1762,938);
  c.setTransform(2,0,0,2,-bounds.left*2,-bounds.top*2);
  const t=performance.now();
  mod.drawTwilightBoundary(c,bounds,time,game);
  mod.drawTwilightForeground(c,bounds,time);
  if(k>=0)samples[i].push(performance.now()-t);
  return new Uint32Array(c.getImageData(0,0,1762,938).data.buffer);
 }
 for(let i=0;i<2;i++)draw(i,-2);
 await new Promise(resolve=>setTimeout(resolve,600));
 for(let i=0;i<2;i++)draw(i,-1);
 let changed=0,visible=0,moving=0,previous,sheet;
 for(let k=0;k<24;k++){
  const a=draw(k%2,k),b=draw(1-k%2,k);
  for(let n=0;n<a.length;n++){
   if(a[n]!==b[n])changed++;
   if(a[n]!==0xff655723)visible++;
  }
  if(previous&&previous.some((v,i)=>a[i]!==v))moving++;
  previous=a;
  if(k===16)sheet=canvas.toDataURL().split(',')[1];
 }
 return {changed,visible,moving,sheet,medians:samples.map(s=>s.sort((a,b)=>a-b)[11])};
}
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const url=pathToFileURL(path.join(root,'index.html')).href;
 session.defaultSession.protocol.handle('file',req=>req.url===url?new Response('<!doctype html>',{headers:{'Content-Type':'text/html'}}):net.fetch(req,{bypassCustomProtocolHandlers:true}));
 await win.loadURL(url);
 const {sheet,...report}=await win.webContents.executeJavaScript('('+compare.toString()+')('+JSON.stringify(urls)+')');
 console.log(versions,report);
 fs.writeFileSync(path.join(out,'pan-'+versions[1]+'.png'),Buffer.from(sheet,'base64'));
 win.destroy();app.exit(report.changed||!report.visible||report.moving!==23?1:0);
}).catch(error=>{console.error(error);app.exit(1);});
setTimeout(()=>app.exit(2),90000);
