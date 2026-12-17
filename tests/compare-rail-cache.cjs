// Full carriage cache A/B in a muted Electron renderer. Paired inputs,
// alternating order, no per-frame readback during the timing pass.
const {app,BrowserWindow}=require('electron');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'rail-compare-')));
app.commandLine.appendSwitch('mute-audio');
async function compare(urls,quick){
 const engines=[];
 for(const url of urls){
  const {defaultTrainDesign}=await import(url+'train-design.mjs');
  const {drawTrainCar}=await import(url+'train-art.mjs');
  const d=defaultTrainDesign();
  const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
  c.canvas.width=480;c.canvas.height=480;
  const samples=[];
  function draw(i){
   const index=i%d.cars.length;
   const car={...d.cars[index],index,x:240,y:274,z:0,a:(i*73%256)*Math.PI/128};
   const riders=(i%3)?[{x:20,y:-4,height:0}]:[];
   const options={engine:true,time:i/19,distance:i*3,speed:180,world:{time:i/19,scenery:[]},
    roofAlpha:[1,.25,0][i%3],riders,occlusionFrame:{parts:new Map()},wallVisibility:new Map()};
   c.resetTransform();c.clearRect(0,0,480,480);
   if(i%2)c.translate(.25,.75);
   drawTrainCar(c,d,car,options);
  }
  engines.push({draw,c,samples});
 }
 const proto=CanvasRenderingContext2D.prototype,rect=proto.fillRect;
 let calls=0,changed=0,visible=0,first;
 const counts=[0,0],cases=quick?32:256;
 // Discard initialization costs before timing.
 for(const e of engines)for(let i=0;i<5;i++)e.draw(i);
 for(let i=5;i<(quick?25:65);i++)for(let j=0;j<2;j++){
  const e=engines[(i+j)%2],t=performance.now();
  e.draw(i);e.samples.push(performance.now()-t);
 }
 proto.fillRect=function(...args){calls++;return rect.apply(this,args);};
 for(let i=0;i<cases;i++){
  const results=engines.map(({c,draw},j)=>{
   calls=0;draw(i);counts[j]+=calls;
   return new Uint32Array(c.getImageData(0,0,480,480).data.buffer);
  });
  for(let p=0;p<results[0].length;p++){
   if(results[0][p])visible++;
   if(results[0][p]!==results[1][p]){changed++;first??={i,p};}
  }
  if(i%16===0)await new Promise(r=>setTimeout(r,0));
 }
 proto.fillRect=rect;
 const median=engines.map(({samples:a})=>a.sort((x,y)=>x-y)[a.length/2]);
 return {cases,changed,first,visible,counts,median};
}
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const versions=process.argv.slice(-2);
 const urls=versions.map(v=>{
  if(!/^(source|alphav\d+\.\d+)$/.test(v))throw Error('Pass reference and candidate versions or source');
  return pathToFileURL(path.join(v==='source'?root:path.join(root,'dist',v,'Wildbound-win32-x64/resources/app'),'src')+path.sep).href;
 });
 const file=path.join(out,'rail-compare.html');fs.writeFileSync(file,'<!doctype html><title>Rail cache comparison</title>');
 await win.loadFile(file);
 const r=await win.webContents.executeJavaScript('('+compare.toString()+')('+JSON.stringify(urls)+','+process.argv.includes('--quick')+')');
 console.log(JSON.stringify({versions,...r}));
 fs.writeFileSync(path.join(out,'rail-compare-'+Date.now()+'.json'),JSON.stringify({versions,...r}));
 win.destroy();app.exit(r.changed||!r.visible||!r.counts.every(Boolean)?1:0);
}).catch(e=>{console.error(e);app.exit(1)});
setTimeout(()=>app.exit(2),180000);
