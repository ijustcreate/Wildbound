const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const base=path.resolve(__dirname,'..',process.env.WILDBOUND_VERIFY_APP||'.');
const output=path.resolve(__dirname,'../test-output',process.env.WILDBOUND_MAP_OUTPUT||'babblefish-native');
fs.mkdirSync(output,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-babblefish-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const portrait=process.env.WILDBOUND_MAP_PORTRAIT==='1';const win=new BrowserWindow({show:false,width:portrait?390:1170,height:portrait?720:756,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 const timer=setTimeout(()=>app.exit(2),180000);
 try{await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
 const r=await win.webContents.executeJavaScript('('+playtest+')().catch(error=>({failure:error.stack}))');
 if(r.failure){fs.writeFileSync(path.join(output,'failed-hit-target.png'),(await win.webContents.capturePage()).toPNG());throw Error(r.failure);}
 for(const [name,data] of Object.entries(r.images))fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(data,'base64'));
 fs.writeFileSync(path.join(output,"native-popup-controls.png"),(await win.webContents.capturePage()).toPNG());delete r.images;r.errors=errors;fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(r,null,2));console.log(JSON.stringify(r));if(errors.length)throw Error(errors.join('\n'));app.exit(0);
 }catch(error){fs.writeFileSync(path.join(output,'error.txt'),error.stack+'\n'+errors.join('\n'));console.error(error.stack,errors);app.exit(1);}finally{clearTimeout(timer);}
});
async function playtest(){
 await wildboundBoot.ready;
 await new Promise((resolve,reject)=>{const start=Date.now(),poll=()=>document.querySelector('#loading').classList.contains('done')?resolve():Date.now()-start>30000?reject(Error('Lobby timed out')):setTimeout(poll,100);poll()});
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{livingAnimals,initLivingEcosystem}=await import('./src/living-ecosystem.mjs');
 const {beginBabblefishFrame,finishBabblefishFrame,observeBabblefishCritter,carriesBabblefish}=await import('./src/babblefish-emotes.mjs'),{drawLivingAnimal}=await import('./src/living-ecosystem.mjs');
 const {ITEMS}=await import('./src/items.mjs');
 const T=wildboundPolishTest,checks=[],images={};
 const check=(ok,name)=>{if(!ok)throw Error(name);checks.push(name);};
 check(ITEMS.babblefish,'Babblefish item registered in game');
 const g=new Game(()=>.37,{deferWorld:true}),p=g.addPlayer('pad:0','One');
 g.houseWorldsEnabled=false;g.environment='forest';g.start();g.openingBoard=null;g.bloom=3;g.persist=()=>{};g.onSound=()=>{};g.generatedEnvironment='forest';initLivingEcosystem(g);
 const critter=livingAnimals(g).find(a=>['bird','frog','dragonfly','scavenger'].includes(a.kind));check(critter,'Actual forest native wildlife spawned');
 p.x=critter.x+15;p.y=critter.y+15;p.inventory=[];
 T.game=g;T.show('play');const renderer=new Renderer(document.querySelector('#game-canvas'),T.assets);T.renderer=renderer;renderer.babblefishDebug={};
 const frame=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(r=>frame(r));
 const draw=()=>{renderer.cameraOverride={x:p.x,y:p.y,zoom:1.3};renderer.camera={...renderer.cameraOverride};renderer.draw(g,.032);return renderer.babblefishProbe?.active===true;};
 check(!draw(),'Native forest with no translator produces no speech');
 p.inventory=[{type:'babblefish',qty:1}];g.time=10;check(!draw(),'Native pickup does not immediately chatter');
 g.time=16;check(draw(),'Native forest critter appears with translated speech '+JSON.stringify({debug:renderer.babblefishDebug,critter,p:{x:p.x,y:p.y,ui:p.ui,inventory:p.inventory},phase:g.phase,camera:renderer.camera}));g.time=16.5;draw();images['forest-speech']=renderer.canvas.toDataURL().split(',')[1];
 p.inventory=[];check(!draw(),'Removing item immediately suppresses speech');
 p.inventory=[{type:'babblefish',qty:1}];g.time=17;check(!draw(),'Reacquiring waits before chatter');g.time=23;check(draw(),'Native speech returns after reacquisition');
 // Direct native art pass in two camera panes: visible actors and the holder's
 // actual screen anchor are registered via the same observer used by Renderer.
 const q=g.addPlayer('pad:1','Two',true);p.inventory=[];q.inventory=[{type:'babblefish',qty:1}];
 const make=ids=>{const canvas=document.createElement('canvas');canvas.width=360;canvas.height=230;return {canvas,ctx:canvas.getContext('2d'),viewport:{w:360,h:230},cameraOwnerIds:ids,camera:{x:180,y:115,zoom:1}};};
 const left=make([p.id]),right=make([q.id]),shared=make([p.id,q.id]);
 const animals=[{id:'native-frog',kind:'frog',x:190,y:110},{id:'native-dragonfly',kind:'dragonfly',x:210,y:130,phase:1}];
 const sub=(r,who,time,subjects=animals)=>{g.time=time;r.ctx.clearRect(0,0,360,230);beginBabblefishFrame(r,g);for(const a of who)observeBabblefishCritter(r.ctx,a,{x:180,y:115});for(const a of subjects)drawLivingAnimal(r.ctx,a,time);finishBabblefishFrame(r,g);return r.babblefishProbe?.active===true;};
 for(const r of [left,right,shared])sub(r,[p,q],30);
 check(!sub(left,[p],36)&&sub(right,[q],36)&&sub(shared,[p,q],36),'Second character holder works in own pane and shared camera, first pane remains silent');
 sub(shared,[p,q],36.5);images['shared-native']=shared.canvas.toDataURL().split(',')[1];
 q.inventory=[];check(!sub(right,[q],36.1),'Split pane speech clears when holder drops translator');
 q.inventory=[{type:'babblefish',qty:1}];sub(right,[q],40);check(!sub(right,[q],46,[{...animals[0],x:350,y:215}]),'Distant creature does not speak');
 // Multiple seeded conversations, no mutations to critter state, rare reply.
 let paired=false;const snapshot=JSON.stringify(animals);let max=0;const start=performance.now();
 for(let n=0;n<80;n++){const t=60+n*50;sub(shared,[p,q],t);if(shared.babblefishProbe?.active&&shared.babblefishProbe.partner){paired=true;sub(shared,[p,q],t+1);images['paired']=shared.canvas.toDataURL().split(',')[1];sub(shared,[p,q],t+3);images['paired-reply']=shared.canvas.toDataURL().split(',')[1];}sub(shared,[p,q],t+6);max=Math.max(max,shared.babblefishProbe?.observed||0);}
 check(JSON.stringify(animals)===snapshot,'Ambient exchanges never mutate critter motion or simulation');check(paired,'Occasional two-critter interaction appears');
 check(max<=48,'Observation budget stays bounded');
 const elapsedMs=performance.now()-start;
 const {fallbackCapture}=await import('./src/radar-minimap.mjs'),{ALIEN_CAVE_ROOM,ALIEN_CAVE_BOUNDS}=await import('./src/frozen-alien-cave.mjs');
 const map=document.createElement('canvas');map.width=map.height=768;const pen=map.getContext('2d');
 const cave={trainTest:{design:{activeRoom:ALIEN_CAVE_ROOM}}},bounds=fallbackCapture(cave,{x:8700,y:1600},map,pen);
 check(bounds.left===ALIEN_CAVE_BOUNDS.x&&bounds.width===ALIEN_CAVE_BOUNDS.w&&bounds.height===ALIEN_CAVE_BOUNDS.h,'Cave supplemental map uses actual local terrain bounds');
 const colors=new Set();for(let y=40;y<768;y+=48)for(let x=40;x<768;x+=48)colors.add(pen.getImageData(x,y,1,1).data.join(','));
 check(colors.size>12,'Cave minimap contains native rendered floor, walls and pool pixels');images['cave-map']=map.toDataURL().split(',')[1];
 return {checks,images,elapsedMs,maxCandidates:max};
}
