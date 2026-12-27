const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),os=require('os');
const root=process.cwd(),out=path.join(root,'test-output','ironwood-archer-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-ironwood-archer-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1200,height:760,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});const write=(name,url)=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(url.split(',')[1],'base64'));
 try{await w.loadFile(path.join(root,'tests/felix-arcade-checkpoints.browser.html'));
 const result=await w.webContents.executeJavaScript(`(async()=>{const {createIronwoodSiegeGame:make,IRONWOOD_STAGES}=await import('../src/felix-arcade-ironwood-siege.mjs');const c=document.createElement('canvas'),g=make({canvas:c,seed:42,rules:{stages:[{...IRONWOOD_STAGES[0],waves:[['skeleton_archer']]}]}});await g.assetsReady;g.start();const s=g.exportSave(),e=s.enemies[0];Object.assign(e,{x:s.player.x+95,y:s.player.y,phase:'approach',cd:0,timer:0,entryPortal:0,emerge:0});if(!g.importSave(s))throw Error('native archer state rejected');g.draw();const before=c.toDataURL();
 const step=(n,i={})=>{for(let j=0;j<n;j++)g.update(1/60,i);g.draw()};step(28);if(g.snapshot().enemies[0].phase!=='windup')throw Error('windup absent');const windup=c.toDataURL();step(15);if(!g.snapshot().bolts.some(b=>b.style==='enemy-arrow'))throw Error('arrow absent');const arrow=c.toDataURL();step(55);const hitHP=g.getState().hp;if(hitHP>=100)throw Error('arrow did not hit');const hit=c.toDataURL();g.importSave(s);step(2);step(42,{y:-1});step(60);if(g.getState().hp!==100)throw Error('dodge failed');const dodge=c.toDataURL();
 // Mirrored facing and actual renderer view, not a separate illustration.
 const mirror=JSON.parse(JSON.stringify(s));mirror.player.x=240;mirror.enemies[0].x=145;mirror.enemies[0].dir=1;mirror.enemies[0].phase='windup';mirror.enemies[0].timer=.2;g.importSave(mirror);g.draw();const right=c.toDataURL();
 return {before,windup,arrow,hit,dodge,right,hitHP,dodgeHP:100};
 })()`);
 for(const name of ['before','windup','arrow','hit','dodge','right']){write(name,result[name]);delete result[name];}
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...result,errors,muted:w.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({...result,errors}));app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
