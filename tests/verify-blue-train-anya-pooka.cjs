const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=process.cwd(),out=path.join(root,'test-output','blue-train-anya-pooka');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.disableHardwareAcceleration();const label=process.argv.includes('--before')?'before':'after';
const timeout=setTimeout(()=>app.exit(2),100000);
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1200,height:760,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
 await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');
 const result=await w.webContents.executeJavaScript(`(async()=>{
 window.requestAnimationFrame=()=>0;const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{Animator}=await import('./src/animation.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{trainCarsForService,withRailService}=await import('./src/railway-dual-service.mjs'),{trainWorld}=await import('./src/train-track.mjs');
 const {trainStudents}=await import('./src/train-students.mjs'),{drawNorthernTrainPuppy}=await import('./src/train-northern-passengers.mjs'),{directionVector}=await import('./src/player-motion.mjs');
 const api=wildboundPolishTest,game=new Game(()=>.42,{deferWorld:true}),hero=game.addPlayer('keyboard','Blue train QA');game.persist=()=>{};game.openingBoard=false;game.onSound=()=>{};
 if(!enterWildLands(game,{persistent:true}).ok)throw Error('Wild Lands missing');const t=game.trainTest;t.terrainStream?.worker.terminate();delete t.terrainStream;t.streamDisabled=true;t.preparing=false;
 api.game=game;api.show('play');game.spriteLibrary=api.assets.library;
 const renderer=new Renderer(document.querySelector('#game-canvas'),api.assets);api.renderer=renderer;renderer.dynamicShadows=false;
 const students=trainStudents(game,trainCarsForService(t,'A')),anya=students.find(n=>n.id==='anya'),pooka=students.find(n=>n.id==='pip');
 if(!anya||!pooka)throw Error('actual blue passengers not found');
 const car=anya.car,local={x:0,y:8};Object.assign(hero,trainWorld(car,local.x,local.y),{trainRide:{car:car.index,service:'A',...local},ui:null,consumeInput:false});
 withRailService(t,'A',()=>{t.roof[car.id]=0;});renderer.cameraOverride={x:hero.x,y:hero.y-25,zoom:2.6};renderer.trainScene=null;renderer.draw(game,.016);api.heroUI.draw(game,renderer);document.getElementById('loading').classList.add('done');
 const cell=90,sheet=document.createElement('canvas');sheet.width=720;sheet.height=270;const c=sheet.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#395245';c.fillRect(0,0,sheet.width,sheet.height);const animator=new Animator(api.assets);
 for(let d=0;d<8;d++){const [faceX,faceY]=directionVector(d);const x=d*cell+45;
   animator.draw(c,{...anya.actor,x,y:75,faceX,faceY,playerFrame:3},1.3,64);
   drawNorthernTrainPuppy(c,{...pooka.actor,x,y:150,faceX,faceY,behavior:'stop',moving:false},1.1,52);
   drawNorthernTrainPuppy(c,{...pooka.actor,x,y:230,faceX,faceY,behavior:'rolling',moving:true},1.3,52);
 }
 return {sheet:sheet.toDataURL(),names:[anya.name,pooka.name],blue:car.service,angle:car.a,directions:8};
 })()`);
 fs.writeFileSync(path.join(out,label+'-directions.png'),Buffer.from(result.sheet.split(',')[1],'base64'));delete result.sheet;await new Promise(r=>setTimeout(r,160));fs.writeFileSync(path.join(out,label+'-train.png'),(await w.webContents.capturePage()).toPNG());
 if(errors.length)throw Error(errors.join('\n'));fs.writeFileSync(path.join(out,label+'-report.json'),JSON.stringify({...result,errors},null,2));console.log(result);clearTimeout(timeout);app.exit(0);
 }catch(e){console.error(e,errors);clearTimeout(timeout);app.exit(1)}
});
