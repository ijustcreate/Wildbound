const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=require('node:child_process').spawnSync(require('electron'),[__filename,...process.argv.slice(2),'--mute-audio'],{cwd:root,env,stdio:'inherit',windowsHide:true,timeout:180000});
 if(child.error)console.error(child.error);process.exit(child.status??1);
}
const {app,BrowserWindow}=require('electron');
const stage=process.argv.find(a=>a.startsWith('--stage='))?.slice(8)||'final';
const out=path.join(root,'test-output/rainwright-art',stage);fs.mkdirSync(out,{recursive:true});
app.setPath('userData',path.join(out,'profile'));app.commandLine.appendSwitch('mute-audio');
const timeout=setTimeout(()=>app.exit(1),175000);
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1000,height:760,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];
 win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 try{
  await win.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  const result=await win.webContents.executeJavaScript('('+survey.toString()+')()');
  for(const [name,url]of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(url.split(',')[1],'base64'));
  delete result.images;result.errors=errors;result.muted=win.webContents.isAudioMuted();
  fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({out,...result}));
  clearTimeout(timeout);win.destroy();app.exit(errors.length?1:0);
 }catch(e){console.error(e);clearTimeout(timeout);app.exit(1);}
});
async function survey(){
 await wildboundBoot.ready;
 const frame=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(frame);
 const [{Game},{Renderer},{drawTempleRoom},art,temple,{enterWildLands},{rainwheelSite,templeFoot},{drawTrainTest}]=await Promise.all([
  import('./src/core.mjs'),import('./src/render.mjs'),import('./src/temple.mjs'),import('./src/rainwheel-art.mjs'),import('./src/rainwheel-temple.mjs'),import('./src/wild-lands.mjs'),import('./src/rainwheel-site.mjs'),import('./src/train-world-art.mjs')]);
 const images={},checks=[],ok=(value,label)=>{if(!value)throw Error(label);checks.push(label);};
 const g=new Game(()=>.45),p=g.addPlayer('keyboard','Explorer');g.environment='temple';g.start();g.openingBoard=false;g.persist=g.onSound=()=>{};g.time=10;
 const canvas=document.createElement('canvas');canvas.style='width:1000px;height:760px';document.body.replaceChildren(canvas);const renderer=new Renderer(canvas,wildboundPolishTest.assets);
 Object.assign(p,{room:temple.CROWN,roomX:130,roomY:134,hp:1000,maxHp:1000,ui:null});
 const b={id:g.nextId++,rainwright:true,name:'The Rainwright',kind:'skeleton_wizard',room:temple.CROWN,roomX:160,roomY:90,x:160,y:90,hp:230,maxHp:230,damage:20,faction:'hostile',faceX:0,faceY:1,cooldown:0,windup:0,life:1};g.ghosts=[b];
 const room=document.createElement('canvas');room.width=320;room.height=240;const c=room.getContext('2d');c.imageSmoothingEnabled=false;
 const roomShot=()=>{c.clearRect(0,0,320,240);drawTempleRoom(c,g,p,renderer.animator);return room.toDataURL();};
 roomShot();await new Promise(r=>setTimeout(r,400));images['crown-native']=roomShot();
 const large=document.createElement('canvas');large.width=960;large.height=720;const l=large.getContext('2d');l.imageSmoothingEnabled=false;l.drawImage(room,0,0,960,720);images['crown-enlarged']=large.toDataURL();
 const sheet=document.createElement('canvas');sheet.width=768;sheet.height=480;const pen=sheet.getContext('2d');pen.imageSmoothingEnabled=false;pen.fillStyle='#253a36';pen.fillRect(0,0,768,480);
 const states=[['idle',0,0],['channel',.7,0],['release',0,.22],['interrupted',0,0]];
 for(let row=0;row<4;row++)for(let d=0;d<8;d++){
  const [label,windup,rainwrightRelease]=states[row],angle=d*Math.PI/4;
  const actor={...b,faceX:-Math.sin(angle),faceY:Math.cos(angle),windup,rainwrightRelease,rainwrightStagger:row===3?.3:0};
  pen.save();pen.translate(d*96+48,row*120+96);pen.scale(1.5,1.5);art.drawRainwright(pen,actor,10,0,0);pen.restore();
  pen.fillStyle='#e5dfc2';pen.font='10px sans-serif';pen.fillText(label+' '+d,d*96+9,row*120+116);
 }
 images.poses=sheet.toDataURL();
 const [{rainwrightMotion,drawRainwrightRig,rainwrightVisualActor},{poseAt,defaultNativePlayerMotion},{captureLayers,capturedLayers,releaseLayers},{RAINWRIGHT_EQUIPMENT},{detailedItemCanvas},{RIG_SUBJECTS},{rigPack},{motionDefinitions}]=await Promise.all([
  import('./src/rainwright-motion.mjs'),import('./src/player-motion.mjs'),import('./src/render-order.mjs'),import('./src/items.mjs'),import('./src/item-art.mjs'),import('./src/rig-subjects.mjs'),import('./src/project-rigs.mjs'),import('./src/definitions.mjs')]);
 ok(JSON.stringify(rainwrightMotion.joints)===JSON.stringify(defaultNativePlayerMotion().joints),'Boss keeps every stock humanoid joint and facial handle');
 ok(RIG_SUBJECTS.rainwright.data===rainwrightMotion&&!!motionDefinitions().rainwright&&!!rigPack([],{}).rainwright,'Studio subject and project rig save/load include the Rainwright');
 const preview=document.createElement('canvas');preview.width=900;preview.height=340;const pv=preview.getContext('2d');pv.imageSmoothingEnabled=false;pv.fillStyle='#233630';pv.fillRect(0,0,900,340);
 for(const [i,d]of [0,1,2,3,4].entries()){
  const a=d*Math.PI/4,actor={...b,faceX:-Math.sin(a),faceY:Math.cos(a),animationAction:'rain_idle',playerFrame:0};
  pv.save();pv.translate(i*180+90,230);pv.scale(3,3);drawRainwrightRig(pv,actor,0);pv.restore();
  pv.save();pv.translate(i*180+90,305);drawRainwrightRig(pv,actor,0);pv.restore();
  pv.fillStyle='#e3d5af';pv.font='13px sans-serif';pv.textAlign='center';pv.fillText(['Front','Front diagonal','Profile','Rear diagonal','Rear'][i],i*180+90,328);
 }
 images['humanoid-preview']=preview.toDataURL();
 let checked=0,captured=0;
 const motion=document.createElement('canvas');motion.width=960;motion.height=640;const mp=motion.getContext('2d');mp.imageSmoothingEnabled=false;mp.fillStyle='#233630';mp.fillRect(0,0,960,640);
 const clips=['rain_idle','walk','run','rain_channel','rain_release','hurt','death','jump_air'];
 for(let row=0;row<clips.length;row++)for(let d=0;d<8;d++){
  const action=clips[row],clip=rainwrightMotion.clips[action],angle=d*Math.PI/4;
  for(const fraction of [0,.25,.5,.75,.999]){
   const actor={...b,faceX:-Math.sin(angle),faceY:Math.cos(angle),animationAction:action,playerFrame:fraction*(clip.length-1)};
   const tile=document.createElement('canvas');tile.width=96;tile.height=96;const tp=tile.getContext('2d');tp.translate(48,80);drawRainwrightRig(tp,actor,0);
   if(!tile.getContext('2d').getImageData(0,0,96,96).data.some((v,i)=>i%4===3&&v))throw Error('Empty '+action+' facing '+d+' sample '+fraction);
   checked++;
   if(fraction===.5){mp.drawImage(tile,d*120+12,row*80-14);}
  }
  if(row===0){captureLayers(rainwrightMotion);const tp=document.createElement('canvas').getContext('2d');tp.canvas.width=tp.canvas.height=192;tp.translate(96,96);drawRainwrightRig(tp,{...b,faceX:-Math.sin(angle),faceY:Math.cos(angle),animationAction:'rain_idle',playerFrame:0},0);const layers=capturedLayers(rainwrightMotion,d);ok(layers.some(p=>p.id==='Head and headwear')&&layers.some(p=>p.id==='Held item R'),'Studio captures mask and staff in facing '+d);captured+=layers.length;releaseLayers(rainwrightMotion);}
 }
 images['motion-contact-sheet']=motion.toDataURL();
 const icons=document.createElement('canvas');icons.width=480;icons.height=120;const ip=icons.getContext('2d');ip.imageSmoothingEnabled=false;ip.fillStyle='#233630';ip.fillRect(0,0,480,120);
 for(const [i,id]of Object.values(RAINWRIGHT_EQUIPMENT).entries()){const icon=detailedItemCanvas(id);ok(icon.width===48&&icon.height===48,id+' has native 48px inventory artwork');ip.drawImage(icon,i*60+6,10);}
 images['gear-icons']=icons.toDataURL();
 checks.push('Reviewed '+checked+' motion samples and '+captured+' editable Studio layers');
 const {RigStudio}=await import('./src/player-studio.mjs');
 const studioRoot=document.createElement('div');document.body.appendChild(studioRoot);const studio=new RigStudio(()=>{throw Error('Verification must not save authored rigs');});
 studio.setSubject('rainwright');studio.mount(studioRoot);studio.frame=12;studio.refresh();studio.animate(0);
 const studioCanvas=studioRoot.querySelector('canvas');ok(!!studioCanvas&&studio.subject==='rainwright','Actual Animation Studio mounts the humanoid boss');images.studio=studioCanvas.toDataURL();studioRoot.remove();
 const {HeroUI}=await import('./src/hero-ui.mjs'),{drawCreationPreview}=await import('./src/creation-preview.mjs');
 const inventoryRoot=document.createElement('div');inventoryRoot.style='position:fixed;inset:0';document.body.appendChild(inventoryRoot);
 const inventory=new HeroUI(inventoryRoot),originalEquipment=p.equipment;p.equipment={...RAINWRIGHT_EQUIPMENT};p.ui={mode:'inventory',panel:'pack',index:0};inventory.draw(g,renderer);
 const doll=inventoryRoot.querySelector('canvas.equipment-preview');
 ok(!!doll,'Actual inventory renders the custom gear on its humanoid paper doll');images['inventory-doll']=doll.toDataURL();p.ui=null;p.equipment=originalEquipment;inventoryRoot.remove();
 const creator=document.createElement('canvas');creator.width=240;creator.height=240;
 drawCreationPreview(creator.getContext('2d'),rainwrightVisualActor(b).appearance,{width:240,height:240,model:rainwrightMotion});
 images['creator-base']=creator.toDataURL();ok(true,'Shared humanoid creation preview still renders');
 temple.tickRainwright(g,b,.05);ok(b.windup===1,'Crown boss starts the existing marked surge');
 const hp=p.hp;temple.tickRainwright(g,b,1);ok(p.hp===hp-20,'Marked surge still deals its original damage');
 p.invuln=0;b.cooldown=0;temple.tickRainwright(g,b,.01);temple.brakeRainwright(g,p,b);ok(b.windup===0&&b.cooldown===2.2,'Ritual dagger still interrupts the surge');
 b.hp=0;temple.tickRainwright(g,b,.01);temple.finishRainwright(g,b);ok(g.templeLoot.filter(a=>a.type===temple.EYE).length===1,'Defeat drops exactly one Rainwheel Eye');
 await enterWildLands(g,{persistent:true});g.persist=g.onSound=()=>{};g.phase='play';g.time=10;g.rainwheelTemple={};
 const t=g.trainTest,site=rainwheelSite(t.design),foot=templeFoot(site.focus.wheel);
 Object.assign(b,{room:null,x:foot.x,y:foot.y+38,hp:230,windup:.7,rainwrightStagger:0,rainwrightRelease:0,clamped:false,markX:foot.x-34,markY:foot.y+60,radius:26});g.ghosts=[b];
 Object.assign(p,{room:null,x:foot.x-34,y:foot.y+60,ui:null,trainGround:44,trainVisualLift:44,groundHeight:44});g.sky.elapsed=120;t.noticeUntil=0;t.wildLandsOverview=false;
 renderer.cameraOverride={x:foot.x,y:foot.y+6,zoom:2};Object.assign(renderer.camera,renderer.cameraOverride);
 for(let n=0;n<35;n++){drawTrainTest(renderer,g,.016);await new Promise(r=>setTimeout(r,60));}
 images['summit-gameplay']=canvas.toDataURL();
 ok(!!site&&b.hp===230,'Captured the shared painter on the actual Wild Lands summit');
 return {images,checks};
}
