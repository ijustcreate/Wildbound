const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root,baseline=process.argv.includes('--baseline');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio',...process.argv.slice(2)],{env,cwd:root,encoding:'utf8',timeout:180000});
 console.log(r.stdout||'',r.stderr||'',r.error||'',r.status,r.signal);process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-ice-organic-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:900,height:650,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);console.log(e.message)});
 const timer=setTimeout(()=>{console.error('native timeout');app.exit(1)},155000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')('+JSON.stringify(baseline)+')');
  const output=path.join(root,'test-output','lightning-rod-event-'+(baseline?'alpha206-before':'candidate'));fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,metrics:result.metrics,output,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {trainInteraction,trainPrompt}=await import('./src/train-test.mjs'),{wildHomestead,wildHomesteadBoardTable}=await import('./src/wild-homestead-layout.mjs');
 const {wildBoardCards}=await import('./src/wild-board-cards.mjs'),{beginBoardEncounter,tickBoardEncounters}=await import('./src/wild-board-encounters.mjs');
 const {rodIsOutdoors,rodPlacement,activeRodStrike}=await import('./src/homestead-lightning-rod.mjs'),{saveSession,restoreSession}=await import('./src/session.mjs');
 const assets=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Storm QA');g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;enterWildLands(g,{persistent:true,homeStart:true});
 const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const canvas=document.createElement('canvas');canvas.width=900;canvas.height=650;canvas.style='position:absolute;left:0;top:0;width:900px;height:650px';document.body.append(canvas);const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 const checks=[],images=[],metrics={},ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 const place=(x,y)=>Object.assign(p,{x,y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,underBridge:false,trainDeck:false,trainGround:0,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null,attack:0,faceX:0,faceY:1});
 const capture=(name,x,y,zoom=2.2)=>{r.cameraOverride={x,y,zoom};Object.assign(r.camera,r.cameraOverride);for(let i=0;i<5;i++){r.trainScene=null;r.draw(g,.016);}images.push({name,data:canvas.toDataURL('image/png')});};
 const b=t.homesteadBoard={quests:[],treasureMarks:0,pawns:g.players.map(p=>({id:p.id,device:p.device,name:p.name,hp:p.hp,progress:0,boardProgress:0,rolls:0})),turnOrder:[],turn:0,round:1,locked:false,roll:null,rollCooldown:0,event:null};
 const card=wildBoardCards.find(c=>c.id==='wild-8'),point={x:p.x,y:p.y},q=beginBoardEncounter(g,b,card,point,p.id,point),board=wildHomesteadBoardTable(t.design);
 ok('actual board card creates one rod',q.rod&&q.steps.length===1);ok('rod next to board indoors',Math.hypot(q.rod.x-board.x-board.w/2,q.rod.y-board.y-board.h/2)<95&&!rodIsOutdoors(g,q.rod.x,q.rod.y));
 place(q.rod.x+14,q.rod.y);capture('01-single-rod-by-board',p.x,p.y,2.5);ok('native interaction prompt is take rod',trainPrompt(g,p).includes('TAKE LIGHTNING ROD'));
 for(let i=0;i<120;i++)tickBoardEncounters(g,b,.1,{});ok('standing by rod or old timer cannot complete',!q.done&&!g.loot.some(l=>l.type==='storm_wand'));
 ok('actual pickup moves rod into carry state',trainInteraction(g,p)&&q.rod.carrier===p.id);capture('02-carried-rod',p.x,p.y,2.5);trainInteraction(g,p);ok('indoor placement rejected',!q.done&&q.rod.carrier===p.id);
 const saved=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));saved.trainTest.streamDisabled=true;stopRailwayStream(saved.trainTest);ok('carry survives isolated reload',saved.trainTest.homesteadBoard.quests[0].rod.carrier===p.id);
 const d=wildHomestead(t.design).doors.find(d=>d.y===7354);const gx=d.x+d.w/2,gy=d.y-24;const sx=p.x,sy=p.y,step=8;
 // Grid search a walkable route through the actual house from pickup to the
 // exterior door. Move by real collision-tested actor displacement, never
 // teleport the carrier between the board and the yard.
 const key=(x,y)=>x+','+y,queue=[[0,0]],parents=new Map([[key(0,0),null]]);let dest=null;
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 for(let k=0;k<queue.length&&k<15000;k++){const [ix,iy]=queue[k],x=sx+ix*step,y=sy+iy*step;if(Math.hypot(x-gx,y-gy)<13){dest=[ix,iy];break;}for(const [dx,dy] of dirs){const a=ix+dx,z=iy+dy,id=key(a,z),xx=sx+a*step,yy=sy+z*step;if(parents.has(id)||Math.abs(xx-sx)>450||Math.abs(yy-sy)>450||g.blocked(xx,yy,8,false,true,false,0,0,false,p))continue;parents.set(id,[ix,iy]);queue.push([a,z]);}}
 ok('walkable path from board to real exterior door',dest);const path=[];for(let q=dest;q;q=parents.get(key(...q)))path.push(q);path.reverse();
 for(const [ix,iy] of path.slice(1)){const x=sx+ix*step,y=sy+iy*step;g.moveActor(p,x-p.x,y-p.y);tickBoardEncounters(g,b,.025,{});}
 ok('actual rod carrier walks to door',Math.hypot(p.x-gx,p.y-gy)<25&&q.rod.carrier===p.id);
 ok('door interaction is not consumed by carrying',trainInteraction(g,p)&&d.open);capture('03-carried-through-door',p.x,p.y,2);
 for(let i=0;i<65&&!rodPlacement(g,p);i++){g.enemies=[];g.update(.025,{keyboard:{y:1}});}
 ok('native walking outside permits placement',rodPlacement(g,p));ok('visible place prompt',trainPrompt(g,p).includes('PLACE LIGHTNING ROD'));
 const strike=rodPlacement(g,p);ok('actual outside placement completes',trainInteraction(g,p)&&q.done&&q.rod.rewardDropped&&b.treasureMarks===1);
 const loot=g.loot.filter(l=>l.type==='storm_wand');ok('one manual wand loot at precise lightning impact',loot.length===1&&loot[0].x===strike.x&&loot[0].y===strike.y&&loot[0].manualPickup);
 ok('visible strike is anchored to placed rod',activeRodStrike(g)?.x===strike.x&&activeRodStrike(g)?.y===strike.y);
 capture('04-lightning-strike',strike.x,strike.y-60,2);t.time+=.4;capture('05-wand-loot',strike.x,strike.y,2.5);
 tickBoardEncounters(g,b,.05,{});const again=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));again.trainTest.streamDisabled=true;stopRailwayStream(again.trainTest);ok('reload retains exactly one wand and mark, no duplication',again.loot.filter(l=>l.type==='storm_wand').length===1&&again.trainTest.homesteadBoard.treasureMarks===1);
 return{checks,images,metrics};
}
