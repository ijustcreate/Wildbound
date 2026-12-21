const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','castle-gargoyles');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-gargoyles-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1152,height:760,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 try{
  await win.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  const {images,...report}=await win.webContents.executeJavaScript(`(${review})()`);
  for(const [name,url] of Object.entries(images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(url.split(',')[1],'base64'));
  report.errors=errors;report.audioMuted=win.webContents.isAudioMuted();
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
  app.exit(errors.length||!report.audioMuted?1:0);
 }catch(error){console.error(error.stack);app.exit(1);}
});
async function review(){
 await wildboundBoot.ready;
 const [{Game},{Renderer},{enterWildLands},{GREYHAVEN},{tickCastleGargoyles}]=await Promise.all(
  ['core','render','wild-lands','wild-castle-site','castle-gargoyles'].map(n=>import('./src/'+n+'.mjs')));
 const frame=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;
 await new Promise(resolve=>frame(resolve));
 const tools=wildboundPolishTest,g=new Game(()=>.5,{deferWorld:true});
 g.addPlayer('keyboard','Gargoyle tester');tools.game=g;g.spriteLibrary=tools.assets.library;g.onSound=g.persist=()=>{};
 if(!enterWildLands(g,{persistent:true,homeStart:true}).ok)throw Error('Wilds entry failed');
 tools.show('play');
 const t=g.trainTest;t.terrainStream?.worker.terminate();delete t.terrainStream;t.preparing=false;t.streamDisabled=true;t.noticeUntil=0;
 const p=g.players[0],canvas=document.getElementById('game-canvas'),renderer=new Renderer(canvas,tools.assets);
 renderer.splitChild=true; // Keep the inspection camera independent of multiplayer framing.
 const tower=GREYHAVEN.towers[2];Object.assign(p,{x:tower.x+150,y:tower.y+40,room:null,hp:10000,maxHp:10000});
 const images={},checks=[],cameras=[];
 const check=(v,n)=>{if(!v)throw Error(n);checks.push(n);};
 const capture=name=>{
  renderer.cameraOverride={x:tower.x+45,y:tower.y-65,zoom:1.1};
  Object.assign(renderer.camera,renderer.cameraOverride);
  renderer.draw(g,0);cameras.push({name,camera:{...renderer.camera},override:renderer.cameraOverride,tower});images[name]=canvas.toDataURL();
 };
 g.sky.elapsed=100;tickCastleGargoyles(g,.05);
 const e=t.castleGargoyles[5].actor;
 check(e.gargoylePhase==='perched','Daytime perch');capture('day-perch');
 g.sky.elapsed=330;
 for(let i=0;i<30;i++)tickCastleGargoyles(g,.05);
 check(e.gargoylePhase!=='perched','Night awakening');capture('night-flight');
 for(let i=0;i<70;i++)tickCastleGargoyles(g,.05);
 check(['windup','strike','hunt'].includes(e.gargoylePhase),'Night melee pursuit');capture('night-melee');
 g.sky.elapsed=470;tickCastleGargoyles(g,.05);
 check(e.gargoylePhase==='falling','Dawn interrupts pursuit');
 for(let i=0;i<100&&e.hp>0;i++)tickCastleGargoyles(g,.05);
 check(e.gargoyleBroken,'Dawn breaks fallen gargoyle');capture('dawn-break');
 return {checks,images,cameras};
}
