const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const result=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:150000});process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');process.exit(result.status??1);}
const {app,BrowserWindow}=require('electron');
const base=require('node:url').pathToFileURL(path.resolve(process.env.WILDBOUND_VERIFY_APP||root)+path.sep).href;
const out=path.join(root,'test-output','wizard-chess',process.env.WILDBOUND_VERIFY_APP?'packaged':'');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1060,height:850,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 w.webContents.on('console-message',event=>{if(event.level==='error')console.error(event.message)});
 const page=path.join(out,'scale.html');
 fs.writeFileSync(page,'<meta charset="utf-8"><base href="'+base+'"><link rel="stylesheet" href="src/wildbound-chess.css"><body style="background:#474d40">');
 await w.loadFile(page);
 const run=code=>w.webContents.executeJavaScript(code);
 const shot=async name=>{
  await run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());
 };
 for(const [width,height] of [[1424,780],[1050,850],[826,532],[660,620]]){
   w.setContentSize(width,height);await w.loadFile(page);
   const spans=await run(`(async()=>{
     const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');
     const hero={inventory:[{type:'starter_wand',qty:1}],device:'pad:0',hp:10,id:1,field:{wildboundChess:{cursor:4,moves:[{from:52,to:36},{from:11,to:27},{from:36,to:27},{from:3,to:27}]},chessArmies:{wizard:false,w:{court:true,color:'Jade'},b:{coven:true,color:'Crimson'}}}};
     openWildboundChess({players:[hero]},hero);
     const d=document.querySelector('dialog[open]'),b=d.querySelector('.wb-chess-canvas');
     const size=()=>{
       const rect=b.getBoundingClientRect();
       const span=rect.width*784/b.width;
       return [span.toFixed(2),d.scrollHeight-d.clientHeight,d.scrollWidth-d.clientWidth];
     };
     const result=[size()];
     const toggle=[...d.querySelectorAll('button')].find(el=>el.textContent==='Wizard chess');
     toggle.click();
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
     result.push(size());
     if(!d.classList.contains('wb-chess-stage'))throw Error('not Wizard');
     return result;
   })()`);
   console.log(width,height,spans);
   if(spans.some(([,dy,dx])=>dy>1||dx>1))throw Error('dock overflow');
   if(Math.abs(spans[0][0]-spans[1][0])>1||spans[1][0]<Math.min(772,(height-235)*392/270,width-34))throw Error('scale mismatch');
   await shot('scale-'+width);
   await run("document.querySelector('.wb-chess-canvas').dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',bubbles:true}));new Promise(r=>setTimeout(r,380))");
   await shot('flat-'+width);
   await run("document.querySelector('dialog[open]').close();new Promise(r=>setTimeout(r,75))");
 }
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
