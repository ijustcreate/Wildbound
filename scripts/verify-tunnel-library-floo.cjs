const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {app,BrowserWindow}=require('electron'),root=path.resolve(__dirname,'..');
const appRoot=path.resolve(process.env.WILDBOUND_VERIFY_APP||root),out=path.join(root,'test-output/tunnel-library-hearth',process.env.WILDBOUND_REPORT||'source');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-library-floo-')));
app.commandLine.appendSwitch('mute-audio');
const deadline=setTimeout(()=>app.exit(2),240000);
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1000,height:700,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 try{
 const fixture=path.join(out,'review.html');fs.writeFileSync(fixture,'<base href='+JSON.stringify(require('node:url').pathToFileURL(appRoot+path.sep).href)+'>');await win.loadFile(fixture);
 const data=await win.webContents.executeJavaScript('('+verify+')()');
 for(const[name,url] of Object.entries(data.shots||{}))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(url.split(',')[1],'base64'));
 delete data.shots;
 const report={...data,errors,muted:win.webContents.isAudioMuted(),appRoot};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));if(!data.ok||errors.length)throw Error(data.error||errors.join('\n'));
 clearTimeout(deadline);app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}
});
async function verify(){
 const {Game}=await import('./src/core.mjs'),{Assets}=await import('./src/assets.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {enterShackTunnel}=await import('./src/hogwarts-travel.mjs');
 const {trainPrompt,trainWorldBlocked}=await import('./src/train-test.mjs');
 const {HOMESTEAD_HEARTH,flooFireGreen}=await import('./src/floo-travel.mjs');
 const {discoverFloo,knowsFloo}=await import('./src/floo-knowledge.mjs');
 const {wildHomesteadHearth}=await import('./src/wild-homestead-layout.mjs');
 const {hogwartsHearths,hogwartsWorldPoint,hogwartsMap}=await import('./src/hogwarts-layout.mjs');
 const {TUNNEL_LIBRARY_HEARTH:local}=await import('./src/tunnel-library-hearth.mjs');
 const {drawHogwartsScene,drawHogwartsMap}=await import('./src/hogwarts-scene.mjs');
 const {npcDialogueView}=await import('./src/npc-quests.mjs'),{give,count}=await import('./src/items.mjs');
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Archive reader');
 const assets=new Assets();await assets.load();g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;g.openingBoard=false;
 enterWildLands(g,{persistent:true});g.trainTest.preparing=false;
 const h=hogwartsHearths().find(h=>h.id===local.id),log=[],shots={};
 const step=(input={})=>g.update(.05,{keyboard:input});
 const wait=n=>{for(let i=0;i<n;i++)step();};
 const check=(condition,label)=>{if(!condition)throw Error(label);log.push(label);};
 const canvas=document.createElement('canvas'),r=new Renderer(canvas,assets);
 function capture(name){const w=940,hg=570,zoom=1.65,x=h.x+96,y=h.y-45;canvas.width=w;canvas.height=hg;r.camera={x,y,zoom};
 const b={left:x-w/(2*zoom),top:y-hg/(2*zoom),right:x+w/(2*zoom),bottom:y+hg/(2*zoom)},c=r.ctx;
 c.save();c.translate(w/2,hg/2);c.scale(zoom,zoom);c.translate(-x,-y);drawHogwartsScene(r,g,w,hg,b,[p],trainPrompt);c.restore();drawHogwartsMap(r,g,w,hg);
 shots[name]=canvas.toDataURL();
 }
 try{
 check(h&&h.room==='hogwarts-tunnel'&&h.x===hogwartsWorldPoint(local).x,'network registration and coordinates');
 check(hogwartsMap(h.room).hearths.includes(local),'map portal marker');
 give(p.inventory,'floo_powder',2);discoverFloo(g,p,HOMESTEAD_HEARTH.id);
 check(!knowsFloo(p,h.id),'undiscovered until visit');
 check(enterShackTunnel(g,p),'enter tunnel');wait(28);
 Object.assign(p,h.approach);step();
 check(knowsFloo(p,h.id),'discover from actual visit');
 check(!trainWorldBlocked(g,h.approach.x,h.approach.y,8),'walkable interaction');
 check(trainWorldBlocked(g,h.x+20,h.y-6,8)&&trainWorldBlocked(g,h.x,h.y-24,8),'solid jamb and rear');
 check(!trainWorldBlocked(g,h.x,h.y-6,8),'walkable fire opening');
 check(trainPrompt(g,p).includes('FLOO'),'native interaction prompt');
 capture('library-hearth');
 step({interact:true});
 check(p.ui?.flooHearth===h.id,'interact opens Floo dialogue');
 check(npcDialogueView(g,p).choices.some(c=>c.action==='floo:homestead'&&!c.disabled),'known destination selectable');
 g.inventoryAction(p,'floo:homestead');check(flooFireGreen(g,h.id),'green departure flame');
 capture('library-floo-flame');wait(15);
 check(!g.trainTest.design.activeRoom,'depart to homestead');check(count(p,'floo_powder')===1,'one powder spent');
 // This fixture draws only the library, not the surface preparation renderer.
 g.trainTest.preparing=false;
 const home=wildHomesteadHearth(g.trainTest.design);Object.assign(p,{x:home.x,y:home.y+19});step();p.ui={panel:'pack',index:p.inventory.findIndex(item=>item?.type==='floo_powder')};g.inventoryAction(p,'use');
 check(p.ui?.flooHearth===HOMESTEAD_HEARTH.id,'homestead source opens');
 check(npcDialogueView(g,p).choices.some(c=>c.action==='floo:'+h.id&&!c.disabled),'library selectable from homestead');
 g.inventoryAction(p,'floo:'+h.id);wait(15);
 check(g.trainTest.design.activeRoom===h.room,'arrive back in hidden library');
 check(Math.hypot(p.x-h.landing.x,p.y-h.landing.y)<72&&!trainWorldBlocked(g,p.x,p.y,8),'safe landing');
 check(count(p,'floo_powder')===0,'second powder spent');
 capture('library-arrival');return {ok:true,log,shots};
 }catch(error){return {ok:false,log,shots,error:error.stack,room:g.trainTest?.design.activeRoom,hero:{x:p.x,y:p.y},ui:p.ui,notice:g.trainTest.notice,powder:count(p,'floo_powder'),transfer:g.trainTest.flooTransfer};}
}