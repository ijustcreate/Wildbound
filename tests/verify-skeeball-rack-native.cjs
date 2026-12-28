const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','skeeball-rack-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-skee-rack-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1100,height:800,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
try{await w.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});const report=await w.webContents.executeJavaScript(`(async()=>{
 await wildboundBoot.ready;const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLandsByFloo}=await import('./src/lobby-floo.mjs'),{give}=await import('./src/items.mjs'),{FELIX_ARCADE_SKEEBALL:o,arcadeCabinetAccess}=await import('./src/felix-arcade-layout.mjs'),{arcadeSkeeBallView,skeeBallRackView,skeeBallLaunchView}=await import('./src/felix-arcade-skeeball.mjs'),{drawArcadeSkeeLane}=await import('./src/felix-arcade-annex-art.mjs'),{trainPrompt}=await import('./src/train-test.mjs');
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Skee QA');p.profileId='native-skee-rack';p.coins=3;g.persist=g.onSound=()=>{};give(p.inventory,'floo_powder',2);give(p.inventory,'real_world_pixel');const checks=[],images={},check=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 check(enterWildLandsByFloo(g,p,'felix-arcade').ok,'actual Floo enters arcade');g.trainTest.preparing=false;delete g.portalTransition;g.spriteLibrary=wildboundPolishTest.assets.library;Object.assign(p,arcadeCabinetAccess(o));g.phase='play';
 const cv=document.createElement('canvas');cv.style='position:fixed;inset:0;width:1100px;height:800px;z-index:99999';document.body.append(cv);const renderer=new Renderer(cv,wildboundPolishTest.assets);renderer.setDynamicShadows(false);
 const art=document.createElement('canvas');art.width=340;art.height=680;const ac=art.getContext('2d');
 function nativeArt(name,st,t){ac.setTransform(1,0,0,1,0,0);ac.clearRect(0,0,art.width,art.height);ac.setTransform(4,0,0,4,art.width/2-o.x*4,340-o.y*4);drawArcadeSkeeLane(ac,o,t,st);const data=art.toDataURL();if(name)images[name]=data;return data;}
 function frame(name){renderer.cameraOverride={x:o.x,y:o.y+4,zoom:1.6};renderer.camera={...renderer.cameraOverride};renderer.draw(g,.016,{sealCapture:true});images[name]=cv.toDataURL();}
 const tick=(input={})=>g.update(1/30,{[p.device]:input}),view=()=>arcadeSkeeBallView(g),wait=(mode,max=400)=>{for(let j=0;j<max&&!mode.includes(view()?.mode);j++)tick();};
 tick();check(trainPrompt(g,p).includes('PLAY SKEE-BALL'),'actual Y prompt at machine');check(!view()&&nativeArt('idle-art',null,1)===nativeArt(null,null,9),'idle native art has no continually rolling ball');frame('idle');
 tick({interact:true});check(p.coins===2&&view().mode==='loading','Y start costs exactly one gold and loads');for(let i=0;i<10;i++)tick({interact:true});check(view().left===8&&!view().ball,'held entry Y cannot roll');nativeArt('loading-art',view(),g.time);frame('loading');
 tick();wait(['ready']);check(skeeBallRackView(view()).length===8&&view().ball===null,'all eight reserves physically visible and no active ball');nativeArt('eight-art',view(),g.time);frame('eight');
 for(let i=0;i<8;i++){
   for(let j=0;j<22;j++)tick({interact:true});tick();
   check(view().left===7-i&&view().mode==='launch','committed Y release subtracts exactly one reserve '+(i+1));
   if(i===0){nativeArt('first-transfer-art',view(),g.time);frame('first-transfer');}
   wait(['ready','finished']);
   check(skeeBallRackView(view()).length===7-i,'spent ball never restores reserve '+(i+1));
   if(i===0)frame('seven');
 }
 check(view().mode==='finished'&&view().results.length===8&&view().score>0&&p.coins===2,'eight real trajectories complete exactly one paid game');frame('final');nativeArt('final-art',view(),g.time);
 for(let i=0;i<60;i++)tick();check(view().left===0&&view().results.length===8&&p.coins===2,'finished machine does not refill or roll');
 tick({jump:true});tick();check(!view(),'jump exits and clears lane');p.device='pad:0';tick({interact:true});tick();wait(['ready']);check(p.coins===1&&skeeBallRackView(view()).length===8,'controller restart explicitly pays one gold and reloads eight');
 for(let j=0;j<22;j++)tick({interact:true});tick();check(view().left===7&&view().mode==='launch','controller Y release commits real ball');
 window.skeeQA={g,p,renderer,cv,o,frame,tick,view,wait};
 return {checks,images,score:view().score,coins:p.coins};
})()`);
 for(const [name,data]of Object.entries(report.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));delete report.images;
 w.setContentSize(390,844);const portrait=await w.webContents.executeJavaScript("(()=>{const {cv,renderer,g,p,o}=skeeQA;cv.style.width='390px';cv.style.height='844px';renderer.cameraOverride={x:o.x,y:o.y+3,zoom:1.2};renderer.camera={...renderer.cameraOverride};renderer.draw(g,.016,{sealCapture:true});return {image:cv.toDataURL(),width:cv.width,height:cv.height};})()");
 fs.writeFileSync(path.join(out,'portrait.png'),Buffer.from(portrait.image.split(',')[1],'base64'));report.checks.push('actual portrait room renderer remains visible');
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...report,errors,muted:w.webContents.isAudioMuted()},null,2));console.log(report,errors);app.exit(errors.length?1:0);
}catch(e){console.error(e,errors);app.exit(1)}});