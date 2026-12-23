const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-bow-wilds-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),120000);
 try{
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','wilds-arrow-flight');fs.mkdirSync(output,{recursive:true});
  for(const shot of result.images)fs.writeFileSync(path.join(output,shot.name+'.png'),Buffer.from(shot.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,images:result.images.map(i=>i.name),errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {projectedAimTrajectory}=await import('./src/bow-aim.mjs'),{rangedLaunchOrigin}=await import('./src/ranged-launch.mjs');
 const {count}=await import('./src/items.mjs');
 const {LobbyPractice}=await import('./src/lobby-practice.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Bow tester');g.start();g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);
 const c=document.createElement('canvas');c.width=960;c.height=700;c.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 const checks=[],images=[],ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 const tick=(n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};
 function place(x,y){Object.assign(p,{x,y,faceX:1,faceY:0,hp:100,charge:0,attack:0,bowAiming:false,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,trainVisualLift:0,slideX:0,slideY:0,ui:null,consumeInput:false,equipment:{hand1:'bow'},inventory:[{type:'arrow',qty:10}]});g.arrows=[];g.loot=[];}
 function capture(name){r.cameraOverride={x:p.x+100,y:p.y,zoom:1};r.trainScene=null;r.draw(g,.016);images.push({name,data:c.toDataURL('image/png')});}
 for(const [label,x,y] of [['north-desert',9010,-936],['Frostmere',8790,2570],['east-Wilds',17200,1500]]){
  place(x,y);tick(1,{});
  ok(label+' native bow position is dry',!p.swimming);
  tick(18,{attack:true,block:true,aimX:1});
  ok(label+' real input charges the bow',p.charge>.6);
  const origin=rangedLaunchOrigin(p,g.time,'bow',{world:g,charge:p.charge});
  const guide=projectedAimTrajectory(p,{origin,direction:{x:1,y:0},kind:'bow',charge:p.charge,world:g});
  ok(label+' visible aim guide extends into actual world',guide.at(-1).distance>100);
  capture(label+'-aim');
  tick(1,{block:true,aimX:1});
  ok(label+' releases a real arrow and consumes one ammo',g.arrows.length===1&&count(p,'arrow')===9);
  const a=g.arrows[0];
  ok(label+' shot survives first physics tick',a.x>origin.x+5&&a.z>0&&g.loot.length===0);
  tick(3,{block:true,aimX:1});
  ok(label+' arrow travels beyond feet through native simulation',g.arrows.includes(a)&&a.x-origin.x>60&&a.z>0);
  capture(label+'-in-flight');
 }
 const lobby=new LobbyPractice(),q=lobby.addPlayer('keyboard','Lobby tester');
 Object.assign(q,{x:350,y:450,faceX:1,faceY:0,hp:100,bowAiming:true,equipment:{hand1:'bow'},inventory:[{type:'arrow',qty:10}]});
 lobby.persist=()=>{};lobby.onSound=()=>{};lobby.enemies=[];
 ok('working lobby path still launches normally',lobby.fireArrow(q,1.2)&&lobby.arrows.length===1);
 const shot=lobby.arrows[0],x=shot.x;lobby.tickProjectiles(.05);
 ok('lobby projectile survives physics and moves',lobby.arrows.includes(shot)&&shot.x>x+10);
 return {checks,images};
}
