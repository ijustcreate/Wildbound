// Muted native runtime and real canvas visual review, separate test-only profile.
const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path');
const root=process.cwd(),out=path.join(root,'test-output','midnight-hunt-effects');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1000,height:670,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});const checks=[];
 try{
 await w.loadFile(path.join(root,'tests','felix-arcade-checkpoints.browser.html'));
 const result=await w.webContents.executeJavaScript(`(async()=>{
 const {createSurvivorGame}=await import('../src/felix-arcade-survivor.mjs');
 const c=document.createElement('canvas');c.style.cssText='display:block;width:min(96vw, 960px);height:auto;image-rendering:pixelated;margin:20px auto';document.body.append(c);
 const g=createSurvivorGame({seed:17,canvas:c});g.start();await g.assetsReady;const d=g.exportSave();d.p.weapons=[{id:'flamepath',level:5,cd:0},{id:'frost',level:4,cd:99}];d.enemies=d.enemies.slice(0,1).map(e=>({...e,x:d.p.x-16,y:d.p.y,hp:999,maxHp:999,age:4,slow:10,warning:0,attack:0}));d.spawnClock=99;d.burstClock=99;d.waveBanner=0;d.time=10;g.importSave(d);
 for(let i=0;i<80;i++)g.update(1/60,{x:1});
 const a=g.inspect();if(a.flamePath.patches.length<4||a.enemies[0].hp>=999)throw Error('trail or hit missing');
 const s=g.exportSave();s.fx.push({kind:'ring',x:a.player.x+10,y:a.player.y,range:55,color:'#86d9f2',t:.26,max:.45});s.friendlyZones.push({kind:'meteor',x:a.player.x-70,y:a.player.y-20,r:30,t:.22,damage:38,color:'#c1aff8',slow:0});s.hazards.push({x:a.player.x+64,y:a.player.y+30,r:28,damage:10,t:.4,max:.9,active:false});
 if(!g.importSave(s))throw Error('effect save rejected');
 g.draw();window.huntEffects={g,c,base:s};
 return {patches:a.flamePath.patches.length,damage:999-a.enemies[0].hp,level:a.state.weapons[0].level,range:a.flamePath.patches[0].r};})()`);
 checks.push('native engine renders moving Flame Path, real damage, frost pulse and meteor/hostile ground warning');
 await new Promise(r=>setTimeout(r,150));fs.writeFileSync(path.join(out,'desktop.png'),(await w.webContents.capturePage()).toPNG());
 const png=await w.webContents.executeJavaScript('huntEffects.c.toDataURL()');fs.writeFileSync(path.join(out,'native-canvas.png'),Buffer.from(png.split(',')[1],'base64'));
 const timing=await w.webContents.executeJavaScript(`(()=>{const {g,base}=huntEffects,d=JSON.parse(JSON.stringify(base));const prototype=d.flamePath.patches[0],e=d.enemies[0];d.flamePath.patches=Array.from({length:48},(_,i)=>({...prototype,x:d.p.x-80+(i%12)*14,y:d.p.y-36+Math.floor(i/12)*19}));d.enemies=Array.from({length:100},(_,i)=>({...e,uid:500+i,x:d.p.x-110+(i%15)*14,y:d.p.y-88+Math.floor(i/15)*21}));if(!g.importSave(d))throw Error('stress fixture invalid');let t=performance.now();for(let i=0;i<60;i++)g.draw();const full=(performance.now()-t)/60;d.flamePath.patches=[];g.importSave(d);t=performance.now();for(let i=0;i<60;i++)g.draw();return {fullMs:full,withoutFlameMs:(performance.now()-t)/60};})()`);
 checks.push('48-patch cap stress case and comparable 100-foe frame draw timing');
 w.setContentSize(390,844);await w.webContents.executeJavaScript('huntEffects.g.importSave(huntEffects.base);huntEffects.g.draw()');await new Promise(r=>setTimeout(r,120));fs.writeFileSync(path.join(out,'portrait.png'),(await w.webContents.capturePage()).toPNG());
 checks.push('portrait scaled native gameplay canvas');
 if(errors.length)throw Error(errors.join('\n'));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({result,timing,checks,errors},null,2));console.log({result,timing,checks,errors});app.exit(0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
