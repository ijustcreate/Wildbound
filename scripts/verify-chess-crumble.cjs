const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const result=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:150000});process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');process.exit(result.status??1);}
const {app,BrowserWindow}=require('electron');
const base=require('node:url').pathToFileURL(path.resolve(process.env.WILDBOUND_VERIFY_APP||root)+path.sep).href;
const out=path.join(root,'test-output','chess-crumble',process.env.WILDBOUND_VERIFY_APP?'packaged':'');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1060,height:850,webPreferences:{backgroundThrottling:false,offscreen:true}});
 w.webContents.setAudioMuted(true);
 w.webContents.on('console-message',event=>{if(event.level==='error')console.error(event.message)});
 const page=path.join(out,'crumble.html');
 fs.writeFileSync(page,'<meta charset="utf-8"><base href="'+base+'"><link rel="stylesheet" href="src/wildbound-chess.css"><body style="background:#474d40">');
 await w.loadFile(page);
 const run=code=>w.webContents.executeJavaScript(code);
 const result=await run(`(async()=>{
   const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');
   const {drawSoldier,drawDefeat,chessTiming}=await import('./src/wildbound-chess-armies.mjs');
   const {carving}=await import('./src/wildbound-chess-carvings.mjs');
   const ok=(v,m)=>{if(!v)throw Error(m)};
   const sheet=document.createElement('canvas');
   sheet.width=48*7;sheet.height=40*12;
   const ctx=sheet.getContext('2d'),team={regular:true,color:'Azure'};

   for(const [row,piece] of [...'PNBRQKpnbrqk'].entries()){
     const amounts=[];
     for(const [col,fall] of [0,.16,.33,.5,.67,.81,1].entries()){
       const c=document.createElement('canvas');c.width=48;c.height=40;
       const brush=c.getContext('2d');
       drawSoldier(brush,{piece,x:24,y:30,fall},team);
       drawDefeat(brush,[24,28],fall*1080,team);
       if(!fall){
         const ref=document.createElement('canvas');ref.width=48;ref.height=40;
         carving(ref.getContext('2d'),piece,24,30);
         ok(ref.toDataURL()===c.toDataURL(),'intact '+piece);
       }
       ctx.drawImage(c,col*48,row*40);
       amounts.push(brush.getImageData(0,0,48,40).data.reduce((a,b,i)=>a+(i%4===3?b:0),0));
     }
     ok(amounts[3]>0&&amounts[5]<amounts[3]&&!amounts[6],'crumble fade '+piece);
   }
   const hero={inventory:[{type:'starter_wand',qty:1}],device:'keyboard',hp:10,id:1,field:{
     chessArmies:{wizard:true,boardType:'meadow',b:{regular:true}},
     wildboundChess:{moves:[{from:52,to:36},{from:11,to:27}]}
   }};
   const world={players:[hero],persist(){}};
   const queue=[];
   const raf=window.requestAnimationFrame;
   window.requestAnimationFrame=fn=>queue.push(fn);
   openWildboundChess(world,hero);
   const board=document.querySelector('.wb-chess-canvas');
   board.focus();
   const start=performance.now();
   for(const key of ['Enter','ArrowUp','ArrowLeft','Enter'])board.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
   ok(hero.field.wildboundChess.cursor===3,'played e4xd5');
   const timing=chessTiming({piece:'P',from:36,to:27,capture:'p'},true);
   const frames=[sheet.toDataURL()];
   for(const age of [-100,150,390,690,1060,1380]){
     for(const fn of queue.splice(0))fn(start+timing.hit+age);
     const c=document.createElement('canvas');c.width=160;c.height=128;
     c.getContext('2d').drawImage(board,456,236,160,128,0,0,160,128);
     frames.push(c.toDataURL());
   }
   window.requestAnimationFrame=raf;

   frames.push(board.toDataURL());
   const tray=document.querySelector('.wb-chess-captures canvas');
   const before=tray.toDataURL();
   const dye=document.querySelector('.wb-chess-team:last-child button:last-child');
   dye.click();
   ok(hero.field.chessArmies.b.dyed&&tray.toDataURL()!==before,'captured enemy redrawn in chosen color');
   ok(hero.field.wildboundChess.cursor===3,'changing color keeps history');
   document.querySelector('dialog[open]').close();
   await new Promise(r=>setTimeout(r,50));
   // The same exchange with two character armies should fill both rails.
   hero.field.chessArmies.b.regular=false;
   hero.field.wildboundChess={moves:[{from:52,to:36},{from:11,to:27},{from:36,to:27},{from:3,to:27}]};
   openWildboundChess(world,hero);
   const live=document.querySelector('dialog[open] .wb-chess-canvas');
   live.focus();
   frames.push(live.toDataURL());
   document.querySelector('dialog[open]').close();
   await new Promise(r=>setTimeout(r,120));
   return frames;
 })()`);
 result.forEach((src,i)=>fs.writeFileSync(path.join(out,'frame-'+i+'.png'),Buffer.from(src.split(',')[1],'base64')));
 if(new Set(result).size!==9)throw Error('distinct capture frames and character lineup');
 console.log('PASS twelve carvings, fade and live mixed-army capture');
 w.close();
 app.quit();
}).catch(e=>{console.error(e);app.exit(1)});
