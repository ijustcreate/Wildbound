const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','void-maze-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-voidmaze-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:960,height:640,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
try{await w.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});
const r=await w.webContents.executeJavaScript(`(async()=>{await wildboundBoot.ready;
const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs'),{MOONWALKER_SHOES}=await import('./src/wildbound-desktop-items.mjs'),{DREAMEMBER_LANTERN}=await import('./src/iri-dream.mjs'),{trainInteraction,trainPrompt}=await import('./src/train-test.mjs'),{enableExpeditionLayers,focusExpeditionLayer,switchPartitionedExpeditionLayer,expeditionRoom}=await import('./src/expedition-player-layers.mjs'),{TWILIGHT_PYRAMID_ROOM}=await import('./src/twilight-pyramid-layout.mjs'),m=await import('./src/void-maze-layout.mjs');
const images={},checks=[],check=(v,msg)=>{if(!v)throw Error(msg);checks.push(msg)},cv=document.createElement('canvas');cv.style='position:fixed;inset:0;width:960px;height:640px;z-index:99999';document.body.append(cv);
const renderer=new Renderer(cv,wildboundPolishTest.assets),g=new Game(()=>.45,{deferWorld:true}),p=g.addPlayer('keyboard','Void visitor');g.phase='play';g.onSound=g.persist=()=>{};check(enterWildLands(g,{persistent:true}).ok,'native Wild Lands route');g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.enemies=[];g.spriteLibrary=wildboundPolishTest.assets.library;g.weather=null;
p.equipment.feet=MOONWALKER_SHOES;p.twilightReality=true;enableExpeditionLayers(g);focusExpeditionLayer(g);switchPartitionedExpeditionLayer(g,TWILIGHT_PYRAMID_ROOM);
const snap=(name)=>{renderer.cameraOverride={x:p.x,y:p.y-25,zoom:1.3};renderer.camera={...renderer.cameraOverride};renderer.draw(g,.016);images[name]=cv.toDataURL();};
Object.assign(p,m.VOID_PRISM_MAZE_DOOR);check(trainInteraction(g,p)&&expeditionRoom(g,p)===m.VOID_MAZE_ROOM,'native prism door to maze');
const layout=m.makeVoidMaze(p.voidMazeSeed),wall=layout.walls.find(w=>w.y1===w.y2&&w.y1>m.VOID_MAZE_BOUNDS.top&&w.y1<m.VOID_MAZE_BOUNDS.bottom-124);
Object.assign(p,m.VOID_MAZE_ARRIVAL);snap('01-entrance-dark');p.equipment.hand1='trail_lantern';snap('02-ordinary-lantern');p.equipment.hand1=DREAMEMBER_LANTERN;snap('03-dreamember-revealed');
if(layout.bones.length){const b=layout.bones[0];Object.assign(p,{x:b.x+22,y:b.y+16});snap('04-remains');}
Object.assign(p,{x:(wall.x1+wall.x2)/2,y:wall.y1+12});check(!m.voidMazeInvalid(layout,p.x,p.y),'grazing is allowed');snap('05-grazing');for(let i=0;i<5&&!p.voidMazeFade;i++)g.update(.05,{keyboard:{y:-1}});check(!!p.voidMazeFade,'actual controller pushes into soft wall');
g.update(.05,{});g.update(.05,{});snap('06-fade');
for(let i=0;i<22;i++)g.update(.05,{});check(!p.voidMazeFade&&Math.abs(p.y-m.VOID_MAZE_ARRIVAL.y)<1,'rematerialized at entrance');
const route=m.voidMazeSolution(layout);
for(const point of [...route,m.VOID_MAZE_EXIT]){
  for(let i=0;i<90;i++){let dx=point.x-p.x,dy=point.y-p.y,d=Math.hypot(dx,dy);if(d<5)break;g.update(.05,{keyboard:{x:dx/Math.max(d,8),y:dy/Math.max(d,8)}});}
  check(Math.hypot(point.x-p.x,point.y-p.y)<6&&!p.voidMazeFade,'controller route waypoint');
}
snap('07-far-door');check(trainInteraction(g,p)&&expeditionRoom(g,p)===m.VOID_SISTER_ROOM,'far threshold to sister');Object.assign(p,{x:8000,y:5140});snap('08-sister-chamber');Object.assign(p,{x:8000,y:5021});snap('09-sand-blocked-exit');
return {images,checks,seed:p.voidMazeSeed,route:m.voidMazeSolution(layout).length};})()`);
for(const[name,data]of Object.entries(r.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));delete r.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...r,errors,muted:w.webContents.isAudioMuted()},null,2));app.exit(errors.length?1:0);
}catch(e){console.error(e,errors);fs.writeFileSync(path.join(out,'error.txt'),String(e.stack||e));app.exit(1);}});
