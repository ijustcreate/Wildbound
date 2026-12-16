const {app,BrowserWindow}=require('electron');
const {mkdirSync,mkdtempSync,readFileSync,writeFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const {tmpdir}=require('node:os');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const base=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const output=path.resolve(root,process.env.WILDBOUND_HALLOWEEN_OUTPUT||'test-output/halloween-town');
const baseline=process.env.WILDBOUND_HALLOWEEN_BASELINE==='1';
const core=['holiday-world','holiday-layout','holiday-town-art','npc-dialogue-ui','train-test','player-motion','bat-motion','enemy-species-combat'];
const rebuilt=['halloween-town-layout','halloween-scene-art','halloween-resident-art','halloween-ground-art'];
const fingerprint=()=>Object.fromEntries([...core,...(baseline?[]:rebuilt)].map(name=>[name,
 createHash('sha256').update(readFileSync(path.join(base,'src',name+'.mjs'))).digest('hex')]));
mkdirSync(output,{recursive:true});
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-halloween-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1240,height:800,useContentSize:true,
  webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',message=>{if(message.level==='error')errors.push(message.message);});
 try{
  const version=JSON.parse(readFileSync(path.join(base,'package.json'),'utf8')).version,runtimeHashes=fingerprint();
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  const {images,checks,visits,cast,failure}=await win.webContents.executeJavaScript(`(${verify})(${baseline})`);
  for(const [name,data]of Object.entries(images))writeFileSync(path.join(output,name+'.png'),Buffer.from(data,'base64'));
  const changed=JSON.stringify(runtimeHashes)!==JSON.stringify(fingerprint());
  const report={base,version,muted:win.webContents.isAudioMuted(),baseline,runtimeHashes,checks,visits,cast,errors,
   failure:failure||(changed?'Runtime modules changed during capture.':undefined)};
  writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
  app.exit(report.failure||errors.length?1:0);
 }catch(error){console.error(error.stack);app.exit(1);}
});

async function verify(baseline){
 const images={},checks=[],visits=[],cast=[];
 const check=(condition,message)=>{if(!condition)throw Error(message);checks.push(message);};
 try{
  await wildboundBoot.ready;
  const frame=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=()=>0;
  await new Promise(resolve=>frame(resolve));
  const {Game}=await import('./src/core.mjs');
  const {Renderer}=await import('./src/render.mjs');
  const {HeroUI}=await import('./src/hero-ui.mjs');
  const {enterWildLands}=await import('./src/wild-lands.mjs');
  const {HOLIDAY_ARRIVAL,HOLIDAY_BOUNDS,HOLIDAY_DOORS,HOLIDAY_EXIT,holidayDoorArrival,holidayWorldBlocked}=await import('./src/holiday-layout.mjs');
  const {holidayResidents,holidayPrompt}=await import('./src/holiday-world.mjs');
  const {npcDialogueView}=await import('./src/npc-quests.mjs');
  const room='holiday-halloween';
  const art=baseline?null:await import('./src/halloween-resident-art.mjs');
  const visitors=baseline?null:await import('./src/holiday-visitor-art.mjs');
  const town=baseline?null:await import('./src/halloween-town-layout.mjs');
  const {holidayWorldPoint}=baseline?await import('./src/holiday-size.mjs').catch(()=>({holidayWorldPoint:(_,p)=>p})):
   await import('./src/holiday-size.mjs');
  const world=point=>holidayWorldPoint(room,point);
  const sites=(baseline?[
   {id:'door-arrival',...HOLIDAY_ARRIVAL}, {id:'lantern-lane',x:7743,y:5100},
   {id:'oven-lane',x:8084,y:5115}, {id:'north-orchard',x:7700,y:4830}, {id:'northern-woods',x:7960,y:4790},
  ]:town.HALLOWEEN_QA_STOPS).map(world);
  const tools=wildboundPolishTest;
  const game=new Game(()=>.456,{deferWorld:true});
  const player=game.addPlayer('keyboard','Lantern visitor');
  game.openingBoard=false;game.persist=()=>{};game.spriteLibrary=tools.assets.library;
  check(enterWildLands(game,{persistent:true}).ok,'Opened the normal Wild Lands.');
  const train=game.trainTest;
  train.terrainStream?.worker.terminate();delete train.terrainStream;
  Object.assign(train,{streamDisabled:true,preparing:false,noticeUntil:0});
  game.sky.elapsed=344;tools.game=game;tools.show('play');
  const renderer=new Renderer(document.querySelector('#game-canvas'),tools.assets);
  renderer.cameraZoomFloor=.25;tools.renderer=renderer;
  const uiRoot=document.createElement('div');document.body.append(uiRoot);
  const ui=new HeroUI(uiRoot);
  const step=(input={})=>game.update(.035,{keyboard:input});
  const interact=()=>{step();step({interact:true});step();};
  const door=HOLIDAY_DOORS.find(candidate=>candidate.room===room);
  Object.assign(player,holidayDoorArrival(door));
  check(holidayPrompt(game,player)==='Open door · Halloween Town','The original pumpkin door advertises Halloween Town.');
  interact();
  check(player.wildLandsRoom===room&&train.design.activeRoom===room,'Real Interact opens the pumpkin door and enters the dedicated world.');
  const residents=holidayResidents(game),bat=game.enemies.find(actor=>actor.kind==='bat'&&actor.holidayTown===room);
  check(residents.some(actor=>actor.id==='ember-keeper')&&residents.some(actor=>actor.id==='cobweb-baker'),
   'Cinder and Nettle retain their original resident IDs.');
  check(bat?.hp>0&&bat.damage>0&&bat.state==='hunt','A live hostile bat is present in the wood.');

  const capture=(id,p={x:player.x,y:player.y},zoom=1.18)=>{
   renderer.cameraOverride={x:p.x,y:p.y-24,zoom};renderer.trainScene=null;
   if(game.portalTransition)game.portalTransition.at=performance.now()-1000;
   renderer.draw(game,.035,{sealCapture:true});
   images[id]=renderer.canvas.toDataURL().split(',')[1];
  };
  capture('00-halloween-town-wide',{x:7900,y:5019},.55);
  const near=world({x:HOLIDAY_BOUNDS.left,y:HOLIDAY_BOUNDS.top});
  const far=world({x:HOLIDAY_BOUNDS.right,y:HOLIDAY_BOUNDS.bottom});
  const bounds={left:near.x,top:near.y,right:far.x,bottom:far.y};
  const blocked=(x,y,r)=>holidayWorldBlocked(room,x,y,r)||game.blocked(x,y,r,false,false,false,14,0,false,player);
  const walk=(target,id)=>{
   const from={x:player.x,y:player.y};
   const route=walkingRoute(bounds,from,target,blocked);
   check(route.length>0,'A clear foot path reaches '+id+'.');
   let meters=0;
   for(const point of route){
    const origin={x:player.x,y:player.y};
    for(let i=0;i<25;i++){
     const dx=point.x-player.x,dy=point.y-player.y,distance=Math.hypot(dx,dy);
     if(distance<5.8)break;
     step({x:dx/distance,y:dy/distance});
    }
    meters+=Math.hypot(player.x-origin.x,player.y-origin.y);
   }
   step();
   const delta=Math.hypot(player.x-target.x,player.y-target.y);
   visits.push({id,requested:target,x:player.x,y:player.y,walk:meters,offset:delta});
   check(delta<26&&player.hp>0&&player.wildLandsRoom===room,'Normal movement reaches '+id+' on foot.');
  };
  check(sites?.length===5,'Five district camera stops are available.');
  for(const site of sites){
   walk(site,site.id);capture('district-'+site.id,site,site.zoom||1.12);
  }
  if(town){
   const batwood=sites.find(site=>site.id==='batwood');
   const bats=()=>game.enemies.filter(actor=>actor.kind==='bat'&&actor.holidayTown===room&&actor.hp>0);
   const lunging=()=>bats().find(actor=>['windup','active'].includes(actor.speciesCombat?.phase));
   for(let i=0;i<55&&!lunging();i++)step();
   const batwoodEdge=world({x:7900,y:town.BATWOOD_EDGE}).y;
   check(batwood.y<batwoodEdge&&lunging(),'A Batwood bat uses its native attack inside the wood.');
   capture('batwood-native-windup',batwood,1.55);
   walk(sites.find(site=>site.id==='lantern-square'),'Lantern Square after Batwood');
   const safeHealth=player.hp;
   for(let i=0;i<55;i++)step();
   check(!lunging()&&bats().every(actor=>actor.y<=batwoodEdge+16)&&player.hp===safeHealth,
    'Bats return north after pursuit and the lantern district stays safe.');
  }
  for(const resident of residents){
   const offsets=[[29,22],[-29,22],[0,27],[-24,0],[24,0],[0,-27],[-20,18],[20,18],[0,0]];
    const approachNow=()=>{
     const live=holidayResidents(game).find(npc=>npc.id===resident.id);
     return offsets.map(([dx,dy])=>({x:live.x+dx,y:live.y+dy})).find(point=>
     !blocked(point.x,point.y,9)&&holidayPrompt(game,{...player,...point})==='Talk to '+resident.name);
    };
    const approach=approachNow();
    if(!approach)throw Error('No public approach to '+resident.name);
    // The district walk above exercises navigation. Stage each moving visitor's
    // live approach so a conversation check does not chase yesterday's position.
    if(resident.look){Object.assign(player,approach);visits.push({id:resident.name,staged:true,...approach});}
    else {
     walk(approach,resident.name);
     // The shopkeepers can now walk to their next shift while the player crosses town.
     for(let i=0;i<5&&holidayPrompt(game,player)!=='Talk to '+resident.name;i++){
      const updated=approachNow();
      if(!updated)throw Error('No live approach to '+resident.name);
      walk(updated,resident.name);
     }
    }
   check(holidayPrompt(game,player)==='Talk to '+resident.name,'The native prompt names '+resident.name+'.');
   interact();
   check(npcDialogueView(game,player).npc?.id===resident.id,'Interacted with '+resident.name+' using ordinary input.');
   ui.draw(game,renderer);
   const npc=uiRoot.querySelector('.npc-dialogue-portrait[data-portrait="npc"]');
   const pixels=npc?.getContext('2d').getImageData(0,0,npc.width,npc.height).data;
   check(pixels?.some((value,index)=>index%4===3&&value>=128),resident.name+' has an actual native NPC portrait.');
   images['portrait-'+resident.id]=npc.toDataURL().split(',')[1];
   capture('native-'+resident.id,holidayResidents(game).find(npc=>npc.id===resident.id),1.62);
   step({close:true});step();
   check(!player.ui,'Native Close finishes speaking with '+resident.name+'.');
  }

  const roster=[...residents,bat];
  const board=document.createElement('canvas');
  const cell=150,rowHeight=173;
  board.width=1220;board.height=63+roster.length*rowHeight;
  const ink=board.getContext('2d');
  ink.imageSmoothingEnabled=false;ink.textAlign='center';
  ink.fillStyle='#242331';ink.fillRect(0,0,board.width,board.height);
  ink.fillStyle='#f1d5a9';ink.font='600 25px Georgia';ink.fillText('Halloween Town · Native turnarounds',610,34);
  const directions=['S','SW','W','NW','N','NE','E','SE'];
  for(const [row,actor]of roster.entries()){
   const name=actor.name||'Woodland bat',top=63+row*rowHeight,views=[];
   ink.fillStyle='#f1d5a9';ink.textAlign='left';ink.font='600 17px Georgia';ink.fillText(name,15,top+18);
   for(const [index,label]of directions.entries()){
    const angle=index*Math.PI/4,x=10+cell*index,pan=document.createElement('canvas');
    pan.width=cell-8;pan.height=128;
    const pen=pan.getContext('2d');pen.imageSmoothingEnabled=false;
    const pose={...actor,x:pan.width/2,y:108,faceX:-Math.sin(angle),faceY:Math.cos(angle),
     halloweenTalking:true,animationAction:actor.kind==='bat'?'fly':'idle'};
    const custom=art?.drawHalloweenResident(pen,pose,1.25,renderer.animator,85)||
     visitors?.drawHolidayVisitor(pen,pose,1.25,renderer.animator,85);
    if(!custom)renderer.animator.draw(pen,pose,1.25,actor.kind==='bat'?72:85);
    const opacity=pen.getImageData(0,0,pan.width,pan.height).data;
    let opaque=0,minY=pan.height,maxY=0;
    for(let i=3;i<opacity.length;i+=4)if(opacity[i]>120){
     opaque++;const y=Math.floor(i/(pan.width*4));minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    }
    check((baseline||actor.kind==='bat'||custom)&&opaque>40&&minY>0&&maxY<pan.height-1,
     name+' '+label+' has a visible, unclipped native sprite.');
    views.push({label,opaque,minY,maxY});
    ink.fillStyle='#353140';ink.fillRect(x,top+28,pan.width,pan.height);
    ink.drawImage(pan,x,top+28);
    ink.fillStyle='#e4be91';ink.font='600 12px monospace';ink.textAlign='center';ink.fillText(label,x+pan.width/2,top+145);
   }
   cast.push({id:actor.id,name,views});
  }
  images['eight-direction-turnarounds']=board.toDataURL().split(',')[1];
  if(art){
   const {playerMotion}=await import('./src/player-motion.mjs');
   const walkBoard=document.createElement('canvas');walkBoard.width=1220;walkBoard.height=50+residents.length*165;
   const pen=walkBoard.getContext('2d');pen.imageSmoothingEnabled=false;
   pen.fillStyle='#242331';pen.fillRect(0,0,walkBoard.width,walkBoard.height);
   pen.fillStyle='#f1d5a9';pen.font='600 24px Georgia';pen.fillText('Halloween Town · Walking with each native prop',15,32);
   for(const [row,actor]of residents.entries()){
    const top=50+row*165;
    pen.fillStyle='#f1d5a9';pen.font='600 17px Georgia';pen.fillText(actor.name,15,top+17);
    for(let frame=0;frame<8;frame++){
     const x=10+150*frame;
     pen.fillStyle='#353140';pen.fillRect(x,top+23,142,130);
     const pose={...actor,x:x+71,y:top+134,faceX:.7,faceY:.71,moving:true,walking:true,animationAction:'walk',
      playerFrame:playerMotion.clips.walk.length*frame/8};
     if(!art.drawHalloweenResident(pen,pose,frame/8,renderer.animator,94))
      visitors.drawHolidayVisitor(pen,pose,frame/8,renderer.animator,94);
    }
   }
   images['native-prop-walk-cycles']=walkBoard.toDataURL().split(',')[1];
  }
  const exit=[{x:HOLIDAY_EXIT.x,y:HOLIDAY_EXIT.y-29},{x:HOLIDAY_EXIT.x-26,y:HOLIDAY_EXIT.y},
   {x:HOLIDAY_EXIT.x+26,y:HOLIDAY_EXIT.y},HOLIDAY_EXIT].find(point=>!blocked(point.x,point.y,11));
  if(!exit)throw Error('The return arch has no clear public approach.');
  walk(exit,'the return arch');
  check(holidayPrompt(game,player)==='Return to Redwood Forest','The return arch remains reachable on foot.');
  interact();
  const landing=holidayDoorArrival(door);
  check(!player.wildLandsRoom&&Math.hypot(player.x-landing.x,player.y-landing.y)<8,'The native return uses the original Redwood door threshold.');
  return {images,checks,visits,cast};
 }catch(error){return {images,checks,visits,cast,failure:error.stack};}

 function walkingRoute(bounds,from,target,blocked){
  const grid=12,cols=Math.ceil((bounds.right-bounds.left)/grid)+1;
  const rows=Math.ceil((bounds.bottom-bounds.top)/grid)+1;
  const point=id=>({x:bounds.left+(id%cols)*grid,y:bounds.top+Math.floor(id/cols)*grid});
  const cell=(x,y)=>y*cols+x;
  const nearest=place=>{
   const cx=Math.round((place.x-bounds.left)/grid),cy=Math.round((place.y-bounds.top)/grid);
   return [[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]
    .map(([dx,dy])=>cell(cx+dx,cy+dy)).find(id=>{const p=point(id);return !blocked(p.x,p.y,10);});
  };
  const start=nearest(from),finish=nearest(target);
  if(start==null||finish==null)return [];
  const queue=[start],prev=new Map([[start,null]]);
  const moves=[[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]];
  for(let index=0;index<queue.length&&!prev.has(finish);index++){
   const at=queue[index],x=at%cols,y=Math.floor(at/cols);
   for(const [dx,dy]of moves){
    if(x+dx<0||x+dx>=cols||y+dy<0||y+dy>=rows)continue;
    const id=cell(x+dx,y+dy);
    if(prev.has(id))continue;
    const a=point(at),b=point(id);
    if(blocked(b.x,b.y,14)||blocked((a.x+b.x)/2,(a.y+b.y)/2,14))continue;
    if(dx&&dy&&(blocked(a.x,b.y,14)||blocked(b.x,a.y,14)))continue;
    prev.set(id,at);queue.push(id);
   }
  }
  if(!prev.has(finish))return [];
  const path=[];
  for(let id=finish;id!=null;id=prev.get(id))path.push(point(id));
  path.reverse();
  if(!blocked(target.x,target.y,8))path.push(target);
  return path;
 }
}
