const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',windowsHide:true,timeout:170000});console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-enemy-ice-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1100,height:720,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),155000);
 try{
  await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');
  const data=await win.webContents.executeJavaScript('('+verify.toString()+')().catch(e=>({error:e.stack}))');if(data.error)throw Error(data.error);
  const out=path.join(root,'test-output','enemy-ice-water',process.env.WILDBOUND_TEST_LABEL||'source');fs.mkdirSync(out,{recursive:true});
  for(const [name,image] of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(image.split(',')[1],'base64'));delete data.images;
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs');
 const {spawnBoardCardActor}=await import('./src/wild-biome-spawns.mjs'),{hitNativeWildIce,nativeWildIceDepthAt}=await import('./src/wild-native-biomes.mjs');
 const {waterAt}=await import('./src/environment.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice survey'),assets=wildboundPolishTest.assets;
 g.start();g.persist=g.onSound=()=>{};if(!enterWildLands(g,{persistent:true}).ok)throw Error('Wilds entry');
 g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.spriteLibrary=assets.library;
 const t=g.trainTest;g.weather=null;g.enemies=[];g.sky.elapsed=130;
 const at={x:8792,y:2568};Object.assign(p,{x:at.x+100,y:at.y,room:null,ui:null,invuln:0,swimming:false});
 const c=document.createElement('canvas');c.style.cssText='position:fixed;inset:0;width:1100px;height:720px';document.body.append(c);
 const r=new Renderer(c,assets);r.setDynamicShadows(false);
 const checks=[],images={},metrics={},ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 const wolf=spawnBoardCardActor(g,'wolf',at,'qa-wolf',0),skeleton=spawnBoardCardActor(g,'skeleton',{x:at.x-16,y:at.y},'qa-skeleton',0),bat=spawnBoardCardActor(g,'bat',{x:at.x,y:at.y-22},'qa-bat',0);
 Object.assign(skeleton,{wildSpawnKey:'qa-sinking',wildSpawnRoom:'surface',wildSpawnBiome:'ice',killedBy:p.id,ritualKill:true});
 const allowed=new Set([wolf.id,skeleton.id,bat.id]),draws={};let frameName='';
 let wolfHits=0,lootCount=0;
 const hurt=g.hurt.bind(g),loot=g.enemyLoot.bind(g);
 g.hurt=(q,amount,source,opts)=>{const before=q.hp,result=hurt(q,amount,source,opts);if(q===p&&source===wolf&&q.hp<before)wolfHits++;return result;};
 g.enemyLoot=e=>{if(e===skeleton)lootCount++;return loot(e);};
 function frame(name){
  frameName=name;r.draw(g,.016,{sealCapture:true});images[name]=c.toDataURL('image/png');
 }
 frame('before-thaw');
 const originalDraw=r.animator.draw.bind(r.animator);
 r.animator.draw=(pen,pose,...args)=>{
  if(allowed.has(pose.id)){const a=pose.id===wolf.id?wolf:pose.id===skeleton.id?skeleton:bat;(draws[frameName]??=[]).push({id:pose.id,dy:pose.y-a.y,swimming:pose.swimming,diveDepth:pose.diveDepth});}
  return originalDraw(pen,pose,...args);
 };
 for(let dy=-48;dy<=48;dy+=16)for(let dx=-48;dx<=48;dx+=16){
  if(nativeWildIceDepthAt(t,at.x+dx,at.y+dy)!=='water')throw Error('fixture not deep');
  for(let k=0;k<10;k++)hitNativeWildIce(t,at.x+dx,at.y+dy);
 }
 ok(waterAt(g,at.x,at.y)==='water','actual 49-cell Frostmere hole opened');
 function step(n){for(let i=0;i<n;i++){g.update(.05,{keyboard:{}});g.enemies=g.enemies.filter(a=>allowed.has(a.id));}}
 step(1);
 ok(wolf.iceEnemyWater?.mode==='swim'&&wolf.swimming,'actual game update starts wolf swimming');
 ok(skeleton.iceEnemyWater?.mode==='sink'&&skeleton.hp>0,'actual game update starts skeleton sinking');
 ok(!bat.iceEnemyWater&&bat.hp>0,'flight preserved');
 frame('fall-water');
 step(16);frame('sink-and-swim');
 ok(skeleton.hp>0&&skeleton.diveDepth>.2,'drowning is gradual');metrics.sinkDepthMid=skeleton.diveDepth;
 const delta=(name,id)=>Math.max(0,...(draws[name]||[]).filter(d=>d.id===id).map(d=>d.dy));
 metrics.sinkFirstShift=delta('fall-water',skeleton.id);metrics.sinkMidShift=delta('sink-and-swim',skeleton.id);
 ok(metrics.sinkMidShift>metrics.sinkFirstShift+2,'actual renderer shows increasing sinking offset');
 for(let i=0;i<120&&(!wolfHits||skeleton.hp>0);i++)step(1);
 frame('after-recovery');
 ok(!wolf.iceEnemyWater&&!wolf.swimming&&waterAt(g,wolf.x,wolf.y)!=='water','wolf exits onto solid ice');
 ok(wolfHits>0,'wolf resumes actual combat after reaching ice');
 ok(skeleton.hp===0&&skeleton.drownedByIce&&skeleton.defeated,'skeleton drowns');
 ok(!skeleton.killedBy&&lootCount===1&&t.wildBiomeSpawns['qa-sinking']?.defeatedAt!=null,'drowning settles standard loot and spawn record once without ritual credit');
 step(80);ok(lootCount===1&&!g.enemies.includes(skeleton),'corpse cleanup and no repeat loot');
 ok(bat.hp>0&&!bat.iceEnemyWater,'bat remains capable of flight');
 return {checks,metrics,images,wolfHits,lootCount};
}

