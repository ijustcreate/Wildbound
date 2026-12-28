const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=process.cwd(),out=path.join(root,'test-output','ember-gameplay-overhaul');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-ember-gameplay-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1200,height:800,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);let errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');
 const pilot=fs.readFileSync(path.join(root,'tests/felix-arcade-ember-vanguard.test.mjs'),'utf8').split('export function emberPilot')[1].split('\r\ntest(')[0].split('\ntest(')[0];
 const data=await w.webContents.executeJavaScript('('+verify.toString()+')(function emberPilot'+pilot+')');
 for(const [name,img]of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(img.split(',')[1],'base64'));delete data.images;fs.writeFileSync(path.join(out,'native-campaign.json'),JSON.stringify({...data,errors},null,2));console.log(JSON.stringify({...data,errors}));app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
async function verify(pilot){
 window.requestAnimationFrame=()=>0;
 const {createEmberVanguardGame}=await import('./src/felix-arcade-ember-vanguard.mjs'),{emberLevel}=await import('./src/felix-arcade-ember-levels.mjs'),{loadArcadeSpriteAtlas,loadArcadeTerrainAtlas}=await import('./src/felix-arcade-sprite-art.mjs'),{loadEmberBackdropArt}=await import('./src/felix-arcade-ember-environment.mjs');
 // Pilot's observation callback uses a global stage material lookup.
 window.emberLevel=emberLevel;
 const canvas=document.createElement('canvas');const g=createEmberVanguardGame({canvas,seed:43});
 await Promise.all([loadArcadeSpriteAtlas(),loadArcadeTerrainAtlas(),loadEmberBackdropArt()]);
 const images={},stageSeen=new Set(),bossSeen=new Set(),phaseSeen=new Set(),stats={};let calls=0;
 const capture=(name)=>{g.draw();images[name]=canvas.toDataURL();};
 g.start();
 const wrapped={...g,update(dt,input){g.update(dt,input);calls++;const d=g.inspect(),level=emberLevel(d.stage);stats[d.stage]={score:d.score,kills:d.kills,stageTime:d.stageTime};
  if(!stageSeen.has(d.stage)&&d.stageTime>3.2&&d.phase!=='clear'){stageSeen.add(d.stage);capture('zone-'+d.stage+'-play');}
  if(d.boss&&!bossSeen.has(d.stage)&&d.boss.intent==='windup'){bossSeen.add(d.stage);capture('zone-'+d.stage+'-boss');}
  if(d.boss&&d.boss.combatPhase===2&&!phaseSeen.has(d.stage)){phaseSeen.add(d.stage);}
  if(d.stage===3&&d.boss&&d.player.y<=145&&d.camY<=6&&!images['silkfall-top-camera'])capture('silkfall-top-camera');
 }};
 const r=pilot(wrapped);
 if(r.state.mode!=='won'||r.stages.length!==8||r.bosses.length!==8)throw Error('campaign not completed: '+JSON.stringify(r.state));
 if(stageSeen.size!==8||!images['silkfall-top-camera'])throw Error('native screenshots missing '+JSON.stringify({stages:[...stageSeen],bosses:[...bossSeen],names:Object.keys(images)}));
 g.draw();images['campaign-victory']=canvas.toDataURL();
 return {images,result:r.state,stages:r.stages,bosses:r.bosses,phase2:[...phaseSeen],bossCaptures:[...bossSeen],weaponTypes:r.loot,calls,stats};
}
