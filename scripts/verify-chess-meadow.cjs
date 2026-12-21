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
 const page=path.join(out,'meadow.html');
 fs.writeFileSync(page,'<meta charset="utf-8"><base href="'+base+'"><link rel="stylesheet" href="src/wildbound-chess.css"><body style="background:#474d40">');
 await w.loadFile(page);
 const run=code=>w.webContents.executeJavaScript(code);
 const shot=async name=>{
  await run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());
 };
 w.setContentSize(1440,900);
 const errors=[];w.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message)});
 await run(`(async()=>{
   const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');
   const hero={inventory:[{type:'starter_wand',qty:1}],device:'pad:0',hp:10,id:1,field:{chessArmies:{wizard:true}}};
   const world={players:[hero],persist(){}};
   openWildboundChess(world,hero);
   const d=document.querySelector('dialog[open]'),board=d.querySelector('.wb-chess-canvas');
   const ok=(v,m)=>{if(!v)throw Error(m)};
   const button=text=>[...document.querySelector('dialog[open]').querySelectorAll('button')].find(b=>b.textContent===text);
   const pad=i=>({index:0,axes:[0,0],buttons:Array.from({length:17},(_,j)=>({pressed:i===j}))});
   const press=i=>{d.stepWildboundChessController(pad(i),[],{confirm:0,back:1});d.stepWildboundChessController(pad(-1),[],{confirm:0,back:1})};
   d.updateControllerFamily('xbox',{confirm:0,back:1});
   press(5);ok(document.activeElement===button('Options'),'RB enters settings control directly');
   ok(d.querySelector('.wb-chess-navigation').textContent.includes('Return to board'),'menu hint: '+d.querySelector('.wb-chess-navigation').textContent);
   press(0);ok(!d.querySelector('.wb-chess-settings').hidden,'confirm opens settings');
   button('Board: Carved').click();
   ok(hero.field.chessArmies.boardType==='meadow','saved meadow');
   ok(d.dataset.chessBoard==='meadow','meadow rendered');
   button('Board: Meadow').focus();press(-1);
   Object.assign(window,{hero,world,d,board,ok,button,press});
 })()`);
 await shot('meadow-options');
 await run(`press(4);ok(document.activeElement===board&&d.querySelector('.wb-chess-settings').hidden,'LB returns to full board');press(5);ok(document.activeElement===button('Board: Meadow')&&!d.querySelector('.wb-chess-settings').hidden,'menu remembers focus');press(1);press(4);`);
 await shot('meadow-board');
 await run(`(async()=>{
   const {meadowProps,meadowField,visibleMeadowProps,drawMeadowBoard}=await import('./src/wildbound-chess-meadow.mjs');
   const {chessView,safeChessSpectatorAnchor}=await import('./src/wildbound-chess-view.mjs');
   const {chessRailCell}=await import('./src/wildbound-chess-crowd.mjs');
   const probe=document.createElement('canvas');
   probe.width=536;probe.height=358;
   const brush=probe.getContext('2d',{willReadFrequently:true});
   brush.translate(72,44);
   const breezeView=chessView(Math.PI/4);
   const sample=ms=>{
     brush.clearRect(-72,-44,536,358);
     drawMeadowBoard(brush,breezeView,536,false,false,ms);
     return new Uint32Array(brush.getImageData(0,0,536,358).data.buffer);
   };
   const still=sample(null),start=sample(0);
   let moving=0;
   for(const ms of [250,750,1500,3000,5000,8000]){
     const next=sample(ms);
     let inside=0,outside=0;
     for(let i=0;i<next.length;i++)if(next[i]!==start[i]){
       const x=i%536-72,y=Math.floor(i/536)-44;
       if(meadowField(...breezeView.cell(x,y)))inside++;
       else outside++;
     }
     ok(inside>30&&outside>10&&inside+outside<5000,'localized wind on and off the board '+ms);
     moving+=inside;
   }
   ok(moving>500,'visible grass motion');
   ok(sample(null).every((p,i)=>p===still[i]),'static grass when reduced motion is requested');
   ok(sample(0).every((p,i)=>p===start[i]),'no drift when returning to the same instant');
   // Straight-on view has a horizontal near edge. Soil ends after three rows.
   const [cx,cy]=breezeView.point(8,4);
   const lip=(Math.ceil(cy)+44)*536+Math.round(cx)+72;
   const isSoil=p=>[71,99].includes(p&255)&&[60,84].includes((p>>8)&255);
   ok(isSoil(still[lip+2*536])&&!isSoil(still[lip+3*536]),'shallow turf rise');
   for(const portrait of [false,true])for(let stop=0;stop<8;stop++){
     const view=chessView(stop*Math.PI/4,portrait);
     brush.clearRect(-72,-44,536,358);
     const meadow=drawMeadowBoard(brush,view,portrait?384:536,portrait);
     const rgba=brush.getImageData(0,0,536,358).data;
     const alpha=(x,y)=>rgba[(Math.round(y)*536+Math.round(x))*4+3];
     // Track the first ring of checks outside the raised board. Each pair
     // must stay in phase with the field through all camera rotations.
     const green=(x,y)=>{
       const [px,py]=view.point(x,y).map(Math.round);
       const values=[];
       for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)
         values.push(rgba[4*((py+44+j)*536+px+72+i)+1]);
       return values.sort((a,b)=>a-b)[12];
     };
     let aligned=0;
     for(const edge of [-.5,8.5])for(const start of [1.5,3.5,5.5]){
       const sign=edge<0?1:-1;
       if((green(edge,start)-green(edge,start+1))*sign>8)aligned++;
       if((green(start,edge)-green(start+1,edge))*sign>8)aligned++;
     }
     ok(aligned>=10,'continuous grass checks at view '+stop+' '+aligned+'/12');
     for(const side of ['w','b'])for(let i=0;i<15;i++){
       const [x,y]=view.point(...chessRailCell(side,i));
       const [px,py]=safeChessSpectatorAnchor(x,y+7,{meadow,left:-72,right:464,top:-44,bottom:314});
       ok(alpha(px+72,py+44)===255,'solid turf at captured seat '+side+i+' view '+stop);
     }
     for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
       let partial=0;
       for(let i=0;i<(dx?268:179);i++){
         const a=alpha(268+dx*i,179+dy*i);
         if(a>0&&a<255)partial++;
       }
       ok(partial>=2,'soft grass fringe on every side');
     }
   }
   ok(meadowProps.every(p=>!meadowField(p.x,p.y)),'every prop outside 8x8');
   for(let i=0;i<16;i++){
     const view=chessView(i*Math.PI/8);
     for(const p of visibleMeadowProps(view))for(let y=0;y<8;y++)for(let x=0;x<8;x++){
       const [px,py]=view.point(x+.5,y+.5);
       ok(px<p.rect.left||px>p.rect.right||py<p.rect.top||py>p.rect.bottom,'no prop covers a field center');
     }
   }
   for(const [family,left,right] of [['playstation','L1','R1'],['switch','L','R'],['xbox','LB','RB']]){
     d.updateControllerFamily(family,{confirm:0,back:1});
     const text=d.querySelector('.wb-chess-navigation').textContent;
     ok(text.includes(left)&&text.includes(right),'family shoulder labels '+family);
   }
 })()`);
 for(let angle=0;angle<8;angle++){
   if(angle){await run(`press(7);new Promise(r=>setTimeout(r,1000))`);}
   await shot('meadow-angle-'+angle);
 }
 await run(`d.close();new Promise(r=>setTimeout(r,30))`);
 await run(`(async()=>{
   const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');openWildboundChess(world,hero);
   window.d=document.querySelector('dialog[open]');window.board=d.querySelector('.wb-chess-canvas');
   ok(d.dataset.chessBoard==='meadow','reopen retains meadow');
 })()`);
 for(const [width,height] of [[828,532],[640,480],[390,720]]){
   w.setContentSize(width,height);
   await run(`new Promise(r=>setTimeout(r,150))`);
   await run(`button('Options').click();button('Board: Meadow').focus();`);
   await shot('meadow-small-'+width);
   const bounds=await run(`(()=>{const r=d.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,overflow:d.scrollWidth-d.clientWidth}})()`);
   console.log(width,height,bounds);
   if(bounds.x<0||bounds.y<0||bounds.right>width+1||bounds.bottom>height+1||bounds.overflow>1)throw Error('viewport overflow');
   await run(`button('Options').click()`);
 }
 w.setContentSize(1060,850);
 await run(`(async()=>{
   const {chessView,CHESS_VIEW_STEP}=await import('./src/wildbound-chess-view.mjs');
   button('Wizard chess').click();
   ok(d.dataset.chessBoard==='carved','ordinary chess still carved');
   const stones=[[-.32,-.32,0xe74844],[-.32,8.32,0x46bfd2],[8.32,8.32,0x3781da],[8.32,-.32,0xe59a38]];
   const context=board.getContext('2d');
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   for(let turn=0;turn<8;turn++){
     board.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',bubbles:true}));
     // A hidden Electron window can deliver its first frame after the nominal
     // turn duration. Wait for the board's own redraw before sampling the rim.
     await new Promise(requestAnimationFrame);
     while(board.getAttribute('aria-busy')==='true')await new Promise(requestAnimationFrame);
     const stop=parseInt(d.querySelector('.wb-chess-angle').textContent)-1;
     ok(stop===(turn+1)%8,'board advances on turn '+turn);
     const view=chessView(stop*CHESS_VIEW_STEP);
     const matches=stones.filter(([col,row,color])=>{
       const [x,y]=view.point(col,row);
       const data=context.getImageData(Math.round(x*2)-5,Math.round(y*2)+(board.height-540)/2-5,10,10).data;
       for(let i=0;i<data.length;i+=4)if(((data[i]<<16)|(data[i+1]<<8)|data[i+2])===color)return true;
       return false;
     });
     // A tall piece or its shadow may obscure a far corner.
     if(matches.length<2){
       const pixels=context.getImageData(0,0,board.width,board.height).data;
       const found=stones.map(([x,y,color])=>{
         for(let i=0;i<pixels.length;i+=4)if(((pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2])===color)
           return [i/4%board.width/2,Math.floor(i/4/board.width)/2];
       });
       throw Error('Rim '+stop+' '+JSON.stringify({found,expected:stones.map(([x,y])=>view.point(x,y))}));
     }
   }
   button('Wizard chess').click();
   ok(d.dataset.chessBoard==='meadow','wizard restores selected meadow');
 })()`);
 if(errors.length)throw Error(errors.join('\n'));
 console.log('PASS meadow option, persistence, scenery exclusion, eight angles, controller switching, family hints, viewport fit');
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
