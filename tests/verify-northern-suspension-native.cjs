const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),os=require('os');
const out=path.resolve('test-output/northern-suspension-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-bridge-')));app.disableHardwareAcceleration();app.commandLine.appendSwitch('mute-audio');
const label=process.argv.includes('--before')?'before':'after';
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1100,height:720,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);let errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
try{await w.loadFile(path.resolve('index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');const data=await w.webContents.executeJavaScript('('+verify.toString()+')()');
for(const [n,img] of Object.entries(data.images))fs.writeFileSync(path.join(out,label+'-'+n+'.png'),Buffer.from(img.split(',')[1],'base64'));delete data.images;data.errors=errors;fs.writeFileSync(path.join(out,label+'-report.json'),JSON.stringify(data,null,2));console.log(JSON.stringify(data));app.exit(errors.length?1:0);}catch(e){console.error(e,errors);fs.writeFileSync(path.join(out,label+'-error.txt'),String(e)+' '+errors.join('\n'));app.exit(1)}});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs'),{nearestTrainTrack,sampleTrainRoute}=await import('./src/train-track.mjs'),{bridgeSupportAt}=await import('./src/railway-bridge-support.mjs'),{NORTH_RAIL_ROUTE,NORTHERN_RAIL_SUSPENSION}=await import('./src/northern-rail-layout.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Crossing Survey');g.phase='play';g.onSound=g.persist=()=>{};if(!enterWildLands(g,{persistent:true}).ok)throw Error('wild entry');g.openingBoard=false;g.trainTest.preparing=false;stopRailwayStream(g.trainTest);const t=g.trainTest,route=[t.route,...t.otherRoutes].find(r=>r.id===NORTH_RAIL_ROUTE);t.time=1;
 const {trainCarsForService,withRailService}=await import('./src/railway-dual-service.mjs');t.notice='';
 const anchors=NORTHERN_RAIL_SUSPENSION.anchors.map(([x,y])=>nearestTrainTrack(route,x,y)).sort((a,b)=>a.s-b.s);
 const screen=document.createElement('canvas');screen.style.cssText='position:fixed;inset:0;width:1100px;height:720px';document.body.append(screen);const r=new Renderer(screen,wildboundPolishTest.assets);const images={},support=[];
 for(const [name,s,zoom] of [['west',anchors[1].s,.96],['middle',anchors[4].s,1.2],['span',(anchors[3].s+anchors[4].s)/2,1.22],['east',anchors[7].s,.92],['overview',anchors[4].s,.62]]){
  const q=sampleTrainRoute(route,s);Object.assign(p,{x:q.x,y:q.y,groundHeight:q.z,trainGround:q.z,trainDeck:true,room:null,ui:null,hp:1000,maxHp:1000,swimming:false,underBridge:false});r.cameraOverride={x:q.x,y:q.y-q.z-45,zoom};r.draw(g,.016,{sealCapture:true});images[name]=screen.toDataURL();support.push({name,x:q.x,y:q.y,z:q.z,support:!!bridgeSupportAt(t,q.x,q.y)});
 }
 withRailService(t,'B',()=>{t.distance=(anchors[3].s+anchors[4].s)/2;t.speed=24;});const car=trainCarsForService(t,'B')[0];Object.assign(p,{x:car.x,y:car.y,groundHeight:car.z,trainRide:{service:'B',car:0,x:0,y:0},swimming:false,underBridge:false});r.cameraOverride={x:car.x,y:car.y-car.z-55,zoom:.8};r.draw(g,.016,{sealCapture:true});images.riding=screen.toDataURL();
 return {images,support,towerCount:anchors.length,riding:{service:p.trainRide.service,car:p.trainRide.car,x:car.x,y:car.y,z:car.z}};
}
