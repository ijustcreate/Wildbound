const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','hemming-overlay');
fs.mkdirSync(out,{recursive:true});app.disableHardwareAcceleration();app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-hemming-')));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1240,height:780,webPreferences:{backgroundThrottling:false}}),errors=[];
 w.webContents.setAudioMuted(true);w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const run=s=>w.webContents.executeJavaScript(s),results=[];
 try{
 await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});await run('window.wildboundBoot.ready');await run('verifyVendingUI("xbox")');
 await run('(async()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(raf);})()');
 for(const [width,height,device] of [[1240,780,'keyboard'],[400,700,'keyboard'],[1240,780,'pad:0']]){
 w.setContentSize(width,height);await new Promise(r=>setTimeout(r,180));
 const result=await run(`(async()=>{const {g,p,panel,draw}=vendingUIQA,{tickStorageRoom}=await import('./src/storage-room.mjs'),{OUTFIT_BENCH}=await import('./src/outfit-keeper-station.mjs');const assert=(v,m)=>{if(!v)throw Error(m)};p.ui=null;p.device=${JSON.stringify(device)};Object.assign(p,{roomX:OUTFIT_BENCH.x,roomY:OUTFIT_BENCH.y-14}); draw();draw();
 const rect=node=>{const b=node.getBoundingClientRect();return [b.x,b.y,b.width,b.height]};const first=rect(panel);
 tickStorageRoom(g,p,{interact:true},.016,true);assert(p.ui?.shop==='outfit-intro','intro missing');draw();draw();const intro=rect(document.querySelector('.storage-room-backdrop'));
 if(p.device==='keyboard')panel.querySelector('[data-action=outfitContinue]').click();else g.inventoryAction(p,'use');draw();draw();const store=rect(document.querySelector('.storage-room-backdrop')),modal=rect(panel);
 const stable=(x,y)=>x.every((v,i)=>Math.abs(v-y[i])<2);assert(stable(first,intro)&&stable(first,store),'room shifted '+JSON.stringify({first,intro,store}));assert(panel.querySelectorAll('.outfit-tab').length===3,'tabs missing');assert(modal[0]<store[0]+store[2]&&modal[0]+modal[2]>store[0],'editor not layered');return {first,intro,store,modal};})()`);
 fs.writeFileSync(path.join(out,'overlay-'+width+'-'+device.replace(':','')+'.png'),(await w.webContents.capturePage()).toPNG());
 await run("(()=>{const {g,p,panel,draw}=vendingUIQA;g.inventoryAction(p,'close');draw();draw();if(p.ui||!p.room||!panel.classList.contains('private-storage-room'))throw Error('did not return to room');})()");results.push({width,height,device,...result});
 }
 if(errors.length)throw Error(errors.join('\n'));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({results,errors},null,2));app.exit(0);
 }catch(e){fs.writeFileSync(path.join(out,'error.txt'),e.stack);app.exit(1)}
});
