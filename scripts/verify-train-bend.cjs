// Muted component replay. --record saves the current painter to ignored
// test-output. --compare alternates that local control and the new painter.
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','train-bend');
const record=process.argv.includes('--record'),compare=process.argv.includes('--compare');
fs.mkdirSync(out,{recursive:true});
if(record){
 const source=fs.readFileSync(path.join(root,'src/train-art.mjs'),'utf8');
 const furniture=fs.readFileSync(path.join(root,'src/train-furniture-order.mjs'),'utf8');
 fs.writeFileSync(path.join(out,'furniture.mjs'),furniture.replaceAll("from './","from '../../src/"));
 fs.writeFileSync(path.join(out,'control.mjs'),source.replaceAll("from './","from '../../src/")
  .replace('../../src/train-furniture-order.mjs','./furniture.mjs'));
}
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.commandLine.appendSwitch('mute-audio');
async function replay(compare){
 const {defaultTrainDesign}=await import('../src/train-design.mjs');
 const {trainCars,buildTrainRoute}=await import('../src/train-track.mjs');
 const make=async module=>{
  const design=defaultTrainDesign(),route=buildTrainRoute(design);
  const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=560;
  return {design,route,canvas,c:canvas.getContext('2d',{willReadFrequently:true}),paint:module.drawTrainCar,times:[],layers:0};
 };
 const next=await make(await import('../src/train-art.mjs'));
 const old=compare&&await make(await import('../test-output/train-bend/control.mjs'));
 let active;
 const create=document.createElement.bind(document);
 document.createElement=(tag,...args)=>{
  if(active&&tag==='canvas')active.layers++;
  return create(tag,...args);
 };
 const frames=[],images={};
 function draw(run,i){
  const {design,route,c,paint}=run;
  const distance=180+i*8,cars=trainCars({design,route,distance});
  c.fillStyle='#314735';c.fillRect(0,0,1200,560);
  c.imageSmoothingEnabled=false;
  active=run;
  const start=performance.now();
  for(const [pane,owner] of [0,3].entries()){
   const {x,y}=cars[owner],view={left:x-300,right:x+300,top:y-330,bottom:y+230};
   c.save();c.beginPath();c.rect(pane*600,0,600,560);c.clip();c.translate(pane*600-view.left,-view.top);
   for(const car of cars){
    const occupied=car.index===owner;
    paint(c,design,car,{distance,time:i/20,speed:160,engine:true,view,
     riders:occupied?[{x:i%40-20,y:4,height:0}]:[],roofAlpha:occupied?0:1,
     wallVisibility:new Map(),occlusionFrame:{}});
   }
   c.restore();
  }
  run.times.push(performance.now()-start);
  active=null;
  return new Uint32Array(c.getImageData(0,0,1200,560).data.buffer);
 }
 for(let i=0;i<96;i++){
  const a=old&&i%2===0&&draw(old,i),pixels=draw(next,i);
  if(old){
   const control=a||draw(old,i);
   const mismatch=pixels.findIndex((v,j)=>v!==control[j]);
   if(mismatch!==-1)throw Error('Pixel mismatch at frame '+i+' at '+mismatch%1200+','+Math.floor(mismatch/1200));
  }
  if([0,47,95].includes(i))images[i]=next.canvas.toDataURL().split(',')[1];
  frames.push(next.times.at(-1));
 }
 const stats=run=>{
  const times=run.times.slice(1).sort((a,b)=>a-b);
  return {layers:run.layers,initial:run.times[0],mean:times.reduce((a,b)=>a+b,0)/times.length,
   median:times[47],p95:times[90],worst:times.at(-1)};
 };
 return {images,frames,control:old&&stats(old),current:stats(next)};
}
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 await w.loadFile(path.join(root,'scripts/train-raster-test.html'));
 const {images,frames,...stats}=await w.webContents.executeJavaScript('('+replay.toString()+')('+compare+')');
 const label=record?'before':'after';
 for(const [i,bytes] of Object.entries(images))fs.writeFileSync(path.join(out,label+i+'.png'),Buffer.from(bytes,'base64'));
 fs.writeFileSync(path.join(out,label+'.json'),JSON.stringify({...stats,frames}));
 console.log(JSON.stringify(stats));
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1);});
