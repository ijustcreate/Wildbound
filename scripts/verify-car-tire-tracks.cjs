const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root,label=process.env.WILDBOUND_TEST_LABEL||'source';
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const q=spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',windowsHide:true,timeout:180000});console.log(q.stdout||'',q.stderr||'',q.error||'');process.exit(q.status??1);}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-car-tracks-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const win=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),170000);try{
 await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');const {images,...data}=await win.webContents.executeJavaScript('('+verify.toString()+')()');
 const dir=path.join(root,'test-output','car-tire-tracks',label);fs.mkdirSync(dir,{recursive:true});for(const [name,image] of Object.entries(images))fs.writeFileSync(path.join(dir,name+'.png'),Buffer.from(image.split(',')[1],'base64'));
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1);}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs');
 const {stopRailwayStream}=await import('./src/railway-stream.mjs'),{syncCourtCars}=await import('./src/maple-court-life.mjs');
 const {X,Y}=await import('./src/maple-court.mjs'),{interactHouseVehicle,vehicleDoorPoint,VEHICLE_SEATS}=await import('./src/house-vehicles.mjs');
 const {usePortableVanKey,tickHovercarPlayer,hovercarsFor}=await import('./src/museum-hovercar.mjs');
 const {give}=await import('./src/items.mjs'),{waterAt}=await import('./src/environment.mjs'),{carTireTrackSegments,CAR_TIRE_TRACK_LIFE}=await import('./src/car-tire-tracks.mjs');
 const {mountainHeight}=await import('./src/wild-mountain-layout.mjs');
 const images={},checks=[],ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 const assets=wildboundPolishTest.assets;
 const canvas=document.createElement('canvas');canvas.width=960;canvas.height=700;document.body.append(canvas);
 const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 function game(home){const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Tyre test');g.persist=g.onSound=()=>{};g.spriteLibrary=assets.library;g.start();ok(enterWildLands(g,{persistent:true,...(home?{homeStart:true,finalGame:true}:{})}).ok,'actual world entry '+home);g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.enemies=[];return {g,p};}
 function put(g,p,x,y){const t=g.trainTest,lift=mountainHeight(t.design,x,y);Object.assign(p,{x,y,trainGround:lift,trainVisualLift:lift,groundHeight:0,jumpHeight:0,jumpVelocity:0,swimming:false,underBridge:false,trainDeck:false,invuln:999,ui:null,moving:false,faceX:1,faceY:0,room:null,trainRide:null,pirateRide:null,vehicleId:null});t.previous.clear();t.preparing=false;t.noticeUntil=0;if(g.sky)g.sky.elapsed=120;}
 function run(g,n,input){for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}}
 function shot(g,name,x,y){
  r.trainScene=null;r.cameraOverride={x,y,zoom:1.3};
  const c=r.ctx,old=c.stroke,colors=new Set(['#718c9d','#765637','#284d2c','#24262c']);let count=0,alpha=0;
  c.stroke=function(...args){if(colors.has(c.strokeStyle)&&c.lineCap==='butt'&&c.lineWidth>=3&&c.lineWidth<=5){count++;alpha=Math.max(alpha,c.globalAlpha);}return old.apply(c,args);};
  try{r.draw(g,.016,{sealCapture:true});}finally{c.stroke=old;}
  images[name]=canvas.toDataURL('image/png');return {count,alpha};
 }
 const {g,p}=game(true),t=g.trainTest;t.finalGame={opened:false,neighborhood:true,last:{},cells:{}};t.time=110;syncCourtCars(g);
 const car=t.finalGame.courtCars.find(v=>v.kind==='time-machine');Object.assign(car,{x:X(104),y:Y(61),heading:-Math.PI/2,speed:0});
 const door=vehicleDoorPoint(car,VEHICLE_SEATS[0]);put(g,p,door.x,door.y);
 ok(interactHouseVehicle(g,p)&&p.vehicleId===car.id,'actual Maple sedan/DeLorean driver entry');
 run(g,90,{y:-1});let marks=carTireTrackSegments(g);
 ok(marks.length>18&&marks.length<640&&marks.every(q=>q.scene==='maple:false'),'real Maple driving creates paired road marks '+marks.length);
 ok(marks.every(q=>Math.hypot(q.x-q.x2,q.y-q.y2)<=42),'no long teleport lines');
 const mid=marks[Math.floor(marks.length/2)],mapleShot=shot(g,'01-maple-driving',(car.x+mid.x)*.5,car.y);
 ok(mapleShot.count>0&&mapleShot.alpha>.1,'real Maple renderer paints tire traces '+JSON.stringify(mapleShot));
 car.speed=0;car.moving=false;const n=marks.length;run(g,10,{});
 ok(carTireTrackSegments(g).length<=n,'parked car adds no marks');
 g.time+=3;const fading=shot(g,'02-maple-fading',(car.x+mid.x)*.5,car.y);
 ok(fading.count>0&&fading.alpha<mapleShot.alpha,'real render fades '+JSON.stringify(fading));
 g.time+=CAR_TIRE_TRACK_LIFE;const gone=shot(g,'03-maple-gone',car.x,car.y);
 ok(carTireTrackSegments(g).length===0&&gone.count===0,'elapsed time clears tracks');
 const {g:w,p:q}=game(false);put(w,q,8100,2500);give(q.inventory,'mystery_machine_key',1);
 ok(usePortableVanKey(w,q,q.inventory.findIndex(i=>i?.type==='mystery_machine_key')),'actual Wilds summon');
 const van=hovercarsFor(w).find(v=>v.carryItem==='mystery_machine_key');ok(van&&waterAt(w,van.x,van.y)!=='water','summon dry ground');
 ok(tickHovercarPlayer(w,q,{},true,0)&&q.vehicleId===van.id,'actual Wilds van driver entry');
 run(w,100,{y:-1});const wild=carTireTrackSegments(w);ok(wild.length>=4,'actual moving Wilds van trail '+wild.length);
 const end=wild.at(-1),wildShot=shot(w,'04-wilds-van',end.x,end.y);
 ok(wildShot.count>0,'real Wilds renderer paints tracks '+JSON.stringify(wildShot));
 ok(!van.effects?.tracks?.length&&!Object.hasOwn(van,'tireTracks'),'no serialized trail records');
 return {checks,images,mapleShot,fading,gone,wildShot,counts:{maple:marks.length,wild:wild.length}};
}