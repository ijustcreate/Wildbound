const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000,windowsHide:true});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-grey-alien-art-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),155000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','grey-alien-art',target===root?'source':'packaged');fs.mkdirSync(output,{recursive:true});
  for(const [name,data]of Object.entries(result.images))fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  const report={checks:result.checks,output,images:Object.keys(result.images),errors,muted:w.webContents.isAudioMuted()};fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {detailedItemCanvas,itemCanvas}=await import('./src/item-art.mjs'),{ITEMS}=await import('./src/items.mjs');
 const {drawGreyAlienHead}=await import('./src/grey-alien-art.mjs');
 const game=new Game(()=>.5,{deferWorld:true}),p=game.addPlayer('keyboard','Alien QA');
 game.persist=()=>{};game.start();game.onSound=()=>{};
 const assets=wildboundPolishTest.assets;game.spriteLibrary=assets.library;
 const canvas=document.createElement('canvas');canvas.width=960;canvas.height=700;
 const r=new Renderer(canvas,assets);const checks=[],images={},ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 const sheet=document.createElement('canvas');sheet.width=8*110;sheet.height=4*104;
 const out=sheet.getContext('2d');out.imageSmoothingEnabled=false;
 const sample=document.createElement('canvas');sample.width=sample.height=128;const pen=sample.getContext('2d');
 const draw=r.animator.draw.bind(r.animator),faces=[[0,1],[-.707,.707],[-1,0],[-.707,-.707],[0,-1],[.707,-.707],[1,0],[.707,.707]];
 for(let j=0;j<4;j++)for(let d=0;d<8;d++){
  const [faceX,faceY]=faces[d];pen.clearRect(0,0,128,128);
  const actor={...p,x:64,y:85,faceX,faceY,equipment:{head:'grey_alien_head'},appearance:{...p.appearance,skin:'#9ba9aa',hair:'bald',facialHair:'none',hairColor:'#9ba9aa'},moving:j===2,attack:j===3?.6:0,attackDuration:.6,attackClip:j===3?'slash':undefined,playerFrame:j>=2?4:0,locomotionTransition:null,locomotionVisualDirection:d,locomotionHeadDirection:d};
  draw(pen,actor,1, j===0?37:50);
  const data=pen.getImageData(0,0,128,128).data;
  ok(data.some(a=>a),'Rendered native player view '+d+' pose '+j);
  out.fillStyle='#283d47';out.fillRect(d*110,j*104,110,104);
  const pw=j===0?64:88,ph=j===0?72:98;
  out.drawImage(sample,40,22,48,68,d*110+(110-pw)/2,j*104,pw,ph);
 }
 images['native-alien-eight-facings']=sheet.toDataURL();
 const iconSheet=document.createElement('canvas');iconSheet.width=360;iconSheet.height=160;const c=iconSheet.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#273b38';c.fillRect(0,0,360,160);
 for(const [i,id] of ['babblefish','grey_alien_head'].entries()){
  const icon=detailedItemCanvas(id);ok(icon.width===48&&icon.height===48,'Native 48px icon: '+id);
  const px=icon.getContext('2d').getImageData(0,0,48,48).data;ok(px.some(a=>a),'Visible icon: '+id);
  c.drawImage(icon,i*180+8,10,48,48);c.drawImage(icon,i*180+65,8,96,96);
  c.drawImage(itemCanvas(id),i*180+20,75,24,24);
  c.fillStyle='#f5e2bd';c.font='13px sans-serif';c.fillText(id,i*180+8,140);
 }
 images['native-alien-icons']=iconSheet.toDataURL();
 return {checks,images};
}