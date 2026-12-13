const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
app.setPath('userData',fs.mkdtempSync(path.join(require('node:os').tmpdir(),'herd-')));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false});
 w.webContents.setAudioMuted(true);
 await w.loadFile(path.resolve('index.html'));
 const sheets=await w.webContents.executeJavaScript('('+review+')()');
 fs.mkdirSync('test-output/herd',{recursive:true});
 for(const [name,url] of Object.entries(sheets))fs.writeFileSync('test-output/herd/'+(process.argv.includes('before')?'before':'after')+'-'+name+'.png',Buffer.from(url.split(',')[1],'base64'));
 app.quit();
}).catch(e=>{console.error(e);app.exit(1)});
async function review(){
 const {drawNightRig,nightMotions}=await import('./src/night-rigs.mjs');
 const {poseAt,directionVector}=await import('./src/player-motion.mjs');
 const sheets={};
 const {drawElephantGround}=await import('./src/elephant-ground.mjs');
 const views=document.createElement('canvas');views.width=512*4;views.height=224*6;
 const paint=views.getContext('2d');
 for(let i=0;i<24;i++){
  const m=nightMotions.elephant,frame=i*m.clips.run.length/24;
  for(let d=0;d<8;d++){
   const [faceX,faceY]=directionVector(d);
   const actor={kind:'elephant',faceX,faceY,animationAction:'run',playerFrame:frame};
   paint.save();paint.translate(i%4*512+d%4*128,Math.floor(i/4)*224+Math.floor(d/4)*112);
   paint.fillStyle=(d+Math.floor(d/4))%2?'#96a675':'#a3af7e';paint.fillRect(0,0,128,112);
   paint.translate(60,61);
   drawElephantGround(paint,actor,0,48,{x:0,y:1,alpha:.4},225);
   drawNightRig(paint,actor,0,m);paint.restore();
  }
 }
 sheets.angles=views.toDataURL();
 const {creatureRenderSize}=await import('./src/render-settings.mjs');
 const film=document.createElement('canvas');film.width=208*6;film.height=88*8;
 const ctx=film.getContext('2d');ctx.imageSmoothingEnabled=false;
 const tile=document.createElement('canvas');tile.width=tile.height=128;
 const pen=tile.getContext('2d');pen.translate(64,64);
 for(const mode of ['strides','elephant']){
 for(let i=0;i<48;i++){
  ctx.save();ctx.translate(i%6*208,Math.floor(i/6)*88);
  ctx.fillStyle='#839866';ctx.fillRect(0,0,208,88);
  ctx.fillStyle='#a6ad72';ctx.fillRect(0,56,208,32);
  for(const [kind,x,action,faceX,cycles] of mode==='elephant'?
    [['elephant',58,'walk',-1,1],['elephant',150,'run',1,2]]:
    [['elephant',68,'charge',-1,2],['zebra',166,'charge',-1,3]]){
   const m=nightMotions[kind],scale=mode==='elephant'?1.2:creatureRenderSize(kind)/48;
   const length=m.clips[action].length;
   const frame=(i*cycles/48*length+length*.39)%length;
   ctx.save();ctx.translate(x,69);
   ctx.scale(scale,scale);ctx.fillStyle='#596543';
   if(kind==='elephant')drawElephantGround(ctx,{kind,faceX,faceY:0,animationAction:action,playerFrame:frame},0,48,{x:0,y:1,alpha:.4},225);
   else {ctx.beginPath();ctx.ellipse(0,2,19,4,0,0,2*Math.PI);ctx.fill();}
   pen.clearRect(-64,-64,128,128);
   drawNightRig(pen,{kind,faceX,faceY:0},0,m,poseAt(m,action,frame));
   ctx.drawImage(tile,-64,-64);
   ctx.restore();
  }
  ctx.restore();
 }
 sheets[mode]=film.toDataURL();
 }
 for(const mode of ['views','charge','profiles']){
 const canvas=document.createElement('canvas');canvas.width=8*100;canvas.height=80*(mode==='views'?4:6);
 const c=canvas.getContext('2d');
 for(const [i,kind] of ['elephant','zebra'].entries()){
 for(let row=0;row<(mode==='views'?2:3);row++)for(let col=0;col<8;col++){
 const subject=mode==='profiles'?'elephant':kind;
 const rig=nightMotions[subject];
 const clip=mode==='profiles'?['walk','run','charge'][row]:mode==='views'?row?i?'rear':'trumpet':'idle':'charge';
 const [faceX,faceY]=directionVector(mode==='views'?col:mode==='profiles'&&i?6:2);
 const t=mode==='views'?row*.5:mode==='profiles'?col/8:(row*8+col)/23;
 c.save();c.translate(col*100,(row*2+i)*80);c.fillStyle=col%2?'#7d946a':'#ad966e';c.fillRect(0,0,100,80);c.translate(50,62);
 drawNightRig(c,{kind:subject,faceX,faceY},0,rig,poseAt(rig,clip,t*rig.clips[clip].length));c.restore();
 }}
 sheets[mode]=canvas.toDataURL();
 const zoom=document.createElement('canvas');zoom.width=canvas.width*2;zoom.height=canvas.height*2;const z=zoom.getContext('2d');z.imageSmoothingEnabled=false;z.drawImage(canvas,0,0,zoom.width,zoom.height);sheets[mode+'2x']=zoom.toDataURL();
 }
 return sheets;
}
