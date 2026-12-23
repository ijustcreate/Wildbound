const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-wardrobe-portal-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),120000);
 try{
  await w.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','narnia-portal-edge');fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  fs.writeFileSync(path.join(output,'report.json'),JSON.stringify({checks:result.checks,images:result.images.map(i=>i.name),metrics:result.metrics,errors,base},null,2));console.log(JSON.stringify({checks:result.checks,images:result.images.map(i=>i.name),metrics:result.metrics,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {trainPrompt,trainWorldBlocked}=await import('./src/train-test.mjs');
 const {wardrobeRoomState,wardrobeMagicActive,insideWardrobe,WARDROBE_HANDLE,WARDROBE_TEST_SWITCH,WARDROBE_ARRIVAL,WARDROBE_SOUTH_DOOR}=await import('./src/wardrobe-room-runtime.mjs');
 const {WARDROBE_ROOM}=await import('./src/wardrobe-room-layout.mjs');
 const {preloadWardrobeRoomAssets,wardrobeRoomAssetsReady}=await import('./src/wardrobe-room-art.mjs');
 const {wardrobeSunlightReady}=await import('./src/wardrobe-sunlight.mjs');
 const {WARDROBE_WILDS_SITE,WARDROBE_TUMNUS,wardrobeWildsPortalVisible}=await import('./src/wardrobe-wilds-site.mjs');
 const {wardrobeLucyPosition,wardrobeLucyLocation}=await import('./src/wardrobe-lucy.mjs');
 const {npcDialogueView}=await import('./src/npc-quests.mjs');
 const {give,count,equip}=await import('./src/items.mjs');
 const {WARDROBE_COATS,WARDROBE_MOTHBALLS,wardrobeCoatMask,wardrobeFloorLoot}=await import('./src/wardrobe-loot.mjs');
 const {wardrobeCoatSway}=await import('./src/wardrobe-loot-art.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Winter explorer');g.start();g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const c=document.createElement('canvas');c.width=960;c.height=700;c.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 await preloadWardrobeRoomAssets();await new Promise(resolve=>setTimeout(resolve,60));
 const metrics={},checks=[],images=[],ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 function place(x,y){Object.assign(p,{x,y,room:null,ui:null,consumeInput:false,trainRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,jumpHeight:0,jumpVelocity:0,groundHeight:0,sink:0});}
 function tick(n,input={}){for(let i=0;i<n;i++)g.update(.05,{keyboard:input});}
 function press(){tick(1,{});tick(1,{interact:true});tick(1,{});}
 async function capture(name,exterior=false){r.cameraOverride=exterior?{x:WARDROBE_WILDS_SITE.x,y:WARDROBE_WILDS_SITE.y+25,zoom:1.7}:null;r.trainScene=null;r.draw(g,.016);await new Promise(resolve=>setTimeout(resolve,60));r.trainScene=null;r.draw(g,.016);images.push({name,data:c.toDataURL('image/png')});}
 const {drawSquarePortalRim}=await import('./src/square-portal-rim.mjs');
 const {wildLandsTrailDistance,wildLandsPathAt}=await import('./src/wild-lands-geography.mjs');
 const probe=document.createElement('canvas');probe.width=probe.height=160;const pen=probe.getContext('2d',{willReadFrequently:true});
 const sample=time=>{pen.clearRect(0,0,160,160);pen.save();pen.translate(80,127);drawSquarePortalRim(pen,time);pen.restore();return pen.getImageData(0,0,160,160).data;};
 const a=sample(.15),b=sample(.83),px=(data,x,y)=>data[(y*160+x)*4+3];
 ok('animated raster leaves whole 64 x 64 doorway center transparent',Array.from({length:64},(_,j)=>Array.from({length:64},(_,i)=>px(a,i+48,j+48)===0)).every(row=>row.every(Boolean)));
 ok('all four square corners have bright rim pixels',[[40,40],[120,40],[40,120],[120,120]].every(([x,y])=>Array.from({length:7},(_,dy)=>Array.from({length:7},(_,dx)=>px(a,x+dx-3,y+dy-3)>190)).flat().some(Boolean)));
 ok('edge visibly moves and pulses over time',a.reduce((n,v,i)=>n+(i%4===3&&Math.abs(v-b[i])>40),0)>120);
 const times=(changing)=>{const values=[];for(let i=0;i<120;i++){const t=performance.now();drawSquarePortalRim(pen,changing?i*.055:1);values.push(performance.now()-t);}values.sort((a,b)=>a-b);return {median:values[60],p95:values[113]};};metrics.rimFixed=times(false);metrics.rimAnimating=times(true);
 ok('native loaded all attic sprites and light textures',wardrobeRoomAssetsReady()&&wardrobeSunlightReady());
 place(WARDROBE_WILDS_SITE.x,WARDROBE_WILDS_SITE.y+30);g.sky.elapsed=30;
 ok('day portal actually has native interact prompt',/Enter wardrobe world/i.test(trainPrompt(g,p)));await capture('01-day-portal',true);
 ok('new clearing is off trail, and arrival farther into snow',wildLandsTrailDistance(WARDROBE_WILDS_SITE.x,WARDROBE_WILDS_SITE.y)>200&&!wildLandsPathAt(WARDROBE_WILDS_SITE.x,WARDROBE_WILDS_SITE.y)&&!wildLandsPathAt(WARDROBE_WILDS_SITE.arrival.x,WARDROBE_WILDS_SITE.arrival.y));
 g.time+=.7;await capture('01b-day-portal-pulse',true);
 place(WARDROBE_WILDS_SITE.x-95,WARDROBE_WILDS_SITE.y+30);tick(1,{portal:true});await capture('01c-storage-comparison',true);tick(1,{});tick(1,{portal:true});tick(1,{});place(WARDROBE_WILDS_SITE.x,WARDROBE_WILDS_SITE.y+30);
 g.sky.elapsed=350;ok('night portal absent and cannot enter',!wardrobeWildsPortalVisible(g)&&!/Enter wardrobe world/i.test(trainPrompt(g,p)));await capture('02-night-clearing',true);
 g.sky.elapsed=30;press();ok('actual standard interact enters independent room',t.design.activeRoom===WARDROBE_ROOM&&p.wildLandsRoom===WARDROBE_ROOM);
 const s=wardrobeRoomState(g);s.roomMinutes=720;
 ok('arrived inside open wood-backed wardrobe, Lucy hidden',s.doorsOpen&&!s.lucyRevealed&&!wardrobeMagicActive(g));await capture('03-attic-arrival');ok('room native walk zoom equals Wilds',r.camera.zoom===1);
 ok('exact four coats and three floor mothballs',wardrobeCoatMask(g)===0&&wardrobeFloorLoot(g).length===3);
 const start=p.y;tick(6,{y:1});ok('actual movement steps out of wardrobe',p.y>start+20);
 ok('close prompt from front',/Close wardrobe doors/i.test(trainPrompt(g,p)));press();tick(6);
 ok('closing door reveals Lucy',!s.doorsOpen&&s.lucyRevealed);await capture('04-lucy-revealed');
 place(WARDROBE_SOUTH_DOOR.x,WARDROBE_SOUTH_DOOR.y-12);ok('locked exit interact prompt',/Try south door/i.test(trainPrompt(g,p)));press();ok('door rattle leaves room unchanged and says locked',g.log[0]==='Locked.'&&s.southRattleAt>=t.time-.2&&t.design.activeRoom===WARDROBE_ROOM);await capture('04b-locked-door');
 place(WARDROBE_HANDLE.x,WARDROBE_HANDLE.y);press();tick(6);
 place(WARDROBE_HANDLE.x,WARDROBE_HANDLE.y+12);tick(7,{y:-1,jump:true});ok('native jump rises while approaching wardrobe',p.jumpHeight>0);tick(3,{y:-1});tick(16);ok('jump carries player inside cabinet',insideWardrobe(p)&&p.jumpHeight===0);
 place(WARDROBE_ARRIVAL.x+32,WARDROBE_ARRIVAL.y-6);press();tick(6);ok('can close the wardrobe while inside',!s.doorsOpen);await capture('04c-inside-closed');press();tick(6);ok('can open the same closed wardrobe from inside',s.doorsOpen);
 s.roomMinutes=720;const coat=WARDROBE_COATS[2];place(coat.x,coat.y-8);ok('native interact lists real hanging coat',/Cream fur coat/.test(trainPrompt(g,p)));press();ok('coat actually entered explorer inventory and disappeared',count(p,coat.type)===1&&wardrobeCoatMask(g)===4);
 const index=p.inventory.findIndex(i=>i.type===coat.type);ok('coat is equippable real chest gear',equip(p,index,'chest')&&p.equipment.chest===coat.type);await capture('04d-wearing-coat');
 const moth=WARDROBE_MOTHBALLS[0];place(moth.x,moth.y);ok('mothball pickup has native prompt',/Mothball/.test(trainPrompt(g,p)));press();ok('mothball entered inventory and vanished',count(p,'mothball')===1&&wardrobeFloorLoot(g).length===2);

 place(wardrobeLucyPosition.x,wardrobeLucyPosition.y+26);press();ok('actual NPC interact opens dialogue',p.ui?.wardrobeLucy);
 ok('Lucy startled and asks origin',/hiding|startled/i.test(npcDialogueView(g,p).text));g.inventoryAction(p,'lucy:snow');g.inventoryAction(p,'lucy:accept');ok('Lucy asks for real ice',s.lucyQuestOffered);
 give(p.inventory,'raw_ice',2);g.inventoryAction(p,'lucy:ice');ok('quest hand-in uses one ice and mentions siblings',count(p,'raw_ice')===1&&s.lucyQuestComplete&&/brothers and sister/.test(npcDialogueView(g,p).text));g.inventoryAction(p,'close');
 const beforeLucy={...wardrobeLucyLocation(g)};place(8180,5500);tick(260);const afterLucy=wardrobeLucyLocation(g);ok('Lucy walks after first conversation',Math.hypot(afterLucy.x-beforeLucy.x,afterLucy.y-beforeLucy.y)>10);
 place(WARDROBE_HANDLE.x,WARDROBE_HANDLE.y);if(s.doorsOpen){press();tick(6);}s.roomMinutes=840;await capture('05-sunlit-reveal');
 s.roomMinutes=920;ok('after 15:00 natural portal off',!wardrobeMagicActive(g));await capture('06-after-light');
 place(WARDROBE_TEST_SWITCH.x,WARDROBE_TEST_SWITCH.y+22);press();ok('physical test button enables portal outside hours',wardrobeMagicActive(g));
 place(WARDROBE_HANDLE.x,WARDROBE_HANDLE.y);press();tick(6);ok('opens magical snowy inside',s.doorsOpen&&wardrobeMagicActive(g));await capture('07-snow-portal');
 ok('outer walls remain solid even during magic',trainWorldBlocked(g,7770,5300,7)&&trainWorldBlocked(g,8008,5590,7));
 place(WARDROBE_ARRIVAL.x,WARDROBE_ARRIVAL.y);ok('inside prompt is go through',/Go through the wardrobe/i.test(trainPrompt(g,p)));press();
 ok('actual input returns to the exact clearing outside portal',!t.design.activeRoom&&p.x===WARDROBE_WILDS_SITE.arrival.x&&p.y===WARDROBE_WILDS_SITE.arrival.y);await capture('08-returned',true);
 return {checks,images,metrics};
}

