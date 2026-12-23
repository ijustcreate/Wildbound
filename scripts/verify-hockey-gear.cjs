const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000,windowsHide:true});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-hockey-gear-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),155000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','hockey-gear',target===root?'source':'packaged');fs.mkdirSync(output,{recursive:true});
  for(const [name,data]of Object.entries(result.images))fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  const report={checks:result.checks,poses:result.poses,output,images:Object.keys(result.images),errors,muted:w.webContents.isAudioMuted()};fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {nativeIceAt}=await import('./src/wild-native-biomes.mjs'),{HOCKEY_CENTER,hockeyState}=await import('./src/hockey-rink.mjs');
 const {iceTrackCount}=await import('./src/ice-skating.mjs'),{playerAction,playerModelFor,playerPose}=await import('./src/player-motion.mjs');
 const {detailedItemCanvas}=await import('./src/item-art.mjs'),{ITEMS,give}=await import('./src/items.mjs'),{HOCKEY_STICKS,HOCKEY_SKATES,HOCKEY_ITEMS}=await import('./src/hockey-items.mjs');
 const {inventoryToolbar}=await import('./src/inventory-toolbar.mjs'),{fittedEquipment}=await import('./src/explorer-equipment.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Hockey Explorer');
 p.profileId='isolated-qa';g.start();g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const canvas=document.createElement('canvas');canvas.width=960;canvas.height=700;document.body.append(canvas);
 const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 const checks=[],images={},poses=[],ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 const place=(point)=>Object.assign(p,{...point,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,trainGround:0,groundHeight:0,slideX:0,slideY:0,ui:null,attack:0,charge:0,animationAction:null,faceX:1,faceY:0});
 const tick=(n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.025,{keyboard:input});}};
 const use=(id,action='use')=>{give(p.inventory,id,1);g.openInventory(p,'items');p.ui.panel='pack';p.ui.index=p.inventory.findIndex(i=>i?.type===id);g.inventoryAction(p,action);};
 place(HOCKEY_CENTER);
 ok(nativeIceAt(t,p.x,p.y),'native Frostmere rink ice intact');
 use('hockey_stick_wood','equip');ok(p.equipment.hand1==='hockey_stick_wood'&&p.equipment.hand2==='occupied','actual inventory equips two-handed wood stick');
 p.ui=null;use('hockey_skates_pink','equip');ok(p.equipment.feet==='hockey_skates_pink','actual inventory equips pink skate pair');
 ok(fittedEquipment(p,playerModelFor(p),ITEMS).actor.equipment.feet==='hockey_skates_pink','fitted skate parts are retained rather than generic boots');
 p.ui=null;use('puck_summoner');ok(hockeyState(g)?.puck,'inventory use spawns one puck on real ice');
 ok(p.inventory.some(i=>i?.type==='puck_summoner'),'charm is reusable');
 p.ui=null;const puck=hockeyState(g).puck;Object.assign(p,{faceX:1,faceY:0,x:puck.x-28,y:puck.y,attack:0,charge:0,trainGround:0});
 g.attack(p,.1);ok(p.attackClip==='hockey_sweep','actual melee selects hockey forehand');
 ok(puck.vx>150&&puck.lastTouch===p.id,'real melee contact propels puck ahead');
 p.attack=0;p.charge=0;g.time+=.45;g.attack(p,0);ok(p.attackClip==='hockey_return','real second swing uses return clip');
 place(HOCKEY_CENTER);tick(20,{x:1});ok(playerAction(p)==='skate'&&iceTrackCount(g)>0,'real skate animation and tracks with hockey boots');
 const sheet=document.createElement('canvas');sheet.width=128*8;sheet.height=128*5;const out=sheet.getContext('2d');out.imageSmoothingEnabled=false;
 const sample=document.createElement('canvas');sample.width=sample.height=128;const pen=sample.getContext('2d');
 const draw=r.animator.draw.bind(r.animator),faces=[[0,1],[-.707,.707],[-1,0],[-.707,-.707],[0,-1],[.707,-.707],[1,0],[.707,.707]];
 for(let j=0;j<5;j++)for(let d=0;d<8;d++){
  const [faceX,faceY]=faces[d];pen.clearRect(0,0,128,128);
  const move=j===1,clip=j>=2?(j===4?'hockey_return':'hockey_sweep'):undefined;
  const actor={...p,x:64,y:85,faceX,faceY,equipment:{...p.equipment,hand1:HOCKEY_STICKS[d%4],feet:HOCKEY_SKATES[d%2]},moving:move,iceSkating:move,iceGlide:false,attack:clip?.6:0,attackDuration:.6,attackClip:clip,playerFrame:clip?(j===2?4:j===3?9:12):j===0?0:undefined,poseTime:move?.4:undefined,locomotionTransition:null,locomotionVisualDirection:d,locomotionHeadDirection:d};
  if(d===0){const model=playerModelFor(actor),pose=playerPose(actor,g.time,model);poses.push({row:j,clip:playerAction(actor),model:model.name,scale:model.gameplayScale,handR:pose.handR,handL:pose.handL,footR:pose.footR});ok(pose.handL[2]-pose.handR[2]>4&&Math.hypot(...pose.handL.map((v,i)=>v-pose.handR[i]))<11,'native hockey grip holds blade down row '+j);}
  draw(pen,actor,g.time,50);ok(pen.getImageData(0,0,128,128).data.some(a=>a),'native player rendered view '+d+' action '+j);
  out.fillStyle='#72949e';out.fillRect(d*128,j*128,128,128);
  out.drawImage(sample,43,30,44,62,d*128+20,j*128+2,88,124);
 }
 images['eight-view-equipped-hockey']=sheet.toDataURL();
 const icons=document.createElement('canvas');icons.width=8*100;icons.height=112;const ic=icons.getContext('2d');ic.imageSmoothingEnabled=false;ic.fillStyle='#39464e';ic.fillRect(0,0,icons.width,icons.height);
 Object.keys(HOCKEY_ITEMS).forEach((id,i)=>{ic.drawImage(detailedItemCanvas(id),i*100+9,4,82,82);ic.fillStyle='#e8e5d7';ic.font='11px sans-serif';ic.textAlign='center';ic.fillText(ITEMS[id].name,i*100+50,101);});
 images['hockey-inventory-icons']=icons.toDataURL();
 return {checks,images,poses};
}

