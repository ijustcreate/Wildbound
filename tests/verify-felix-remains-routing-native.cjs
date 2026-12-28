const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','felix-remains-routing-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-remains-routing-')));app.commandLine.appendSwitch('mute-audio');
async function exercise(){
 await wildboundBoot.ready;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLandsByFloo}=await import('./src/lobby-floo.mjs'),{give}=await import('./src/items.mjs'),layout=await import('./src/felix-arcade-layout.mjs'),r=await import('./src/felix-arcade-resident.mjs'),{trainPrompt}=await import('./src/train-test.mjs'),room=await import('./src/felix-arcade-room.mjs'),{closeFelixArcadeCabinet}=await import('./src/felix-arcade-cabinet.mjs');
 const checks=[],images={},check=(v,m)=>{if(!v)throw Error(m);checks.push(m)},g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('pad:0','Explorer');g.persist=g.onSound=()=>{};
 p.profileId='native-remains-guest';p.coins=4;give(p.inventory,'floo_powder',2);give(p.inventory,'real_world_pixel');
 check(enterWildLandsByFloo(g,p,'felix-arcade').ok,'Floo enters Felix Arcade');g.trainTest.preparing=false;delete g.portalTransition;g.phase='play';g.spriteLibrary=wildboundPolishTest.assets.library;
 const cv=document.createElement('canvas');cv.width=1280;cv.height=800;cv.style='position:fixed;inset:0;width:1280px;height:800px;z-index:99999';document.body.append(cv);const renderer=new Renderer(cv,wildboundPolishTest.assets);renderer.setDynamicShadows(false);
 const frame=(name,x=444,y=245,zoom=1.4)=>{renderer.cameraOverride={x,y,zoom};renderer.camera={...renderer.cameraOverride};renderer.draw(g,.016,{sealCapture:true});images[name]=cv.toDataURL();};
 const no={use:false,store:false,offhand:false,close:false},tick=(input={})=>g.update(1/30,{[p.device]:{...no,...input}});
 function walk(x,y){for(let j=0;j<200&&Math.hypot(x-p.x,y-p.y)>3;j++){const d=Math.hypot(x-p.x,y-p.y);tick({x:(x-p.x)/d,y:(y-p.y)/d});}check(Math.hypot(x-p.x,y-p.y)<4,'walk '+x+','+y+' actual '+p.x+','+p.y);}
 function release(){p.consumeInput=false;p.interactUsed=false;tick();}
 const [folded,corner]=r.FELIX_ARCADE_REMAINS;
 Object.assign(p,{x:430,y:210,consumeInput:false,interactUsed:false});walk(460,228);check(trainPrompt(g,p).includes('PLAY FROG CROSSING'),'actual old remains spot now prompts Frog Crossing');check(!r.nearArcadeFelixRemains(p),'old remains cannot hijack interaction');
 frame('old-position-frog-control');
 check(room.interactFelixArcade(g,p),'actual Frog Crossing control opens');check(document.querySelector('#felix-arcade-cabinet[open]')?.dataset.game==='frog-crossing','correct game cabinet opens, not Felix conversation');
 closeFelixArcadeCabinet('leave');release();const frog=layout.FELIX_ARCADE_CABINETS.find(c=>c.id==='frog-crossing'),access=layout.arcadeCabinetAccess(frog);walk(access.x,access.y);check(trainPrompt(g,p).includes('PLAY FROG CROSSING'),'canonical Frog Crossing access also clear');
 const felix=r.arcadeFelixResident(g);Object.assign(felix,{x:446,y:249,phase:'wander',timer:90,cabinet:null,target:null});
 walk(430,234);walk(433,folded.y);check(trainPrompt(g,p).includes('INSPECT REMAINS'),'folded skeleton remains directly inspectable below prize counter');frame('folded-below-counter');
 release();check(room.interactFelixArcade(g,p),'folded remains triggers real local dialogue');const speech1=r.arcadeFelixSpeech(g);check(!!speech1&&!p.ui&&!p.consumeInput,'folded speech is world bubble without interaction lock');frame('folded-speech');
 walk(484,289);check(trainPrompt(g,p).includes('PRIZE BOOTH'),'ordinary prize booth remains interactive');frame('booth-open-space');
 walk(500,299);check(trainPrompt(g,p).includes('INSPECT REMAINS'),'original corner skeleton remains reachable');check(corner.x===505&&corner.y===303,'original corner skeleton unchanged');
 release();check(room.interactFelixArcade(g,p),'corner remains still triggers local dialogue');const speech2=r.arcadeFelixSpeech(g);check(!!speech2&&speech2.text!==speech1.text&&!p.ui&&!p.consumeInput,'corner has its distinct unlocked world bubble');frame('corner-speech');
 check(p.coins===4,'inspection and opening cabinet title consume no credits');return {checks,images};
}
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1280,height:800,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
try{await w.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});const report=await w.webContents.executeJavaScript('('+exercise.toString()+')()');
for(const [n,u]of Object.entries(report.images))fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(u.split(',')[1],'base64'));delete report.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...report,errors},null,2));console.log(JSON.stringify(report));app.exit(errors.length?1:0);}catch(e){console.error(e,errors);app.exit(1)}});