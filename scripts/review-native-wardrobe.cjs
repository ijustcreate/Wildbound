// Isolated real-Electron review of every item. Never reads personal saves.
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','native-wardrobe');
const appRoot=path.resolve(process.argv[2]||root);
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.commandLine.appendSwitch('mute-audio');
app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{contextIsolation:true}});
 win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('render-process-gone',(_e,d)=>errors.push(d.reason));
 await win.loadFile(path.join(appRoot,'index.html'));
 await win.webContents.executeJavaScript('window.wildboundBoot.ready');
 const result=await win.webContents.executeJavaScript(`(async()=>{
  const {drawPlayer,playerModelFor,directionVector,poseAt}=await import('./src/player-motion.mjs');
  const playerMotion=playerModelFor({device:0});
  if(!playerMotion.gameplayScale)throw Error('Gameplay rig missing');
  const {WOW_EXPLORER_ACTIONS}=await import('./src/wow-explorer-rebind.mjs');
  for(const key of Object.keys(WOW_EXPLORER_ACTIONS)){
   if(!playerMotion.clips[key]?.bootRoll)throw Error('Missing reviewed clip '+key);
  }
  const {ITEMS}=await import('./src/items.mjs');
  const {detailedItemCanvas}=await import('./src/item-art.mjs');
  const {DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
  const {loadHumanoidArt}=await import('./src/humanoid-hd.mjs');await loadHumanoidArt();
  const facings=['S','SW','W','NW','N','NE','E','SE'];
  const group=def=>def.slot||(def.mount?'mount':'inventory');
  const slots=[...new Set(Object.values(ITEMS).map(group))];
  const sheets=[],report=[],actions=['idle','walk','run','slash','ranged','cast','jump_air','death'];
  const scratch=document.createElement('canvas');scratch.width=scratch.height=192;
  const sc=scratch.getContext('2d',{willReadFrequently:true});
  const actor=(id,d,action,frame)=>{
   const [faceX,faceY]=directionVector(d),def=ITEMS[id]||{};
   return {faceX,faceY,hp:100,appearance:DEFAULT_APPEARANCE,
    inventory:def.relic?[{type:id,qty:1}]:[],equipment:def.slot?{[def.slot]:id}:{},
    ...(def.mount?{broomMount:{time:.2,item:{type:id}}}:{}),animationAction:action,playerFrame:frame};
  };
  const sample=(id,d,action,frame,read=false)=>{
   sc.clearRect(0,0,192,192);sc.save();sc.translate(96,120);sc.scale(2,2);
   drawPlayer(sc,actor(id,d,action,frame),.2,playerMotion);sc.restore();
   if(read)return new Uint32Array(sc.getImageData(0,0,192,192).data.buffer);
  };
  const frameFor=action=>action==='idle'?0:Math.floor(playerMotion.clips[action].length*.4);
  const baseline=facings.map((_,d)=>Object.fromEntries(actions.map(action=>[action,sample(null,d,action,frameFor(action),true)])));
  for(const slot of slots){
   const items=Object.entries(ITEMS).filter(([,x])=>group(x)===slot);
   for(let start=0;start<items.length;start+=14){
   const entries=items.slice(start,start+14);
   const sheet=document.createElement('canvas');sheet.width=1000;sheet.height=entries.length*116+40;
   const c=sheet.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#152b29';c.fillRect(0,0,sheet.width,sheet.height);
   c.fillStyle='#ead8a8';c.font='16px monospace';c.fillText(slot+' / '+(start+1)+'–'+(start+entries.length),12,25);
   if(slot!=='inventory')facings.forEach((name,d)=>c.fillText(name,230+d*94,25));
   for(let row=0;row<entries.length;row++){
    const [id]=entries[row];let renders=0;
    const icon=detailedItemCanvas(id),pixels=new Uint32Array(icon.getContext('2d').getImageData(0,0,icon.width,icon.height).data.buffer);
    const coverage=[],movingCoverage=[];
    let halfPixelBlocks=0;
    for(let y=0;y<icon.height;y+=2)for(let x=0;x<icon.width;x+=2){
     const i=y*icon.width+x,pixel=pixels[i];
     if(pixel!==pixels[i+1]||pixel!==pixels[i+icon.width]||pixel!==pixels[i+icon.width+1])halfPixelBlocks++;
    }
    if(!pixels.some(Boolean))throw Error('Empty item icon '+id);
    if(!halfPixelBlocks)throw Error('Icon has no finer contour pixels '+id);
    c.fillStyle='#c7bb96';c.font='10px monospace';c.fillText(id,10,55+row*116);
    c.drawImage(icon,12,60+row*116,64,64);
    for(let d=0;d<8&&slot!=='inventory';d++){
     let visibleWhileMoving=0;
     for(const action of actions){
      const clip=playerMotion.clips[action];if(!clip)throw Error('Missing player action: '+action);
      const frame=frameFor(action);
      const pose=poseAt(playerMotion,action,frame);
      if(Object.values(pose).flat().some(v=>!Number.isFinite(v)))throw Error('Nonfinite pose '+id+' '+action);
      const pixels=sample(id,d,action,frame,action==='idle'||!coverage[d]);renders++;
      if(pixels){
       const reference=baseline[d][action],delta=pixels.reduce((count,pixel,i)=>count+(pixel!==reference[i]),0);
       if(action==='idle')coverage.push(delta);
       else visibleWhileMoving=Math.max(visibleWhileMoving,delta);
      }
     }
     movingCoverage.push(visibleWhileMoving);
     const x=230+d*94,y=138+row*116;
     c.save();c.translate(x,y);c.scale(2,2);drawPlayer(c,actor(id,d,'idle',0),0,playerMotion);c.restore();
     // Native size sits beside the enlarged view to expose lost pixel detail.
     c.save();c.translate(x+28,y);drawPlayer(c,actor(id,d,'idle',0),0,playerMotion);c.restore();
    }
    if(renders&&!coverage.some(Boolean)&&!movingCoverage.some(Boolean))throw Error('Equipment never appears '+id);
    report.push({id,slot,renders,directions:coverage.length,coverage,movingCoverage,actions:renders?actions:[],iconSize:icon.width,halfPixelBlocks});
   }
   sheets.push({slot:slot+'-'+(1+Math.floor(start/14)),png:sheet.toDataURL('image/png').split(',')[1]});
   }
  }
  const body=document.createElement('canvas');body.width=1120;body.height=224;
  const c=body.getContext('2d');c.fillStyle='#24433c';c.fillRect(0,0,body.width,body.height);c.fillStyle='#ead8a8';c.font='16px monospace';
  facings.forEach((name,d)=>{
   const x=69+d*140;c.fillText(name,x-10,25);c.save();c.translate(x,197);c.scale(4,4);
   drawPlayer(c,actor(null,d,'idle',0),.2,playerMotion);c.restore();
  });
  sheets.push({slot:'explorer',png:body.toDataURL('image/png').split(',')[1]});
  const outfits=[
   {head:'greyhaven_starwatch_hat',chest:'greyhaven_merlin_robe',feet:'hogwarts_shoes',hand1:'greyhaven_rowan_wand'},
   {chest:'arena_red_jacket',pants:'ranger_pants',feet:'ranger_boots',gloves:'iron_gauntlets',shoulders:'shoulder_armor',neck:'charm',hand1:'greyhaven_practice_sword',hand2:'shield',cape:'short_cape'},
   {head:'alley_inkcap',pants:'linen_pants',back:'ranger_quiver',gloves:'cloth_wraps',feet:'boots',neck:'mosquito_charm'},
  ];
  body.height=outfits.length*2*162;
  c.fillStyle='#24433c';c.fillRect(0,0,body.width,body.height);
  for(const [i,equipment] of outfits.entries())for(const [j,action] of ['walk','run'].entries())facings.forEach((_,d)=>{
   c.save();c.translate(69+d*140,137+(i*2+j)*162);c.scale(2.7,2.7);
   drawPlayer(c,{...actor(null,d,action,d*playerMotion.clips[action].length/8),equipment},.2);c.restore();
  });
  sheets.push({slot:'outfits',png:body.toDataURL('image/png').split(',')[1]});
  return {sheets,report,facings,revision:playerMotion.nativeHumanoidRevision};
 })()`);
 for(const sheet of result.sheets)fs.writeFileSync(path.join(out,sheet.slot+'.png'),Buffer.from(sheet.png,'base64'));
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({revision:result.revision,facings:result.facings,items:result.report,errors},null,2));
 console.log(JSON.stringify({revision:result.revision,items:result.report.length,renders:result.report.reduce((n,x)=>n+x.renders,0),sheets:result.sheets.length,errors}));
 app.exit(errors.length?1:0);
}).catch(e=>{console.error(e);app.exit(1);});
