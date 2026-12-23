const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),base=path.resolve(process.env.WILDBOUND_VERIFY_APP||root),baseline=process.argv.includes('--baseline');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const candidates=[path.join(root,'node_modules','electron','dist','electron.exe'),path.resolve(root,'..','..','node_modules','electron','dist','electron.exe')];
 const bin=candidates.find(f=>fs.existsSync(f));
 if(!bin)throw Error('Electron binary unavailable');
 const child=spawnSync(bin,[__filename,...process.argv.slice(2),'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:200000,windowsHide:true});
 process.stdout.write(child.stdout||'');process.stderr.write(child.stderr||'');if(child.error)console.error(child.error);process.exit(child.status??1);
}
const {app,BrowserWindow}=require('electron');
const output=path.join(root,'test-output','delorean-time-barrier',baseline?'baseline':base===root?'source':'packaged');
fs.mkdirSync(output,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-timebarrier-')));
app.commandLine.appendSwitch('mute-audio');
const timer=setTimeout(()=>app.exit(1),195000);
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1240,height:780,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 win.webContents.session.webRequest.onErrorOccurred(info=>{if(info.url.endsWith('.mjs'))errors.push(info.error+' '+info.url);});
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  const {images,...result}=await win.webContents.executeJavaScript(`(${survey})(${baseline})`);
  for(const [name,image] of Object.entries(images))fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(image.split(',')[1],'base64'));
  const resultFile={base,baseline,...result,errors,muted:win.webContents.isAudioMuted()};
  fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(resultFile,null,2));console.log(JSON.stringify(resultFile));app.exit(result.failure||errors.length||!resultFile.muted?1:0);
 }catch(error){console.error(error.stack,errors);app.exit(1);}finally{clearTimeout(timer);}
});
async function survey(baseline){
 await wildboundBoot.ready;
 const tools=wildboundPolishTest;
 const [{Game},{Renderer},{enterWildLands},mountain,{syncCourtCars},{X,Y},{interactHouseVehicle,vehicleDoorPoint,VEHICLE_SEATS},{carMph},{drawCar}]=await Promise.all([
  import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/wild-mountain-layout.mjs'),import('./src/maple-court-life.mjs'),import('./src/maple-court.mjs'),import('./src/house-vehicles.mjs'),import('./src/car-time.mjs'),import('./src/car-art.mjs')
 ]);
 const speed=baseline?null:await import('./src/car-time-speed.mjs');
 const frame=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(frame);window.Worker=undefined;
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Time traveler');
 g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;tools.game=g;
 if(!enterWildLands(g,{persistent:true,homeStart:true}).ok)throw Error('native Wilds could not start');
 tools.show('play');
 const canvas=document.getElementById('game-canvas'),renderer=new Renderer(canvas,tools.assets);tools.renderer=renderer;
 const t=g.trainTest;t.finalGame={opened:false,neighborhood:true,last:{},cells:{}};t.time=110;syncCourtCars(g);
 const car=t.finalGame.courtCars.find(v=>v.kind==='time-machine'),checks=[],images={};
 const check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
 const tick=(input={})=>g.update(.05,{keyboard:input});
 const place=(x,y)=>{const lift=mountain.mountainHeight(t.design,x,y);Object.assign(p,{x,y,trainGround:lift,trainVisualLift:lift,groundHeight:0,jumpHeight:0,jumpVelocity:0,swimming:false,underBridge:false,trainDeck:false,invuln:999,ui:null,moving:false});delete p.mountainDescent;t.previous.clear();t.preparing=false;t.noticeUntil=0;if(g.sky)g.sky.elapsed=120;};
 const shot=(name,zoom=1)=>{renderer.trainScene=null;renderer.cameraOverride={x:car.x,y:car.y-20,zoom};renderer.draw(g,.05,{sealCapture:true});images[name]=canvas.toDataURL();};
 place(X(94),Y(73));tick();
 Object.assign(car,{x:X(104),y:Y(61),heading:-Math.PI/2,speed:0});const door=vehicleDoorPoint(car,VEHICLE_SEATS[0]);place(door.x,door.y);
 check(interactHouseVehicle(g,p)&&p.vehicleId===car.id,'native driver entry');
 if(!baseline){const realMove=g.moveActor;try{g.moveActor=()=>{};car.speed=219.99;tick({y:-1});check(!p.mapleWest&&car.speed===0,'blocked motion cannot fake 88 crossing');}finally{g.moveActor=realMove;}}
 const start=car.x;
 const mphs=[66,74,79,82,84,85,86,87,88],milestones={},frames={};
 shot('parked',1.2);
 let traveled=false,steps=0;
 while(!traveled&&steps<220){
  tick({y:-1});steps++;const reading=carMph(car);
  for(const mph of mphs)if(reading>=mph&&milestones[mph]===undefined)milestones[mph]=+(steps*.05).toFixed(2);
  if(reading>=84&&!frames.pulse){frames.pulse=true;shot('84-first',1.2);}
  if(reading>=85&&!frames.blue){frames.blue=true;shot('85-flux',1.2);}
  if(reading>=86&&!frames.heat){frames.heat=true;shot('86-first',1.2);}
  if(reading>=87&&!frames.orange){frames.orange=true;shot('87-wheel-heat',1.2);}
  traveled=!!p.mapleWest;
 }
 check(traveled&&carMph(car)>=88,'held actual movement crossed 88mph and changed era');
 const distance=Math.round(start-car.x);
 if(!baseline){
  check(steps>=186&&steps<=198,'real run reaches 88 in 9.3-9.9s: '+steps+' frames');
  check(distance>=1190&&distance<=1250,'actual runway fits Maple Lane: '+distance+' world units');
  for(let i=1;i<mphs.length;i++)check(milestones[mphs[i]]-milestones[mphs[i-1]]>=.249,'milestone '+mphs[i-1]+'→'+mphs[i]+' takes sustained input');
 }
 shot('88-crossing',1.2);
 if(!baseline){
  // New independent test setup in the actual Western street. This seeds a
  // high-speed state without replacing input/physics or the live renderer.
  Object.assign(car,{x:X(88),y:Y(61),speed:216,heading:-Math.PI/2});place(car.x,car.y);
  for(let i=0;i<5;i++)tick({y:-1});
  const hot={...speed.timeBarrierVisual(car)};check(hot.flux>.5&&hot.heat>.25,'actual charged FX before braking');shot('charged');
  tick({y:1});tick({y:1});tick({y:1});
  const cooling={...speed.timeBarrierVisual(car)};check(cooling.heat>0&&cooling.heat<hot.heat&&cooling.flux<hot.flux,'FX fades during real braking');shot('decelerating');
  let n=0;while(carMph(car)<86&&n++<75)tick({y:-1});
  for(let i=0;i<6;i++)tick({y:-1});
  const recharged={...speed.timeBarrierVisual(car)};check(carMph(car)>=86&&recharged.heat>cooling.heat&&recharged.flux>cooling.flux,'reacceleration restores actual charge');shot('recharged');
  // Native car renderer art sheet, same pose at native pixel resolution.
  const sheet=document.createElement('canvas');sheet.width=880;sheet.height=690;const c=sheet.getContext('2d');
  c.fillStyle='#485c4b';c.fillRect(0,0,sheet.width,sheet.height);c.fillStyle='#faf3ce';c.font='14px sans-serif';
  c.fillText('Native pre-travel effects: ordinary car, 84.8mph, 86.8mph',20,20);
  let oranges={cold:0,hot:0};const mk=(h,x,y)=>({...car,x,y,heading:h,seats:{driver:p.id},sink:0,throttle:1,speed:217,braking:false,exhaust:[],effects:{tracks:[],splashes:[]}});
  for(let i=0;i<8;i++){
   const front=i<4,xx=front?75:515,yy=107+(i%4)*150,h=i*Math.PI/4;
   for(let j=0;j<3;j++){
    const v=mk(h,xx+j*137,yy);if(j){v.speed=(j===1?84.8:86.8)*2.5;speed.tickTimeBarrierVisual(v,.5);}
    drawCar(c,v,g);
    if(j!==1){const pixels=c.getImageData(v.x-55,v.y-80,110,132).data;let n=0;for(let k=0;k<pixels.length;k+=4)if(pixels[k]>95&&pixels[k]>pixels[k+1]*1.18&&pixels[k+1]>pixels[k+2]*1.25)n++;oranges[j?'hot':'cold']+=n;}
   }
  }
  check(oranges.hot>oranges.cold,'visible native tyre heat adds orange pixels at speed');
  images['native-eight-views']=sheet.toDataURL();
  const work=document.createElement('canvas');work.width=380;work.height=320;const wc=work.getContext('2d'),v0=mk(.65,190,190),v1=mk(.65,190,190);speed.tickTimeBarrierVisual(v1,.5);
  const sample=v=>{const now=performance.now();for(let i=0;i<2;i++){wc.clearRect(0,0,380,320);drawCar(wc,v,g);}return (performance.now()-now)/2;};
  for(let j=0;j<3;j++){sample(v0);sample(v1);}
  const off=[],on=[];for(let i=0;i<12;i++){if(i%2){on.push(sample(v1));off.push(sample(v0));}else{off.push(sample(v0));on.push(sample(v1));}}
  const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
  return {checks,images,steps,distance,milestones,hot,cooling,recharged,oranges,drawCarCpuMs:{off:median(off),on:median(on)},note:'Native rendered game and vehicle draw CPU, not presentation FPS or physical controller.'};
 }
 return {checks,images,steps,distance,milestones};
}
