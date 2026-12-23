const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output','outfit-room-'+Date.now());
fs.mkdirSync(out,{recursive:true});app.disableHardwareAcceleration();app.setPath('userData',path.join(out,'profile'));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1280,height:900,webPreferences:{backgroundThrottling:false}}),errors=[];win.webContents.setAudioMuted(true);
 win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 try{
 await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('window.wildboundBoot.ready');await new Promise(r=>setTimeout(r,600));
 await win.webContents.executeJavaScript('verifyVendingUI("xbox")');
 await win.webContents.executeJavaScript(`(async()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(raf);})()`);
 const execute=js=>win.webContents.executeJavaScript(js);
 const refresh=async filename=>{win.setContentSize(1282,802);await new Promise(r=>setTimeout(r,100));win.setContentSize(1280,800);await new Promise(r=>setTimeout(r,150));fs.writeFileSync(path.join(out,filename),(await win.webContents.capturePage()).toPNG());};
 const first=await execute(`(async()=>{const {g,p,draw}=vendingUIQA,{ensureOutfits}=await import('./src/outfit-keeper.mjs');g.inventoryAction(p,'close');p.roomX=229;p.roomY=175;p.device='keyboard';p.equipment.head='hat';p.equipment.chest='keeper_robes';p.equipment.hand1='keeper_staff';p.equipment.hand2=null;ensureOutfits(p);draw();await new Promise(r=>setTimeout(r,200));draw();return {room:p.room,ui:p.ui,unlocked:p.outfits.filter(v=>v.unlocked).length}})()`);
 await refresh('one-outfit.png');
 const three=await execute(`(async()=>{const {g,p,draw}=vendingUIQA;const {unlockOutfit}=await import('./src/outfit-keeper.mjs');p.inventory.push({type:'legendary_essence',qty:2});if(!unlockOutfit(p,1)||!unlockOutfit(p,2))throw Error('Native preview unlock failed');Object.assign(p.outfits[1].equipment,{head:'hat',chest:'armor',hand1:'sword',hand2:'shield'});Object.assign(p.outfits[2].equipment,{chest:'hogwarts_student_robes',feet:'hogwarts_shoes'});for(let i=0;i<15;i++){await new Promise(r=>setTimeout(r,70));draw();}return {sets:p.outfits.filter(v=>v.unlocked).length}})()`);
 await refresh('three-outfits.png');
 const changed=await execute(`(async()=>{const {g,p,draw}=vendingUIQA;p.equipment.head='keeper_crown';for(let i=0;i<25;i++){await new Promise(r=>setTimeout(r,70));draw();}return {changed:p.equipment.head}})()`);await refresh('changed-outfit.png');
 // Full 14-second choreography in the actual native room painter, captured
 // without altering the live save or the game's frame clock. Keep the fixed
 // floor backdrop to review exact scale/occlusion against native furniture.
 const motion=await execute(`(async()=>{const {p}=vendingUIQA,{drawOutfitKeeper}=await import('./src/outfit-keeper-art.mjs'),{drawStorageBackdrop}=await import('./src/storage-art.mjs'),{OUTFIT_BENCH}=await import('./src/outfit-keeper-station.mjs');const owner={...p,roomX:0,roomY:0,outfits:p.outfits.map(v=>({...v,equipment:{...v.equipment}})),equipment:{...p.equipment},activeOutfit:0};const canvas=document.createElement('canvas');canvas.width=320;canvas.height=240;const ctx=canvas.getContext('2d',{willReadFrequently:true}),snapshots=[],observed=new Set();let purple=0,frames=0;const times=new Map([[0,'initial'],[15,'rear-stitch'],[27,'fly-around'],[40,'front-stitch'],[69,'flight-to-second'],[90,'start-turn'],[93,'turned'],[96,'turn-complete'],[109,'second-front'],[135,'flight-to-third']]);for(let i=0;i<=140;i++){ctx.clearRect(0,0,320,240);drawStorageBackdrop(ctx);drawOutfitKeeper(ctx,owner,null,i/10);const d=ctx.getImageData(201,145,103,76).data;let n=0;for(let j=0;j<d.length;j+=4){if(d[j]>157&&d[j+1]<175&&d[j+2]>200&&d[j+2]-d[j+1]>50)n++;}purple=Math.max(purple,n);if(n)frames++;if(times.has(i)){observed.add(times.get(i));snapshots.push({name:times.get(i),url:canvas.toDataURL('image/png').split(',')[1]});}}if(purple<2||frames<4)throw Error('Purple sewing thread not visibly rasterized '+JSON.stringify({purple,frames}));return {snapshots,purple,frames,bench:OUTFIT_BENCH,states:[...observed]};})()`);
 for(const shot of motion.snapshots)fs.writeFileSync(path.join(out,'native-'+shot.name+'.png'),Buffer.from(shot.url,'base64'));
 delete motion.snapshots;
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({first,three,changed,motion,errors},null,2));if(errors.length)throw Error(errors.join('\n'));app.exit(0);
 }catch(e){fs.writeFileSync(path.join(out,'error.txt'),String(e.stack)+'\n'+errors.join('\n'));app.exit(1);}
});