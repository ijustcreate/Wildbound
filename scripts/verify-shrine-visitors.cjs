const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-shrine-visitors-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:390,height:720,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),120000);
 try{
  await w.loadFile(path.join(__dirname,'..','index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  console.log(JSON.stringify({result,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{switchWildLandsLayer}=await import('./src/wild-lands-world.mjs');
 const {trainPrompt,trainInteraction}=await import('./src/train-test.mjs');
 const {shadowReliquaryActors}=await import('./src/shadow-reliquary-art.mjs');
 const {npcDialoguePanel,drawNpcDialoguePortraits}=await import('./src/npc-dialogue-ui.mjs');
 const {npcDialogueView}=await import('./src/npc-quests.mjs');
 const {stopRailwayStream}=await import('./src/railway-stream.mjs');
 const assets=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true});g.addPlayer('keyboard','Shrine scout');g.start();g.persist=()=>{};g.spriteLibrary=assets.library;g.openingBoard=false;
 enterWildLands(g,{persistent:true});switchWildLandsLayer(g,'shadow');g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);
 const p=g.players[0],canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;inset:0;width:390px;height:720px';document.body.append(canvas);
 const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 const draws=[],native=r.animator.draw.bind(r.animator);r.animator.draw=(c,a,time,size)=>{if(a.name==='Rasputin'||a.name==='Bartok')draws.push({name:a.name,size,sprite:a.sprite});return native(c,a,time,size)};
 let checks=0;const ok=(v,label)=>{if(!v)throw Error(label);checks++};
 const panel=document.createElement('div');document.body.append(panel);
 const button=(label,id,handler)=>{const b=document.createElement('button');b.textContent=label;b.id=id;b.onclick=handler;return b};
 for(const v of shadowReliquaryActors(0)){
  p.ui=null;Object.assign(p,{x:v.actor.x,y:v.depth+18,trainRide:null,room:null,jumpHeight:0,groundHeight:0});
  g.trainTest.time=0;g.trainTest.noticeUntil=0;r.trainScene=null;r.cameraOverride={x:7935,y:5497,zoom:1.35};
  r.draw(g,.016);
  const name=v.actor.name;ok(draws.some(d=>d.name===name&&d.size===v.size),name+' native world size rendered');
  ok(trainPrompt(g,p).includes('Talk to '+name),name+' distinct prompt');
  g.update(.016,{keyboard:{}});g.update(.016,{keyboard:{interact:true}});ok(p.ui?.npcId===v.role&&g.trainTest.design.activeRoom==='shadow',name+' interact stays in shrine');
  panel.replaceChildren();npcDialoguePanel(panel,g,p,button);
  ok(panel.querySelector('.npc-dialogue-text').textContent.length>20,name+' dialogue text');
  drawNpcDialoguePortraits(panel,g,p,r.animator);
  const portrait=panel.querySelector('.npc-dialogue-portrait'),pixels=portrait.getContext('2d').getImageData(0,0,200,220).data;
  ok(pixels.some((v,i)=>i%4===3&&v>0),name+' visible portrait');
  if(v.role==='bartok')ok(draws.some(d=>d.name==='Bartok'&&d.sprite==='bartok'&&d.size===100),'native bat portrait, not human');
  panel.querySelectorAll('.npc-dialogue-choice')[1].click();ok(p.ui.node===(v.role==='rasputin'?'relic':'master'),name+' touch choice');
  panel.replaceChildren();npcDialoguePanel(panel,g,p,button);
  ok(panel.querySelector('.npc-dialogue-text').textContent===npcDialogueView(g,p).text,name+' choice visible');
  panel.querySelectorAll('.npc-dialogue-choice')[3].click();ok(!p.ui,name+' exit');
 }
 return {checks,draws:draws.filter(d=>d.size===46||d.size===20||d.size===100)};
}
