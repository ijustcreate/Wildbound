const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,...process.argv.slice(2),'--mute-audio'],{cwd:root,env,stdio:'inherit',windowsHide:true,timeout:180000});
 process.exit(child.status??1);
}
const {app,BrowserWindow}=require('electron');
const stage=process.argv.find(a=>a.startsWith('--stage='))?.split('=')[1]||'final';
const out=path.join(root,'test-output/victory-chest-art',stage);fs.mkdirSync(out,{recursive:true});
app.disableHardwareAcceleration();app.setPath('userData',path.join(out,'profile'));
const deadline=setTimeout(()=>app.exit(1),170000);
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1000,height:760,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('render-process-gone',(_,detail)=>errors.push(detail.reason));
 const run=(fn,arg)=>win.webContents.executeJavaScript('('+fn.toString()+')('+JSON.stringify(arg??null)+')');
 const save=(name,url)=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(url.split(',')[1],'base64'));
 try{
  await win.loadFile(path.join(root,'index.html'));
  await run(async()=>{
   await window.wildboundBoot.ready;const frame=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(frame);
   const [{Game},{Assets},{Renderer},art]=await Promise.all([import('./src/core.mjs'),import('./src/assets.mjs'),import('./src/render.mjs'),import('./src/victory-chest.mjs')]);
   const assets=new Assets();await assets.load();const g=new Game(()=>.42),p=g.addPlayer('keyboard','Explorer');g.environment='house';g.start();g.openingBoard=false;g.spriteLibrary=assets.library;g.completeVictory();g.time=10;g.enemies=[];
   Object.assign(p,{x:850,y:935,room:null,faceX:0,faceY:1});
   const canvas=document.createElement('canvas');canvas.style='width:1000px;height:760px';document.body.replaceChildren(canvas);
   const renderer=new Renderer(canvas,assets);renderer.cameraOverride={x:800,y:875,zoom:2};Object.assign(renderer.camera,renderer.cameraOverride);
   window.chestQA={g,p,canvas,renderer,art};
  });
  for(const state of ['closed','opening','open','empty','behind','front']){
   save(state,await run(state=>{
    const {g,p,canvas,renderer}=window.chestQA;
    Object.assign(p,{x:850,y:935});p.ui=null;g.victoryRewards=[{type:'sword',qty:1}];g.victoryChestOpened=state!=='closed';
    const lid=state==='opening'?.5:state==='open'||state==='empty'?1:0;
    if(lid)p.ui={mode:'inventory',storage:'victory'};
    if(state==='empty')g.victoryRewards=[];
    if(state==='behind')Object.assign(p,{x:800,y:902});
    if(state==='front')Object.assign(p,{x:800,y:946});
    g.victoryChestArt={lid,last:g.time};renderer.draw(g,0);return canvas.toDataURL();
   },state));
  }
  const result=await run(async()=>{
   const {g,p,art}=window.chestQA,checks=[];
   const assert=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
   const c=document.createElement('canvas');c.width=640;c.height=250;const pen=c.getContext('2d');pen.imageSmoothingEnabled=false;
   pen.fillStyle='#20332e';pen.fillRect(0,0,c.width,c.height);
   for(const [i,lid]of [0,.25,.5,.75,1].entries()){
    pen.save();pen.translate(64+i*128,145);pen.scale(2,2);pen.translate(-800,-919);
    art.drawVictoryChest(pen,{victoryChest:true,victoryRewards:[{type:'sword'}],players:[],time:10,homePrompt:true,victoryChestOpened:true,victoryChestArt:{lid,last:10}});pen.restore();
   }
   const s={victoryChest:true,victoryRewards:[{type:'sword'}],players:[p],time:20,victoryChestArt:{lid:0,last:20}};
   g.openInventory(p,'victory');
   assert(p.ui.storage==='victory'&&g.victoryChestOpened,'Actual chest interaction opens the reward inventory');
   for(let i=0;i<20;i++){s.time+=.02;art.drawVictoryChest(pen,s);}
   assert(s.victoryChestArt.lid>.98,'Opening reaches the open pose');p.ui=null;
   for(let i=0;i<30;i++){s.time+=.02;art.drawVictoryChest(pen,s);}
   assert(s.victoryChestArt.lid<.01,'Closing returns to the closed pose');
   assert(art.victoryChestBlocked(g,800,920,5,0),'Original ground collision remains');
   assert(!art.victoryChestBlocked(g,800,920,5,21),'Original jump clearance remains');
   const sheet=c.toDataURL();
   const {renderVictoryReport}=await import('./src/victory-ui.mjs');
   const dialog=document.createElement('div');dialog.innerHTML='<div id="victory-summary"></div><div id="victory-report"></div><div class="victory-footer"><div id="victory-return-hint"></div></div><h1 id="victory-title"></h1><button id="victory-continue"></button>';
   renderVictoryReport(dialog,g);const report=dialog.querySelector('canvas.victory-treasure-art');
   assert(report.width===144&&report.height===144,'Victory report renders the shared chest in its existing canvas');
   return {checks,sheet,report:report.toDataURL()};
  });
  save('poses',result.sheet);save('report',result.report);delete result.sheet;delete result.report;
  save('gameplay-scale',await run(()=>{
   const {g,p,renderer,canvas}=window.chestQA;p.ui=null;Object.assign(p,{x:850,y:935});g.victoryChestOpened=false;g.victoryChestArt={lid:0,last:g.time};
   renderer.cameraOverride={x:800,y:875,zoom:1};Object.assign(renderer.camera,renderer.cameraOverride);renderer.draw(g,0);return canvas.toDataURL();
  }));
  if(errors.length)throw Error(errors.join('\n'));
  fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({out,...result}));
  clearTimeout(deadline);win.destroy();app.exit(0);
 }catch(error){console.error(error);clearTimeout(deadline);app.exit(1);}
});
