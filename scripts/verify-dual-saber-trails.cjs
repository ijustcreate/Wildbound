const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const result=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,...process.argv.slice(2),'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:150000});
 process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');process.exit(result.status??1);
}
const {app,BrowserWindow}=require('electron'),baseline=process.argv.includes('--baseline'),out=path.join(root,'test-output/dual-saber-trails',baseline?'before':'after');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.commandLine.appendSwitch('mute-audio');app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:800,webPreferences:{backgroundThrottling:false}}),errors=[];
 w.webContents.setAudioMuted(true);w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 try{
  await w.loadFile(path.join(root,'index.html'));await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript(`(async()=>{
   window.requestAnimationFrame=()=>0;
   const {Game}=await import('./src/core.mjs'),{Assets}=await import('./src/assets.mjs'),{Renderer}=await import('./src/render.mjs'),{generateWorld}=await import('./src/world.mjs');
   const assets=new Assets();await assets.load();
   const canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;left:0;top:0;width:1200px;height:720px';document.body.append(canvas);
   const r=new Renderer(canvas,assets);r.setDynamicShadows(false);
   const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.start();
   Object.assign(g,generateWorld(42,'forest'),{seed:42,environment:'forest',generatedEnvironment:'forest',phase:'play',openingBoard:false,bloom:3,event:null,weather:null,enemies:[]});
   g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;
   g.scenery=[];g.portals=[];g.effects=[];g.enemies=[];
   Object.assign(p,{x:480,y:500,faceX:1,faceY:0,equipment:{hand1:'energy_blade_blue'},energyBladeActive:true});
   g.sky={elapsed:340};g.time=15;
   const shots={},checks=[];const shot=name=>{
    r.cameraOverride={x:p.x,y:p.y,zoom:1};Object.assign(r.camera,r.cameraOverride);
    r.draw(g,.016);shots[name]=canvas.toDataURL();
   };
   const {ITEMS}=await import('./src/items.mjs');
   const loadouts={dual:{hand1:'energy_blade_blue',hand2:'sister_saber_red'},same:{hand1:'energy_blade_blue',hand2:'energy_blade_blue'},right:{hand1:'energy_blade_blue'},left:{hand2:'sister_saber_red'}};
   for(const [name,equipment] of Object.entries(loadouts))for(let dir=0;dir<8;dir++){
    const angle=dir*Math.PI/4,x=Math.cos(angle),y=Math.sin(angle);
    Object.assign(p,{x:480,y:500,faceX:x,faceY:y,equipment,attack:0,attackCooldown:0,energyBladeActive:true,energyBladeIdle:0});
    delete p.energyBladeTip;delete p.energyBladeTips;g.effects=[];
    for(let i=0;i<12;i++)g.update(.05,{keyboard:{x,y}});
    const tails=g.effects.filter(f=>f.type==='energyMotionTail'),colors=[...new Set(tails.map(f=>f.color))];
    const counts=Object.fromEntries(Object.keys(equipment).map(slot=>[slot,tails.filter(f=>f.slot===slot).length]));
    checks.push({name,dir,colors,counts,total:tails.length});
    if(!tails.length)throw Error(name+' missing movement trails');
    if(!${baseline})for(const slot of Object.keys(equipment)){
     if(!counts[slot]||!colors.includes(ITEMS[equipment[slot]].bladeColor))throw Error(name+' missing '+slot+' at direction '+dir);
    }
    shot(name+'-'+dir);
   }
   p.equipment=loadouts.dual;g.attack(p);
   for(let i=0;i<8;i++){g.update(.04);shot('swing-'+i);}
   return {shots,checks};
  })()`);
  for(const [name,data] of Object.entries(result.shots))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({checks:result.checks,errors},null,2));
  console.log(JSON.stringify({shots:Object.keys(result.shots).length,checks:result.checks,errors}));w.destroy();app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack);w.destroy();app.exit(1);}
});
