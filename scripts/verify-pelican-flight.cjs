const fs=require('node:fs'),path=require('node:path'),{app,BrowserWindow}=require('electron');
const out=path.join(process.cwd(),'test-output','pelican-flight');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1100,height:800,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});try{
 await w.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');
 const data=await w.webContents.executeJavaScript('('+verify.toString()+')()');
 for(const [k,img] of Object.entries(data.images))fs.writeFileSync(path.join(out,k+'.png'),Buffer.from(img.split(',')[1],'base64'));delete data.images;
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);fs.writeFileSync(path.join(out,'error.txt'),String(e)+'\n'+errors.join('\n'));app.exit(1)}});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const [{Game},{Renderer},{enterWildLands},{nativeWildProps},{wildCoastalAnimals,tickWildCoastalCritters},{pelicanRockPerch}]=await Promise.all([import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/wild-native-biomes.mjs'),import('./src/wild-coastal-critters.mjs'),import('./src/pelican-flight.mjs')]);
 const api=wildboundPolishTest,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Pelican tester'),canvas=document.getElementById('game-canvas'),r=new Renderer(canvas,api.assets);
 g.phase='play';g.openingBoard=false;api.game=g;api.renderer=r;api.show('play');g.persist=g.onSound=()=>{};g.spriteLibrary=api.assets.library;if(api.paused)api.resume();
 if(!enterWildLands(g,{persistent:true}).ok)throw Error('native expedition not started');const t=g.trainTest;t.preparing=false;t.streamDisabled=true;t.terrainStream?.worker.terminate();delete t.terrainStream;
 let match=null;
 for(const [x,y] of [[660,4400],[18600,4050],[700,4200],[700,3800],[700,4800],[700,5100],[18300,3700],[18600,3100]]){
  Object.assign(p,{x,y,hp:9000,maxHp:9000,ui:null});
  nativeWildProps(t,{left:x-780,top:y-780,right:x+780,bottom:y+780});
  t.time+=1;tickWildCoastalCritters(g,.1);
  const rocks=t.visibleForest.filter(o=>pelicanRockPerch(o)),birds=wildCoastalAnimals(g).filter(a=>a.kind==='pelican');
  for(const a of birds){const rock=rocks.find(o=>Math.hypot(o.x-a.homeX,(o.rootY??o.y)-a.homeY)<355);if(rock){match={a,rock};break;}}
  if(match)break;
 }
 if(!match)throw Error('no actual native coastal rock near population');const {a,rock}=match;
 const images={},events=[],seen=new Set();
 function capture(k){r.cameraOverride={x:a.x,y:a.y-a.flightHeight*.5,zoom:1.8};r.trainScene=null;r.draw(g,.016,{sealCapture:true});images[k]=canvas.toDataURL();}
 for(let i=0;i<1400;i++){
  const s=a.pelicanFlight;t.time+=1/15;g.time+=1/15;tickWildCoastalCritters(g,1/15);
  // Keep actual nearby native props awake as the renderer and simulation would.
  if(i%60===0)nativeWildProps(t,{left:a.x-780,top:a.y-780,right:a.x+780,bottom:a.y+780});
  const mode=a.pelicanFlight.mode;
  if(!seen.has(mode)){seen.add(mode);events.push({mode,x:a.x,y:a.y,height:a.flightHeight,rock:a.pelicanFlight.rock});if(mode==='flight'||mode==='perched')capture(mode);}
  if(mode==='takeoff'&&!images.takeoff&&a.pelicanFlight.elapsed>.7)capture('takeoff');
  if(images.takeoff&&images.perched&&images.flight)break;
 }
 if(!images.perched||!images.takeoff)throw Error('native bird did not complete perch cycle '+JSON.stringify(events));
 return {images,events,actualRock:{id:rock.id,x:rock.x,y:rock.rootY,size:rock.size}};
}
