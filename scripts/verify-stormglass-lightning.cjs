const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000,windowsHide:true});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-stormglass-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1000,height:720,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),155000);
 try{await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');const output=path.join(root,'test-output','stormglass-lightning',target===root?'source':'packaged');fs.mkdirSync(output,{recursive:true});
  for(const [name,data]of Object.entries(result.images))fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  const report={checks:result.checks,metrics:result.metrics,output,images:Object.keys(result.images),errors,muted:w.webContents.isAudioMuted()};fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));clearTimeout(timer);app.exit(errors.length?1:0);}
 catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {ITEMS,give}=await import('./src/items.mjs'),{stormglassEffects,stormglassCircle,STORMGLASS_WAND}=await import('./src/stormglass-lightning.mjs');
 const {clearShot}=await import('./src/navigation.mjs'),{setDamageDebug,snapshotDamageDebug}=await import('./src/damage-range-debug.mjs');
 const assets=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Stormglass explorer');
 g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;g.openingBoard=false;
 if(!enterWildLands(g,{persistent:true}).ok)throw Error('Wild Lands entry');g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);
 g.enemies=[];p.profileId='stormglass-native-test';p.equipment={};p.inventory=Array(32).fill(null);
 Object.assign(p,{x:7950,y:6640,faceX:1,faceY:0,room:null,trainRide:null,pirateRide:null,vehicleId:null,ui:null,charge:0,attack:0,swimming:false,consumeInput:false,progress:60});
 give(p.inventory,STORMGLASS_WAND,1);g.openInventory(p,'items');p.ui.panel='pack';p.ui.index=p.inventory.findIndex(i=>i?.type===STORMGLASS_WAND);g.inventoryAction(p,'equip');p.ui=null;
 const checks=[],images={},metrics={},ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 ok(p.equipment.hand1===STORMGLASS_WAND&&ITEMS[STORMGLASS_WAND].magic,'existing wand equips through actual inventory');
 const canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;inset:0;width:1000px;height:720px';document.body.append(canvas);
 const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 let lane=null;
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,fx=Math.cos(a),fy=Math.sin(a),q=(ahead,side=0)=>({x:p.x+fx*ahead-fy*side,y:p.y+fy*ahead+fx*side});
  if([[65,0],[65,42],[85,72],[110,0],[110,-36],[177,0]].every(v=>!g.blocked(q(...v).x,q(...v).y,8)&&clearShot(g,p,q(...v),3))){lane={fx,fy,q};break;}
 }
 ok(lane,'clear native spell and circle test lane');
 const {fx,fy,q}=lane,aim={aimX:fx,aimY:fy};p.faceX=fx;p.faceY=fy;
 const enemy=(ahead,side=0,hp=300)=>{const at=q(ahead,side);return {id:g.nextId++,kind:'skeleton',...at,homeX:at.x,homeY:at.y,hp,maxHp:hp,faction:'enemy',faceX:-fx,faceY:-fy,frozen:999,damage:1,speed:0,state:'idle',cooldown:999};};
 const tick=(n,input={})=>{for(let i=0;i<n;i++)g.update(.025,{keyboard:input});};
 const shot=(name,zoom=1.9)=>{r.cameraOverride={...q(75,20),zoom};r.trainScene=null;r.draw(g,.016,{sealCapture:true});images[name]=canvas.toDataURL();};
 setDamageDebug('player',true);
 let a=enemy(65),b=enemy(65,42),c=enemy(85,72);g.enemies=[a,b,c];p.attack=0;p.charge=0;p.mana=p.maxMana;
 tick(43,{...aim,attack:true});ok(p.charge>=.62,'real hold attack charges normal shot without aim circle');
 g.random=()=>0;tick(1,aim);ok(g.spells.some(b=>b.stormglass&&b.stormCharge>=.62),'actual release launches charged Stormglass bolt');
 for(let i=0;i<40&&c.hp===300;i++)tick(1,aim);
 metrics.chainHP=[a.hp,b.hp,c.hp];ok(a.hp<300&&b.hp<300&&c.hp<300,'charged actual projectile hits primary and arcs to two distinct nearby targets');
 ok(stormglassEffects(g).filter(e=>e.kind==='link').length===2,'two native visual chain links, not recursive projectiles');
 ok(snapshotDamageDebug(g,'player').some(d=>d.label==='Stormglass chain range'&&d.a===96),'chain diagnostic exact radius');
 shot('charged-chain');setDamageDebug('player',false);shot('charged-chain-clean',1.3);g.random=()=>.5;
 tick(30,aim);g.spells=[];p.attack=0;p.charge=0;p.mana=p.maxMana;
 a=enemy(65);b=enemy(65,42);g.enemies=[a,b];tick(3,{...aim,attack:true});g.random=()=>0;tick(1,aim);
 for(let i=0;i<40&&a.hp===300;i++)tick(1,aim);
 ok(a.hp<300&&b.hp===300&&stormglassEffects(g).filter(e=>e.kind==='link').length===0,'ordinary uncharged shot stays single even on guaranteed RNG');
 g.random=()=>.5;tick(30,aim);g.spells=[];p.attack=0;p.charge=0;p.mana=p.maxMana;
 a=enemy(110);b=enemy(110,-36);c=enemy(177);g.enemies=[a,b,c];
 tick(2,{...aim,block:true});ok(p.bowAiming&&p.mana===p.maxMana,'actual aim trigger shows circle with no mana spend');
 const site=stormglassCircle(p);ok(Math.hypot(site.x-p.x,site.y-p.y)>109&&site.radius===64,'actual aim circle matches Starfall radius and reach');shot('stormglass-aim-circle');
 setDamageDebug('player',true);
 for(let i=0;i<35&&a.hp===300;i++)tick(1,{...aim,block:true,attack:true});
 ok(a.hp<300&&b.hp<300&&c.hp===300,'held aim cast strikes inside circle from above, leaves outside enemy unchanged');ok(p.mana<p.maxMana,'channel pulse spends bounded mana');
 ok(stormglassEffects(g).filter(e=>e.kind==='beam').length===2,'native overhead beams target both enemies');ok(snapshotDamageDebug(g,'player').some(d=>d.label==='Stormglass overhead lightning aim disk'&&d.a===64),'overhead debug circle is exact');shot('stormglass-beam');setDamageDebug('player',false);shot('stormglass-beam-clean',1.25);
 const after=a.hp;tick(8,{...aim,block:true,attack:true});ok(a.hp===after,'held beam does not damage every frame');
 for(let i=0;i<40&&a.hp===after;i++)tick(1,{...aim,block:true,attack:true});
 ok(a.hp<after,'holding continues with timed second pulse');
 const beforeSpell=g.spells.length;tick(1,{...aim,block:true});ok(g.spells.length===beforeSpell,'release after channel does not fire bonus projectile');
 const hp=a.hp;tick(45,{...aim,block:true});ok(a.hp===hp,'aim-only after release stops damage');
 ok(stormglassEffects(g).length===0,'visual bolts expire');
 return {checks,metrics,images};
}
