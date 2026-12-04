const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const result=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,stdio:'inherit',windowsHide:true,timeout:150000});
 process.exit(result.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'charon-test-')));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1000,height:680,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 try{
  await win.loadFile(path.join(process.env.CHARON_VERIFY_APP||root,'index.html'),{query:{tools:'1'}});
  await win.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await win.webContents.executeJavaScript('('+verify.toString()+')()');
  const out=path.join(root,'test-output','charon');fs.mkdirSync(out,{recursive:true});
  for(const [name,data] of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  console.log(result.checks);app.exit(0);
 }catch(e){console.error(e.stack);app.exit(1);}
});
async function verify(){
 const {Game}=await import('./src/core.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs');
 const {tickTrainTest}=await import('./src/train-test.mjs'),layers=await import('./src/expedition-player-layers.mjs');
 const {drawVoidSkiff}=await import('./src/void-skiff-art.mjs'),{drawTrainTest}=await import('./src/train-world-art.mjs');
 const {Renderer}=await import('./src/render.mjs'),{twilightEdgeSample}=await import('./src/wildbound-twilight-edge.mjs');
 const {snapshotWildLands,restoreWildLands}=await import('./src/wild-lands-session.mjs');
 const {drawTwilightBoundary}=await import('./src/wildbound-twilight-edge.mjs');
 const {damageEnemy}=await import('./src/enemy-damage.mjs');
 const checks=[],images={},check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
 const g=new Game(()=>.52);g.addPlayer('keyboard','Pilot');g.addPlayer('pad:0','Passenger');g.addPlayer('pad:1','Witness');
 await enterWildLands(g,{persistent:true,homeStart:true});
 const t=g.trainTest,[p,q,witness]=g.players;g.persist=g.onSound=()=>{};g.phase='play';t.preparing=false;t.wildLandsOverview=false;
 layers.enableExpeditionLayers(g);
 for(const q of g.players)Object.assign(q,{x:9700,y:-7818,twilightReality:true,wildLandsRoom:null,room:null,ui:null,equipment:{feet:'moonwalker_shoes'}});
 layers.focusExpeditionLayer(g);
 const tick=(keyboard={},pad={})=>tickTrainTest(g,.05,{keyboard,'pad:0':pad});
 tick();const v=t.voidSkiff,cap=g.enemies.find(e=>e.skiffCaptain);
 check(v&&cap&&cap.hp>0,'Ferryman on Charon at the dock');
 const draw=new Renderer(document.createElement('canvas'),wildboundPolishTest.assets);
 document.body.appendChild(draw.canvas);draw.canvas.style.cssText='position:fixed;width:1000px;height:680px;left:0;top:0';draw.cameraOverride={x:v.x-118,y:v.y-49,zoom:.70};Object.assign(draw.camera,draw.cameraOverride);
 const {interactLighthouse,blockedLighthouseExterior}=await import('./src/wildbound-twilight-lighthouse.mjs');
 const dockParty=g.players.map(q=>[q.x,q.y]);g.players.forEach((q,i)=>Object.assign(q,{x:9430+i*44,y:-7650+i*7}));t.noticeUntil=0;t.notice='';
 drawTrainTest(draw,g,0);images['lighthouse-dock']=draw.canvas.toDataURL();
 t.twilightLighthouse={lit:true,powered:true};drawTrainTest(draw,g,0);images['lighthouse-lit']=draw.canvas.toDataURL();
 check(images['lighthouse-dock']!==images['lighthouse-lit'],'beacon lighting changes the exterior');
 const {northernBeaconSubject}=await import('./src/wildbound-twilight-lighthouse-art.mjs');
 check(blockedLighthouseExterior(9530,-7740,7)&&!blockedLighthouseExterior(9530,-7699,7),'solid tower surrounds accessible threshold');
 check(!blockedLighthouseExterior(9530,-7880,7),'rear island path stays open');
 const all={left:9000,right:10000,top:-8200,bottom:-7400};
 const opacity=(players)=>northernBeaconSubject(all,players).opacity;
 check(opacity(g.players)===1,'front of lighthouse remains opaque');
 const full=draw.ctx.getImageData(0,0,draw.canvas.width,draw.canvas.height).data;
 Object.assign(p,{x:9510,y:-7872});drawTrainTest(draw,g,0);images['lighthouse-behind']=draw.canvas.toDataURL();
 check(opacity([p,q])===.30&&opacity([q])===1,'rear player fades tower while front player retains clear separate view');
 const faded=draw.ctx.getImageData(0,0,draw.canvas.width,draw.canvas.height).data;
 let changed=0;for(let n=0;n<full.length;n+=4)if(Math.abs(full[n]-faded[n])+Math.abs(full[n+1]-faded[n+1])>20)changed++;
 check(changed>2000,'player behind changes tower pixels in scene');
 Object.assign(p,{x:9695,y:-7872});check(opacity([p,q])===1,'tower opaque again beside it');
 Object.assign(q,{x:9530,y:-7699});
 check(interactLighthouse(g,q)&&q.wildLandsRoom==='twilight-lighthouse-machine','doorway admits explorer');
 q.wildLandsRoom=null;layers.focusExpeditionLayer(g);
 g.players.forEach((q,i)=>Object.assign(q,{x:dockParty[i][0],y:dockParty[i][1]}));
 tick({interact:true});check(!p.vehicleId,'helm locked before defeat');tick();
 damageEnemy(cap,900,'physical',{g,p,melee:true});tick();
 check(g.loot.some(l=>l.type==='void_skiff_deed'),'combat defeat drops physical deed');
 tick({interact:true});check(v.claimed&&p.inventory.some(i=>i?.type==='void_skiff_deed'),'collect deed from dock');tick();
 q.hunterPet={id:909,owner:q.id,kind:'wolf',hunterPet:true,name:'Wolf',x:q.x,y:q.y,hp:60,maxHp:60,step:0};
 tick({interact:true},{interact:true});check(p.vehicleSeat==='driver'&&q.vehicleSeat==='front','board driver and passenger');
 check(q.hunterPet.skiffAboard,'passenger pet boarded');
 const start=v.x;for(let i=0;i<18;i++)tick({x:.8,y:-1});
 check(v.x!==start&&v.wheelAngle>0&&v.wake.length>0,'flight, starboard steering and wake');
 for(let i=0;i<16;i++)tick({x:-1,y:-1});check(v.wheelAngle<0,'port steering');
 const sheet=document.createElement('canvas');sheet.width=1000;sheet.height=480;
 const c=sheet.getContext('2d');c.fillStyle='#202238';c.fillRect(0,0,1000,480);
 for(let i=0;i<8;i++){
  c.save();c.translate(i%4*250+125,Math.floor(i/4)*240+150);c.scale(1.4,1.4);
  drawVoidSkiff(c,g,{...v,x:0,y:0,heading:i*Math.PI/4,wake:[]});c.restore();
  c.fillStyle='#e6cfad';c.font='14px sans-serif';c.textAlign='center';c.fillText(['N','NE','E','SE','S','SW','W','NW'][i],i%4*250+125,Math.floor(i/4)*240+209);
 }
 images['eight-headings']=sheet.toDataURL();
 for(const reality of [false,true]){
  const edge=twilightEdgeSample(9650,-8550);
  const fx=edge.x-edge.inwardX*88,fy=edge.y-edge.inwardY*88;
  if(reality===false){
   v.x=fx;v.y=fy;v.heading=Math.atan2(-edge.inwardX,edge.inwardY);
   const fog=document.createElement('canvas');fog.width=500;fog.height=360;
   const pen=fog.getContext('2d'),bounds={left:fx-250,top:fy-180,right:fx+250,bottom:fy+180};
   const sample=claimed=>{
    pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,500,360);pen.translate(-bounds.left,-bounds.top);
    v.claimed=claimed;drawTwilightBoundary(pen,bounds,g.time,g,false,p);
    return pen.getImageData(250,180,1,1).data[3];
   };
   const dense=sample(false),clear=sample(true);check(dense>200&&clear===0,'bow lantern clears the void fog');
  }
  v.x=p.x=edge.x-edge.inwardX*104;v.y=p.y=edge.y-edge.inwardY*104;v.heading=Math.atan2(-edge.inwardX,edge.inwardY);v.speed=100;
  tick({y:-1});
  check(v.twilight===reality&&p.twilightReality===reality&&q.twilightReality===reality&&witness.twilightReality,'crew crossing to '+(reality?'Twilight':'ordinary'));
  check(q.hunterPet.skiffAboard&&q.vehicleId===v.id&&p.vehicleId===v.id,'riders stay aboard');
 }
 const saved=restoreWildLands(snapshotWildLands(t));check(saved.voidSkiff?.claimed&&saved.voidSkiff?.x===v.x,'checkpoint retains ship position and claim');
 const recall=()=>{p.ui={panel:'pack',index:p.inventory.findIndex(i=>i?.type==='void_skiff_deed')};g.inventoryAction(p,'use');};
 recall();check(p.ui?.notice?.includes('hailing distance'),'nearby recall keeps ship in place');p.ui=null;
 v.speed=0;delete v.seats.driver;v.occupiedBy=null;p.vehicleId=null;p.vehicleSeat=null;
 p.twilightReality=false;Object.assign(p,{x:9700,y:-7818});layers.focusExpeditionLayer(g);
 recall();check(!v.twilight&&Math.hypot(v.x-p.x,v.y-p.y)<58&&q.twilightReality===false&&q.x===v.x&&q.hunterPet.skiffAboard,'deed recalls distant ship across realities with passenger and pet');
 tick();tick({interact:true});check(p.vehicleId===v.id,'recalled Charon can be boarded');
 p.inventory[p.inventory.findIndex(i=>i?.type==='void_skiff_deed')]=null;tick();
 check(v.fading>0&&!p.vehicleId&&!q.vehicleId&&!q.hunterPet.skiffAboard,'deed loss releases entire crew and fades');
 Object.assign(p,{x:9700,y:-7818,twilightReality:true});layers.focusExpeditionLayer(g);
 for(let i=0;i<23;i++)tick();
 check(t.voidSkiff!==v&&t.voidSkiff.twilight&&g.enemies.some(e=>e.skiffCaptain&&e.hp>0),'Ferryman and ship return to dock');
 return {checks,images};
}
