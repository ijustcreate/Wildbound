const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){
  const env={...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  const run=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),
    [__filename,'--mute-audio'],{cwd:root,env,stdio:'inherit',timeout:150000});
  if(run.error)throw run.error;
  process.exit(run.status??1);
}
const {app,BrowserWindow}=require('electron');
const base=require('node:url').pathToFileURL(path.resolve(process.env.WILDBOUND_VERIFY_APP||root)+path.sep).href;
const out=path.join(root,'test-output','chess-christmas',process.env.WILDBOUND_VERIFY_APP?'packaged':'');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
const write=(name,data)=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));

// Rows K Q B N R P. Columns start at south and turn clockwise through SE.
async function sheets(){
  const {drawSoldier,boardUnitScale,chessTiming,wizardFrame}=await import('./src/wildbound-chess-armies.mjs');
  const canvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
  const width=72,height=70,cell=canvas(width,height);
  const ctx=cell.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingEnabled=false;
  const images={},bounds={};
  const azure={christmas:true,color:'Azure'},crimson={christmas:true,color:'Crimson'};
  const range=n=>Array.from({length:n},(_,i)=>i);
  function sheet(name,team,poses){
    const grid=canvas(width*poses.length,height*6),g=grid.getContext('2d');
    g.fillStyle='#777e82';g.fillRect(0,0,grid.width,grid.height);
    for(const [row,piece] of [...(team===azure?'KQBNRP':'kqbnrp')].entries()){
      const role=piece.toLowerCase(),size=bounds[role]??={width:0,height:0};
      const unit={piece,x:width/2,y:51,boardScale:boardUnitScale(piece,team)};
      for(const [col,pose] of poses.entries()){
        ctx.clearRect(0,0,width,height);
        drawSoldier(ctx,{...unit,...pose},team);
        const pixels=ctx.getImageData(0,0,width,height).data;
        let left=width,right=-1,top=height,bottom=-1;
        for(let i=0;i<width*height;i++)if(pixels[4*i+3]){
          const x=i%width,y=Math.floor(i/width);
          left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
        }
        if(right<0||left===0||right===width-1||top===0||bottom===height-1)
          throw Error('Missing or clipped '+name+' '+piece+' frame '+col+' bounds '+[left,top,right,bottom]);
        size.width=Math.max(size.width,right-left+1);
        size.height=Math.max(size.height,bottom-top+1);
        g.drawImage(cell,col*width,row*height);
      }
    }
    const zoom=canvas(grid.width*3,grid.height*3),z=zoom.getContext('2d');
    z.imageSmoothingEnabled=false;
    z.drawImage(grid,0,0,zoom.width,zoom.height);
    images[name]=grid.toDataURL();
    images[name+'-3x']=zoom.toDataURL();
  }
  const directions=range(8).map(direction=>({direction,idle:0}));
  sheet('azure',azure,directions);
  sheet('crimson',crimson,directions);
  if(images.azure===images.crimson)throw Error('Team dyes look identical');
  // Last column repeats the first frame so the loop seam is visible.
  sheet('idle',azure,range(13).map(i=>({direction:7,idle:(i%12)/12})));
  sheet('walk',azure,range(17).map(i=>({direction:7,clip:'walk',phase:i/16})));
  sheet('attack',azure,range(9).map(i=>({direction:6,clip:'attack',phase:i/8,strike:Math.sin(Math.PI*i/8)})));
  const shot=chessTiming({piece:'B',capture:'p',from:61,to:25},true);
  const victim=t=>wizardFrame([0,0],[64,0],[64,0],shot.hit+t,shot).victim;
  sheet('block-defeat',crimson,[-360,-240,-120,-1,0,100,185,340,490,650,810,960].map(victim));
  return {images,bounds};
}

async function setup(){
  const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');
  const {chessView,CHESS_VIEW_STEP}=await import('./src/wildbound-chess-view.mjs');
  const {chessIndex}=await import('./src/wildbound-chess.mjs');
  const hero={id:1,hp:10,device:'keyboard',inventory:[{type:'starter_wand',qty:1}],field:{
    chessArmies:{wizard:true,boardType:'meadow'},wildboundChess:{passAndPlay:true},wildboundChessFlipTurns:false
  }};
  const world={players:[hero],persist(){}};
  const q=selector=>document.querySelector('dialog[open] '+selector);
  const ok=(value,message)=>{if(!value)throw Error(message)};
  const open=()=>ok(openWildboundChess(world,hero),'open Christmas game');
  const close=()=>new Promise(resolve=>{
    const d=document.querySelector('dialog[open]');
    d.addEventListener('close',resolve,{once:true});
    d.close();
  });
  const tap=(name,turn)=>{
    const board=q('.wb-chess-canvas'),b=board.getBoundingClientRect();
    const view=chessView(turn*CHESS_VIEW_STEP,matchMedia('(max-width:650px) and (orientation:portrait)').matches);
    const square=chessIndex(name),[x,y]=view.point((square&7)+.5,(square>>3)+.5);
    const scale=Math.min(b.width/536,b.height/358);
    board.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerType:'touch',
      clientX:b.left+b.width/2+(x-196)*scale,clientY:b.top+b.height/2+(y-135)*scale}));
  };
  open();
  q('.wb-chess-options').click();
  for(const side of ['w','b']){
    const team=q(side==='w'?'.wb-chess-team:first-child':'.wb-chess-team:last-child');
    const [army,dye]=team.querySelectorAll('button');
    for(let i=0;i<7&&army.textContent!=='Regular set';i++)army.click();
    ok(army.textContent==='Regular set','regular set remains accessible');
    army.click();
    ok(army.textContent==='Christmas'&&hero.field.chessArmies[side].christmas,'Christmas follows Regular set');
    const initial=dye.textContent;
    dye.click();
    ok(dye.textContent!==initial&&dye.textContent===hero.field.chessArmies[side].color,'cycle '+side+' dye');
    for(let i=0;i<6&&dye.textContent!==initial;i++)dye.click();
    ok(dye.textContent===initial,'restore '+side+' dye');
  }
  await close();
  hero.field=JSON.parse(JSON.stringify(hero.field));
  open();
  for(const side of ['w','b']){
    const saved=hero.field.chessArmies[side];
    const team=q(side==='w'?'.wb-chess-team:first-child':'.wb-chess-team:last-child');
    ok(saved.christmas&&!saved.regular&&team.querySelector('button').textContent==='Christmas','reopened '+side+' army');
    ok(saved.color===(side==='w'?'Azure':'Crimson')&&team.querySelector('button:last-child').textContent===saved.color,'reopened dye');
  }
  tap('f1',0);
  const card=q('.wb-unit-card');
  ok(!card.hidden&&/Nutcracker/i.test(card.textContent)&&/Rifle/i.test(card.textContent),'Nutcracker rifle card '+card.textContent);
  Object.assign(window,{chessTest:{hero,open,close,q,ok,tap,chessIndex}});
}

async function captures(){
  const {hero,open,close,q,ok,tap,chessIndex}=window.chessTest;
  const {chessTiming}=await import('./src/wildbound-chess-armies.mjs');
  await close();
  const moves=['e2e4','c7c6','d2d4','b7b5'].map(move=>({from:chessIndex(move.slice(0,2)),to:chessIndex(move.slice(2))}));
  hero.field.wildboundChess={moves,passAndPlay:true};
  open();
  q('[aria-label="Rotate board left"]').click();
  await new Promise(r=>setTimeout(r,450));
  const board=q('.wb-chess-canvas'),frames={};
  // Sample the real board at fixed points in each capture, including the projectile.
  const original=window.requestAnimationFrame,queue=[];
  window.requestAnimationFrame=fn=>queue.push(fn);
  try{
    // Drain previously booked native frames after redirecting new requests.
    // An outstanding idle frame otherwise prevents the move from queuing here.
    await new Promise(resolve=>original.call(window,resolve));
    for(const [name,from,piece,capture,cursor] of [['rifle','f1','B','p',5],['reply','c6','p','B',6]]){
      tap(from,-1);
      tap('b5',-1);
      const start=performance.now(),game=hero.field.wildboundChess;
      ok(game.cursor===cursor&&game.moves.at(-1).to===chessIndex('b5'),'legal capture '+name);
      const timing=chessTiming({...game.moves.at(-1),piece,capture},true);
      const ages=[160,310,(300+timing.hit)/2,timing.hit+60,timing.hit+460,timing.hit+940,timing.duration+1500];
      for(const [i,age] of ages.entries()){
        ok(queue.length>0,'missing animation callback for '+name+' frame '+i);
        for(const fn of queue.splice(0))fn(start+age);
        frames[name+'-'+i]=board.toDataURL();
      }
    }
    ok(!q('.wb-chess-captures').hidden,'capture trays visible');
    ok(new Set(Object.values(frames)).size===14,'distinct capture frames');
  }finally{
    window.requestAnimationFrame=original;
    await close();
  }
  return frames;
}

app.whenReady().then(async()=>{
  const w=new BrowserWindow({show:false,width:1280,height:900,webPreferences:{offscreen:true,backgroundThrottling:false}});
  w.webContents.setAudioMuted(true);
  w.webContents.setFrameRate(60);
  w.webContents.on('paint',()=>{});
  w.webContents.on('console-message',event=>{if(event.level==='error')console.error(event.message)});
  const page=path.join(out,'christmas.html');
  fs.writeFileSync(page,'<meta charset="utf-8"><base href="'+base+'"><link rel="stylesheet" href="src/wildbound-chess.css"><body style="background:#474d40">');
  await w.loadFile(page);
  const run=fn=>w.webContents.executeJavaScript('('+fn.toString()+')()');
  const shot=async name=>{
    await run(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());
  };
  const {images,bounds}=await run(sheets);
  for(const [name,data] of Object.entries(images))write(name,data);
  console.log('Max rendered footprints',bounds);
  await run(setup);
  await shot('nutcracker-card');
  await run(()=>window.chessTest.q('.wb-chess-options').click());
  await shot('armies');
  await run(()=>window.chessTest.q('.wb-chess-options').click());
  for(const [width,height] of [[390,844],[667,375],[1280,900]]){
    w.setContentSize(width,height);
    await run(()=>new Promise(r=>setTimeout(r,350)));
    await shot('board-'+width+'-diamond');
    await run(()=>window.chessTest.q('[aria-label="Rotate board left"]').click());
    await run(()=>new Promise(r=>setTimeout(r,420)));
    await shot('board-'+width+'-straight');
    await run(()=>window.chessTest.q('[aria-label="Rotate board right"]').click());
    await run(()=>new Promise(r=>setTimeout(r,420)));
  }
  for(const [name,data] of Object.entries(await run(captures)))write(name,data);
  console.log('PASS Christmas armies, dyes, reopen, card, rotations, rifle and counter-capture',out);
  w.close();
  app.quit();
}).catch(error=>{console.error(error);app.exit(1)});
