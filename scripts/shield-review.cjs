const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'shield-review');
app.setPath('userData',fs.mkdtempSync(path.join(root,'test-output/shields-')));
app.disableHardwareAcceleration();
async function render(flip){
 const pm=await import('./src/player-motion.mjs'),{ITEMS}=await import('./src/items.mjs'),{drawItem}=await import('./src/item-art.mjs'),{DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
 for(let n=0;n<200&&!pm.playerMotion.nativeHumanoidRevision;n++)await new Promise(resolve=>setTimeout(resolve,100));
 if(pm.playerMotion.nativeHumanoidRevision!==1)throw Error('Gameplay rig unavailable');
 const ids=Object.keys(ITEMS).filter(id=>(ITEMS[id].base||id)==='shield');
 const canvas=document.createElement('canvas'),s=128;
 canvas.width=s*9;canvas.height=s*ids.length*2;
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 for(const [i,id] of ids.entries())for(let b=0;b<2;b++){
  const y=(i*2+b)*s;
  drawItem(c,id,64,y+64,96);
  for(let d=0;d<8;d++){
   const [faceX,faceY]=pm.directionVector(d);
   const actor={faceX,faceY,hp:100,device:0,appearance:{...DEFAULT_APPEARANCE},equipment:flip?{hand1:id,hand2:'sword'}:{hand1:'sword',hand2:id},blocking:!!b,playerFrame:0};
   c.save();c.translate((d+1)*s+64,y+114);c.scale(2.75,2.75);pm.drawPlayer(c,actor,.16);c.restore();
  }
 }
 return [ids.map(k=>ITEMS[k].name),canvas.toDataURL().split(',')[1],pm.playerMotion.nativeHumanoidRevision];
}
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
 await w.webContents.executeJavaScript('window.wildboundBoot.ready');
 for(const flip of [false,true]){
 const [names,data,rev]=await w.webContents.executeJavaScript('('+render+')('+flip+')');
 console.log(names,rev);
 fs.writeFileSync(path.join(out,flip?'flipped.png':'after.png'),Buffer.from(data,'base64'));
 }
 app.exit();
}).catch(e=>{console.error(e);app.exit(1)});

