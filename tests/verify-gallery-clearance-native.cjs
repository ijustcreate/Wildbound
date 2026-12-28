const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','gallery-clearance-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-gallery-clearance-')));app.commandLine.appendSwitch('mute-audio');
async function exercise(){
 await wildboundBoot.ready;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLandsByFloo}=await import('./src/lobby-floo.mjs'),{give}=await import('./src/items.mjs'),{FELIX_ARCADE_SKEEBALL_LANES:lanes,FELIX_ARCADE_FURNITURE,FELIX_ARCADE_ANNEX:annex,FELIX_ARCADE_DOORWAY:door,FELIX_ARCADE_LEADERBOARD:board,arcadeCabinetAccess,felixArcadeBlocked}=await import('./src/felix-arcade-layout.mjs'),{arcadeSkeeBallView}=await import('./src/felix-arcade-skeeball.mjs'),{trainPrompt}=await import('./src/train-test.mjs'),{arcadeFelixResident,tickFelixArcadeResident}=await import('./src/felix-arcade-resident.mjs'),{interactFelixArcade}=await import('./src/felix-arcade-room.mjs'),{closeFelixArcadeCabinet}=await import('./src/felix-arcade-cabinet.mjs');
 const checks=[],images={},check=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('pad:0','North'),q=g.addPlayer('pad:1','South');g.persist=g.onSound=()=>{};
 for(const a of [p,q]){a.profileId='native-clearance-'+a.id;a.coins=4;give(a.inventory,'floo_powder',2);give(a.inventory,'real_world_pixel');}
 check(enterWildLandsByFloo(g,p,'felix-arcade').ok,'Floo enters gallery room with two explorers');g.trainTest.preparing=false;delete g.portalTransition;g.phase='play';g.spriteLibrary=wildboundPolishTest.assets.library;
 const cv=document.createElement('canvas');cv.width=1280;cv.height=800;cv.style='position:fixed;inset:0;width:1280px;height:800px;z-index:99999';document.body.append(cv);const renderer=new Renderer(cv,wildboundPolishTest.assets);renderer.setDynamicShadows(false);
 function frame(name,x=700,y=155,zoom=1.2){renderer.cameraOverride={x,y,zoom};renderer.camera={...renderer.cameraOverride};renderer.draw(g,.016,{sealCapture:true});images[name]=cv.toDataURL();}
 const no={use:false,store:false,offhand:false,close:false},tick=(a={},b={})=>g.update(1/30,{[p.device]:{...no,...a},[q.device]:{...no,...b}});
 function walk(a,x,y){for(let j=0;j<220&&Math.hypot(x-a.x,y-a.y)>3;j++){const d=Math.hypot(x-a.x,y-a.y),i={x:(x-a.x)/d,y:(y-a.y)/d};if(a===p)tick(i,{});else tick({},i);}check(Math.hypot(x-a.x,y-a.y)<4,'walk '+a.name+' '+x+','+y+' actual '+a.x+','+a.y);}
 const [pinA,pinB]=FELIX_ARCADE_FURNITURE.filter(f=>f.kind==='pinball'),west=Math.round((annex.left+pinA.x-pinA.hx)/2),aisle=Math.round((pinB.x+pinB.hx+lanes[0].x-lanes[0].hx)/2),entry=(door.top+door.bottom)/2,front=pinB.y+pinB.hy+28,rear=board.y+26,[a,b]=lanes.map(arcadeCabinetAccess),south=b.y+34;
 Object.assign(p,{x:490,y:entry,consumeInput:false,interactUsed:false});Object.assign(q,{x:460,y:entry,consumeInput:false,interactUsed:false});
 walk(p,west,entry);walk(p,west,front);frame('west-entry');walk(p,aisle,front);walk(p,aisle,rear);walk(p,board.x,rear);check(trainPrompt(g,p).includes('READ LOCAL HIGH SCORES'),'records prompt reached on feet along widened aisle');frame('score-aisle',710,155,1.2);
 check(interactFelixArcade(g,p),'actual records board opens behind lanes');const boardDialog=document.querySelector('#felix-arcade-cabinet[open]');check(!!boardDialog,'wall standings are a real modal');closeFelixArcadeCabinet('leave');p.consumeInput=false;p.interactUsed=false;
 walk(p,aisle,rear);walk(p,aisle,front);for(const pin of [pinA,pinB]){const spot=arcadeCabinetAccess(pin);walk(p,spot.x,front);walk(p,spot.x,spot.y);check(trainPrompt(g,p).toUpperCase().includes(pin.title.toUpperCase()),'direct '+pin.title+' prompt from newly widened entrance');walk(p,spot.x,front);}
 walk(p,aisle,front);walk(p,aisle,south);walk(p,a.x,south);walk(p,a.x,a.y);
 walk(q,west,entry);walk(q,west,south);walk(q,b.x,south);walk(q,b.x,b.y);
 check(trainPrompt(g,p).includes('SKEE-BALL')&&trainPrompt(g,q).includes('SKEE-BALL'),'two independent lane approaches from actual walk');check(!arcadeSkeeBallView(g,lanes[0].id)&&!arcadeSkeeBallView(g,lanes[1].id),'both idle lanes remain empty');frame('both-lanes');
 // Use the resident's native navigation, not a teleport to his target cabinet.
 walk(p,a.x,south);walk(p,west,south);walk(p,west,entry);walk(p,490,entry);walk(p,440,entry);walk(p,440,entry+35);
 walk(q,b.x,south);walk(q,west,south);walk(q,west,entry);walk(q,490,entry);walk(q,410,entry);
 const resident=arcadeFelixResident(g);
 for(const [index,id] of [[3,'skee-ball'],[7,'skee-ball-2']]){Object.assign(resident,{phase:'wander',timer:0,rounds:0,gameIndex:index,cabinet:null,target:null});let arrived=false;for(let j=0;j<1300;j++){tickFelixArcadeResident(g,.05);if(felixArcadeBlocked(resident.x,resident.y,7))throw Error('Felix crosses obstacle');if(resident.phase==='playing'&&resident.cabinet===id){arrived=true;break;}}check(arrived,'Felix genuinely navigates to '+id);}
 check(p.coins===4&&q.coins===4,'walking, scores and NPC do not spend player credits');frame('resident-lane-2');
 return {checks,images};
}
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1280,height:800,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
try{await w.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});const report=await w.webContents.executeJavaScript('('+exercise.toString()+')()');
for(const [n,u]of Object.entries(report.images))fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(u.split(',')[1],'base64'));delete report.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...report,errors},null,2));console.log(JSON.stringify(report));app.exit(errors.length?1:0);}catch(e){console.error(e,errors);app.exit(1)}});