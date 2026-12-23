const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const run=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:65000});
 console.log(run.stdout||'',run.stderr||'',run.error||'');process.exit(run.status??1);
}
const {app,BrowserWindow}=require('electron');
const output=path.join(root,'test-output','wardrobe-sunlight');
fs.mkdirSync(output,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-wardrobe-sunlight-profile-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const window=new BrowserWindow({show:false,width:576,height:464,webPreferences:{backgroundThrottling:false}});
 window.webContents.setAudioMuted(true);
 const errors=[];window.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 const timer=setTimeout(()=>app.exit(1),60000);
 try{
  // Standalone native Canvas2D test. No player data/game profile is accessed.
  const shell=path.join(output,'native-light-review.html');
  fs.writeFileSync(shell,'<!doctype html><meta charset=utf-8><title>Native wardrobe sunlight review</title><canvas id="native" width="576" height="464"></canvas>');
  await window.loadFile(shell);
  const moduleUrl=pathToFileURL(path.join(root,'src','wardrobe-sunlight.mjs')).href;
  const result=await window.webContents.executeJavaScript('('+verify.toString()+')('+JSON.stringify(moduleUrl)+')');
  for(const shot of result.images)fs.writeFileSync(path.join(output,shot.name+'.png'),Buffer.from(shot.image.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,images:result.images.map(x=>x.name),errors}));
  clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(error){console.error(error.stack,errors);clearTimeout(timer);app.exit(1);}
});
async function verify(moduleUrl){
 const {drawWardrobeWallWindows,drawWardrobeSunlightFloor,drawWardrobeSunlightDoor,drawWardrobeSunlightWalls,wardrobeSunlightReady}=await import(moduleUrl);
 const deadline=Date.now()+4000;
 while(!wardrobeSunlightReady()&&Date.now()<deadline)await new Promise(r=>setTimeout(r,16));
 const checks=[],images=[];
 const check=(label,result)=>{if(!result)throw Error(label);checks.push(label);};
 check('all native textures loaded',wardrobeSunlightReady());
 const canvas=document.getElementById('native'),c=canvas.getContext('2d',{willReadFrequently:true}),origin={x:7720,y:5160}, scale=2;
 const game=(roomMinutes,extra={})=>({trainTest:{time:20,wardrobeRoom:{roomMinutes,...extra}}});
 function reset(){
  c.resetTransform();c.globalAlpha=1;c.fillStyle='#181a1d';c.fillRect(0,0,576,464);
  c.fillStyle='#958363';c.fillRect(64,98,448,312);
  c.fillStyle='#6f3a24';c.fillRect(208,50,160,138);
  c.fillStyle='#a47a42';c.fillRect(274,118,10,14);c.fillRect(300,118,10,14);
  c.translate(-origin.x,-origin.y);
 }
 function pixels(){return c.getImageData(0,0,576,464).data;}
 function differences(before,after,allowed){
  let count=0,bad=0,rich=0,maxDelta=0;
  for(let j=0;j<before.length;j+=4){
   if(before[j]===after[j]&&before[j+1]===after[j+1]&&before[j+2]===after[j+2]&&before[j+3]===after[j+3])continue;
   const i=j/4,x=Math.floor(i%576/2),y=Math.floor(i/576/2);count++;
   if(allowed&&!allowed(x,y))bad++; if(floor(x,y))maxDelta=Math.max(maxDelta,Math.abs(after[j]-before[j]),Math.abs(after[j+1]-before[j+1]),Math.abs(after[j+2]-before[j+2]));
   if(Math.max(after[j],after[j+1],after[j+2])-Math.min(after[j],after[j+1],after[j+2])>45)rich++;
  }
  return {count,bad,rich,maxDelta};
 }
 function snap(name){images.push({name,image:canvas.toDataURL('image/png')});}
 const floor=(x,y)=>x>=32&&x<256&&y>=49&&y<205&&!(x>=104&&x<184&&y<94); const wall=(x,y)=>(x>=31&&x<257&&y>=23&&y<49)||(x>=256&&x<263&&y>=49&&y<204); const ground=(x,y)=>floor(x,y)||wall(x,y);
 const door=(x,y)=>x>=114&&x<174&&y>=40&&y<82&&!(x>=143&&x<147)&&
   !(y>=59&&y<66&&((x>=137&&x<142)||(x>=150&&x<155)));
 reset();let base=pixels();drawWardrobeWallWindows(c,game(720),origin,scale);
 let d=differences(base,pixels(),(x,y)=>x>=21&&x<31&&((y>=63&&y<95)||(y>=123&&y<155)));
 check('window pixels confined to real wall openings',d.count>100&&d.bad===0);
 let b=pixels();drawWardrobeSunlightFloor(c,game(720),origin,scale);d=differences(b,pixels(),ground);
 check('daylight colorful floor casts confined to playable oak',d.count>3500&&d.bad===0&&d.rich>500); const nearWindowPixel=(75*2*576+33*2)*4,after=pixels(); check('soft sunlight connects actual west opening to the offset glass cast',after[nearWindowPixel]>b[nearWindowPixel]||after[nearWindowPixel+1]>b[nearWindowPixel+1]||after[nearWindowPixel+2]>b[nearWindowPixel+2]);snap('01-daylight-floor');
 reset();base=pixels();drawWardrobeSunlightFloor(c,game(765),origin,scale);d=differences(base,pixels(),ground);
 check('moving rays clipped against cabinet collision',d.count>100&&d.bad===0);
 const trim=(x,y)=>(x>=106&&x<114&&y>=36&&y<88)||(x>=174&&x<182&&y>=36&&y<88)||(x>=114&&x<174&&((y>=34&&y<40)||(y>=82&&y<88))); const testDoorBase=pixels();drawWardrobeSunlightDoor(c,game(765),origin,scale);d=differences(testDoorBase,pixels(),(x,y)=>door(x,y)||trim(x,y));
 check('approaching rays hit actual front region only',d.count>50&&d.bad===0);snap('02-approach');
 reset();base=pixels();drawWardrobeSunlightFloor(c,game(840),origin,scale);
 check('at exact reveal only faint window shafts remain on the oak',differences(base,pixels(),ground).bad===0&&differences(base,pixels(),ground).maxDelta<30); base=pixels();
 drawWardrobeSunlightDoor(c,game(840),origin,scale);d=differences(base,pixels(),door);
 check('at 14:00 picture projects onto closed wardrobe while hardware stays untouched',d.count>4000&&d.bad===0);snap('03-peak-reveal');
 reset();base=pixels();drawWardrobeSunlightDoor(c,game(840,{doorsOpen:true}),origin,scale);
 check('open wardrobe aperture never receives painted overlay',differences(base,pixels()).count===0);
 reset();base=pixels();drawWardrobeSunlightWalls(c,game(902),origin,scale); d=differences(base,pixels(),wall); check('departing projection folds onto native rear wall and never beyond room',d.count>50&&d.bad===0);snap('04-wall-departure'); reset();base=pixels();drawWardrobeSunlightFloor(c,game(910),origin,scale);drawWardrobeSunlightDoor(c,game(910),origin,scale);
 check('after 15:05 light has left every receiving surface',differences(base,pixels()).count===0);snap('04-after-sun');
 reset();base=pixels();drawWardrobeSunlightFloor(c,game(0,{forcePortalUntil:30}),origin,scale);
 check('nighttime forced door does not invent direct floor sunshine',differences(base,pixels()).count===0);
 drawWardrobeSunlightDoor(c,game(0,{forcePortalUntil:30}),origin,scale);d=differences(base,pixels(),door);
 check('force portal gives a clear aligned picture only on closed wardrobe',d.count>4000&&d.bad===0);
 reset();base=pixels();drawWardrobeSunlightDoor(c,game(0,{forcePortalUntil:20}),origin,scale);
 check('expired force returns ordinary wood at night',differences(base,pixels()).count===0);
 // Verify the exact generated room and cabinet art once assembled, not merely
 // the synthetic masks. Native texture tests above are independent of its art.
 const loadRoomImage=async file=>{
  const img=new Image();img.src=new URL('../assets/wardrobe-room/'+file,moduleUrl).href;
  await img.decode();return img;
 };
 const roomArt=await loadRoomImage('attic-base.png'),cabinetArt=await loadRoomImage('wardrobe-closed.png');
 for(const [minute,name] of [[675,'05-real-room-early'],[720,'06-real-room-floor'],[750,'07-real-room-travel'],[765,'08-real-room-approach'],[840,'09-real-room-reveal'],[902,'10-real-room-wall-departure'],[910,'11-real-room-after']]){
  c.resetTransform();c.clearRect(0,0,canvas.width,canvas.height);c.imageSmoothingEnabled=false;
  c.translate(-origin.x,-origin.y);
  c.drawImage(roomArt,origin.x,origin.y,576,464);
  drawWardrobeWallWindows(c,game(minute),origin,scale);
  drawWardrobeSunlightFloor(c,game(minute),origin,scale);
  c.drawImage(cabinetArt,origin.x+76*scale,origin.y+19*scale,cabinetArt.width*scale,cabinetArt.height*scale);
  drawWardrobeSunlightDoor(c,game(minute),origin,scale);
  snap(name);
 }
 check('exact room and cabinet assets loaded in native 2x canvas',roomArt.naturalWidth===288&&cabinetArt.naturalWidth===136);
 return {checks,images};
}
