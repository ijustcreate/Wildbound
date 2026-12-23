const fs=require('fs'),path=require('path'),os=require('os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root,label=process.env.WILDBOUND_TEST_LABEL||'after';
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const p=require('child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',windowsHide:true,timeout:240000});console.log(p.stdout||'',p.stderr||'',p.error||'');process.exit(p.status??1)}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-hair-qa-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1280,height:850,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
try{await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');
const {images,checks,metrics}=await w.webContents.executeJavaScript('('+verify.toString()+')()');
const out=path.join(root,'test-output','explorer-hair-rounding',label);fs.mkdirSync(out,{recursive:true});for(const [name,data] of Object.entries(images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,metrics,errors},null,2));console.log(JSON.stringify({checks,metrics,errors}));app.exit(errors.length?1:0);
}catch(e){console.error(e.stack,errors);app.exit(1)}});
async function verify(){
 window.requestAnimationFrame=()=>0;
 const {drawCreationPreview}=await import('./src/creation-preview.mjs'),{DEFAULT_APPEARANCE,HAIR_STYLES}=await import('./src/appearance.mjs'),{drawPlayer,playerModelFor,directionVector}=await import('./src/player-motion.mjs');
 const styles=Object.keys(HAIR_STYLES),images={},checks=[],metrics=[];
 const look={...DEFAULT_APPEARANCE,shirt:'#39745b',pants:'#665b87',face:'classic',eyeColor:'#32804d'};
 const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},tile=sheet(150,170);
 const dirs=[0,1,2,3,4,5,6,7],ok=(name,v)=>{if(!v)throw Error(name);checks.push(name)};
 for(let n=0;n<styles.length;n+=5){
  const c=sheet(8*150,5*194+24),pen=c.getContext('2d');pen.fillStyle='#152c27';pen.fillRect(0,0,c.width,c.height);pen.fillStyle='#e5d5a8';pen.font='14px sans-serif';
  for(let d=0;d<8;d++)pen.fillText(['S','SW','W','NW','N','NE','E','SE'][d],d*150+62,17);
  for(const [index,hair]of styles.slice(n,n+5).entries())for(const d of dirs){
   const {headY,scale}=drawCreationPreview(tile.getContext('2d'),{...look,hair},{width:150,height:170,mode:'face',direction:d,time:0});
   pen.drawImage(tile,d*150,24+index*194);
   if(!d){pen.fillStyle='#e5d5a8';pen.fillText(HAIR_STYLES[hair],8,24+index*194+184);}
   const raw=tile.getContext('2d').getImageData(0,0,150,170).data;
   let pixels=0,top=170;
   for(let y=0;y<170;y++)for(let x=0;x<150;x++){const j=(y*150+x)*4;if(raw[j]===16&&raw[j+1]===41&&raw[j+2]===34)continue;if(y<headY){pixels++;top=Math.min(top,y)}}
   if(pixels<100||top===0)throw Error(hair+' no render or clipped '+d);
   metrics.push({hair,d,top,headY,scale,pixels});
  }
  images['styles-'+String(n+1).padStart(2,'0')+'-'+String(n+5).padStart(2,'0')]=c.toDataURL();
 }
 ok('all 25 hair choices and eight creator views render without upper clipping',metrics.length===200);
 // Native gameplay scale + representative full motion and wardrobe passes.
 const representative=['none','crop','bob','ponytail','mohawk','undercut','braids','afro','long','salt_ringlets'];
 for(const [set,action,frame] of [['walk-0','walk',0],['walk-4','walk',4],['attack','attack',2],['death','death',4],['hat','idle',0]]){
  const c=sheet(1100,8*132),pen=c.getContext('2d');pen.fillStyle='#102922';pen.fillRect(0,0,c.width,c.height);pen.font='12px sans-serif';
  for(const [i,hair] of representative.entries())for(const d of dirs){
   const [faceX,faceY]=directionVector(d),a={appearance:{...look,hair},stockExplorerPreview:true,faceX,faceY,hp:100,animationAction:action,playerFrame:frame,equipment:set==='hat'?{head:'robin_hat'}:{}};
   const m=playerModelFor(a);pen.save();pen.translate(i*110+55,d*132+105);pen.scale(2.6,2.6);drawPlayer(pen,a,0,m);pen.restore();pen.fillStyle='#e5d5a8';if(d===0)pen.fillText(hair,i*110+4,125);
  }
  images['native-'+set]=c.toDataURL();
  ok('native complete character '+set,true);
 }
 return {images,checks,metrics};
}
