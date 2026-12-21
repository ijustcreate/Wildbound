const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output/whale-study');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.disableHardwareAcceleration();app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:900,webPreferences:{offscreen:true}});w.webContents.setAudioMuted(true);
 try{
 await w.loadFile(path.join(root,'index.html'));await w.webContents.executeJavaScript('window.wildboundBoot.ready');
 const result=await w.webContents.executeJavaScript(`(async()=>{
 window.requestAnimationFrame=()=>0;
 const {drawWhaleStudy,whaleStudy,defaultWhaleStudy,replaceWhaleStudy}=await import('./src/whale-study-rig.mjs');
 const {drawWhaleStudyWater}=await import('./src/whale-study-water.mjs');
 const {captureLayers,releaseLayers,capturedLayers,renderLayers}=await import('./src/render-order.mjs');
 const {validateMotion,poseAt,directionVector}=await import('./src/player-motion.mjs');
 const {RIG_SUBJECTS}=await import('./src/rig-subjects.mjs');
 const {RigStudio}=await import('./src/player-studio.mjs');
 const {Animator}=await import('./src/animation.mjs');
 RIG_SUBJECTS.whale_study={name:'Whale study / NOT APPROVED',data:whaleStudy,defaults:defaultWhaleStudy,replace:replaceWhaleStudy,draw:drawWhaleStudy,sprite:'whale_study',previewBounds:{width:320,height:320,originX:160,originY:160},selected:'jawTip',palette:Object.keys(whaleStudy.palette),shapeKeys:['scale'],tracks:Object.keys(whaleStudy.joints),clip:'swim',scale:2};
 if(!validateMotion(whaleStudy,defaultWhaleStudy()))throw Error('Invalid rig contract');
 const studio=new RigStudio(()=>{throw Error('Review may not save shared rigs')});studio.setSubject('whale_study');
 const host=document.createElement('div');document.body.append(host);studio.mount(host);studio.scale=2;studio.panY=-70;studio.direction=1;studio.clip='breach';studio.frame=15;studio.bones=true;
 studio.animate(0);
 const studioCanvas=host.querySelector('canvas');
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=850;const c=canvas.getContext('2d'),shots=[];if(studioCanvas)shots.push({name:'studio',png:studioCanvas.toDataURL().split(',')[1]});
 const actor=(d,clip='swim',frame=4)=>({...directionVector(d),faceX:directionVector(d)[0],faceY:directionVector(d)[1],animationAction:clip,playerFrame:frame});
 const draw=(d,x,y,scale=1,clip='swim',frame=4)=>{c.save();c.translate(x,y);c.scale(scale,scale);drawWhaleStudy(c,actor(d,clip,frame),0);c.restore();};
 const text=(s,x,y,size=14)=>{c.fillStyle='#d5dfce';c.font=size+'px monospace';c.fillText(s,x,y);};
 c.fillStyle='#263e4b';c.fillRect(0,0,1200,850);text('WHALE / ARTICULATED NATIVE STUDY — NOT APPROVED',24,30,20);
 text('Native 1x · body / jaw / flippers / tail · S, SW, W, NW, N, NE, E, SE',24,57);
 for(let d=0;d<8;d++){const x=145+d%4*300,y=170+Math.floor(d/4)*180;draw(d,x,y);text(['S','SW','W','NW','N','NE','E','SE'][d],x-8,y+55);}
 text('2x nearest-neighbor inspection · same native shapes',24,435);
 draw(1,200,590,2);draw(2,580,590,2);draw(4,1000,590,2);
 text('BREACH · same rig pitches upward, then closes its jaw',24,665);
 for(let i=0;i<5;i++){draw(0,115+i*240,784,1,'breach',[0,8,15,23,35][i]);text('frame '+[0,8,15,23,35][i],70+i*240,830);}
 shots.push({name:'turnaround',png:canvas.toDataURL().split(',')[1]});
 const views={};captureLayers(whaleStudy);
 for(let d=0;d<8;d++){c.clearRect(0,0,1200,850);drawWhaleStudy(c,actor(d),0);views[d]=capturedLayers(whaleStudy,d);if(views[d].length<4)throw Error('Missing native parts '+d);}
 releaseLayers(whaleStudy);
 const {Game}=await import('./src/core.mjs'),{Assets}=await import('./src/assets.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs');
 const g=new Game(()=>.5,{deferWorld:true});g.addPlayer('keyboard');enterWildLands(g,{persistent:true});g.trainTest.preparing=false;const player=g.players[0];Object.assign(player,{x:3400,y:-1600,swimming:true,whaleCooldown:1e9});
 const assets=new Assets();await assets.load();const world=document.createElement('canvas');world.width=960;world.height=600;world.style.cssText='width:960px;height:600px';document.body.append(world);
 const renderer=new Renderer(world,assets);renderer.setDynamicShadows(false);renderer.cameraOverride={x:3400,y:-1600,zoom:1};renderer.camera={x:3400,y:-1600,zoom:1};
 for(let i=0;i<35;i++){renderer.draw(g,.05);await new Promise(r=>setTimeout(r,30));}
 c.fillStyle='#263e4b';c.fillRect(0,0,1200,850);c.drawImage(world,0,0,960,600);c.save();c.translate(480,280);c.scale(2,2);drawWhaleStudyWater(c,actor(1,'breach',15),15/12);c.restore();
 shots.push({name:'game-context',png:canvas.toDataURL().split(',')[1]});
 const {drawTrainTestMap}=await import('./src/train-world-art.mjs');
 const {whaleDeepWater,randomWhaleShore,WHALE_WATERS}=await import('./src/whale-waters.mjs');
 c.fillStyle='#152731';c.fillRect(0,0,1200,850);renderer.ctx=c;renderer.webPopupMap=true;renderer.minimapTravelTargets=[];drawTrainTestMap(renderer,g,1200,850);
 const map=renderer.minimapTravelTargets.at(-1),area=map.world;
 const screen=({x,y})=>({x:map.x+(x-area.left)/area.width*map.w,y:map.y+(y-area.top)/area.height*map.h});
 const washes=[];
 for(let y=map.y;y<map.y+map.h;y+=4)for(let x=map.x;x<map.x+map.w;x+=4){
  const wx=area.left+(x-map.x)/map.w*area.width,wy=area.top+(y-map.y)/map.h*area.height;
  if(whaleDeepWater(g.trainTest.design,wx,wy)){c.fillStyle='#f5d44855';c.fillRect(x,y,4,4);}
 }
 for(let i=0;i<3;i++){
  let roll=0;g.random=()=>roll++===0?(i+.1)/3:.5;const shore=randomWhaleShore(g,player);if(!shore)throw Error('Missing region shore');washes.push(shore);
  const q=screen(shore);c.fillStyle='#fff1b3';c.fillRect(q.x-3,q.y-3,6,6);text(String(i+1),q.x+7,q.y+4,16);
 }
 text('MARKED DEEP WATERS / yellow',24,28,18);text('1-3: sampled safe shore landings',24,52);
 shots.push({name:'waters',png:canvas.toDataURL().split(',')[1]});
 // Frame-by-frame native loop inspection uses the same articulated renderer.
 const loop=document.createElement('canvas');loop.width=480;loop.height=440;const pen=loop.getContext('2d'),frames=[];
 for(let frame=0;frame<116;frame++){
  pen.fillStyle='#263e4b';pen.fillRect(0,0,480,440);pen.save();pen.translate(240,240);pen.scale(2,2);
  const clip=frame<36?'swim':frame<72?'breach':frame<96?'idle':'bite',f=frame<36?frame%24:frame<72?frame-36:frame<96?frame-72:frame-96,d=frame<36?Math.floor(frame/4.5):1;
  if(clip==='breach'||clip==='swim')drawWhaleStudyWater(pen,actor(d,clip,f),frame/12);else drawWhaleStudy(pen,actor(d,clip,f));pen.restore();pen.fillStyle='#d7dfcc';pen.font='12px monospace';pen.fillText('NATIVE WHALE STUDY / '+clip.toUpperCase(),14,23);pen.fillStyle='#9bb5b8';pen.fillText('Editable rig - awaiting style approval',14,420);frames.push(loop.toDataURL().split(',')[1]);
 }
 const override=structuredClone(whaleStudy);override.boneSprites={Body:{0:{width:1,height:1,x:0,y:0,palette:['transparent','#ff00ff'],pixels:[1]}}};
 pen.clearRect(0,0,480,440);pen.save();pen.translate(160,160);drawWhaleStudy(pen,actor(0),0,override);pen.restore();
 const rgba=pen.getImageData(0,0,320,320).data;let customPixels=0;for(let i=0;i<rgba.length;i+=4)if(rgba[i]===255&&rgba[i+1]===0&&rgba[i+2]===255)customPixels++;
 if(customPixels!==1)throw Error('Custom native part override lost');
 // The editor obtains real native per-part captures; no atlas or rig overrides are written.
 return {shots,views,frames,washes,rig:whaleStudy,checks:['native rig validates','Studio selects study and breach clip','eight-view editable part capture','custom painted part override preserved','all four clips sampled','real game ocean context'],layers:views[0].map(p=>p.id)};
 })()`);
 for(const shot of result.shots)fs.writeFileSync(path.join(out,shot.name+'.png'),Buffer.from(shot.png,'base64'));
 for(const [i,png]of result.frames.entries())fs.writeFileSync(path.join(out,'frame-'+String(i).padStart(3,'0')+'.png'),Buffer.from(png,'base64'));delete result.frames;
 delete result.shots;fs.writeFileSync(path.join(out,'editable-parts.json'),JSON.stringify(result.views));delete result.views;
 fs.writeFileSync(path.join(out,'study-rig.json'),JSON.stringify(result.rig,null,2));delete result.rig;
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));w.destroy();app.exit(0);
 }catch(e){console.error(e.stack);w.destroy();app.exit(1);}
});
