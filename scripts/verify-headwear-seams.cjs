const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','headwear-seams');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.commandLine.appendSwitch('mute-audio');

async function verify(){
  const {drawResolvedHeadwear,headwearStyle}=await import('./src/resolved-headwear.mjs');
  const {drawHeadwearIcon}=await import('./src/headwear-art.mjs');
  const {gearPalette}=await import('./src/gear-art.mjs');
  const {ITEMS}=await import('./src/items.mjs');
  const {drawPlayer,directionVector}=await import('./src/player-motion.mjs');
  function surface(size){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    return canvas.getContext('2d',{willReadFrequently:true});
  }
  const scene=surface(480),pen=surface(256),native=surface(48),ref=surface(48);
  scene.fillStyle='#142b27';scene.fillRect(0,0,480,480);
  let partial=0,checks=0,nativeChecks=0,previewPartial=0;
  const read=c=>c.getImageData(0,0,c.canvas.width,c.canvas.height).data;
  function count(c){
    const data=read(c);
    let visible=0,partial=0;
    for(let i=3;i<data.length;i+=4){
      if(data[i])visible++;
      if(data[i]&&data[i]<255)partial++;
    }
    if(!visible)throw Error('Empty render');
    return partial;
  }
  for(const id of ['santa_hat','leather_hood','jack_o_lantern','ghost_hood','arcanist_circlet']){
    const p=gearPalette(id);
    for(let d=0;d<=8;d++){
      const draw=c=>d===8?drawHeadwearIcon(c,id,p):drawResolvedHeadwear(c,{x:0,y:0},d,headwearStyle(id,ITEMS[id]),p,id,.2);
      for(const c of [native,ref]){
        c.reset();c.translate(d===8?12:24,d===8?12:24);
        if(!draw(c===native?c:{set fillStyle(v){c.fillStyle=v},fillRect:(...a)=>c.fillRect(...a)}))throw Error(id);
      }
      const pixels=read(ref);
      if(!pixels.some(Boolean)||read(native).some((v,i)=>v!==pixels[i]))throw Error('Native mismatch '+id+' '+d);
      nativeChecks++;
      for(const scale of [1,2,3,4,4.1,1.375]){
        pen.reset();pen.translate(128,128);pen.scale(scale,scale);
        if(d===8)pen.translate(-12,-12);
        if(!draw(pen)||!pen.imageSmoothingEnabled)throw Error('Draw or state failure '+id);
        partial+=count(pen);checks++;
      }
    }
  }
  // Revisit the same cached view with both ember states and fractional camera offsets.
  for(const time of [.2,.4,.2]){
    const p=gearPalette('jack_o_lantern');
    const draw=c=>drawResolvedHeadwear(c,{x:0,y:0},0,'pumpkin',p,'jack_o_lantern',time);
    ref.reset();ref.translate(24,24);
    draw({set fillStyle(v){ref.fillStyle=v},fillRect:(...a)=>ref.fillRect(...a)});
    native.reset();native.translate(24,24);draw(native);
    const pixels=read(ref);
    if(read(native).some((v,i)=>v!==pixels[i]))throw Error('Stale ember palette');
    pen.reset();pen.translate(128.25,127.75);pen.scale(1.15,1.15);draw(pen);
    if(count(pen))throw Error('Fractional translation seam');
  }
  for(let d=0;d<8;d++){
    const [faceX,faceY]=directionVector(d);
    pen.reset();pen.translate(128,224);pen.scale(4.1,4.1);pen.imageSmoothingEnabled=false;
    drawPlayer(pen,{hp:100,faceX,faceY,animationAction:'idle',equipment:{head:'santa_hat'}},0);
    previewPartial+=count(pen);
    scene.drawImage(pen.canvas,68,0,120,240,(d%4)*120,Math.floor(d/4)*240,120,240);
  }
  return {checks,nativeChecks,partial,previewPartial,png:scene.canvas.toDataURL().split(',')[1]};
}

app.whenReady().then(async()=>{
  const w=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
  w.webContents.setAudioMuted(true);
  await w.loadFile(path.join(root,'index.html'));
  await w.webContents.executeJavaScript('window.wildboundBoot.ready');
  const {png,...report}=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  fs.writeFileSync(path.join(out,'preview.png'),Buffer.from(png,'base64'));
  console.log(report);
  app.exit(report.partial?1:0);
}).catch(e=>{console.error(e);app.exit(1)});
