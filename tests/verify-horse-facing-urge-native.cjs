const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=process.cwd(),out=path.join(root,'test-output','horse-facing-urge-native');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-horse-urge-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:780,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try {
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  const r=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  for(const [name,png] of Object.entries(r.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(png.split(',')[1],'base64'));
  delete r.images;r.errors=errors;r.muted=w.webContents.isAudioMuted();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(r,null,2));
  console.log(JSON.stringify(r));app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
async function verify(){
 await wildboundBoot.ready;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{drawGreyhavenHorse}=await import('./src/greyhaven-stable-art.mjs'),{drawPintoHorse}=await import('./src/pinto-horse-art.mjs'),{directionVector}=await import('./src/player-motion.mjs'),{HORSE_URGE_CUE}=await import('./src/horse-urge.mjs');
 const game=new Game(()=>.42,{deferWorld:true}),rider=game.addPlayer('keyboard','Horse cue proof');
 const renderer=new Renderer(document.querySelector('#game-canvas'),wildboundPolishTest.assets),images={},checks=[],metrics=[];
 const assert=(value,msg)=>{if(!value)throw Error(msg);checks.push(msg);};
 const tile=document.createElement('canvas');tile.width=96;tile.height=96;const c=tile.getContext('2d',{willReadFrequently:true});
 const alpha=()=>c.getImageData(0,0,96,96).data;
 const labels=['S','SW','W','NW','N','NE','E','SE'];
 const sheet=document.createElement('canvas');sheet.width=1440;sheet.height=610;const s=sheet.getContext('2d');s.imageSmoothingEnabled=false;
 s.fillStyle='#263839';s.fillRect(0,0,sheet.width,sheet.height);s.fillStyle='#f6e0b2';s.font='bold 22px monospace';s.fillText('Rider heel cue — actual native pose, fixed horse frame',24,32);
 const draw=(d,cue)=>{
  c.clearRect(0,0,96,96);const [faceX,faceY]=directionVector(d);
  drawGreyhavenHorse(c,{x:48,y:84,faceX,faceY,moving:true,moveSpeed:246,coat:'pinto',animationAction:'gallop',playerFrame:6,noHorseShadow:true},.43,'pinto',{...rider,horseUrgeCue:cue},renderer.animator);
  return new Uint8ClampedArray(alpha());
 };
 const diff=(a,b)=>{let changes=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])changes++;return changes;};
 for(let d=0;d<8;d++){
  draw(d,0);const pixels=[];for(const [row,cue] of [0,HORSE_URGE_CUE/2,0].entries()){
   pixels.push(draw(d,cue));const x=34+170*d,y=51+row*180;s.fillStyle='#41594e';s.fillRect(x,y,156,156);s.drawImage(tile,x-5,y-5,166,166);
   s.fillStyle='#eee2c8';s.font='bold 13px monospace';s.fillText(labels[d]+' '+['rest','kick','recover'][row],x+12,y+160);
  }
  const changed=diff(pixels[0],pixels[1]);assert(changed>=3,'visible rider heel cue '+labels[d]);const recovery=diff(pixels[0],pixels[2]);assert(recovery<changed,'restored pose closer to baseline '+labels[d]+' '+recovery+'/'+changed);metrics.push({direction:labels[d],changedPixels:changed,recoveryPixels:recovery});
 }
 images['mounted-heel-cue']=sheet.toDataURL();
 // Exercise full 8-facing ground gait pixels on an actual native canvas.
 // Reject a detached major part rather than counting a single antialiased
 // edge or ear tip as a separate component.
 const components=data=>{
  const used=new Uint8Array(96*96),sizes=[];
  for(let i=0;i<used.length;i++){
   if(used[i]||data[i*4+3]===0)continue;let count=0,q=[i];used[i]=1;
   for(let n=0;n<q.length;n++){const k=q[n],x=k%96,y=k/96|0;count++;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const xx=x+dx,yy=y+dy,at=yy*96+xx;if(xx<0||xx>=96||yy<0||yy>=96||used[at]||!data[at*4+3])continue;used[at]=1;q.push(at);}
   }sizes.push(count);
  }return sizes.sort((a,b)=>b-a);
 };
 const gaitData=[];for(const action of ['idle','walk','trot','run','gallop','jump']){
  let detached=0,largest=0,count=0;
  for(let d=0;d<8;d++)for(let phase=0;phase<8;phase++){
   c.clearRect(0,0,96,96);const [faceX,faceY]=directionVector(d);
   drawPintoHorse(c,{x:48,y:84,faceX,faceY,coat:'pinto',tacked:false,noHorseShadow:true,animationAction:action,playerFrame:phase*1.7},.43);
   const parts=components(alpha());count++;largest=Math.max(largest,parts[0]||0);detached=Math.max(detached,parts[1]||0);
  }
  assert(largest>130 && detached<8,action+' all facings and phases have connected major silhouette: '+detached);
  gaitData.push({action,samples:count,largest,largestDetached:detached});
 }
 return {images,checks,metrics,gaitData};
}