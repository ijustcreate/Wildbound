const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output','bald-head-anatomy'),label=process.env.WILDBOUND_BALD_LABEL||'candidate';
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-bald-')));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1440,height:800,webPreferences:{backgroundThrottling:false}});win.webContents.setAudioMuted(true);const errors=[];
 win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 await win.loadFile(path.join(base,'index.html'));await win.webContents.executeJavaScript('window.wildboundBoot.ready');
 const result=await win.webContents.executeJavaScript(`(async()=>{
 const {drawCreationPreview}=await import('./src/creation-preview.mjs');
 const {drawPlayer,playerMotion,directionVector}=await import('./src/player-motion.mjs');
 const {DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
 const sheet=document.createElement('canvas');sheet.width=1440;sheet.height=4*228;
 const c=sheet.getContext('2d');c.fillStyle='#102922';c.fillRect(0,0,sheet.width,sheet.height);c.imageSmoothingEnabled=false;
 const tile=document.createElement('canvas');tile.width=180;tile.height=204;const pen=tile.getContext('2d');
 const checks=[],check=(v,m)=>{if(!v)throw Error(m);checks.push(m);};
 const views=[];
 for(const [row,look]of [{hair:'none',skin:'#d1a173'},{hair:'crop',skin:'#d1a173'},{hair:'none',skin:'#795032'},{hair:'none',skin:'#efd2b0'}].entries())for(let d=0;d<8;d++){
  const appearance={...DEFAULT_APPEARANCE,...look,hairColor:'#593923',face:'classic'};
  drawCreationPreview(pen,appearance,{width:180,height:204,mode:'face',direction:d,time:0});
  const data=pen.getImageData(0,0,180,204).data;let n=0;
  for(let i=0;i<data.length;i+=4){if(data[i]!==16||data[i+1]!==41||data[i+2]!==34)n++;}
  check(n>500,'Native creator rendered '+row+' / '+d);
  c.drawImage(tile,d*180,row*228);c.fillStyle='#fff0c5';c.font='13px monospace';c.fillText(look.hair+' '+d+' '+look.skin,d*180+5,row*228+220);
 }
 const scratch=document.createElement('canvas');scratch.width=scratch.height=168;const ctx=scratch.getContext('2d');let poses=0;
 for(const gear of [null,'banshee_hood','leather_hood'])for(let d=0;d<8;d++)for(const action of ['idle','walk','run','swipe_one','draw','death']){
  const [faceX,faceY]=directionVector(d),clip=playerMotion.clips[action];if(!clip)continue;
  for(const frame of [0,Math.floor(clip.length/2),clip.length-1]){
   ctx.clearRect(0,0,168,168);ctx.save();ctx.translate(84,132);ctx.scale(2,2);
   drawPlayer(ctx,{hp:100,faceX,faceY,animationAction:action,playerFrame:frame,equipment:gear?{head:gear}:{},appearance:{...DEFAULT_APPEARANCE,hair:'none'}},0,playerMotion);ctx.restore();
   if(!ctx.getImageData(0,0,168,168).data.some((v,i)=>i%4===3&&v>0))throw Error('Empty pose '+d+' '+action+' '+frame);poses++;
  }
 }
 return {png:sheet.toDataURL().split(',')[1],checks,poses};
 })()`);
 fs.writeFileSync(path.join(out,label+'.png'),Buffer.from(result.png,'base64'));delete result.png;fs.writeFileSync(path.join(out,label+'.json'),JSON.stringify({...result,errors,base},null,2));console.log(JSON.stringify({checks:result.checks.length,poses:result.poses,errors,base}));app.exit(errors.length?1:0);
}).catch(e=>{console.error(e);app.exit(1);});
