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
  const output=path.join(root,'test-output','wardrobe-portal');fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,images:result.images.map(i=>i.name),errors}));clearTimeout(timer);app.exit(errors.length?1:0);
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
 const {wardrobeLucyPosition,wardrobeLucyLocation,wardrobeLucySpeech,wardrobeLucyRigActor,drawWardrobeLucyPortrait,LUCY_RENDER_SIZE}=await import('./src/wardrobe-lucy.mjs');
 const {npcDialogueView}=await import('./src/npc-quests.mjs');
 const {give,count,equip}=await import('./src/items.mjs');
 const {WARDROBE_COATS,WARDROBE_MOTHBALLS,wardrobeCoatMask,wardrobeFloorLoot}=await import('./src/wardrobe-loot.mjs');
 const {wardrobeCoatSway}=await import('./src/wardrobe-loot-art.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Winter explorer');g.start();g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const c=document.createElement('canvas');c.width=960;c.height=700;c.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 await preloadWardrobeRoomAssets();await new Promise(resolve=>setTimeout(resolve,60));
 const checks=[],images=[],ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 function place(x,y){Object.assign(p,{x,y,room:null,ui:null,consumeInput:false,trainRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,jumpHeight:0,jumpVelocity:0,groundHeight:0,sink:0});}
 function tick(n,input={}){for(let i=0;i<n;i++)g.update(.05,{keyboard:input});}
 function press(){tick(1,{});tick(1,{interact:true});tick(1,{});}
 async function capture(name,exterior=false){r.cameraOverride=exterior?{x:WARDROBE_WILDS_SITE.x,y:WARDROBE_WILDS_SITE.y+25,zoom:1.7}:null;r.trainScene=null;r.draw(g,.016);await new Promise(resolve=>setTimeout(resolve,60));r.trainScene=null;r.draw(g,.016);images.push({name,data:c.toDataURL('image/png')});}
 ok('native loaded all attic sprites and light textures',wardrobeRoomAssetsReady()&&wardrobeSunlightReady());
 place(WARDROBE_WILDS_SITE.x,WARDROBE_WILDS_SITE.y+30);g.sky.elapsed=30;
 ok('day portal actually has native interact prompt',/Enter wardrobe world/i.test(trainPrompt(g,p)));await capture('01-day-portal',true);
 g.sky.elapsed=350;ok('night portal absent and cannot enter',!wardrobeWildsPortalVisible(g)&&!/Enter wardrobe world/i.test(trainPrompt(g,p)));await capture('02-night-clearing',true);
 place(WARDROBE_TUMNUS.x,WARDROBE_TUMNUS.y+28);
 ok('Tumnus remains talkable when the gate is closed at night',/TALK TO MR TUMNUS/i.test(trainPrompt(g,p)));
 press();ok('night greeting gives actual dawn timing in character',p.ui?.wardrobeTumnus&&/dawn.+minute/i.test(npcDialogueView(g,p).text));
 g.inventoryAction(p,'close');place(WARDROBE_WILDS_SITE.x,WARDROBE_WILDS_SITE.y+30);
 g.sky.elapsed=30;press();ok('actual standard interact enters independent room',t.design.activeRoom===WARDROBE_ROOM&&p.wildLandsRoom===WARDROBE_ROOM);
 const s=wardrobeRoomState(g);s.roomMinutes=720;
 ok('arrived inside open wood-backed wardrobe, Lucy hidden',s.doorsOpen&&!s.lucyRevealed&&!wardrobeMagicActive(g));await capture('03-attic-arrival');ok('room native walk zoom equals Wilds',r.camera.zoom===1);
 ok('exact four coats and three floor mothballs',wardrobeCoatMask(g)===0&&wardrobeFloorLoot(g).length===3);
 const start=p.y;tick(6,{y:1});ok('actual movement steps out of wardrobe',p.y>start+20);
 ok('close prompt from front',/Close wardrobe doors/i.test(trainPrompt(g,p)));press();tick(6);
 ok('closing door reveals Lucy',!s.doorsOpen&&s.lucyRevealed);await capture('04-lucy-revealed');
 const {directionVector}=await import('./src/player-motion.mjs');
 const {PLAYER_RENDER_SIZE}=await import('./src/render-settings.mjs');
 const {DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
 const review=document.createElement('canvas');review.width=640;review.height=320;
 const rc=review.getContext('2d');rc.imageSmoothingEnabled=false;
 const sample=document.createElement('canvas');sample.width=96;sample.height=96;
 const sc=sample.getContext('2d');sc.imageSmoothingEnabled=false;
 const painted=(actor,size)=>{sc.clearRect(0,0,96,96);r.animator.draw(sc,{...actor,x:48,y:72},g.time,size);let x1=96,y1=96,x2=0,y2=0;const bytes=sc.getImageData(0,0,96,96).data;for(let y=0;y<96;y++)for(let x=0;x<96;x++)if(bytes[(y*96+x)*4+3]>40){x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y);}return {height:y2-y1+1,range:[x1,y1,x2,y2],signature:sample.toDataURL('image/png')};};
 const base=wardrobeLucyRigActor(g),adult=painted({...base,id:'adult-measurement',appearance:{...DEFAULT_APPEARANCE}},PLAYER_RENDER_SIZE);
 const kid=painted(base,LUCY_RENDER_SIZE);
 ok('Lucy native child size '+kid.height+'px vs '+adult.height+'px adult',kid.height/adult.height>=.68&&kid.height/adult.height<=.86);
 const signatures=new Set();
 for(let d=0;d<8;d++){
  const [faceX,faceY]=directionVector(d),actor={...base,id:'lucy-review-'+d,faceX,faceY};
  const idle=painted(actor,LUCY_RENDER_SIZE);signatures.add(idle.signature);
  rc.drawImage(sample,16,26,64,64,d*80,0,80,80);
  const walk=painted({...actor,animationAction:'walk',moving:true,walking:true,step:1.5},LUCY_RENDER_SIZE);
  ok('native Lucy walk differs from idle facing '+d,idle.signature!==walk.signature);
  rc.drawImage(sample,16,26,64,64,d*80,80,80,80);
 }
 ok('Lucy native eight distinct direction renders',signatures.size===8);
 const port=document.createElement('canvas');port.width=140;port.height=180;
 const pc=port.getContext('2d');ok('native Lucy portrait draws same player rig',drawWardrobeLucyPortrait(pc,140,180));const portraitPixels=pc.getImageData(0,0,140,180).data;let top=180,bottom=0,left=140,right=0;for(let y=0;y<180;y++)for(let x=0;x<140;x++)if(portraitPixels[(y*140+x)*4+3]>40){top=Math.min(top,y);bottom=Math.max(bottom,y);left=Math.min(left,x);right=Math.max(right,x);}ok('native Lucy portrait full body remains within border',top>2&&bottom<179&&left>2&&right<139&&bottom-top>55);
 rc.drawImage(port,15,156,112,144);painted({...base,id:'kid-compare'},LUCY_RENDER_SIZE);rc.drawImage(sample,16,26,64,64,184,168,128,128);
 painted({...base,id:'adult-compare',appearance:{...DEFAULT_APPEARANCE}},PLAYER_RENDER_SIZE);rc.drawImage(sample,16,26,64,64,322,168,128,128);
 images.push({name:'04f-lucy-native-rig',data:review.toDataURL('image/png')});
 
 const revealedY=p.y;tick(8,{y:1});ok('actual movement unlocked immediately after Lucy reveal',p.y>revealedY+25&&!p.ui);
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
 
 // Reopen an explicit dialog, simulate a stale location without clearing ui,
 // and verify actual movement resumes before Lucy walks her scenic route.
 const firstLucy=wardrobeLucyLocation(g);place(firstLucy.x,firstLucy.y+26);press();
 ok('Lucy opens only an explicit quest-complete conversation',p.ui?.wardrobeLucy);
 p.x=7860;p.y=5450;const staleX=p.x;tick(10,{x:1});
 ok('stale conversation no longer freezes player while Lucy departs',p.x>staleX+25&&!p.ui&&!p.consumeInput);
 const beforeLucy={...wardrobeLucyLocation(g)};let heard=false,moved=0,last=beforeLucy;
 for(let i=0;i<360;i++){
  const q=wardrobeLucyLocation(g);if(i%40===0){place(q.x+38,q.y+28);}
  const previous=p.x;tick(1,{x:i%40<20?.45:-.45});moved+=Math.abs(p.x-previous);
  if(!heard&&wardrobeLucySpeech(g)){heard=true;await capture('04e-lucy-world-speech');}
  if(p.ui)throw Error('Ambient speech incorrectly opened a modal');
 }
 const afterLucy=wardrobeLucyLocation(g);
 ok('Lucy walks while player retains actual free movement',Math.hypot(afterLucy.x-beforeLucy.x,afterLucy.y-beforeLucy.y)>10&&moved>100);
 ok('Lucy speaks occasional local world dialogue without a modal',heard&&!p.ui);
 
 place(WARDROBE_HANDLE.x,WARDROBE_HANDLE.y);if(s.doorsOpen){press();tick(6);}s.roomMinutes=840;await capture('05-sunlit-reveal');
 s.roomMinutes=920;ok('after 15:00 natural portal off',!wardrobeMagicActive(g));await capture('06-after-light');
 place(WARDROBE_TEST_SWITCH.x,WARDROBE_TEST_SWITCH.y+22);press();ok('physical test button enables portal outside hours',wardrobeMagicActive(g));
 place(WARDROBE_HANDLE.x,WARDROBE_HANDLE.y);press();tick(6);ok('opens magical snowy inside',s.doorsOpen&&wardrobeMagicActive(g));await capture('07-snow-portal');
 ok('outer walls remain solid even during magic',trainWorldBlocked(g,7770,5300,7)&&trainWorldBlocked(g,8008,5590,7));
 place(WARDROBE_ARRIVAL.x,WARDROBE_ARRIVAL.y);ok('inside prompt is go through',/Go through the wardrobe/i.test(trainPrompt(g,p)));press();
 ok('actual input returns to the exact clearing outside portal',!t.design.activeRoom&&p.x===WARDROBE_WILDS_SITE.arrival.x&&p.y===WARDROBE_WILDS_SITE.arrival.y);await capture('08-returned',true);
 return {checks,images};
}

