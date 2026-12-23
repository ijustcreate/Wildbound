const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-lightsaber-heat-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:720,height:540,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),120000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','lightsaber-ice-heat');fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,images:result.images.map(i=>i.name),errors}));
  clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1);}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {nativeWildTile,tickNativeWildIceHeat}=await import('./src/wild-native-biomes.mjs');
 const {wildIceMeltAt,wildIceMeltDepthAt,WILD_ICE_REFREEZE_SECONDS}=await import('./src/wild-ice-heat.mjs');
 const {ITEMS}=await import('./src/items.mjs');
 const {classicIceMeltDepthAt,classicIceRenderPatches}=await import('./src/ice-thermal.mjs');
 const assets=wildboundPolishTest.assets;
 const c=document.createElement('canvas');c.width=720;c.height=540;c.style.cssText='position:fixed;inset:0;width:720px;height:540px';document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 const checks=[],images=[],ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 const make=environment=>{const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice explorer');g.environment=environment;g.start();g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;return {g,p};};
 const place=(a,point)=>Object.assign(a,{...point,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null});
 const setBlade=(p,id,active)=>{p.equipment.hand1=id;p.equipment.hand2=null;p.energyBladeItem=id;p.energyBladeActive=active;p.energyBladeIdle=active?0:10;};
 const tick=(g,n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};
 function capture(g,p,name){r.cameraOverride={x:p.x,y:p.y,zoom:1.4};r.trainScene=null;r.draw(g,.016);images.push({name,data:c.toDataURL('image/png')});}
 const classic=make('ice');let g=classic.g,p=classic.p;
 const i=g.terrain.findIndex((kind,i)=>kind==='ice'&&!g.projectileBlocked(i%50*32+16,Math.floor(i/50)*32+16,3));
 ok('actual Classic winter map has reachable ice',i>=0&&g.generatedEnvironment==='ice');
 const spot={x:i%50*32+16,y:Math.floor(i/50)*32+16};
 place(p,spot);setBlade(p,'energy_blade_blue',false);tick(g,4);
 ok('powered-down blade cannot melt Classic terrain',g.terrain[i]==='ice'&&p.energyBladeActive===false);
 capture(g,p,'01-classic-off');
 setBlade(p,'energy_blade_blue',true);tick(g,10);
 ok('extended blade takes time to melt Classic ice',!classicIceMeltDepthAt(g,p.x,p.y));tick(g,38);
 ok('extended blade melts Classic terrain',g.terrain[i]==='ice'&&classicIceMeltDepthAt(g,p.x,p.y)==='shallow'&&p.energyBladeActive===true);
 capture(g,p,'02-classic-on');
 const wild=make('ice');g=wild.g;p=wild.p;
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const shore={x:9200,y:5712},deep={x:9200,y:5904};
 place(p,shore);setBlade(p,'old_acolyte_saber',false);tick(g,5,{x:1});
 ok('actual Wilds walking on intact ice with hilt only',nativeWildTile(t,p.x,p.y)==='ice'&&p.energyBladeActive===false);capture(g,p,'03-wild-off');
 tick(g,5,{attack:true});tick(g,48);
 ok('real attack ignites training blade, opens shallow ice',p.energyBladeActive===true&&nativeWildTile(t,p.x,p.y)==='shallow'&&!p.swimming);capture(g,p,'04-wild-on');
 p.energyBladeIdle=9.98;tick(g,2);
 ok('existing idle timer retracts blade without equipping change',p.energyBladeActive===false);
 for(let i=0;i<400;i++){t.time+=.15;tickNativeWildIceHeat(g);}
 ok('Wilds refreezes after idle retraction',nativeWildTile(t,p.x,p.y)==='ice');capture(g,p,'05-wild-refrozen');
 place(p,deep);setBlade(p,'sister_saber_teal',true);tick(g,48);
 ok('native deep blue water from hot blade on surface',p.swimming&&!p.underWildIce&&wildIceMeltDepthAt(t,deep.x+32,deep.y)==='water');capture(g,p,'06-wild-surface');
 tick(g,10,{attack:true});ok('diving existing mechanic remains',p.diveDepth>.12);
 for(let i=0;i<40&&p.x<deep.x+64;i++)tick(g,1,{attack:true,x:1});
 ok('active saber cannot melt ice ceiling below water',p.underWildIce&&p.swimming&&!wildIceMeltAt(t,p.x,p.y));capture(g,p,'07-wild-submerged');
 ok('all expected energy blade variants present',Object.values(ITEMS).filter(item=>item.energyBlade).length>=17);
 return {checks,images};
}

