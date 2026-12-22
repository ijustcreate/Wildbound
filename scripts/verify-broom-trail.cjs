const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:240000,windowsHide:true});
 process.stdout.write(child.stdout||'');process.stderr.write(child.stderr||'');if(child.error)console.error(child.error);process.exit(child.status??1);
}
const {app,BrowserWindow}=require('electron');
const out=path.join(root,'test-output','broom-trail');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-broom-trail-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1200,height:800,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 try{
  await win.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  const result=await win.webContents.executeJavaScript('('+survey+')()');
  for(const [name,data]of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  delete result.images;result.errors=errors;result.muted=win.webContents.isAudioMuted();
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));app.exit(errors.length?1:0);
 }catch(e){console.error(e);app.exit(1);}
});
async function survey(){
 await wildboundBoot.ready;
 const tools=wildboundPolishTest,raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(raf);window.Worker=undefined;
 const [{Game},{Renderer},{useBroom,dismountBroom},{broomTrailParticles,broomTrailAnchor},{enterWildLands}]=await Promise.all([
  import('./src/core.mjs'),import('./src/render.mjs'),import('./src/broom-mount.mjs'),import('./src/broom-trail.mjs'),import('./src/wild-lands.mjs')]);
 const checks=[],images={},check=(v,m)=>{if(!v)throw Error(m);checks.push(m);};
 const g=new Game(()=>.5),p=g.addPlayer('keyboard','Stargazer');g.start();g.openingBoard=false;g.house=null;g.enemies=[];g.scenery=[];g.terrain.fill('grass');g.persist=g.onSound=()=>{};
 tools.game=g;tools.show('play');g.spriteLibrary=tools.assets.library;
 const canvas=document.getElementById('game-canvas'),renderer=new Renderer(canvas,tools.assets);
 const sheet=document.createElement('canvas');sheet.width=1200;sheet.height=720;const pen=sheet.getContext('2d');pen.imageSmoothingEnabled=false;
 const types=['flying_broom','nimbus_2000','firebolt'];
 const capture=name=>{renderer.cameraOverride={x:p.x-p.faceX*60,y:p.y-38-p.faceY*60,zoom:1};Object.assign(renderer.camera,renderer.cameraOverride);renderer.draw(g,1/60);images[name]=canvas.toDataURL();};
 for(const [row,type]of types.entries()){
  Object.assign(p,{x:700,y:700,faceX:1,faceY:0,ui:{},inventory:[{type,qty:1}],jumpHeight:0});useBroom(g,p,0);
  for(let i=0;i<65;i++)g.update(1/60,{keyboard:{x:1}});
  check(broomTrailParticles(g).length>12,type+' emits during real movement');capture(type);
  pen.drawImage(canvas,canvas.width/2-300,canvas.height/2-120,600,240,0,row*240,600,240);
  pen.fillStyle='#fff';pen.font='16px sans-serif';pen.fillText(type,12,row*240+22);
  const anchor=broomTrailAnchor(p,g.time);check(anchor.x<p.x&&anchor.y<p.y-20,type+' bristles anchor at flight height');
  for(let i=0;i<20;i++)g.update(1/60,{keyboard:{x:1,y:1,dodge:i===0}});
  check(broomTrailParticles(g).length<=96,type+' boost stays bounded');capture(type+'-turn-boost');
  pen.drawImage(canvas,canvas.width/2-300,canvas.height/2-120,600,240,600,row*240,600,240);
  for(let i=0;i<150;i++)g.update(1/60,{keyboard:{x:0,y:0}});check(broomTrailParticles(g).length===0,type+' fades after boost coasting ends');
  dismountBroom(g,p);check(p.inventory[0].type===type,type+' dismount returns item');
 }
 images['comparison']=sheet.toDataURL();
 // All eight directions through the actual scene renderer, including a second camera draw.
 p.inventory=[{type:'flying_broom',qty:1}];p.ui={};useBroom(g,p,0);
 const directions=document.createElement('canvas');directions.width=1600;directions.height=800;const dc=directions.getContext('2d');dc.imageSmoothingEnabled=false;
 for(let d=0;d<8;d++){
  const x=-Math.sin(d*Math.PI/4),y=Math.cos(d*Math.PI/4);p.x=p.y=700;
  for(let i=0;i<55;i++)g.update(1/60,{keyboard:{x,y}});
  capture('direction-'+d);const particles=broomTrailParticles(g),age=particles[0].age;renderer.draw(g,1/60);
  check(particles[0].age===age,'Facing '+d+' render does not advance particles');
  dc.drawImage(canvas,canvas.width/2-200,canvas.height/2-200,400,400,(d%4)*400,Math.floor(d/4)*400,400,400);
 }
 images['eight-directions']=directions.toDataURL();dismountBroom(g,p);
 check(enterWildLands(g,{persistent:true,homeStart:true}).ok,'Wild Lands entered');
 Object.assign(p,{x:3900,y:6300,trainGround:0,trainVisualLift:0,groundHeight:0,jumpHeight:0,ui:{},inventory:[{type:'nimbus_2000',qty:1}],invuln:999});useBroom(g,p,0);
 for(let i=0;i<70;i++)g.update(1/60,{keyboard:{x:1}});
 check(broomTrailParticles(g).length>10,'Wild Lands flight emits through train simulation');capture('wild-lands');
 dismountBroom(g,p);for(let i=0;i<70;i++)g.update(1/60,{});
 check(broomTrailParticles(g).length===0,'Wild Lands dismount fades completely');
 return {checks,images};
}
