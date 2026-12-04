const {app, BrowserWindow}=require('electron');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const directory=path.join(root,'docs','art','direction');
const jobs=JSON.parse(fs.readFileSync(path.join(directory,'locations.json'),'utf8'));
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-scale-atlas-')));
app.commandLine.appendSwitch('mute-audio');

async function prepare(){
  await wildboundBoot.ready;
  const frame=requestAnimationFrame.bind(window);
  window.requestAnimationFrame=()=>0;
  await new Promise(resolve=>frame(resolve));
  const mod=name=>import('./src/'+name+'.mjs');
  const [{Game},{Renderer},{enterWildLands},{switchWildLandsLayer}]=await Promise.all(
    ['core','render','wild-lands','wild-lands-world'].map(mod));
  const tools=wildboundPolishTest,assets=tools.assets;
  function expedition(env){
    const g=new Game(()=>.456);
    g.environment=env;g.seed=42;g.addPlayer('keyboard','Pip');g.start();
    Object.assign(g,{openingBoard:false,bloom:3,spriteLibrary:assets.library,persist:()=>{},onSound:()=>{},time:20,weather:null});
    g.sky.elapsed=344;
    return g;
  }
  const wild=expedition('forest');
  if(!enterWildLands(wild).ok)throw Error('Wild Lands unavailable');
  const train=wild.trainTest;
  train.terrainStream?.worker.terminate();delete train.terrainStream;
  Object.assign(train,{streamDisabled:true,preparing:false,noticeUntil:0});
  const canvas=document.createElement('canvas'),r=new Renderer(canvas,assets);
  canvas.width=960;canvas.height=640;
  r.resize=()=>{
    r.ctx.setTransform(2,0,0,2,0,0);r.ctx.imageSmoothingEnabled=false;
    return r.viewport={w:480,h:320};
  };
  r.splitChild=true;r.cameraFollowSpeed=5;
  window.captureLocation=async job=>{
    const g=job.env||job.dungeon||job.interior?expedition(job.env||'forest'):wild;
    const p=g.players[0];
    r.resize();r.ctx.clearRect(0,0,480,320);
    if(job.dungeon){
      const old=await mod('old-well'),crypt=job.name==='Mausoleum crypt';
      const dungeon=crypt?(await mod('mausoleum-crypt')).generateMausoleumCrypt(42):old.generateWellTunnels(42);
      const door={id:'atlas',oldWell:true,mausoleum:crypt,well:dungeon};
      dungeon.explored=dungeon.tiles.map((_,i)=>i);
      const arrival=dungeon.arrival||dungeon.exit;
      Object.assign(p,{room:door.id,roomX:arrival.x,roomY:arrival.y});g.portals=[door];
      old.drawOldWellRoom(r.ctx,g,p,r.animator,{width:480,height:320,top:0,bottom:0,zoom:1});
    }else if(job.interior){
      const archive=job.name==='Temple archive',temple=job.name!=='Storage room';
      const room=temple?(archive?(await mod('rainwheel-temple')).ARCHIVE:'temple-rain-crown'):'atlas-storage';
      const door={id:room,owner:p.id,temple,color:p.color};
      Object.assign(p,{room,roomX:160,roomY:180});g.portals=[door];
      r.ctx.save();r.ctx.translate(80,40);
      tools.heroUI.paintRoom(r.ctx,g,p,door,r);r.ctx.restore();
    }else{
      if(g===wild){
        switchWildLandsLayer(g,job.room||null);
        Object.assign(train,{activeTwilightReality:!!job.twilight,wildLandsOverview:false,time:20});
      }
      Object.assign(p,{room:null,x:job.x,y:job.y,wildLandsRoom:job.room||null,trainRide:job.ride||null,twilightReality:!!job.twilight});
      r.cameraOverride={x:p.x,y:p.y-16,zoom:1};Object.assign(r.camera,r.cameraOverride);
      r.trainScene=null;
      r.draw(g,0,{sealCapture:true});
    }
    return canvas.toDataURL().split(',')[1];
  };
}

app.whenReady().then(async()=>{
  const win=new BrowserWindow({show:false,width:960,height:640,webPreferences:{backgroundThrottling:false}});
  win.webContents.setAudioMuted(true);
  const out=path.join(directory,'walking');fs.mkdirSync(out,{recursive:true});
  await win.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await win.webContents.executeJavaScript('('+prepare.toString()+')()');
  const failures=[];
  const only=Number(process.argv.find(arg=>arg.startsWith('--location='))?.slice(11));
  for(const [i,job] of jobs.entries()){
    if(only&&only!==i+1)continue;
    if(job.overview)continue; // The full-world map has no gameplay-scale equivalent.
    const target=path.join(out,String(i+1).padStart(3,'0')+'.png');
    try{
      const data=await win.webContents.executeJavaScript('captureLocation('+JSON.stringify(job)+').catch(e=>({error:String(e.stack||e)}))');
      if(data.error)throw Error(data.error);
      fs.writeFileSync(target,Buffer.from(data,'base64'));
    }catch(e){failures.push({location:job.name,error:String(e)});}
  }
  if(!only)fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({requested:jobs.filter(j=>!j.overview).length,failures},null,2)+'\n');
  console.log(JSON.stringify(failures));app.exit(failures.length?1:0);
}).catch(e=>{console.error(e);app.exit(1);});
