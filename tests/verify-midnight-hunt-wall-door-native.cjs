const {app,BrowserWindow}=require('electron'),fs=require('fs'),os=require('os'),path=require('path');const root=process.cwd(),out=path.join(root,'test-output','midnight-hunt-wall-door-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-midnight-wall-')));app.commandLine.appendSwitch('mute-audio');app.disableHardwareAcceleration();const timer=setTimeout(()=>app.exit(2),150000);
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1000,height:700,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
try{await w.loadFile(path.join(root,'tests','felix-arcade-checkpoints.browser.html'));const result=await w.webContents.executeJavaScript(`(async()=>{
 const {createSurvivorGame}=await import('../src/felix-arcade-survivor.mjs');
 const {huntWallSolid}=await import('../src/felix-arcade-survivor-building-collision.mjs');
 const c=document.createElement('canvas');c.style.cssText='display:block;width:min(96vw,960px);height:auto;image-rendering:pixelated;margin:20px auto';document.body.append(c);
 const g=createSurvivorGame({seed:17,canvas:c});g.start();await g.assetsReady;
 const check=[],images={},details=[];const capture=n=>{g.draw();images[n]=c.toDataURL();};
 const fixture=(hostile,side,wand=false)=>{g.restart();const b=g.inspect().buildings[0],d=g.exportSave(),inside={x:b.x+b.w/2,y:b.y+16},outside=side?{x:b.x-22,y:inside.y}:{x:inside.x,y:b.y+b.h+22},origin=hostile?outside:inside,target=hostile?inside:outside;
  Object.assign(d.p,{...(hostile?target:origin),hp:100,maxHp:100,inv:0});d.enemies=[{...d.enemies[0],id:hostile?'skeleton_archer':'zombie',x:hostile?origin.x:target.x,y:hostile?origin.y:target.y,hp:600,maxHp:600,age:1,cast:99,warning:0,attack:0,slow:20}];d.spawnClock=99;d.burstClock=99;d.waveBanner=0;d.p.weapons=[{id:'wand',level:1,cd:wand?0:99}];
  const dx=target.x-origin.x,dy=target.y-origin.y,n=Math.hypot(dx,dy);if(!wand)d.projectiles=[{uid:99999,x:origin.x,y:origin.y-6,vx:dx/n*275,vy:dy/n*275,age:0,life:3,r:2,damage:20,pierce:0,hostile,color:'#ffffff',hit:[],style:'bolt',blast:0}];
  if(!g.importSave(d))throw Error('fixture rejected');return b;
 };
 for(const hostile of [false,true])for(const side of [false,true]){
  fixture(hostile,side);const name=(hostile?'enemy':'hero')+'-'+(side?'wall':'door');capture(name+'-before');
  let captured=false;for(let i=0;i<28;i++){g.update(1/60,{});if(!captured&&g.inspect().projectiles.length===0){capture(name+'-impact');captured=true;}}
  const hp=hostile?g.getState().hp:g.inspect().enemies[0].hp,hit=hp<(hostile?100:600);if(hit===side)throw Error(name+' wrong hit '+hp);if(!captured)throw Error('projectile linger '+name);details.push({name,hit,hp});
 }
 check.push('native actual engine: player & enemy shots stop at walls but hit through doorway');
 for(const side of [false,true]){fixture(false,side,true);for(let i=0;i<26;i++)g.update(1/60,{});const hp=g.inspect().enemies[0].hp;if((hp<600)===side)throw Error('actual wand LOS');capture('wand-'+(side?'wall':'door'));}
 check.push('actual auto wand: visible doorway target versus wall-obstructed');
 g.restart();const b=g.inspect().buildings[0],d=g.exportSave();Object.assign(d.p,{x:b.x+b.w/2,y:b.y+15,hp:100,maxHp:100,inv:999});d.enemies=[{...d.enemies[0],id:'zombie',x:b.x+b.w/2,y:b.y-27,hp:600,maxHp:600,age:1,cast:99,warning:0,attack:0}];d.spawnClock=99;d.burstClock=99;d.waveBanner=0;d.p.weapons=[{id:'wand',level:1,cd:99}];if(!g.importSave(d))throw Error('route fixture');const buildings=g.inspect().buildings;let walkedDoor=false,around=false;
 for(let i=0;i<1400;i++){g.update(1/60,{});const e=g.inspect().enemies[0];if(huntWallSolid(buildings,e.x,e.y,2))throw Error('enemy wall clip');if(!around&&e.y>b.y+b.h+5){around=true;capture('enemy-outside-door');}if(!walkedDoor&&Math.abs(e.y-(b.y+b.h))<2&&Math.abs(e.x-(b.x+b.w/2))<4){walkedDoor=true;capture('enemy-door-crossing');}if(Math.hypot(e.x-d.p.x,e.y-d.p.y)<14)break;}
 if(!walkedDoor)throw Error('did not path via door');capture('enemy-inside');check.push('real enemy approaches around roof sides and enters via southern door');
 window.wallQA={g,c};return {check,details,images};
})()`);for(const [name,d] of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(d.split(',')[1],'base64'));delete result.images;
w.setContentSize(390,844);await w.webContents.executeJavaScript('wallQA.g.draw()');await new Promise(r=>setTimeout(r,150));fs.writeFileSync(path.join(out,'portrait.png'),(await w.webContents.capturePage()).toPNG());result.check.push('portrait native game canvas');
const report={...result,errors,muted:w.webContents.isAudioMuted()};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));clearTimeout(timer);app.exit(errors.length?1:0);
}catch(e){console.error(e,errors);clearTimeout(timer);app.exit(1)}});
