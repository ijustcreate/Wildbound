const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root,baseline=process.argv.includes('--baseline');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio',...process.argv.slice(2)],{env,cwd:root,encoding:'utf8',timeout:180000});
 console.log(r.stdout||'',r.stderr||'',r.error||'',r.status,r.signal);process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-ice-organic-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:900,height:650,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);console.log(e.message)});
 const timer=setTimeout(()=>{console.error('native timeout');app.exit(1)},155000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')('+JSON.stringify(baseline)+')');
  const output=path.join(root,'test-output','overlook-snow-'+(baseline?'alpha202-before':'candidate'));fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,metrics:result.metrics,output,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(baseline){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const ice=await import('./src/wild-native-biomes.mjs'),{waterAt}=await import('./src/environment.mjs');
 const art=await import('./src/wild-ice-lake-art.mjs'),{wildIceRenderPatches,wildIceMeltAt}=await import('./src/wild-ice-heat.mjs');
 const {prepareWaterSurface}=await import('./src/water-surface.mjs'),assets=wildboundPolishTest.assets;
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Overlook snow QA');
 g.start();g.openingBoard=false;g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;enterWildLands(g,{persistent:true});
 const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const canvas=document.createElement('canvas');canvas.width=900;canvas.height=650;canvas.style.cssText='position:fixed;inset:0;width:900px;height:650px';document.body.append(canvas);const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 const checks=[],images=[],metrics={},ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 const place=(x,y)=>Object.assign(p,{x,y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null});
 const tick=(n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};
 const capture=(name,x,y,zoom)=>{console.log('capture '+name);const old={x:p.x,y:p.y,swimming:p.swimming,underWildIce:p.underWildIce,diveDepth:p.diveDepth};Object.assign(p,{x,y,swimming:waterAt(g,x,y)==='water',underWildIce:false,diveDepth:0});r.cameraOverride={x,y,zoom};Object.assign(r.camera,r.cameraOverride);for(let i=0;i<12;i++){r.trainScene=null;r.draw(g,.016);}images.push({name,data:canvas.toDataURL('image/png')});Object.assign(p,old);};
 const {WILDS_OVERLOOK:maze,overlookSnowCoverage}=await import('./src/overlook-maze-layout.mjs');
 const {wildLandsGround,wildLandsSurface}=await import('./src/wild-lands-world.mjs');
 const {overlookBlocked}=await import('./src/overlook-maze.mjs');
 const {wildIceRailAt}=await import('./src/wild-ice-rail-cover.mjs');
 const {drawWildLandsFloor}=await import('./src/wild-lands-art.mjs');
 const {actorRadius,collisionOffset}=await import('./src/navigation.mjs');
 const ground=[];for(let y=4552;y<=4600;y+=16)for(let x=maze.x+40;x<maze.x+maze.w-40;x+=64)ground.push({x,y,biome:wildLandsGround(t.design,x,y),tile:ice.nativeWildTile(t,x,y),surface:waterAt(g,x,y)});
 metrics.grassCells=ground.filter(p=>p.biome==='house').length;metrics.snowCells=ground.filter(p=>p.tile==='snow').length;metrics.samples=ground.length;
 place(maze.entrance.x,maze.entrance.y);tick(2);
 capture('01-overlook-station-frontage',maze.x+maze.w/2,maze.y-116,.76);
 capture('02-overlook-west-frontage',maze.x+160,maze.y-27,1.2);
 capture('03-overlook-east-frontage',maze.x+maze.w-160,maze.y-27,1.2);
 const floor=document.createElement('canvas');floor.width=maze.w+80;floor.height=210;const pen=floor.getContext('2d',{willReadFrequently:true});const left=maze.x-40,top=maze.y-160;pen.translate(-left,-top);t.viewZoom=1;drawWildLandsFloor(pen,t,{left,top,right:left+floor.width,bottom:top+floor.height},false);
 const pixels=pen.getImageData(0,0,floor.width,floor.height).data;let green=0,blue=0;for(let y=maze.y-62-top;y<maze.y-8-top;y++)for(let x=80;x<floor.width-80;x++){const i=(y*floor.width+x)*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2];if(g>r+12&&g>b+16)green++;if(b>r&&g>r&&g>140)blue++;}metrics.greenPixels=green;metrics.snowPixels=blue;images.push({name:'04-native-floor-mask',data:floor.toDataURL('image/png')});
 const hedge=maze.parts.find(q=>!q.entranceGap&&q.y<maze.y+24&&q.x<maze.opening.left-60),radius=actorRadius(p);
 ok('actual hedge collision remains solid',overlookBlocked(g,hedge.x+hedge.w/2,hedge.y+hedge.h/2,radius,0,false));
 ok('north opening still traversable',!overlookBlocked(g,maze.entrance.x,maze.opening.y,radius,0,false));
 const rail=[];for(let y=4200;y<4550;y+=10)if(wildIceRailAt(t,8200,y))rail.push(y);metrics.railSamples=rail;ok('existing station rail still classified protected',rail.length>0);
 if(!baseline){
  ok('all frontage samples classify native snow',metrics.snowCells===ground.length&&metrics.grassCells===0);
  ok('all apron samples remain walkable and not ice or water',ground.every(q=>!['water','shallow'].includes(q.surface)&&!ice.nativeWildIceDepthAt(t,q.x,q.y)&&!ice.nativeIceAt(t,q.x,q.y)));
  ok('native floor contains no green strip',green===0&&blue>25000);
  ok('snow coverage includes approach without changing south maze ground',overlookSnowCoverage(maze,maze.entrance.x,maze.y-65)===1&&wildLandsGround(t.design,maze.x+300,maze.y+700)==='house');
 }
 place(maze.entrance.x,maze.y-28);tick(2);const start=p.y;
 for(let k=0;k<20;k++){tick(1,{y:1});if(p.y>maze.opening.y+20)break;}
 metrics.walkDistance=p.y-start;ok('actual movement through north entry',p.y>maze.opening.y+15&&!p.swimming);
 return {checks,metrics,images};
}