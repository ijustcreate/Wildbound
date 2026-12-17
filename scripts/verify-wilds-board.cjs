const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const base=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const baseline=process.argv.includes('--baseline');
if(!process.versions.electron){
 const env={...process.env};
 delete env.ELECTRON_RUN_AS_NODE;
 const electron=path.join(root,'node_modules','electron','dist',process.platform==='win32'?'electron.exe':'electron');
 const child=require('node:child_process').spawnSync(electron,[__filename,...process.argv.slice(2),'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:320000,windowsHide:true});
 if(child.stdout)process.stdout.write(child.stdout);
 if(child.stderr)process.stderr.write(child.stderr);
 if(child.error)console.error(child.error);
 process.exit(child.status??1);
}

const {app,BrowserWindow,ipcMain}=require('electron');
const output=path.join(root,'test-output',process.argv.includes('--final')?'final-expedition':'wilds-board',baseline?'baseline':base===root?'source':'packaged');
fs.mkdirSync(output,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-homestead-board-')));
app.commandLine.appendSwitch('mute-audio');
const deadline=setTimeout(()=>{console.error('Homestead board verification timed out.');app.exit(1);},300000);

app.whenReady().then(async()=>{
 const preload=path.join(app.getPath('userData'),'verify-studio-preload.cjs');
 fs.writeFileSync(preload,"const {contextBridge,ipcRenderer}=require('electron');contextBridge.exposeInMainWorld('verifiedStudioTools',{carveStudioViews:spec=>ipcRenderer.invoke('studio-carve-views',spec)});");
 ipcMain.handle('studio-carve-views',(_e,input)=>require(path.join(base,'studio-pixel-tools.cjs')).carveStudioViews(input));
 const win=new BrowserWindow({show:false,width:1130,height:780,webPreferences:{backgroundThrottling:false,preload}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.session.webRequest.onErrorOccurred(details=>{
  if(details.url.endsWith('.mjs'))errors.push(details.error+' '+details.url);
 });
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 win.webContents.on('console-message',async event=>{
  const match=/^wilds-board-capture (travel|card|card-forming|card-returning|portal|studio|treasure-[a-z-]+)$/.exec(event.message);
  if(!match)return;
  try{const shot=await win.webContents.capturePage();fs.writeFileSync(path.join(output,match[1]+'.png'),shot.toPNG());}
  finally{await win.webContents.executeJavaScript('window.boardCaptureComplete?.()');}
 });
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  const result=await win.webContents.executeJavaScript(`(${verify})(${baseline},${process.argv.includes("--board-only")},${process.argv.includes("--final")||process.argv.includes("--stampede")},${process.argv.includes("--stampede")},${process.argv.includes("--court")},${process.argv.includes("--treasure")})`);
  const report={base,baseline,checks:result.checks,measurements:result.measurements,errors,muted:win.webContents.isAudioMuted()};
  for(const [name,data]of Object.entries(result.images))fs.writeFileSync(path.join(output,`${name}.png`),Buffer.from(data.split(',')[1],'base64'));
  fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
  app.exit(errors.length||!report.muted?1:0);
 }catch(error){console.error(error.stack,errors);app.exit(1);}
 finally{clearTimeout(deadline);}
});

async function verify(baseline,boardOnly,finalMode,stampede,courtOnly,treasure){
 await wildboundBoot.ready;
 const checks=[],images={},measurements={};
 const expect=(value,statement)=>{if(!value)throw Error(statement);checks.push(statement);};
 const tools=wildboundPolishTest;
 const {assets}=tools;
 const {Game}=await import('./src/core.mjs');
 const {Renderer}=await import('./src/render.mjs');
 const {boardPoint}=await import('./src/board.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {wildHomesteadBoardTable}=await import('./src/wild-homestead-layout.mjs');
 const {wildLandsSurfaceAt}=await import('./src/wild-lands-world.mjs');
 const {trainPrompt}=await import('./src/train-test.mjs');
 window.Worker=undefined;

 // Keep the real app frame, input mapper, renderer and board DOM, while driving
 // their timestamps explicitly so an unfocused test window does not throttle them.
 const raf=window.requestAnimationFrame.bind(window);
 let appFrame,now;
 window.requestAnimationFrame=callback=>{if(callback.name==='frame')appFrame=callback;return 0;};
 await new Promise(resolve=>raf(time=>{now=time;resolve();}));
 if(!appFrame)throw Error('Could not capture the native app frame.');

 const g=new Game(()=>.5,{deferWorld:true});
 const first=g.addPlayer('keyboard','Keyboard explorer'),second=g.addPlayer('pad:0','Xbox explorer');
 g.spriteLibrary=assets.library;
 tools.game=g;tools.show('play');
 while(!document.getElementById('creature-motion-loading').hidden)await new Promise(resolve=>raf(resolve));
 now=performance.now();
 g.persist=g.onSound=()=>{};
 if(tools.paused)tools.resume();
 tools.renderer=new Renderer(document.getElementById('game-canvas'),assets);
 tools.renderer.setDynamicShadows(false);
 expect(enterWildLands(g,{persistent:true,homeStart:true,finalGame:finalMode}).ok,'The native Wild Lands Homestead expedition opens');
 const t=g.trainTest;
 t.preparing=false;
 const table=wildHomesteadBoardTable(t.design);
 Object.assign(first,{x:table.x+32,y:table.y+56});
 Object.assign(second,{x:table.x+56,y:table.y+56,controllerFamily:'xbox'});

 const activeButtons=new Set(),pad={index:0,id:'Xbox 360 Controller (STANDARD GAMEPAD Vendor: 045e Product: 028e)',mapping:'standard',connected:true,axes:[0,0,0,0]};
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{...pad,timestamp:now,buttons:Array.from({length:17},(_,i)=>({pressed:activeButtons.has(i),touched:activeButtons.has(i),value:activeButtons.has(i)?1:0}))}]});
 const panel=document.getElementById('board-panel'),close=document.getElementById('close-board');
 const caption=document.getElementById('board-caption');
 const cue=document.getElementById('turn-caption');
 const visible=()=>!panel.classList.contains('hidden');
 const openButton=()=>!close.disabled&&getComputedStyle(close).display!=='none';
 const frame=()=>{now+=42;appFrame(now);};
 const key=(code,pressed)=>document.dispatchEvent(new KeyboardEvent(pressed?'keydown':'keyup',{code,key:code==='Enter'?'Enter':code.slice(-1).toLowerCase(),bubbles:true,cancelable:true}));
 const pressKey=code=>{key(code,true);frame();key(code,false);frame();};
 const pressPad=index=>{activeButtons.add(index);frame();activeButtons.delete(index);frame();};
 const tick=(frames=1)=>{for(let i=0;i<frames;i++)g.update(.05,{});};
 const until=(ready,max=120)=>{for(let i=0;!ready()&&i<max;i++)tick();if(!ready())throw Error('The board did not settle within the simulated interval.');frame();};
 const dice=(...faces)=>{const samples=faces.map(face=>(face-.5)/6);g.random=()=>samples.shift()??.49;};
 const saveImage=name=>{images[name]=document.getElementById('board-closeup').toDataURL();};
 const capture=name=>finalMode?Promise.resolve():new Promise(resolve=>{window.boardCaptureComplete=resolve;raf(()=>raf(()=>setTimeout(()=>console.log('wilds-board-capture '+name),150)));});
 const drawsPawnAt=(space,open)=>{
  const expected=boardPoint(space),ctx=document.getElementById('board-closeup').getContext('2d');
  const fillText=ctx.fillText;
  let painted=false;
  ctx.fillText=function(text,x,y,...args){
   if(text==='1'&&Math.abs(x-expected.x)<.001&&Math.abs(y-expected.y-4)<.001)painted=true;
   return fillText.call(this,text,x,y,...args);
  };
  try{open();}finally{ctx.fillText=fillText;}
  return painted;
 };

 if(treasure){
  const {garageBench}=await import('./src/treasure-workshop.mjs');
  const {homeChestAt}=await import('./src/victory-chest.mjs');
  const {forgeRoll,ITEMS}=await import('./src/items.mjs');
  const {drawItem}=await import('./src/item-art.mjs');
  const sheet=document.createElement('canvas');sheet.width=480;sheet.height=192;
  const pen=sheet.getContext('2d');pen.fillStyle='#19282a';pen.fillRect(0,0,480,192);
  const types=Object.keys(ITEMS).filter(k=>ITEMS[k].regional||k.startsWith('trail_')||['stormcaller_blade','living_longbow','gravekeeper_light','wanderer_steps','wildbound_compass'].includes(k));
  types.forEach((type,i)=>drawItem(pen,type,30+i%8*60,32+Math.floor(i/8)*64,48));
  images['treasure-icons']=sheet.toDataURL();
  const {WILD_LANDS_SITES}=await import('./src/wild-lands-content.mjs');
  const shot=async name=>{
   frame();frame();
   await new Promise(resolve=>{window.boardCaptureComplete=resolve;raf(()=>raf(()=>setTimeout(()=>console.log('wilds-board-capture treasure-'+name),140)));});
  };
  const place=(x,y)=>{
   Object.assign(first,{x,y});Object.assign(second,{x:x+45,y});tick(3);frame();frame();
  };
  tick(3);
  const home=(await import('./src/wild-homestead-layout.mjs')).wildHomestead(t.design);
  const b=garageBench(home);
  if(!b)throw Error('Bench missing '+JSON.stringify([home.floors,home.doors.filter(d=>d.kind==='garage')]));
  place(b.x,b.y+31);
  await shot('garage');
  expect(trainPrompt(g,first).includes('WORKBENCH'),'Garage prompt');
  first.inventory=[{type:'hunter_bow',qty:1,...forgeRoll('hunter_bow',()=>0,'Fern Glade')},{type:'relic_dust',qty:6},{type:'magic_essence',qty:3}];
  pressKey('KeyE');await shot('bench');
  expect(first.ui?.shop==='treasure','Workbench opens');
  g.inventoryAction(first,'select:2');g.inventoryAction(first,'use');await shot('craft');
  g.inventoryAction(first,'use');
  expect(first.inventory[0].roll.rank===1,'Upgrade applied');
  first.ui=null;t.finalGame.opened=true;
  place(table.x+32,table.y+56);
  t.homesteadBoard={pawns:g.players.map(p=>({id:p.id,progress:48})),turnOrder:[],turn:0,round:1,treasureMarks:4,finale:{owner:first.id,age:0,hold:0,released:false}};
  first.level=12;g.random=()=>.1;
  for(let i=0;i<25;i++)g.update(.05,{keyboard:{interact:true}});
  tick(37);expect(t.homesteadBoard.winnerId===first.id,'Hold to win');
  const spot=homeChestAt(t);if(!spot)throw Error('Chest missing');place(spot.x,spot.y+32);
  pressKey('KeyE');await shot('choices');
  expect(first.ui?.mode==='prizes'&&document.querySelectorAll('.prize-row').length===4,'Three choices and shared bonus');
  expect(getComputedStyle(document.querySelector('.prize-row')).backgroundImage==='none','Treasure text on solid background');
  Object.assign(second,{x:spot.x+22,y:spot.y+31});frame();pressPad(3);
  expect(second.ui?.mode==='prizes','Second explorer can join the chest');
  pressPad(13);await shot('party');
  expect(second.ui.index===1&&first.ui.index===0,'Independent controller selection');
  pressKey('Enter');frame();
  expect(first.inventory.some(i=>i?.type==='stormcaller_blade')&&t.homeChest.offers.length===1,'One personal claim');
  pressPad(0);
  expect(!t.homeChest.offers.length&&t.homeChest.bonus===1,'Controller claim keeps shared bonus');
  second.ui=null;first.ui=null;
  for(const id of ['fern-glade','cemetery-cache','jade-court']){
   const site=WILD_LANDS_SITES.find(s=>s.id===id);place(site.x,site.y+26);await shot(id);
   pressKey('KeyE');frame();
   expect(first.ui?.worldChest?.index===id,'Open '+id);first.ui=null;
  }
  return {checks,images,measurements};
 }
 if(courtOnly){
  const {X,Y,onCourt,court}=await import('./src/maple-court.mjs');
  const {paintCourtMap}=await import('./src/maple-court-art.mjs');
  expect(onCourt(t),'Maple Court opens before the first roll');
  const canvas=document.createElement('canvas');canvas.width=735;canvas.height=Math.round(735*(court.bottom-court.top)/(court.right-court.left));
  paintCourtMap(canvas.getContext('2d'),g,0,0,canvas.width,canvas.height);
  images['maple-court']=canvas.toDataURL();
  const mapVisible=(x,y)=>canvas.getContext('2d').getImageData(
   (x-court.left)*canvas.width/(court.right-court.left),(y-court.top)*canvas.height/(court.bottom-court.top),1,1).data[3]>0;
  const floor=g.house.floors[0];
  expect(mapVisible(floor.x+60,floor.y+60)&&!Object.keys(t.finalGame.courtCells||{}).length,'Only home starts revealed');
  expect(!mapVisible(X(68),Y(46))&&!mapVisible(X(156),Y(297)),'Neighbor and bridge start hidden');
  const {drawCourt}=await import('./src/maple-court-art.mjs');
  const {drawHouseRoof}=await import('./src/house-roof.mjs');
  const {drawWildBuildingGround}=await import('./src/wild-landmark-buildings.mjs');
  frame();frame();
  const plan=document.createElement('canvas'),pen=plan.getContext('2d'),layers=[];
  plan.width=(court.right-court.left)/2;plan.height=(court.bottom-court.top)/2;
  pen.scale(.5,.5);pen.translate(-court.left,-court.top);
  const startClock=g.sky.elapsed;g.sky.elapsed=90;
  drawCourt(pen,court,layers,false,g,tools.renderer.animator);
  drawWildBuildingGround(pen,t.design,court,g);
  layers.sort((a,b)=>a.depth-b.depth).forEach(o=>o.courtPaint(pen));
  drawHouseRoof(pen,{house:g.house,players:[]},undefined,false);
  images['court-overview']=plan.toDataURL();g.sky.elapsed=startClock;
  const {shadeCourt}=await import('./src/maple-court-art.mjs');
  const shadows=document.createElement('canvas');shadows.width=480;shadows.height=420;
  const left=X(88)-240,top=Y(52)-200;
  const sun=elapsed=>{
   const ctx=shadows.getContext('2d');
   ctx.setTransform(1,0,0,1,-left,-top);
   ctx.clearRect(left,top,480,420);
   shadeCourt(ctx,{left,top,right:left+480,bottom:top+420},{...g,sky:{elapsed}});
   images['court-shadow-'+elapsed]=shadows.toDataURL();
   return images['court-shadow-'+elapsed];
  };
  expect(sun(10)!==sun(165),'Pole and wire shadows change through the day');
  const pos=[first,second].map(({x,y})=>({x,y}));
  for(const [name,x,y] of [['sign',12,55],['west-bend',32,162],['neighbor',68,46],['swimming',156,286],['woods',84,184],['lot',97,258],['drive',195,129],['street',141,64],['park',100,126],['crossing',53,210],['creek',167,248],['swings',59,106],['poles',88,54],['bridge',156,297],['zebra',95,64],['garden',73,-3],['grove',77,89],['butterflies',119,125],['fish',165,288],['island',206,295],['roof',201,50]]){
   for(const [i,p] of [first,second].entries())Object.assign(p,{x:X(x)+i*28,y:Y(y)});
   tick(3);frame();frame();
   expect(Math.abs(first.y-Y(y))<40&&first.swimming===(name==='swimming'),name+' matches neighborhood water depth');
   images['court-'+name]=document.getElementById('game-canvas').toDataURL();
   if(name==='neighbor'){
    const {snapshotWildLands,restoreWildLands}=await import('./src/wild-lands-session.mjs');
    const restored=restoreWildLands(JSON.parse(JSON.stringify(snapshotWildLands(t))));
    const pen=canvas.getContext('2d');pen.clearRect(0,0,canvas.width,canvas.height);
    paintCourtMap(pen,{house:g.house,players:[],trainTest:restored},0,0,canvas.width,canvas.height);
    images['maple-court-explored']=canvas.toDataURL();
    expect(mapVisible(X(68),Y(46))&&!mapVisible(X(156),Y(297)),'Restored neighborhood shows visited ground only');
    expect(!Object.keys(restored.finalGame.cells).length,'Court leaves Wild Lands undiscovered');
    const elapsed=g.sky.elapsed;g.sky.elapsed=340;frame();frame();
    images['court-night']=document.getElementById('game-canvas').toDataURL();
    g.sky.elapsed=elapsed;
   }
  }
  const {standBlocked,residents}=await import('./src/maple-court-people.mjs');
  const {interactCourt}=await import('./src/maple-court-life.mjs');
  const before={coins:first.coins,hp:first.hp},clock=g.sky.elapsed;
  g.sky.elapsed=95;
  for(const [name,x,y] of [['bakery',29,309],['family',67,101],['rim',3,212],['south',59,324],['north',23,-52],['east',231,180],['corner',5,323],['lemonade',76,103]]){
   for(const [i,p] of [first,second].entries())Object.assign(p,{x:X(x)+i*32,y:Y(y)});
   tick(3);frame();frame();
   images['court-'+name]=document.getElementById('game-canvas').toDataURL();
   if(name==='bakery'){
    first.coins=1;first.hp=first.maxHp-60;
    expect(interactCourt(g,first)&&first.coins===0&&first.hp===first.maxHp-15,'Bakery trades a coin for bread');
   }
  }
  first.hp=first.maxHp-40;
  expect(standBlocked(g,X(76),Y(101),7)&&interactCourt(g,first)&&first.hp===first.maxHp-20,'Daytime stand serves lemonade');
  for(const [i,p] of [first,second].entries())Object.assign(p,{x:X(53)+i*32,y:Y(98)});
  for(const elapsed of [49,52]){
   g.sky.elapsed=elapsed;tick(2);frame();frame();
   const family=residents(g).slice(0,4);
   expect(family.every(a=>a.courtSeat)&&family[Math.floor(elapsed/3)%2].speech,'Family rides and trades lines at '+elapsed);
   images['court-family-'+elapsed]=document.getElementById('game-canvas').toDataURL();
  }
  g.sky.elapsed=335;frame();frame();
  images['court-closed']=document.getElementById('game-canvas').toDataURL();
  expect(!standBlocked(g,X(76),Y(101),7)&&residents(g).every(a=>a.indoors),'After hours the stand packs up and neighbors are home');
  g.sky.elapsed=clock;Object.assign(first,before);delete first.mapleLemonDay;
  const {homes,courtBlocked,cottages,doorstep,inCottage}=await import('./src/maple-court.mjs');
  {
   const {lots}=await import('./src/maple-court.mjs');
   const prev=g.sky.elapsed;
   for(const [i,l] of lots.entries()){
    g.sky.elapsed=[199,192,206,192,241,195,232,190][i];
    expect(residents(g).filter(a=>l.jobs.includes(a.yardUse)).length===l.jobs.length,'Household uses yard '+i);
    const tile=document.createElement('canvas'),ctx=tile.getContext('2d'),parts=[];
    const xs=l.props.map(f=>f.cx),ys=l.props.map(f=>f.cy);
    const left=Math.min(...xs)-120,top=Math.min(...ys)-135;
    tile.width=Math.max(...xs)+120-left;tile.height=Math.max(...ys)+134-top;
    ctx.translate(-left,-top);
    drawCourt(ctx,{left,top,right:left+tile.width,bottom:top+tile.height},parts,false,g,tools.renderer.animator);
    parts.sort((a,b)=>a.depth-b.depth).forEach(o=>o.courtPaint(ctx));
    images['court-yard-'+i]=tile.toDataURL();
   }
   const {bells}=await import('./src/maple-woodland.mjs');
   const priorCoins=first.coins;
   for(const i of [4,3,0,1,2,3,3]){
    const [u,v]=bells[i];
    Object.assign(first,{x:X(u),y:Y(v)+26});Object.assign(second,{x:X(u)+65,y:Y(v)+26});
    frame();pressKey('KeyE');tick(4);frame();
    expect(!courtBlocked(first.x,first.y,8),'Clear Bellwood approach '+i);
    if(i===4)expect(t.notice?.includes('three woodland chimes'),'Bellwood sign provides directions');
    if(i===3&&t.finalGame.bellwood!==7)expect(!t.finalGame.bellwoodOpen,'Cache waits for three chimes');
    images['court-bell-'+i]=document.getElementById('game-canvas').toDataURL();
   }
   expect(t.finalGame.bellwoodOpen&&first.coins===priorCoins+5,'Bellwood reward once only');
   tick(28);frame();images['court-bell-reward']=document.getElementById('game-canvas').toDataURL();
   first.coins=priorCoins;
   const {activity}=await import('./src/maple-yard-play.mjs');
   const back=[first,second].map(p=>({x:p.x,y:p.y,hp:p.hp}));
   const beside=(f,dx,dy,t)=>{
    g.sky.elapsed=t;
    Object.assign(first,{x:f.cx+dx,y:f.cy+dy});
    Object.assign(second,{x:first.x+(f.kind==='pingpong'?175:80),y:first.y+30});
    frame();frame();
   };
   const shot=name=>images['court-play-'+name]=document.getElementById('game-canvas').toDataURL();
   const [grill,,,bike]=lots[0].props,table=lots[1].props[0];
   beside(bike,0,12,85);pressKey('KeyE');
   expect(activity(g,first)?.action==='ride','Borrow yard bike');
   const startBike=first.x;
   key('KeyD',true);frame();frame();frame();key('KeyD',false);frame();
   expect(first.x>startBike+5,'Steer yard bike');shot('bike');
   pressKey('KeyE');expect(!activity(g,first),'Park yard bike');
   beside(grill,0,26,90);first.hp=first.maxHp-40;pressKey('KeyE');
   expect(activity(g,first)?.action==='grill','Light BBQ');
   tick(33);pressKey('KeyE');expect(activity(g,first)?.flipped,'Flip BBQ burger');shot('grill');
   tick(33);pressKey('KeyE');expect(!activity(g,first)&&first.hp===first.maxHp-15,'Eat BBQ burger');
   beside(table,-72,0,192);pressKey('KeyE');
   const game=activity(g,first);
   expect(game?.opponent==='June Park','Join June at the ping pong table');
   tick(30);frame();shot('rally');pressKey('KeyE');tick(8);
   expect(game.hits===1,'Return the ping pong serve');
   tick(150);frame();expect(!activity(g,first),'Finish a ping pong match');
   for(const [i,p] of [first,second].entries())Object.assign(p,back[i]);
   g.sky.elapsed=prev;
  }
  for(const b of cottages){
   const blocked=(a,d)=>{const p=doorstep(b,a,d);return courtBlocked(p.x,p.y,8);};
   expect(blocked(-4,40)&&!blocked(-4,0)&&!blocked(20,0),'Clear approach at '+b.index);
   Object.assign(second,doorstep(b,40,72));
   Object.assign(first,doorstep(b,84));
   frame();frame();images['court-front-'+b.index]=document.getElementById('game-canvas').toDataURL();
   Object.assign(first,doorstep(b,26));pressKey('KeyE');
   expect(inCottage(b,first),'Enter cottage '+b.index);
   const keyIn=['KeyW','KeyD','KeyS','KeyA'][b.turn];
   key(keyIn,true);for(let i=0;i<10;i++)frame();key(keyIn,false);frame();
   expect(Math.hypot(first.x-b.entry.x,first.y-b.entry.y)>58,'Walk inside '+b.index);
   images['court-inside-'+homes[b.index][0]]=document.getElementById('game-canvas').toDataURL();
   Object.assign(first,doorstep(b,-42));pressKey('KeyE');
   expect(!inCottage(b,first),'Leave cottage '+b.index);
  }
  const {play,courtStructures}=await import('./src/maple-court.mjs');
  const {damageStructureMelee}=await import('./src/structure-destruction.mjs');
  const cottage=courtStructures(t.finalGame).cottages[0];
  const {openCottage}=await import('./src/maple-court-props.mjs');
  const {drawMarket}=await import('./src/maple-court-market.mjs');
  for(const [name,elapsed,x,y,kind,count] of [
   ['cook',1,146,326,'cook',1],['breakfast',10,144,339,'eat',4],
   ['tv',270,458,300,'watch',4],['bedtime',385,212,160,'sleep',4],
   ['reed-breakfast',3,205,132,'eat',3]
  ]){
   const reed=name.startsWith('reed'),b=cottages[reed?4:0];
   for(const [i,p] of [first,second].entries())Object.assign(p,{x:b.left+x,y:b.top+y+i*32});
   g.sky.elapsed=elapsed;tick(2);frame();frame();
   const group=residents(g).slice(reed?8:0,reed?11:4);
   const cutaway=document.createElement('canvas'),parts=[];
   cutaway.width=b.right-b.left+48;cutaway.height=b.front-b.top+80+(b.porch?.h||0);
   const brush=cutaway.getContext('2d');
   brush.fillStyle='#567546';brush.fillRect(0,0,cutaway.width,cutaway.height);
   brush.translate(24-b.left,44-b.top);
   const bounds={left:b.left,top:b.top,right:b.right,bottom:b.front};
   openCottage(brush,homes[b.index],g,parts);
   drawMarket(bounds,g,parts,false,tools.renderer.animator);
   parts.sort((a,b)=>a.depth-b.depth).forEach(o=>o.courtPaint(brush));
   images['court-home-'+name]=cutaway.toDataURL();
   for(let j=0;j<9;j++)frame();
   expect(group.filter(a=>a.homeUse?.kind===kind).length===count,'Household activity '+name);
   images['court-'+name]=document.getElementById('game-canvas').toDataURL();
  }
  g.sky.elapsed=clock;
  Object.assign(second,doorstep(cottage,40,72));
  const overview=document.createElement('canvas');
  overview.width=800;overview.height=680;
  const ctx=overview.getContext('2d'),pieces=[];
  ctx.fillStyle='#83965a';ctx.fillRect(0,0,800,680);
  ctx.translate(36-cottage.left,42-cottage.top);
  Object.assign(first,{x:cottage.cx,y:cottage.front-56});
  expect(openCottage(ctx,homes[0],g,pieces),'Blueprint interior visible');
  pieces.sort((a,b)=>a.depth-b.depth).forEach(piece=>piece.courtPaint(ctx));
  images['court-blueprint']=overview.toDataURL();
  const rooms=document.createElement('canvas');rooms.width=1440;rooms.height=1020;
  const roomPen=rooms.getContext('2d');
  for(const b of courtStructures(t.finalGame).cottages.slice(1)){
   const list=[],col=(b.index-1)%3,row=Math.floor((b.index-1)/3);
   roomPen.save();roomPen.translate(480*col+18-b.left,340*row+30-b.top);
   roomPen.translate(b.left,b.top);roomPen.scale(.66,.66);roomPen.translate(-b.left,-b.top);
   openCottage(roomPen,homes[b.index],{...g,players:[doorstep(b,-50)]},list);
   list.sort((a,b)=>a.depth-b.depth).forEach(o=>o.courtPaint(roomPen));
   roomPen.restore();
  }
  images['court-rooms']=rooms.toDataURL();
  Object.assign(first,{x:cottage.left+322,y:cottage.top+265});
  Object.assign(second,{x:cottage.left+230,y:cottage.top+190});
  key('KeyW',true);for(let i=0;i<40&&first.y>cottage.top+168;i++)frame();key('KeyW',false);frame();
  expect(first.y<cottage.top+190,'Walk north into the bedroom');
  key('KeyD',true);for(let i=0;i<85&&first.x<cottage.left+590;i++)frame();key('KeyD',false);frame();
  expect(first.x>cottage.left+565,'Walk east into the bathroom');
  images['court-bathroom']=document.getElementById('game-canvas').toDataURL();
  const {activeHouseSeat}=await import('./src/house-chair-seating.mjs');
  const {usingToilet}=await import('./src/maple-court-bathroom.mjs');
  const {waterAt}=await import('./src/environment.mjs');
  const place=(x,y)=>{
   Object.assign(first,{x:cottage.left+x,y:cottage.top+y});
   Object.assign(second,{x:first.x-70,y:first.y+12});
   frame();frame();
  };
  const capture=name=>images['court-'+name]=document.getElementById('game-canvas').toDataURL();
  const fixture=kind=>cottage.furniture.find(f=>f.kind===kind);
  for(const [kind,x,y] of [['sink',71,289],['stove',110,289]]){
   place(x,y);pressKey('KeyE');tick(8);frame();
   expect(fixture(kind).applianceOn,kind+' on in kitchen');
   if(kind==='sink')expect(fixture(kind).waterLevel>0,'Sink fills');
   capture(kind);pressKey('KeyE');expect(!fixture(kind).applianceOn,kind+' off in kitchen');
  }
  place(188,401);pressKey('KeyE');
  expect(activeHouseSeat(g,first)?.kind==='chair','Sit at dining table');capture('dining');
  pressKey('KeyE');expect(!activeHouseSeat(g,first),'Stand from dining chair');
  place(137,136);pressKey('KeyE');expect(first.bedRest,'Rest in cottage bed');capture('sleep');
  pressKey('KeyS');expect(!first.bedRest,'Wake from cottage bed');
  place(606,38);pressKey('KeyE');expect(usingToilet(g,first),'Toilet occupied');capture('privacy');
  for(let i=0;i<36;i++)frame();
  expect(!usingToilet(g,first)&&fixture('toilet').flush>0,'Toilet flushes and releases');capture('flush');
  place(636,73);for(let i=0;i<9;i++)frame();
  expect(fixture('shower').slide===1,'Shower slides open');
  key('KeyD',true);for(let i=0;i<20&&first.x<cottage.left+680;i++)frame();key('KeyD',false);frame();
  expect(first.x>cottage.left+672,'Walk into shower');
  pressKey('KeyE');expect(fixture('shower').running,'Shower water starts');capture('shower');
  pressKey('KeyE');expect(!fixture('shower').running,'Shower water stops');
  key('KeyA',true);for(let i=0;i<30&&first.x>cottage.left+610;i++)frame();key('KeyA',false);
  for(let i=0;i<10;i++)frame();
  expect(first.x<cottage.left+624&&fixture('shower').slide===0,'Walk out and slide closed');
  for(const [x,y] of [[53,210],[141,64],[100,126],[156,297]])
   expect(waterAt(g,X(x),Y(y))==='grass'&&!courtBlocked(X(x),Y(y),8),'Clear dry route '+x+','+y);
  const breach=cottage.left+65;
  Object.assign(first,{x:breach,y:cottage.top-24,faceX:0,faceY:1});
  Object.assign(second,{x:breach+80,y:cottage.top-24});
  frame();
  for(let hit=0;hit<10;hit++)expect(damageStructureMelee(g,{...first,faceX:0,faceY:1},20,46),'Break rear cottage wall');
  frame();capture('roof-damage');
  key('KeyS',true);for(let i=0;i<14;i++)frame();key('KeyS',false);frame();
  expect(first.y>cottage.top+24,'Walk through broken cottage wall');
  images['court-breach']=document.getElementById('game-canvas').toDataURL();
  g.sky.elapsed=305; // Review each free player seat after the family goes home.
  for(const [x,y,w,h] of play){
   for(const side of [-1,1]){
    Object.assign(second,{x:X(x)-86,y:Y(y)+62});
    Object.assign(first,{x:X(x)+side*30,y:Y(y)+h*7+14});
    pressKey('KeyE');
    expect(first.courtSeat===x+':'+side,'Use seat '+x+' '+side);
    if(side===1){
     frame();frame();
     images['court-seat-'+x]=document.getElementById('game-canvas').toDataURL();
     if(x===59)for(let i=0;i<=8;i++){
      tick(7);frame();
      images['court-swing-'+i]=document.getElementById('game-canvas').toDataURL();
     }
    }
    pressKey('KeyE');
    expect(!first.courtSeat,'Stand up '+x);
   }
  }
  g.sky.elapsed=clock;
  const {vehicleDoorPoint,VEHICLE_SEATS}=await import('./src/house-vehicles.mjs');
  expect(t.finalGame.courtCars.length===5,'Five neighborhood vehicles');
  for(const v of t.finalGame.courtCars){
   const point=vehicleDoorPoint(v,VEHICLE_SEATS[v.id.endsWith('1')?1:0]),start=v.x;
   Object.assign(second,{x:v.x+108,y:v.y+85});
   Object.assign(first,{x:point.x,y:point.y+Math.sign(point.y-v.y)*16});
   frame();capture(v.id.slice(6));
   pressKey('KeyE');
   expect(first.vehicleId===v.id&&first.vehicleSeat==='driver','Drive '+v.id);
   key('KeyW',true);for(let i=0;i<18;i++)frame();key('KeyW',false);
   expect(Math.abs(v.x-start)>1,'Move '+v.id+' '+v.x+' from '+start);
   tick(45);pressKey('KeyE');
   expect(!first.vehicleId,'Exit '+v.id);
   if(v.id.endsWith('1')){
    const {snapshotWildLands,restoreWildLands}=await import('./src/wild-lands-session.mjs');
    const restored=restoreWildLands(JSON.parse(JSON.stringify(snapshotWildLands(t))));
    expect(restored.finalGame.courtCars[1].x===v.x,'Restored moved street car');
   }
  }
  const v=t.finalGame.courtCars[0];
  Object.assign(v,{x:X(80),y:Y(62),heading:0,speed:0});
  const point=vehicleDoorPoint(v,VEHICLE_SEATS[0]);
  Object.assign(first,{x:point.x-12,y:point.y});
  Object.assign(second,{x:X(85),y:Y(63)});
  frame();pressKey('KeyE');
  expect(first.vehicleId===v.id,'Board car for yard and creek check');
  v.speed=215;
  for(let i=0;i<30&&v.y>=Y(51);i++)g.update(.05,{keyboard:{y:-1}});
  expect(Object.keys(t.finalGame.courtDamage||{}).some(k=>k.startsWith('fence:'))&&v.y<Y(51),'Drive through a yard fence');
  frame();capture('broken-fence');
  Object.assign(v,{x:X(145),y:Y(286),heading:Math.PI/2,speed:210});
  Object.assign(first,{x:v.x,y:v.y});
  Object.assign(second,{x:X(145),y:Y(292)});
  for(let i=0;i<45&&!v.submerging;i++)g.update(.05,{keyboard:{y:-1}});
  expect(v.submerging,'Drive off the creek bank');
  frame();capture('sinking');
  tick(85);
  expect(!first.vehicleId&&first.swimming&&v.sink===1,'Swim after the car sinks');
  for(let i=0;i<100&&first.x>=X(149);i++)g.update(.05,{keyboard:{x:-1}});
  expect(first.x<X(150)&&!first.swimming,'Swim back to shore');
  Object.assign(second,{x:X(156),y:Y(297)});
  Object.assign(first,pos[0]);pressKey('KeyE');
  expect(!t.boardInvitation&&!t.homesteadBoard?.roll&&t.finalGame.neighborhood,'An outdoor companion prevents the start');
  Object.assign(second,pos[1]);frame();
  pressKey('KeyE');pressKey('KeyJ');
  expect(!t.boardInvitation&&t.finalGame.neighborhood,'A player can decline and remain on Maple Court');
 }
 frame();
 expect(trainPrompt(g,first).includes('PLAY WILDBOUND'),'The physical Homestead table offers its native interaction');
 g.eventDuration=1;
 dice(1,2);
 pressKey('KeyE');
 if(finalMode){
  expect(t.boardInvitation&&!t.homesteadBoard?.roll,'The first interaction opens the rules');
  images['read-the-rules']=document.getElementById('game-canvas').toDataURL();
  pressKey('KeyE');
  expect(t.boardInvitation?.ready.size===1&&t.finalGame.neighborhood,'One player cannot start alone');
  dice(1,2);pressPad(3);
 }
 const board=t.homesteadBoard;
 expect(board?.roll?.total===3&&visible(),'The physical table rolls and opens the real board panel');
 if(finalMode){
  until(()=>board.roll?.resolved);
  expect(board.event.cardId==='piano-lion'&&!t.finalGame.opened,'First roll brings the piano lion while the ward holds');
 }
 until(()=>!board.roll);
 if(courtOnly){
  expect(!t.finalGame.neighborhood,'The first roll transitions to the house encounter');
  const solo=new Game(()=>.5,{deferWorld:true}),player=solo.addPlayer('keyboard','Solo');
  solo.spriteLibrary=assets.library;solo.persist=solo.onSound=()=>{};
  tools.game=solo;
  expect(enterWildLands(solo,{persistent:true,homeStart:true,finalGame:true}).ok,'Solo opens Maple Court');
  solo.trainTest.preparing=false;
  const soloTable=wildHomesteadBoardTable(solo.trainTest.design);
  Object.assign(player,{x:soloTable.x+32,y:soloTable.y+56});
  frame();pressKey('KeyE');
  expect(solo.trainTest.boardInvitation?.players.length===1,'Solo sees the rules before rolling');
  pressKey('KeyE');
  expect(!solo.trainTest.finalGame.neighborhood&&solo.trainTest.homesteadBoard?.roll,'Solo confirms and rolls');
  return {checks,images,measurements};
 }
 expect(!visible(),'The introductory result closes after its normal reveal');
 if(finalMode){
  const lion=g.enemies.find(e=>e.kind==='lion'&&e.pianoPerch);
  const piano=g.house.furniture.find(f=>f.kind==='piano');
  expect(lion&&piano&&lion.x>=piano.x&&lion.x<piano.x+piano.w,'The lion appears on the piano lid');
  frame();images['piano-lion']=tools.renderer.canvas.toDataURL();
  const {interactHouseLiving}=await import('./src/house-living.mjs');
  const position={x:first.x,y:first.y};first.x=piano.x-12;first.y=piano.y+piano.h/2;
  let cue;g.onSound=name=>{cue=name;};expect(interactHouseLiving(g,first)&&cue==='pianoArpeggio','Playing the piano emits its arpeggio cue');g.onSound=()=>{};
  const bytes=await (await fetch('./assets/sfx/piano-arpeggio.wav')).arrayBuffer();
  const offline=new OfflineAudioContext(1,44100,22050),clip=await offline.decodeAudioData(bytes);
  expect(clip.duration>1&&clip.duration<2&&clip.getChannelData(0).some(v=>Math.abs(v)>.15),'The packaged piano cue decodes to a short non-silent waveform');
  Object.assign(first,position);tick(36);
  expect(!lion.pianoPerch&&lion.x<piano.x,'The lion comes down into the room');
  lion.hp=0;
 }
 tick(28);

 const pawn=board.pawns.find(p=>p.id===first.id);
 Object.assign(pawn,{progress:26,boardProgress:26});
 Object.assign(board,{locked:true,turnOrder:[first.id,second.id],turn:0,rollCooldown:0,repeatTurnPlayerId:null});
 if(stampede){
  const {wildBoardCards}=await import('./src/wild-board-cards.mjs');
  const {homesteadWard}=await import('./src/final-expedition.mjs');
  const {sectionBlocked}=await import('./src/structure-destruction.mjs');
  const piano=g.house.furniture.find(f=>f.kind==='piano'),lane=piano.y+piano.h/2;
  board.cardHistory=wildBoardCards.filter(c=>c.id!=='wild-14').map(c=>c.id);
  dice(1,2);pressKey('KeyE');
  until(()=>!board.roll);
  const herd=g.enemies.filter(e=>e.stampeding);
  expect(herd.length===20&&herd.every(e=>e.x>homesteadWard.right&&!e.aggro),'Twenty peaceful runners enter behind the piano from beyond the mist');
  expect(!board.quests.some(q=>q.card.hazard==='stampede'),'No escort objectives');
  tick(58);frame();images.stampede=tools.renderer.canvas.toDataURL();
  expect(piano.destroyed&&herd.every(e=>!e.aggro),'The herd breaks the piano without targeting nearby players');
  tick(420);frame();images.aftermath=tools.renderer.canvas.toDataURL();
  const walls=g.house.walls.filter(w=>w.kind==='wall'&&w.y<=lane&&w.y+w.h>=lane&&w.x>homesteadWard.left&&w.x<homesteadWard.right);
  expect(walls.some(w=>w.x<table.x)&&walls.some(w=>w.x>table.x)&&walls.every(w=>!sectionBlocked(w,w.x+w.w/2,lane,8)),'Passable breaches on both sides of the house');
  expect(herd.every(e=>e.x<homesteadWard.left&&!g.enemies.includes(e)),'All twenty leave through the opposite mist');
  return {checks,measurements,images};
 }
 g.eventDuration=20;
 dice(4,5);
 pressKey('KeyE');
 expect(board.roll?.total===9&&!board.roll.resolved&&close.disabled,'The 4+5 roll starts at trail 26 without allowing a premature Close');
 tick(36);frame();
 expect(baseline||!caption.textContent,'Pawn movement has no space counter');
 until(()=>board.roll?.resolved);
 expect(visible()&&pawn.progress===35&&(baseline||!caption.textContent&&getComputedStyle(caption).display==='none'),'Pawn lands on 35 without a roll footer');
 saveImage('trail-35');
 if(!baseline&&!finalMode){
  const placard=document.querySelector('#wild-board-reveal');
  expect(!placard.hidden&&placard.querySelector('strong').textContent===board.event.tip,'Card lettering is displayed at native UI resolution');
  tick(15);frame();await capture('card-forming');
  expect(Number(placard.style.opacity)>0&&Number(placard.style.opacity)<1,'Objective fades in');
  tick(30);frame();await capture('card');
  expect(placard.style.opacity==='1','Hovering letters resolve to fully readable type');
  board.roll.elapsed=board.roll.landingAt+g.eventDuration-.55;
  frame();await capture('card-returning');
  expect(Number(placard.style.opacity)>0&&Number(placard.style.opacity)<1,'Objective fades out');
 }
 const {drawBoardObjective}=await import('./src/homestead-board-art.mjs');
 const deck=(await import('./src/wild-board-cards.mjs')).wildBoardCards;
 const sheet=document.createElement('canvas');sheet.width=448;sheet.height=Math.ceil(deck.length/7)*56+4;
 const pen=sheet.getContext('2d');pen.fillStyle='#526d47';pen.fillRect(0,0,sheet.width,sheet.height);
 deck.forEach((card,i)=>{
  const x=32+i%7*64,y=46+Math.floor(i/7)*56;
  drawBoardObjective(pen,{card:{...card,mechanic:null,hazard:null},index:0,time:0,steps:[{x,y,label:card.prop||'?'}]},0);
 });
 images.objectives=sheet.toDataURL();
 const enlarged=document.createElement('canvas');enlarged.width=sheet.width*2;enlarged.height=sheet.height*2;
 const zoom=enlarged.getContext('2d');zoom.imageSmoothingEnabled=false;
 zoom.drawImage(sheet,0,0,enlarged.width,enlarged.height);images['objectives-2x']=enlarged.toDataURL();
 const settledAt=board.roll.elapsed;

 if(baseline){
  expect(close.disabled&&!openButton(),'The previous desktop hides and disables Close over the settled result');
  pressKey('Enter');
  pressKey('KeyF');
  tick(80);frame();
  expect(visible()&&board.roll?.resolved&&board.roll.elapsed>settledAt+3.8,'The previous result persists with no dismiss route even as simulation time continues');
  measurements.secondsVisible=board.roll.elapsed;
  return {checks,measurements,images};
 }

 expect(openButton(),'The settled result enables and displays Close');
 for(let i=0;i<4;i++)frame();
 expect(cue.textContent==='Enter to continue','The keyboard reveal shows its native continue cue');
 close.click();frame();
 expect(!visible()&&!board.roll&&pawn.progress===35,'Close dismisses the reveal and commits the landed pawn only once');
 measurements.secondsBeforeClose=settledAt;

 expect(drawsPawnAt(35,()=>pressKey('KeyB'))&&visible()&&openButton(),'Keyboard B reopens the Homestead board with its pawn at trail 35');
 expect(caption.textContent==='Interact at the Homestead table to roll.','Board inspection points back to the physical table');
 saveImage('keyboard-reopen');
 const boardCanvas=document.getElementById('board-closeup');
 const wellPixels=()=>boardCanvas.getContext('2d').getImageData(Math.floor(boardCanvas.width*.48),Math.floor(boardCanvas.height*.47),16,16).data;
 const resting=wellPixels();
 for(let i=0;i<6;i++)frame();
 expect(wellPixels().every((channel,i)=>channel===resting[i]),'The idle inspection well stays still across frames');
 pressKey('KeyB');
 expect(!visible(),'Keyboard B closes the inspection panel again');
 expect(drawsPawnAt(35,()=>pressPad(14))&&visible()&&openButton(),'Xbox D-pad Left opens the same Homestead inspection board');
 pressPad(14);
 expect(!visible(),'Xbox D-pad Left closes the inspection panel');

 tick(28);
 expect(trainPrompt(g,second).includes('ROLL DICE'),'The second explorer can roll from the adjacent side of the table');
 dice(1,2);
 pressPad(3);
 expect(board.roll?.playerId===second.id&&board.roll.total===3&&visible(),'Xbox Y rolls for the second explorer after the first dismisses');
 until(()=>board.roll?.resolved);
 const other=board.pawns.find(p=>p.id===second.id);
 expect(other.progress===3&&openButton(),'The Xbox explorer’s pawn lands independently');
 for(let i=0;i<4;i++)frame();
 expect(cue.textContent==='A to continue','The Xbox reveal shows its native continue cue');
 pressPad(0);
 expect(!board.roll&&!visible(),'Xbox A dismisses the second explorer’s settled result');

 tick(28);
 dice(1,2);
 pressKey('KeyE');
 expect(board.roll?.playerId===first.id&&board.roll.startProgress===35,'Keyboard E can roll again from the retained trail space');
 until(()=>board.roll?.resolved);
 pressKey('Enter');
 expect(!board.roll&&!visible()&&pawn.progress===38,'Enter dismisses the next settled result without changing its progress');

 tick(28);
 g.eventDuration=1;
 const firstPosition={x:first.x,y:first.y},secondPosition={x:second.x,y:second.y};
 dice(2,3);
 pressPad(3);
 expect(board.roll?.total===5&&board.roll.playerId===second.id,'Xbox Y can start a subsequent five-point portal roll');
 until(()=>board.portal&&t.time>=board.portal.startsAt-.75);
 frame();
 const reveal=document.querySelector('#wild-board-reveal');
 expect(!cue.textContent&&close.disabled,'Automatic travel has no continue prompt');
 expect(reveal.querySelector('em').textContent==='Teleporting to'&&reveal.querySelector('strong').textContent===board.portal.name,'Travel names the actual portal destination');
 await capture('travel');
 until(()=>board.portal&&t.time>=board.portal.startsAt);
 const strip=document.createElement('canvas'),scene=document.getElementById('game-canvas');
 strip.width=1000;strip.height=210;
 for(let i=0;i<5;i++){
  if(i)tick(i===4?4:3);
  frame();
  strip.getContext('2d').drawImage(scene,scene.width/2-130,scene.height/2-245,200,210,i*200,0,200,210);
  if(i===2){images['suction-world']=scene.toDataURL();await capture('portal');}
 }
 images['board-pull']=strip.toDataURL();
 if(boardOnly)return {checks,measurements,images};
 expect(!visible()&&other.progress===8,'The five-point reveal settles before opening the portal');
 until(()=>!board.roll&&!board.portal);
 expect(Math.hypot(second.x-secondPosition.x,second.y-secondPosition.y)>200&&wildLandsSurfaceAt(t.design,second.x,second.y)==='grass','The portal takes the roller to dry ground and finishes on its own');
 expect(first.x===firstPosition.x&&first.y===firstPosition.y,'The other explorer stays at the Homestead table');
 if(finalMode){
  expect(t.finalGame.opened,'The first completed portal crossing releases the ward');
  const {TWILIGHT_MAP_BOUNDS:area}=await import('./src/wildbound-twilight-edge.mjs');
  const map=tools.renderer.minimapTravelTargets.find(m=>m.world.width===area.right-area.left);
  expect(map&&map.world.top===area.top,'The expedition minimap retains whole-world coordinates after travel');
  const {drawHouseMist}=await import('./src/final-expedition.mjs');
  const canvas=document.createElement('canvas');canvas.width=200;canvas.height=160;
  const pen=canvas.getContext('2d'),left=8200+512-100,top=7050-80;
  function mist(time){
   pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,200,160);
   pen.translate(-left,-top);
   drawHouseMist(pen,{time,finalGame:{opened:false},design:t.design},{left,top,right:left+200,bottom:top+160});
   return pen.getImageData(0,0,200,160).data;
  }
  const before=mist(0),after=mist(2);
  expect(before[3]===0&&before[199*4+3]===255&&after.some((v,i)=>v!==before[i]),'Fog stays clear inside, opaque outside, and changes along the pixel edge');
  const {nearestTrainTrack}=await import('./src/train-track.mjs');
  const {upgradeHouseFeatures,defaultHouse}=await import('./src/house-design.mjs');
  const villa=defaultHouse(),mail=villa.furniture.find(f=>f.kind==='mailbox');
  Object.assign(mail,{x:880,y:1536});upgradeHouseFeatures(villa);
  const x=8200-800+mail.x+mail.w/2,y=7050-800+mail.y+mail.h/2;
  expect(wildLandsSurfaceAt(t.design,x,y)==='grass'&&[t.route,...t.otherRoutes].every(r=>nearestTrainTrack(r,x,y).distance>t.design.gauge/2+20),'Trackside Villa mailbox lands on grass clear of both railway services');
  const {meadowAllowed}=await import('./src/pixel-meadow.mjs');
  const covered=[];
  for(let dy=-240;dy<=240;dy+=24)for(let dx=-240;dx<=240;dx+=24)
   if(Math.hypot(dx,dy)<260&&meadowAllowed(g,6500+dx,3650+dy))covered.push([dx,dy]);
  expect(covered.length>20,'Fern Glade supports meadow cover inside its former bare circle');
  const {wildHomesteadDivingBoard}=await import('./src/wild-homestead-pool-board.mjs');
  const spring=wildHomesteadDivingBoard(t.design),pool=spring.pool;
  const splashes=()=>g.effects.filter(f=>f.particle==='jump-splash'&&f.seed===first.id);
  Object.assign(first,{x:pool.x+pool.w*.7,y:pool.y+pool.h*.7,swimming:false,jumpHeight:8,jumpVelocity:-95,groundHeight:0,landTime:0});
  until(()=>splashes().some(f=>f.scale===.73),20);
  const {launchHomesteadDive}=await import('./src/wild-homestead-pool-motion.mjs');
  Object.assign(first,{x:spring.tipX,y:spring.y,jumpVelocity:150,jumpHeight:2,swimming:false});
  launchHomesteadDive(g,first,spring,1,0);
  Object.assign(first,{x:pool.x+pool.w*.72,y:pool.y+pool.h*.65,jumpHeight:4,jumpVelocity:-100});
  until(()=>splashes().some(f=>Math.abs(f.scale-1.81*.9)<.001),20);
  expect(true,'Pool water receives a small ordinary landing splash and a ten-percent smaller board splash');
  const {drawWildBuildingSubject,wildBuildingSubjects}=await import('./src/wild-landmark-buildings.mjs');
  const subject=wildBuildingSubjects(t.design).filter(s=>s.wallHouse&&s.wildBuildingAsset.kind==='wall')
   .sort((a,b)=>b.wildBuildingAsset.w-a.wildBuildingAsset.w)[0];
  const wall=subject?.wildBuildingAsset;
  expect(!!subject?.wallHouse,'The visible interior face travels with its depth-sorted wall');
  const scene=document.createElement('canvas');scene.width=120;scene.height=80;
  const sc=scene.getContext('2d');sc.translate(0,45);sc.translate(-wall.x,-wall.y);
  const fixtures=['plant','lamp'].map((kind,i)=>({kind,x:wall.x+15+i*28,y:wall.y-13,w:22,h:22}));
  const samples=()=>sc.getImageData(0,45,70,Math.min(12,wall.h)).data;
  drawWildBuildingSubject(sc,g,subject);const face=samples();
  for(const f of fixtures)drawWildBuildingSubject(sc,g,{wildBuildingAsset:f});
  expect(fixtures.every(f=>f.y+f.h<subject.depth)&&samples().some((v,i)=>v!==face[i]),'Behind-wall plant and lamp overlap visible stone before occlusion');
  drawWildBuildingSubject(sc,g,subject);
  expect(samples().every((v,i)=>v===face[i]),'The foreground wall covers both fixtures across the overlap');
  return {checks,measurements,images};
 }
 const {Designer}=await import('./src/designer.mjs');
 const {EVENTS}=await import('./src/core.mjs');
 const {ITEMS}=await import('./src/items.mjs');
 const {wildBoardCards,drawWildBoardCard}=await import('./src/wild-board-cards.mjs');
 const studio=new Designer(assets,EVENTS,ITEMS,()=>{});
 studio.tab='Wilds board';studio.open();
 const panelFor=()=>studio.dialog.querySelector('.studio-authoring');
 const switchTab=name=>[...studio.dialog.querySelectorAll('nav button')].find(b=>b.textContent===name).click();
 expect(panelFor().querySelector('[aria-label="Event card"]').options.length===wildBoardCards.length,'Studio presents every active card in the deck');
 panelFor().querySelector('[data-add]').click();
 const title=panelFor().querySelector('[data-fields] textarea');
 title.value='Studio arrival test';title.dispatchEvent(new Event('input'));
 panelFor().querySelector('[data-save]').click();
 const history=wildBoardCards.filter(c=>c.name!=='Studio arrival test').map(c=>c.id);
 expect(drawWildBoardCard(g,{cardHistory:history},false)?.name==='Studio arrival test','A duplicated and renamed Studio card is playable from the same deck');
 window.desktop=window.verifiedStudioTools;switchTab('Pixel props');
 const waitFor=async(check)=>{for(let i=0;i<500;i++){if(check())return;await new Promise(r=>setTimeout(r,20));}throw Error('Studio preview timed out');};
 await waitFor(()=>panelFor().querySelector('[data-stack-status]').textContent.includes('16 layers'));
 await capture('studio');
 const preview=panelFor().querySelector('[data-turn]');images['studio-crate-turntable']=preview.toDataURL();
 expect(preview.getContext('2d').getImageData(0,0,180,140).data.some(v=>v),'The four registered example views carve a visible turntable');
 const propPanel=panelFor(),viewSelect=propPanel.querySelector('select');viewSelect.value='front';viewSelect.dispatchEvent(new Event('change'));
 const pxl=propPanel.querySelector('[data-edit] details');
 pxl.querySelector('[data-load]').click();await waitFor(()=>pxl.querySelector('textarea').value.includes('crate_front'));
 pxl.querySelector('[data-apply]').click();
 expect(pxl.querySelector('[role=status]').textContent.includes('19 × 16'),'The actual claude-pxl core paints the front elevation directly into the four-view project');
 const carve=[...propPanel.querySelectorAll('button')].find(b=>b.textContent==='Carve with sprite-stacking');carve.click();
 await waitFor(()=>propPanel.querySelector('[data-stack-status]').textContent.includes('Upstream carve'));
 expect(!carve.disabled,'The desktop IPC bridge passes the pxl-edited views to the actual upstream slicer and displays its stack');
 panelFor().querySelector('section [data-project]').parentElement.querySelector('[data-apply]').click();
 expect(!!JSON.parse(localStorage.getItem('wildbound-prop-stacks')).crypt_crate,'The Studio stack applies to the in-game crypt crate');
 switchTab('Style bible');
 await Promise.all([...panelFor().querySelectorAll('img')].map(img=>img.decode()));
 expect(panelFor().querySelectorAll('figure').length===6,'Style bible opens six labeled categories with readable reference images');
 studio.dialog.close();
 return {checks,measurements,images};
}
