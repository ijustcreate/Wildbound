// Isolated renderer check. Run with the repository Electron executable.
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),output=path.join(root,'test-output');
fs.mkdirSync(output,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(output,'atelier-')));
app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 const game=path.resolve(process.env.WILDBOUND_ATELIER_ROOT||root);
 await w.loadFile(path.join(game,'index.html'));
 await w.webContents.executeJavaScript('window.wildboundBoot.ready');
 const data=await w.webContents.executeJavaScript(`(async()=>{
  const {drawPlayer,directionVector,playerModelFor}=await import('./src/player-motion.mjs');
  const {DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
  const {outfits}=await import('./src/atelier-sets.mjs');
  const {ITEMS}=await import('./src/items.mjs');
  const {detailedItemCanvas}=await import('./src/item-art.mjs');
  await (await import('./src/humanoid-hd.mjs')).loadHumanoidArt();
  const rig=playerModelFor({device:0});
  if(!rig.gameplayScale)throw Error('Missing gameplay rig');
  const sheet=document.createElement('canvas');sheet.width=1120;sheet.height=1272;
  const c=sheet.getContext('2d');c.imageSmoothingEnabled=false;
  const scratch=document.createElement('canvas');scratch.width=140;scratch.height=172;
  const sc=scratch.getContext('2d',{willReadFrequently:true});
  function render(equipment,d,animationAction='idle',playerFrame=0,scale=3){
    const [faceX,faceY]=directionVector(d);
    sc.clearRect(0,0,140,172);sc.save();sc.translate(70,153);sc.scale(scale,scale);
    drawPlayer(sc,{faceX,faceY,hp:100,appearance:DEFAULT_APPEARANCE,equipment,inventory:[],animationAction,playerFrame},.2,rig);
    sc.restore();
    return sc.getImageData(0,0,140,172).data;
  }
  const empty=Array.from({length:8},(_,d)=>render({},d));
  for(const [s,gear] of outfits.entries()){
   const y=s*424;
   c.fillStyle=['#504565','#36585b','#535d75'][s];c.fillRect(0,y,1120,424);
   for(const [i,[slot,id]] of Object.entries(gear).entries()){
    if(ITEMS[id]?.slot!==slot)throw Error(id);
    c.drawImage(detailedItemCanvas(id),i*110+10,y,96,96);
    if(!empty.some((base,d)=>render({[slot]:id},d).some((v,j)=>v!==base[j])))throw Error('Invisible '+id);
   }
   for(let d=0;d<8;d++){
    render(gear,d,'idle',0,1);c.drawImage(scratch,540+d*70,y-78);
    for(const [i,action] of ['idle','walk','slash'].entries()){
     render(gear,d,action,i?Math.floor(rig.clips[action].length*.4):0,i?2:3);
     c.drawImage(scratch,d*140,y+[88,188,268][i]);
    }
   }
  }
  return sheet.toDataURL();
 })()`);
 fs.writeFileSync(path.join(output,'atelier-live.png'),Buffer.from(data.split(',')[1],'base64'));
 console.log('15 equipment visibility checks and 96 outfit samples passed');
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});

