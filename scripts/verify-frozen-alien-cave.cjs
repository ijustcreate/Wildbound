const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','frozen-alien-cave-'+Date.now());
const {app,BrowserWindow}=require('electron');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-alien-cave-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),120000);
 try{
  await w.loadFile(path.join(process.env.WILDBOUND_VERIFY_APP||root,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  for(const image of result.images)fs.writeFileSync(path.join(out,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  const report={checks:result.checks,images:result.images.map(i=>i.name),errors};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(out,JSON.stringify(report));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1);}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {trainPrompt,trainInteraction,trainWorldBlocked}=await import('./src/train-test.mjs');
 const {ALIEN_CAVE_ROOM,ALIEN_CAVE_ENTRY,ALIEN_CAVE_RETURN,ALIEN_CAVE_ALIEN,ALIEN_CAVE_CHEST,alienCaveState,alienCavePrompt}=await import('./src/frozen-alien-cave.mjs');
 const {npcDialogueView}=await import('./src/npc-quests.mjs');
 const {give,count,equip}=await import('./src/items.mjs');
 const {drawItem}=await import('./src/item-art.mjs');
 const {expeditionRoom}=await import('./src/expedition-player-layers.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer');g.start();g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const canvas=document.createElement('canvas');canvas.width=960;canvas.height=700;canvas.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(canvas);const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 const checks=[],images=[],ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 const tick=(n,input={})=>{for(let i=0;i<n;i++)g.update(.05,{keyboard:input});};
 const press=()=>{tick(1);tick(1,{interact:true});tick(1);};
 const place=(x,y)=>Object.assign(p,{x,y,room:null,ui:null,consumeInput:false,swimming:false,diveDepth:0,underWildIce:false,jumpHeight:0,jumpVelocity:0,trainRide:null,vehicleId:null,broomMount:null,wingHover:false,groundHeight:0,hp:100});
 async function capture(name,exterior=false){
  r.cameraOverride=exterior?{x:ALIEN_CAVE_ENTRY.x,y:ALIEN_CAVE_ENTRY.y,zoom:1.5}:null;
  r.trainScene=null;r.draw(g,.016);await new Promise(resolve=>setTimeout(resolve,60));r.trainScene=null;r.draw(g,.016);images.push({name,data:canvas.toDataURL('image/png')});
 }
 const {nativeWildProps,nativeWildBlocked}=await import('./src/wild-native-biomes.mjs');
 const props=nativeWildProps(t,{left:8600,top:1900,right:9000,bottom:2160});const markers=props.filter(o=>o.kind==='ice_spire'&&['winter:22:12','winter:24:11'].some(id=>o.id.endsWith(':'+id)));
 ok('two original crystal props flank the entrance',markers.length===2&&markers.some(o=>o.x===8704&&o.rootY===2044)&&markers.some(o=>o.x===8848&&o.rootY===1988));
 ok('walkable clear shoreline approach',Array.from({length:14},(_,i)=>1990+10*i).every(y=>!nativeWildBlocked(t,ALIEN_CAVE_ENTRY.x,y,9)));
 place(ALIEN_CAVE_ENTRY.x,2020);await capture('00-shore-markers',true);
 place(ALIEN_CAVE_ENTRY.x,ALIEN_CAVE_ENTRY.y);
 ok('hide passage from surface players',!/hidden underwater/.test(trainPrompt(g,p)));await capture('01-surface-secret',true);
 Object.assign(p,{swimming:true,underWildIce:true,diveDepth:.8,breath:12});
 ok('native submerged-only prompt',/hidden underwater passage/.test(trainPrompt(g,p)));await capture('02-submerged-passage',true);
 press();ok('actual Interact enters hidden cave without refilling breath',expeditionRoom(g,p)===ALIEN_CAVE_ROOM&&p.swimming&&p.breath<=12);await capture('03-cave-pool');
 const oldY=p.y;tick(40,{y:-1});ok('climb from cave pool to ledge with normal movement',p.y<oldY-90&&!p.swimming);
 place(ALIEN_CAVE_CHEST.x,ALIEN_CAVE_CHEST.y+30);ok('chest native prompt',/Open frozen supplies/.test(trainPrompt(g,p)));press();
 ok('chest grants real torch',count(p,'torch')===1);const slot=p.inventory.findIndex(o=>o?.type==='torch');ok('equipment is usable',equip(p,slot,'hand1'));
 place(ALIEN_CAVE_ALIEN.x,ALIEN_CAVE_ALIEN.y+36);const s=alienCaveState(g);ok('still frozen at start',!s.thawed);await capture('04-frozen-visitor');
 tick(36);ok('continuous heat visibly thaws but not instantly',s.thaw>0&&!s.thawed);await capture('05-thawing');
 tick(50);ok('actual equipped torch frees visitor',s.thawed);await capture('06-free-visitor');
 press();ok('actual native dialogue can be opened',p.ui?.alienCaveVisitor&&/Babblefish/.test(npcDialogueView(g,p).text));
 g.inventoryAction(p,'alien:fish');ok('reward in backpack',count(p,'babblefish')===1);g.inventoryAction(p,'alien:fish');ok('cannot duplicate reward',count(p,'babblefish')===1);
 g.inventoryAction(p,'close');p.inventory=p.inventory.filter(i=>i?.type!=='babblefish');press();ok('missing reward offers replacement',/lost/i.test(npcDialogueView(g,p).text));g.inventoryAction(p,'alien:fish');ok('replacement received',count(p,'babblefish')===1);g.inventoryAction(p,'close');
 const icon=document.createElement('canvas');icon.width=48;icon.height=48;drawItem(icon.getContext('2d'),'babblefish',24,24,44);images.push({name:'07-babblefish-icon',data:icon.toDataURL('image/png')});
 place(ALIEN_CAVE_RETURN.x,ALIEN_CAVE_RETURN.y);Object.assign(p,{swimming:true,diveDepth:.8,breath:10});ok('exit only via submerged passage',/Swim back/.test(trainPrompt(g,p)));press();ok('native return at original northern lake coordinate preserves air',expeditionRoom(g,p)===null&&p.x===ALIEN_CAVE_ENTRY.x&&p.y===ALIEN_CAVE_ENTRY.y&&p.breath<=10&&p.breath>9);
 await capture('08-return',true);
 return {checks,images};
}
