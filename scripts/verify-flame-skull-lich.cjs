const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const appRoot=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000,windowsHide:true});
 process.stdout.write(child.stdout||'');process.stderr.write(child.stderr||'');if(child.error)console.error(child.error);
 process.exit(child.status??1);
}
const {app,BrowserWindow}=require('electron');
const out=path.join(root,'test-output','flame-skull-lich');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-skull-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1240,height:780,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 try{
  await win.loadFile(path.join(appRoot,'index.html'),{query:{tools:'1'}});
  const result=await win.webContents.executeJavaScript('('+survey+')()');
  for(const [name,data]of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,muted:win.webContents.isAudioMuted(),errors}));
  app.exit(errors.length?1:0);
 }catch(e){console.error(e);app.exit(1);}
});
async function survey(){
 await wildboundBoot.ready;
 const tools=wildboundPolishTest;
 const [{Game,EVENTS},{Renderer},{enterWildLands},{LICH_TREASURE,interactLichTreasure},{detailedItemCanvas},{startDig,tickDig}]=await Promise.all([
  import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/lich-treasure.mjs'),import('./src/item-art.mjs'),import('./src/digging.mjs')
 ]);
 const frame=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;
 await new Promise(resolve=>frame(resolve));window.Worker=undefined;
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Reviewer');
 g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;tools.game=g;
 if(!enterWildLands(g,{persistent:true,homeStart:true}).ok)throw Error('Enter Wild Lands');
 g.trainTest.noticeUntil=0;
 tools.show('play');const canvas=document.getElementById('game-canvas'),renderer=new Renderer(canvas,tools.assets);
 const checks=[],images={};
 function check(value,label){if(!value)throw Error(label);checks.push(label);}
 function place(x,y){Object.assign(p,{x,y,trainGround:0,trainVisualLift:0,groundHeight:0,jumpHeight:0,swimming:false,ui:null,invuln:999});g.trainTest.previous.clear();}
 function shot(name,x,y,zoom=2){renderer.trainScene=null;renderer.cameraOverride={x,y,zoom};renderer.draw(g,.05,{sealCapture:true});images[name]=canvas.toDataURL();}
 place(3900,6400);g.sky.elapsed=120;
 const index=EVENTS.findIndex(e=>e.kind==='flame_skull');
 check(g.spawnEvent(index,{force:true})===false,'Daylight prevents spawning');g.sky.elapsed=320;
 g.spawnEvent(index,{test:true});
 const boss=g.enemies.find(e=>e.kind==='flame_skull');check(!!boss,'Night boss spawned');
 Object.assign(boss,{x:3935,y:6395,faceX:-1,faceY:0});
 shot('boss-and-player',3915,6395);
 for(const [name,x,y] of [['S',0,1],['SE',1,1],['E',1,0],['NE',1,-1],['N',0,-1],['NW',-1,-1],['W',-1,0],['SW',-1,1]]){
  boss.faceX=x;boss.faceY=y;shot('facing-'+name,3920,6395);
 }
 check(true,'Captured all eight skull facings for visual review');
 const {tickFlameSkull}=await import('./src/flame-skull.mjs');
 Object.assign(boss,{x:4100,y:6400,faceX:-1,faceY:0});
 const initialDistance=Math.hypot(boss.x-p.x,boss.y-p.y);
 for(let i=0;i<100;i++){g.time+=.05;tickFlameSkull(g,boss,[p],.05);}
 check(Math.hypot(boss.x-p.x,boss.y-p.y)<initialDistance&&boss.flameSkull.trail.length>10,'Skull pursues player with a spectral trail');
 shot('moving-skull',(boss.x+p.x)/2,(boss.y+p.y)/2);
 boss.hp=boss.maxHp*.25;boss.flameSkull.phase=3;shot('phase-three',3915,6395);
 g.enemies=[];place(LICH_TREASURE.x-21,LICH_TREASURE.y);
 p.equipment={hand1:'shovel',hand2:'occupied'};p.faceX=1;p.faceY=0;p.attack=0;
 check(startDig(g,p),'Shovel starts digging');p.attack=.2;tickDig(g,p);
 check(!!g.trainTest.digging?.lichChest,'Digging uncovers chest');
 g.trainTest.digging.lichChest.born=g.time-2;
 shot('buried-chest',LICH_TREASURE.x-8,LICH_TREASURE.y);
 check(interactLichTreasure(g,p)&&g.trainTest.digging.lichChest.opened,'Loot opens chest once');
 images.offhand=detailedItemCanvas('broken_phylactery').toDataURL();
 return {checks,images};
}
