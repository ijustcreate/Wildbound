const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const base=path.resolve(process.argv.find(s=>s.startsWith('--game-root='))?.slice(12)||root);
const out=path.join(root,'test-output','wardrobe',process.argv.find(s=>s.startsWith('--stage='))?.slice(8)||'source');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.disableHardwareAcceleration();
async function render(){
 const {drawReedwatchActor}=await import('./src/reedwatch-art.mjs');
 const {REEDWATCH_COSTUMES}=await import('./src/reedwatch-gear.mjs');
 const {Animator}=await import('./src/animation.mjs');
 const {directionVector,drawPlayer}=await import('./src/player-motion.mjs');
 const {DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
 const a=new Animator(),images={},canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 const ids=['talia','archer','spirit','ventress','daka','talzin','trooper','merrin','aktropaw','klothow','lakesis'];
 function sheet(name,w,h,scale,fn){
  canvas.width=w*scale;canvas.height=h*scale;c.imageSmoothingEnabled=false;
  c.fillStyle='#323e49';c.fillRect(0,0,canvas.width,canvas.height);c.scale(scale,scale);fn();
  images[name]=canvas.toDataURL();
 }
 function resident(id,x,y,d,time=0,engine){
  const [faceX,faceY]=directionVector(d);
  drawReedwatchActor(c,{id,x,y,hp:10,speechMouth:time>.4?1:0},time,{faceX,faceY},engine);
 }
 for(const [name,scale] of [['cast',4],['native',1]]){
  sheet(name,360,142,scale,()=>ids.forEach((id,i)=>resident(id,30+i%6*60,64+Math.floor(i/6)*71,7,0,name==='native'?a:null)));
 }
 sheet('directions',384,248,3,()=>['talia','archer','daka','spirit'].forEach((id,j)=>{
  for(let d=0;d<8;d++)resident(id,24+d*48,56+j*62,d,d*.16,a);
 }));
 sheet('hoods',384,496,3,()=>{
  ['archer','spirit','talzin','aktropaw','klothow','lakesis','klothow','lakesis'].forEach((id,j)=>{
   for(let d=0;d<8;d++){
    const x=24+d*48,y=56+j*62;
    if(j<6)resident(id,x,y,d,d*.16,a);
    else{
     const [faceX,faceY]=directionVector(d);
     c.save();c.translate(x,y);
     drawPlayer(c,{kind:'player',sprite:'player',id:2,x:0,y:0,hp:10,faceX,faceY,appearance:{...DEFAULT_APPEARANCE},equipment:{head:'reedwatch_'+id+'_hood'}},d*.16);
     c.restore();
    }
   }
  });
 });
 const actor={kind:'player',sprite:'player',id:2,x:0,y:0,hp:10,faceX:0,faceY:1,appearance:{...DEFAULT_APPEARANCE}};
 sheet('worn',360,216,3,()=>{
  for(const [i,id]of ids.entries()){
   actor.equipment={...REEDWATCH_COSTUMES[id]};
   c.save();c.translate(30+i%6*60,64+Math.floor(i/6)*72);drawPlayer(c,actor,0);c.restore();
  }
  for(let i=0;i<6;i++){
   actor.equipment=i===0||i===5?{}:{chest:'reedwatch_spirit_robe',feet:'reedwatch_sentry_boots',...(i>2?{head:'reedwatch_spirit_hood'}:{})};
   const original=JSON.stringify(actor);
   c.save();c.translate(30+i*60,208);drawPlayer(c,actor,i*.3);c.restore();
   if(JSON.stringify(actor)!==original)throw Error('Drawing changed player data');
  }
 });
 const {appearanceControls}=await import('./src/appearance.mjs');
 const {drawCreationPreview}=await import('./src/creation-preview.mjs');
 const root=document.createElement('div'),look={...DEFAULT_APPEARANCE,hair:'bald'};
 let changes=0;
 appearanceControls(root,look,()=>changes++,{compact:true});
 const select=root.querySelector('select[aria-label="Face details"]');
 select.value='old';select.dispatchEvent(new Event('change'));
 if(look.face!=='old'||changes!==1)throw Error('Old face selection failed');
 sheet('faces',600,160,1,()=>['#f6f5fd','#d9ab76','#54372c'].forEach((skin,i)=>{
  c.save();c.translate(i*200,0);
  drawCreationPreview(c,{...look,skin},{width:200,height:160,mode:'face',direction:[0,7,6][i]});c.restore();
 }));
 return images;
}
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  await win.webContents.executeJavaScript('window.wildboundBoot.ready');
  const images=await win.webContents.executeJavaScript('('+render.toString()+')()');
  for(const [key,data]of Object.entries(images))fs.writeFileSync(path.join(out,key+'.png'),Buffer.from(data.split(',')[1],'base64'));
  app.exit(0);
 }catch(error){console.error(error);app.exit(1);}
});
