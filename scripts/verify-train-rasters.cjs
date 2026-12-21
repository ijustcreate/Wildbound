const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','train-rasters');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.commandLine.appendSwitch('mute-audio');
async function sample(){
 const {drawTrainCar}=await import('../src/train-art.mjs');
 const {defaultTrainDesign}=await import('../src/train-design.mjs');
 const d=defaultTrainDesign(),canvas=document.createElement('canvas');
 canvas.width=900;canvas.height=660;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 const original=document.createElement.bind(document),surfaces=[];
 let pixels=0,count=0;
 document.createElement=(tag,...args)=>{
  const result=original(tag,...args);
  if(tag==='canvas')surfaces.push(result);
  return result;
 };
 const images={},fingerprints=[],costs=[];
 const imageData=window.ImageData,control=defaultTrainDesign(),paired=[];
 for(let n=0;n<32;n++){
  const a=n*Math.PI/16;
  const render=(design,fast)=>{
  // Force the Canvas fallback only inside this isolated comparison.
  window.ImageData=fast?imageData:undefined;
  c.fillStyle='#344840';c.fillRect(0,0,900,660);
  const start=performance.now();
  for(const [index,base] of d.cars.entries()){
   const car={...base,index,x:0,y:0,z:0,a};
   c.save();c.translate([215,215,665,665,215][index],[205,411,205,520,575][index]);
   const open=n%4===2;
   drawTrainCar(c,design,car,{time:2,distance:n*4,speed:40,engine:true,roofAlpha:open?.15:1,
    riders:open?[{x:0,y:0,height:0}]:[],occlusionFrame:{},wallVisibility:new Map()});
   c.restore();
  }
  const elapsed=performance.now()-start;
  const bytes=new Uint32Array(c.getImageData(0,0,900,660).data.buffer);
  let hash=0;for(const pixel of bytes)hash=(Math.imul(hash,31)+pixel)|0;
  if(fast){
   pixels+=surfaces.reduce((total,v)=>total+v.width*v.height,0);
   count+=surfaces.length;
  }
  surfaces.length=0;
  return {elapsed,hash};
  };
  const [fast,slow]=n%2?[render(d,true),render(control,false)]:[render(control,false),render(d,true)].reverse();
  window.ImageData=imageData;
  if(fast.hash!==slow.hash)throw Error('Raster mismatch '+n);
  costs.push(fast.elapsed);paired.push(fast.elapsed/slow.elapsed);fingerprints.push(fast.hash);
  if([0,2,4,8].includes(n))images[n]=canvas.toDataURL().split(',')[1];
 }
 costs.sort((a,b)=>a-b);
 const ratio=paired.sort((a,b)=>a-b)[16];
 document.createElement=original;
 const {trainCarsInView}=await import('../src/train-render-view.mjs');
 // Reconstruct the same picture from narrow camera strips. This exercises
 // diagonal corners, wheel passes and asymmetric roof anchors separately.
 const draw=(car,view)=>{
  if(view&&!trainCarsInView([car],view,d.art).length)return;
  c.save();
  if(view){c.beginPath();c.rect(view.left,view.top,view.right-view.left,view.bottom-view.top);c.clip();}
  drawTrainCar(c,d,car,{time:2,distance:9,speed:40,engine:true,view,roofAlpha:1});
  c.restore();
 };
 let comparisons=0;
 for(let i=0;i<8;i++)for(const [index,base] of d.cars.entries()){
  const car={...base,index,x:250,y:320,z:20,a:i*Math.PI/4+.017};
  c.clearRect(0,0,500,520);draw(car);
  const reference=new Uint32Array(c.getImageData(0,0,500,520).data.buffer);
  for(const horizontal of [false,true]){
   c.clearRect(0,0,500,520);
   for(let j=0;j<520;j+=52)draw(car,horizontal?
    {left:0,right:500,top:j,bottom:j+52}:{left:j,right:j+52,top:0,bottom:520});
   const tiled=new Uint32Array(c.getImageData(0,0,500,520).data.buffer);
   if(!reference.every((v,j)=>v===tiled[j]))throw Error('Clipped '+car.kind+' heading '+i+' horizontal '+horizontal);
   comparisons++;
  }
 }
 return {images,fingerprints,median:costs[16],p95:costs[30],pixels,count,comparisons,ratio};
}
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const file=path.join(root,'scripts','train-raster-test.html');
 await win.loadFile(file);
 const {images,...data}=await win.webContents.executeJavaScript('('+sample.toString()+')()');
 const stage=process.argv.includes('--baseline')?'baseline':'current';
 for(const [i,image] of Object.entries(images))fs.writeFileSync(path.join(out,stage+i+'.png'),Buffer.from(image,'base64'));
 fs.writeFileSync(path.join(out,stage+'.json'),JSON.stringify(data));
 console.log(stage,data.median,data.p95,data.pixels,data.count,data.comparisons,data.ratio);
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1);});
