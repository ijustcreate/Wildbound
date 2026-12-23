const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-ice-heat-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:720,height:540,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),120000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','wild-ice-heat');fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,images:result.images.map(i=>i.name),errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {nativeWildTile,nativeWildIceMotion,nativeWildIceDepthAt,tickNativeWildIceHeat}=await import('./src/wild-native-biomes.mjs');
 const {waterAt}=await import('./src/environment.mjs'),{wildIceMeltAt,wildIceMeltDepthAt,wildIceRenderPatches,WILD_ICE_REFREEZE_SECONDS,WILD_ICE_BREAK_HITS}=await import('./src/wild-ice-heat.mjs');
 const {updateTrainWater}=await import('./src/train-test.mjs');
 const {FROSTMERE_FROZEN_LAKE,frostmereFrozenLakeDepthAt}=await import('./src/frostmere-lake-layout.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice explorer');g.start();g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const c=document.createElement('canvas');c.width=720;c.height=540;c.style.cssText='position:fixed;inset:0;width:720px;height:540px';document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 const checks=[],images=[],ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 const deep={x:9200,y:5904},shore={x:9200,y:5712},escape={x:9296,y:5904};
 const place=(a,point)=>Object.assign(a,{...point,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null});
 const tick=(n,input={},second={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input,'pad:0':second});}};
 const patch=a=>wildIceRenderPatches(t).find(v=>a.x>=v.x&&a.x<v.x+v.size&&a.y>=v.y&&a.y<v.y+v.size);
 function capture(name){r.cameraOverride={x:p.x,y:p.y,zoom:1.4};r.trainScene=null;r.draw(g,.016);images.push({name,data:c.toDataURL('image/png')});}
 place(p,shore);p.equipment.hand1=null;p.equipment.hand2=null;
 ok('native shallow ice intact',nativeWildTile(t,p.x,p.y)==='ice'&&nativeWildIceDepthAt(t,p.x,p.y)==='shallow');capture('01-frozen');
 p.equipment.hand1='torch';tick(48);
 ok('small/shore ice becomes feet-deep wading',waterAt(g,p.x,p.y)==='shallow'&&!p.swimming&&!g.blocked(p.x,p.y,5));capture('02-shallow');
 p.equipment.hand1=null;t.time+=9;tickNativeWildIceHeat(g);ok('shallow retains open water through initial cooling',wildIceMeltAt(t,p.x,p.y));for(let i=0;i<400;i++){t.time+=.15;tickNativeWildIceHeat(g);}ok('shore reforms after cooling and inward freeze',nativeWildTile(t,p.x,p.y)==='ice');capture('03-refrozen');
 // Player B opens a separate deep escape hole with ten actual landings.
 const q=g.addPlayer('pad:0','Other explorer');place(q,escape);q.equipment.hand1=null;q.equipment.hand2=null;
 place(p,deep);ok('large native lake interior is deep',nativeWildIceDepthAt(t,p.x,p.y)==='water');
 for(let i=1;i<=WILD_ICE_BREAK_HITS;i++){
  tick(1,{}, {jump:true});ok('B jump '+i+' launches',q.jumpHeight>0);
  for(let j=0;j<90&&q.jumpHeight>0;j++)tick(1);
  if(i<WILD_ICE_BREAK_HITS)ok('B landing '+i+' cracks once',patch(q)?.progress===i/WILD_ICE_BREAK_HITS&&!q.swimming);
 }
 ok('B tenth landing opens shared deep hole',wildIceMeltDepthAt(t,q.x,q.y)==='water'&&q.swimming);
 place(q,{x:escape.x+64,y:escape.y});p.equipment.hand1='torch';tick(48);
 ok('A surface torch opens deep water and neighboring ice',p.swimming&&!p.underWildIce&&wildIceMeltDepthAt(t,deep.x+32,deep.y)==='water');capture('04-surface-swim');
 tick(10,{attack:true});ok('diving torch extinguishes',p.diveDepth>.12);
 for(let i=0;i<40&&p.x<deep.x+64;i++)tick(1,{attack:true,x:1});
 ok('A swims underneath intact ice, torch cannot melt ceiling',p.swimming&&p.underWildIce&&!wildIceMeltAt(t,p.x,p.y));
 const breath=p.breath;tick(20);ok('released dive cannot breathe or surface under ice',p.underWildIce&&p.diveDepth>=.65&&p.breath<breath-.8);capture('05-under-ice');
 p.equipment.hand1=null;
 for(let i=0;i<30&&p.x<escape.x+1;i++)tick(1,{x:1});
 ok('A reaches B shared hole and leaves cover',p.swimming&&!p.underWildIce&&wildIceMeltAt(t,p.x,p.y));tick(30);
 ok('A recovers breath only after reaching hole',p.diveDepth<.12&&p.breath>breath);capture('06-shared-exit');
 // Return to adjacent closed cell and break from beneath with new presses.
 for(let i=0;i<30&&p.x>deep.x+65;i++)tick(1,{x:-1});
 ok('A re-enters intact ice from an opening',p.underWildIce);
 for(let i=1;i<=WILD_ICE_BREAK_HITS;i++){
   tick(2,{jump:true});tick(1);
   ok('ceiling strike '+i+' never jumps above cover',!(p.jumpHeight>0));
   if(i<WILD_ICE_BREAK_HITS)ok('ceiling strike '+i+' counts once',patch(p)?.progress===i/WILD_ICE_BREAK_HITS);
 }
 ok('tenth ceiling strike opens escape',p.swimming&&!p.underWildIce&&wildIceMeltAt(t,p.x,p.y));capture('07-broken-from-below');
 tick(30);t.time+=WILD_ICE_REFREEZE_SECONDS+1;tickNativeWildIceHeat(g);
 ok('surface swimmer keeps occupied hole open',wildIceMeltAt(t,p.x,p.y));
 p.diveDepth=.8;for(let i=0;i<180;i++){t.time+=.15;tickNativeWildIceHeat(g);}ok('fully submerged swimmer does not prevent closure',!wildIceMeltAt(t,p.x,p.y));
 updateTrainWater(t,p);ok('closing ice keeps swimmer underneath safely',p.underWildIce&&p.swimming);
 // The authored giant lake uses the very same collision, heat and depth.
 const big={x:Math.floor(FROSTMERE_FROZEN_LAKE.x/32)*32+16,y:Math.floor(FROSTMERE_FROZEN_LAKE.y/32)*32+16};
 place(q,{x:big.x+192,y:big.y});place(p,big);
 ok('authored big lake center is constant intact deep ice',nativeWildTile(t,p.x,p.y)==='ice'&&nativeWildIceDepthAt(t,p.x,p.y)==='water');capture('08-big-lake-frozen');
 p.equipment.hand1='torch';tick(48);
 ok('authored lake center melts to deep water',p.swimming&&wildIceMeltDepthAt(t,p.x,p.y)==='water');capture('09-big-lake-open');
 const bank=Array.from({length:30},(_,i)=>({x:big.x+i*32,y:big.y})).find(v=>frostmereFrozenLakeDepthAt(v.x,v.y)>3&&frostmereFrozenLakeDepthAt(v.x,v.y)<61);
 ok('authored lake has shallow shore',bank&&nativeWildIceDepthAt(t,bank.x,bank.y)==='shallow');
 place(p,bank);tick(48);ok('authored shore melts to wading, never swims',wildIceMeltDepthAt(t,p.x,p.y)==='shallow'&&!p.swimming);capture('10-big-lake-shore');
 return {checks,images};
}
