const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root,baseline=process.argv.includes('--baseline');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio',...process.argv.slice(2)],{env,cwd:root,encoding:'utf8',timeout:180000});
 console.log(r.stdout||'',r.stderr||'',r.error||'',r.status,r.signal);process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-ice-organic-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:900,height:650,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);console.log(e.message)});
 const timer=setTimeout(()=>{console.error('native timeout');app.exit(1)},155000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')('+JSON.stringify(baseline)+')');
  const output=path.join(root,'test-output','hockey-net-collision-'+(baseline?'alpha206-before':'candidate'));fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,metrics:result.metrics,output,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {hitNativeWildIce,nativeIceAt}=await import('./src/wild-native-biomes.mjs'),{trainInteraction,trainWorldBlocked}=await import('./src/train-test.mjs');
 const {HOCKEY_COACH,HOCKEY_CENTER,HOCKEY_GOALS,hockeyState,hockeyNetBlocked,tickHockeyRink}=await import('./src/hockey-rink.mjs');
 const assets=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Goal QA');g.start();g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;enterWildLands(g,{persistent:true});
 const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const canvas=document.createElement('canvas');canvas.width=900;canvas.height=650;canvas.style='position:absolute;left:0;top:0;width:900px;height:650px';document.body.append(canvas);const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 const checks=[],images=[],metrics={},ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 const place=(x,y)=>Object.assign(p,{x,y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,underBridge:false,trainDeck:false,trainGround:0,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null,attack:0,faceX:1,faceY:0});
 const capture=(name,x,y,zoom=3)=>{r.cameraOverride={x,y,zoom};Object.assign(r.camera,r.cameraOverride);for(let i=0;i<4;i++){r.trainScene=null;r.draw(g,.016);}images.push({name,data:canvas.toDataURL('image/png')});};
 const tick=(n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.025,{keyboard:input});}};
 const step=n=>{for(let i=0;i<n;i++){t.time+=.025;tickHockeyRink(g,.025);}};
 place(HOCKEY_COACH.x,HOCKEY_COACH.y);ok('actual Coach interaction and choice',trainInteraction(g,p)&&p.ui?.hockeyCoach);g.inventoryAction(p,'use');const s=hockeyState(g);ok('active native rink exists',s.rink);
 for(const goal of HOCKEY_GOALS){
  const {x,y,side,depth,halfMouth:m}=goal,back=x+side*depth;
  ok('exact wall collider rear '+side,trainWorldBlocked(g,back,y,8,false,true,0,false,p));ok('mouth clear '+side,!trainWorldBlocked(g,x,y,8,false,true,0,false,p));
  place(back+side*26,y);tick(35,{x:-side});ok('actual movement blocks at back '+side,(p.x-back)*side>5&&Math.abs(p.x-back)<22);capture('back-'+side,x,y);
  place(x+side*12,y+m+28);tick(35,{y:-1});ok('actual approach meets side '+side,p.y>y+m+5&&p.y<y+m+24);capture('side-'+side,x,y);
  place(x-side*30,y);tick(40,{x:side});ok('player enters mouth then back wall stops them '+side,(p.x-x)*side>2&&(p.x-back)*side<-5);capture('mouth-'+side,x,y);
 }
 const puck=(x,y,vx,vy)=>s.puck={x,y,vx,vy,hitRadius:6,trail:[],trailSample:-Infinity};const goal=HOCKEY_GOALS[1],back=goal.x+goal.depth;
 place(HOCKEY_CENTER.x,HOCKEY_CENTER.y-80);puck(back+18,goal.y,-120,0);step(17);ok('puck back rebound and no score',s.puck.x>back&&s.puck.vx>0&&s.rink.goals[0]===0);
 puck(goal.x+9,goal.y+goal.halfMouth+18,0,-120);step(17);ok('puck side rebound',s.puck.y>goal.y+goal.halfMouth&&s.puck.vy>0);
 puck(goal.x-18,goal.y,120,0);step(14);ok('front goal scores',s.rink.goals[0]===1&&!s.puck);step(30);
 for(let i=0;i<10;i++)hitNativeWildIce(t,goal.x,goal.y+goal.halfMouth);step(1);ok('break support removes wall immediately',s.rink.nets[1].fallenAt!==null&&!hockeyNetBlocked(g,back,goal.y,8,0,p));
 place(back+24,goal.y);tick(35,{x:-1});ok('actual player traverses former wall',p.x<back-2);capture('after-sink-traverse',goal.x,goal.y);
 puck(back+18,goal.y,-120,0);step(17);ok('puck traverses former wall without score',s.puck.x<back&&s.puck.vx<0&&s.rink.goals[0]===1);
 t.time=s.rink.until;step(1);ok('expiry removes other net wall',!hockeyNetBlocked(g,HOCKEY_GOALS[0].x-HOCKEY_GOALS[0].depth,goal.y,8,0,p));
 return {checks,images,metrics};
}
