const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','void-sister-art-'+(process.env.WB_SISTER_PHASE||'after'));fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-voidmaze-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:960,height:640,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
try{await w.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});
const r=await w.webContents.executeJavaScript(`(async()=>{await wildboundBoot.ready;
const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs'),{MOONWALKER_SHOES}=await import('./src/wildbound-desktop-items.mjs'),{DREAMEMBER_LANTERN}=await import('./src/iri-dream.mjs'),{trainInteraction,trainPrompt}=await import('./src/train-test.mjs'),{enableExpeditionLayers,focusExpeditionLayer,switchPartitionedExpeditionLayer,expeditionRoom}=await import('./src/expedition-player-layers.mjs'),{TWILIGHT_PYRAMID_ROOM}=await import('./src/twilight-pyramid-layout.mjs'),m=await import('./src/void-maze-layout.mjs');
const images={},stats={},checks=[],check=(v,msg)=>{if(!v)throw Error(msg);checks.push(msg)},cv=document.createElement('canvas');cv.style='position:fixed;inset:0;width:960px;height:640px;z-index:99999';document.body.append(cv);
const renderer=new Renderer(cv,wildboundPolishTest.assets),g=new Game(()=>.45,{deferWorld:true}),p=g.addPlayer('keyboard','Void visitor');g.phase='play';g.onSound=g.persist=()=>{};check(enterWildLands(g,{persistent:true}).ok,'native Wild Lands route');g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.enemies=[];g.spriteLibrary=wildboundPolishTest.assets.library;g.weather=null;
p.equipment.feet=MOONWALKER_SHOES;p.twilightReality=true;enableExpeditionLayers(g);focusExpeditionLayer(g);switchPartitionedExpeditionLayer(g,TWILIGHT_PYRAMID_ROOM);
const sample=()=>{const data=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let warm=0,purple=0,yellow=0;for(let i=0;i<data.length;i+=4){const [r,gg,b]=[data[i],data[i+1],data[i+2]];if(r>b+20&&gg>b+9)warm++;if(b>r+20&&b>gg+12)purple++;if(r>190&&gg>130&&r>b+55&&gg>b+35)yellow++;}return {warm,purple,yellow,pixels:data.length/4};};
const snap=(name)=>{renderer.cameraOverride={x:p.x,y:p.y-25,zoom:1.3};renderer.camera={...renderer.cameraOverride};renderer.draw(g,.016);images[name]=cv.toDataURL();stats[name]=sample();};
Object.assign(p,m.VOID_PRISM_MAZE_DOOR);check(trainInteraction(g,p)&&expeditionRoom(g,p)===m.VOID_MAZE_ROOM,'native prism door to maze');
Object.assign(p,m.VOID_MAZE_EXIT);check(trainInteraction(g,p)&&expeditionRoom(g,p)===m.VOID_SISTER_ROOM,'far threshold to sister');p.equipment.hand1=null;
const frame=(name,x,y,z)=>{Object.assign(p,{x,y});renderer.cameraOverride={x:8000,y:5074,zoom:z};renderer.camera={...renderer.cameraOverride};renderer.draw(g,.016);images[name]=cv.toDataURL();stats[name]=sample();};
frame('01-sister-overview',8000,5180,1.3);frame('02-sister-center',7990,5140,1.6);frame('03-sister-blocked',8030,5021,1.6);
Object.assign(p,m.VOID_PRISM_MAZE_DOOR);check(!trainPrompt(g,p)&&!trainInteraction(g,p),'blocked northern exit noninteractable');
Object.assign(p,m.VOID_SISTER_RETURN);check(trainInteraction(g,p)&&expeditionRoom(g,p)===m.VOID_MAZE_ROOM,'south return to maze');check(p.twilightReality,'Twilight gameplay reality retained');snap('04-return-void-maze');
return {images,stats,checks,seed:p.voidMazeSeed,route:m.voidMazeSolution(m.makeVoidMaze(p.voidMazeSeed)).length};})()`);
for(const[name,data]of Object.entries(r.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));delete r.images;
if((process.env.WB_SISTER_PHASE||'after')==='after'){
 const s=r.stats['03-sister-blocked'],m=r.stats['04-return-void-maze'];
 if(!(s.warm>s.pixels*.5&&s.yellow>100&&s.purple<s.pixels*.015&&m.purple>m.pixels*.5))throw Error('Wrong local visual reality '+JSON.stringify({s,m}));
 r.checks.push('ordinary warm stone and yellow flames; no full-screen purple grade in sister even while Twilight flag remains set; purple maze restored');
}
fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...r,errors,muted:w.webContents.isAudioMuted()},null,2));app.exit(errors.length?1:0);
}catch(e){console.error(e,errors);fs.writeFileSync(path.join(out,'error.txt'),String(e.stack||e));app.exit(1);}});
