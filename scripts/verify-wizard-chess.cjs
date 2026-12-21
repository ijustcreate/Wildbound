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
 const page=path.join(out,'board.html');
 fs.writeFileSync(page,'<meta charset="utf-8"><base href="'+base+'"><link rel="stylesheet" href="src/wildbound-chess.css"><body style="background:#474d40">');
 await w.loadFile(page);
 const run=code=>w.webContents.executeJavaScript(code);
 const shot=async name=>{
  await run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());
 };
 const sheet=await run(`(async()=>{
   const {drawSoldier,boardUnitScale}=await import('./src/wildbound-chess-armies.mjs');
   const canvas=document.createElement('canvas'), c=canvas.getContext('2d');
   canvas.width=960;canvas.height=864;
   c.imageSmoothingEnabled=false;
   for(let row=0;row<8;row++)for(let col=0;col<12;col++){
     c.fillStyle=(col+row)%2?'#9785a1':'#e1cd9e';
     c.fillRect(col*80,row*108,80,108);
     c.save();c.scale(2,2);
     const piece='pnbrqk'[col%6],team={undead:col>=6,color:col>=6?'Crimson':'Azure'};
     drawSoldier(c,{piece,direction:row,idle:.25,x:col*40+20,y:row*54+43,boardScale:boardUnitScale(piece,team)},team);
     c.restore();
   }
   const sample=document.createElement('canvas');
   sample.width=sample.height=240;
   const g=sample.getContext('2d',{willReadFrequently:true});
   g.imageSmoothingEnabled=false;
   const bounds=(team,piece,boardScale)=>{
     g.resetTransform();g.clearRect(0,0,240,240);g.setTransform(4,0,0,4,120,180);
     drawSoldier(g,{piece,boardScale,x:0,y:0,idle:.25,direction:7},team);
     const data=g.getImageData(0,0,240,240).data;
     let l=240,t=240,r=0,b=0;
     for(let i=0;i<240*240;i++)if(data[i*4+3]>96){
       const x=i%240,y=Math.floor(i/240);
       l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
     }
     if(!l||!t||r>=239||b>=239||r<=l||b<=t)throw Error('bad unit bounds '+piece+' '+[l,t,r,b]);
     return [l-120,t-180,r+1-120,b+1-180];
   };
   for(const flags of [{},{undead:true},{coven:true},{monster:true},{christmas:true},{court:true},{regular:true}]){
     const team={color:'Azure',...flags};
     for(const piece of 'pnbrqk'){
       const base=bounds(team,piece),scale=boardUnitScale(piece,team),field=bounds(team,piece,scale);
       if(base.some((n,i)=>Math.abs(field[i]-scale*n)>2))throw Error('size or pivot drift '+piece+' '+[base,field]);
     }
   }
   return canvas.toDataURL().split(',')[1];
 })()`);
 fs.writeFileSync(path.join(out,'directions.png'),Buffer.from(sheet,'base64'));
 if(process.env.CHESS_SHEET_ONLY)return app.exit(0);
 await run(`(async()=>{
   const {openWildboundChess,placeWildboundChessOverlay}=await import('./src/wildbound-chess-ui.mjs');
   const hero={inventory:[{type:'starter_wand',qty:1}],device:'pad:0',hp:10,id:1,field:{wildboundChess:{moves:[{from:52,to:36},{from:11,to:27}],cursor:2}}};
   const world={players:[hero]};
   hero.field.chessArmies={wizard:true};
   hero.storage=hero.inventory;
   hero.inventory=[];
   openWildboundChess(world,hero);
   const dialog=document.querySelector('dialog'), find=q=>dialog.querySelector(q);
   const ok=(v,m)=>{if(!v){console.error(m,document.activeElement.textContent);throw Error(m)}};
   const pad=i=>({index:0,axes:[0,0],buttons:Array.from({length:17},(_,j)=>({pressed:i===j}))});
   const press=(...keys)=>keys.forEach(i=>[i,-1].forEach(k=>dialog.stepWildboundChessController(pad(k),[],{confirm:0,back:1})));
   const focus=()=>find('.wb-chess-focus').textContent;
   const shadowTest=async()=>{
     const {setDynamicShadowsEnabled}=await import('./src/shadow-settings.mjs');
     const shots=[];
     for(const enabled of [false,true,true]){
       const renderer={dynamicShadows:setDynamicShadowsEnabled(enabled),canvas:find('canvas'),worldToClient:()=>null};
       world.sky={elapsed:shots.length===2?190:0};
       placeWildboundChessOverlay(world,renderer);
       shots.push(find('canvas').toDataURL().split(',')[1]);
     }
     ok(new Set(shots).size===3,'simple and both light directions differ');
     return shots;
   };
   const boardSize=canvas=>{
     const box=canvas.getBoundingClientRect();
     const scale=Math.min(box.width/canvas.width,box.height/canvas.height);
     return [canvas.width,canvas.height,Math.round(784*scale),Math.round(540*scale)].join('x');
   };
   const focusAction=target=>{
     if(document.activeElement===find('canvas'))press(5);
     const controls=[...dialog.querySelectorAll('button:enabled')].filter(b=>b.getClientRects().length);
     const step=controls.indexOf(target)<controls.indexOf(document.activeElement)?14:15;
     for(let i=0;i<controls.length&&document.activeElement!==target;i++)press(step);
     ok(document.activeElement===target,'controller focus '+target.textContent);
   };
   Object.assign(window,{hero,press,focusAction,focusLabel:focus,ok,find,shadowTest,boardSize});
   const wizard=[...dialog.querySelectorAll('button')].find(b=>b.textContent==='Wizard chess');
   ok(wizard.hidden && find('.wb-chess-outfits').hidden,'saved preference blocked on opening');
   hero.inventory=hero.storage;
   hero.storage=[];
   press(12,13);
   ok(!wizard.hidden && !find('.wb-chess-outfits').hidden,'backpack wand unlocks the controls');
   hero.storage=hero.inventory;
   hero.inventory=[null,{type:'sword',qty:1}];
   press(12);
   ok(wizard.hidden && wizard.disabled && find('.wb-chess-outfits').hidden,'stored wand cannot enable saved mode');
   hero.equipment={hand2:{type:'ice_wand'}};
   press(13);
   ok(!wizard.hidden && !find('.wb-chess-outfits').hidden,'offhand wand restores preference');
   wizard.click();
   hero.equipment={hand1:'wand'};
   press(12,13);
   ok(!wizard.hidden,'main hand wand');
   press(6);
 })()`);
 await run('new Promise(r=>setTimeout(r,350))');
 await run(`ok(find('.wb-chess-settings').hidden,'options start collapsed');press(13,13,13,13,0,15,0);ok(hero.field.wildboundChessShowThreats,'danger');press(1);ok(find('.wb-chess-settings').hidden,'back collapses');press(1,12,12,12,0);ok(focusLabel().startsWith('e4'),'e4 selected')`);
 await run("ok(!find('.wb-unit-card').getClientRects().length,'classic hides unit card')");
 await shot('classic');
 await run("window.classicSpan=boardSize(find('canvas')).split('x').slice(2).join('x')");
 (await run('shadowTest()')).forEach((data,i)=>fs.writeFileSync(path.join(out,'classic-light'+i+'.png'),Buffer.from(data,'base64')));
 await run(`press(4,0,14,0);ok(hero.field.chessArmies.wizard,'wizard mode');focusAction(find('.wb-chess-team button'));press(0,0,15,0);ok(hero.field.chessArmies.w.color!=='Azure','team color');ok(hero.field.wildboundChess.cursor===2,'game preserved')`);
 await shot('armies');
 await run("press(1);ok(find('.wb-chess-settings').hidden,'close settings without leaving match')");
 await run("ok(find('.wb-unit-skill.spent')?.textContent==='Used','regular pawn spent opening boost')");
 await shot('minimal');
 await run("ok(boardSize(find('canvas')).split('x').slice(2).join('x')===classicSpan,'wizard matches regular surface '+classicSpan+' vs '+boardSize(find('canvas')))");
 await run("ok(find('.wb-unit-line strong').textContent==='Dash','moved e pawn retains name')");
 await run("press(0,15,15,15,15)");
 await run(`(async()=>{
    const board=find('canvas'), before=board.toDataURL();
    await new Promise(r=>setTimeout(r,600));
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    ok(board.toDataURL()!==before,'idle animation changes stationary board');
 })()`);
 (await run('shadowTest()')).forEach((data,i)=>fs.writeFileSync(path.join(out,'armies-light'+i+'.png'),Buffer.from(data,'base64')));
 for (const [button,name] of [[7,'diamond'],[6,'straight']]) {
   await run('press('+button+');new Promise(r=>setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(r)),350))');
   const data=await run("find('canvas').toDataURL().split(',')[1]");
   fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data,'base64'));
 }
 const lineup=await run(`(async()=>{
   const {drawSoldier,wizardFrame,chessTiming}=await import('./src/wildbound-chess-armies.mjs');
   const sheet=document.createElement('canvas');
   sheet.width=720;sheet.height=12*64;
   const ctx=sheet.getContext('2d');
   ctx.scale(2,2);
   for(const [row,piece] of [...'PNBRQKpnbrqk'].entries()){
     const team={color:row<6?'Azure':'Crimson',undead:row>=6};
     for(const [col,t] of [0,.17,.39,.445,.51,.59,.68,.76,.86,.98].entries()){
       const m=chessTiming({piece,from:0,to:2,capture:'p'},true);
       const {actor,victim}=wizardFrame([0,0],[52,0],[52,0],t*m.duration,m);
       const unit=col<6 || !victim ? actor : victim;
       ctx.fillStyle=(row+col)%2?'#9685a3':'#e1cd9d';
       ctx.fillRect(col*36,row*32,36,32);
       drawSoldier(ctx,{...unit,piece,x:col*36+16,y:row*32+26},team);
     }
   }
   return sheet.toDataURL().split(',')[1];
 })()`);
 fs.writeFileSync(path.join(out,'lineup.png'),Buffer.from(lineup,'base64'));
 w.setContentSize(826,532);
 await shot('small');
 await run("press(1,1);window.openingSize=boardSize(find('canvas'))");
 await shot('before-capture');
 const frames=await run(`(async()=>{
  const dialog=document.querySelector('dialog');
  ok(dialog.scrollHeight<=dialog.clientHeight+1,'compact dock fits');
  // Render exact combat phases even on a throttled, hidden Electron window.
  const raf=window.requestAnimationFrame;
  let frame;
  window.requestAnimationFrame=callback=>{frame=callback;return 1;};
  // Exercise the uncommon line without depending on a random outcome.
  const random=Math.random;
  try { Math.random=()=>.05; press(14,12,0); } finally { Math.random=random; }
  ok(hero.field.wildboundChess.cursor===3,'capture');
  const start=performance.now(), frames=[];
  for(const target of [0,275,530,735,865,960,1100,1360,1570,1760,1920,2070,2320]){
    frame(start+target);
    ok(boardSize(find('canvas'))===openingSize,'constant playing surface at '+target);
    frames.push(find('canvas').toDataURL().split(',')[1]);
  }
  window.requestAnimationFrame=raf;
  return frames;
 })()`);
 if(new Set(frames).size<6)throw Error('missing combat frames');
 frames.forEach((data,i)=>fs.writeFileSync(path.join(out,'frame'+i+'.png'),Buffer.from(data,'base64')));
 await run('new Promise(r=>setTimeout(r,3400))');
 await run('new Promise(r=>setTimeout(r,900))');
 await shot('after-capture');
 await run(`ok(boardSize(find('canvas'))===openingSize,'same size after AI reply');ok(hero.field.wildboundChess.cursor===4,'AI answered');ok(focusLabel().startsWith('d5'),'AI cursor');press(4,0,1,1);ok(document.activeElement===find('canvas'),'board return')`);
 await run(`
  press(4,0,14,0);
  ok(!hero.field.chessArmies.wizard && hero.field.wildboundChess.cursor===4,'classic restored mid-game');
  press(1,1);
  const action=text=>[...document.querySelectorAll('dialog button')].find(b=>b.textContent===text);
  focusAction(action('Undo'));press(0);
  ok(hero.field.wildboundChess.cursor===2,'undo pair');
  focusAction(action('Redo'));press(0);
  ok(hero.field.wildboundChess.cursor===4,'redo pair');
  focusAction(action('New game'));press(0);
  ok(!find('.wb-chess-rivals').hidden,'open new game picker');
  press(15,0);
  ok(hero.field.wildboundChess.cursor===0 && hero.field.wildboundChess.level===1,'new rival');
  document.querySelector('dialog').updateControllerFamily('xbox',{confirm:0,back:1});
  ok(find('.wb-chess-help').textContent.includes('A select'),'Xbox controls');
 `);
 w.setContentSize(1050,850);
 await run(`(()=>{
   hero.equipment.hand1='starter_wand';
   const b=name=>[...document.querySelectorAll('dialog button')].find(el=>el.textContent===name);
   window.courtButton=b;
   b('Wizard chess').click();
   b('Options').click();
   const armies=[...document.querySelectorAll('dialog .wb-chess-team')].map(group=>group.querySelector('button'));
   const current=find('.wb-unit-line strong').textContent;
   for(const army of armies)for(let i=0;i<5&&army.textContent!=='Monsters';i++)army.click();
   ok(armies.every(a=>a.textContent==='Monsters')&&hero.field.chessArmies.w.monster&&hero.field.chessArmies.b.monster,'both monster teams enabled');
   for(const army of armies)army.click();
   ok(armies.every(a=>a.textContent==='Wild Court')&&hero.field.chessArmies.w.court&&hero.field.chessArmies.b.court,'wild court on both sides');
   ok(find('.wb-unit-line strong').textContent===current,'changing skin keeps identity');
   const launch=b('Wizard Chess Endless');
   ok(launch.getClientRects().length,'Endless available with no wins');
 })()`);
 await shot('court-classic');
 await run(`(()=>{
   const armies=[...document.querySelectorAll('dialog .wb-chess-team')].map(group=>group.querySelector('button'));
   for(const army of armies)army.click();
   ok(armies.every(a=>a.textContent==='Dusk Coven')&&hero.field.chessArmies.w.coven&&hero.field.chessArmies.b.coven,'coven on both sides');
 })()`);
 await shot('coven-classic');
 await run(`(()=>{
   const b=window.courtButton;
   b('Wizard Chess Endless').click();
   const field=find('.wb-endless canvas');
   ok(field && document.activeElement===field,'Endless enters field');
   Object.assign(window,{endlessButton:b,field});
 })()`);
 await run("ok(find('.wb-endless .wb-unit-skill').textContent==='Boost','ready Endless sprint')");
 await shot('endless-start');
 await run(`(()=>{
   const r=field.parentElement.getBoundingClientRect(),hover=(x,y)=>field.dispatchEvent(new PointerEvent('pointermove',{
     pointerType:'mouse',clientX:r.left+r.width*x,clientY:r.top+r.height*y}));
   hover(.53,.25);
 })()`);
 await run('new Promise(done=>setTimeout(done,260))');
 await shot('endless-enemy-card');
 await run(`ok(find('.wb-endless .wb-unit-line strong').textContent==='Hollowthorn','hover enemy king without moving cursor');
   field.dispatchEvent(new PointerEvent('pointerleave'))`);
 await run("press(0);ok(find('.wb-endless [role=status]').textContent.includes('Sprint ready'),'pawn selected')");
 await shot('endless-pawn');
 await run("press(12)");
 await shot('empty-unit');
 await run("ok(find('.wb-endless .wb-unit-card').hidden,'empty square clears unit while pawn selected');press(12,0)");
 await run('new Promise(done=>setTimeout(done,3900))');
 await shot('endless-cooldown');
 await run("ok(find('.wb-endless .wb-unit-skill.spent')?.textContent==='3 turns','three-turn cooldown')");
 await run("ok(find('.wb-endless-info').textContent.includes('Turn 2'),'enemy responded');for(let i=0;i<18;i++)press(14)");
 await shot('endless-travel');
 await run(`(()=>{
   endlessButton('My king').click();
   const box=field.parentElement.getBoundingClientRect();
   for(const name of ['pointerdown','pointerup'])field.dispatchEvent(new PointerEvent(name,{button:0,pointerId:1,clientX:box.left+box.width*.5,clientY:box.top+box.height*.5}));
   ok(find('.wb-endless [role=status]').textContent.includes('King'),'king centered');
   press(4,0);
   ok(!find('.wb-endless')&&hero.field.wildboundChess.cursor===0,'controller returns to original board');
 })()`);
 await run(`(async()=>{
   const {EndlessChess}=await import('./src/wildbound-chess-endless.mjs');
   const {openEndless}=await import('./src/wildbound-chess-endless-ui.mjs');
   const dialog=document.querySelector('dialog');
   dialog.querySelector('.wb-chess-board').hidden=true;
   dialog.querySelector('.wb-chess-dock').hidden=true;
   const preview=new EndlessChess(31);
   preview.units.clear();
   preview.put('w','k',4,5);preview.put('w','r',4,4);
   preview.put('b','k',6,1);preview.put('b','r',1,5);
   preview.put('b','p',6,4);preview.put('b','b',7,3);
   const demo=openEndless({dialog,endlessWorld:preview,showThreats:true,dynamicShadows:true,
     teams:{w:{color:'Azure',undead:false},b:{color:'Crimson',undead:true}}},()=>{});
   const field=dialog.querySelector('.wb-endless canvas');
   for(const key of ['ArrowUp','Enter','ArrowRight'])field.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
   window.demo=demo;
 })()`);
 await shot('endless-highlights');
 await run(`(async()=>{
   const field=document.querySelector('.wb-endless canvas');
   const data=field.getContext('2d').getImageData(0,0,field.width,field.height).data;
   const colors=new Set();
   for(let i=0;i<data.length;i+=4)colors.add(data[i]*65536+data[i+1]*256+data[i+2]);
   for(const ink of [0xfff0a3,0xf4ffff,0xfff39b,0xbfdff6,0xf4bbbc,0xc82c38])ok(colors.has(ink),'Endless highlight '+ink.toString(16));
   // Both grass boards blend tactical fills over the turf. Check each tint
   // on a known grass color while the real board above checks opaque marks.
   const {chessTile}=await import('./src/wildbound-chess-highlights.mjs');
   const sample=document.createElement('canvas').getContext('2d');
   for(const [mark,rgb,opacity] of [
     [{checking:true},[229,118,68],.38],[{threatened:true},[246,155,150],.32],
     [{hint:{}},[66,111,149],.18],[{hint:{threatened:true}},[153,63,80],.30]
   ]){
     sample.fillStyle='#407847'; sample.fillRect(0,0,40,28);
     chessTile(sample,[[0,0],[40,0],[40,28],[0,28]],[20,14],{...mark,grass:true});
     const pixel=sample.getImageData(10,11,1,1).data;
     ok(rgb.every((v,i)=>Math.abs(pixel[i]-v*opacity-[64,120,71][i]*(1-opacity))<=2),'meadow tint '+rgb);
   }
   demo.destroy();
   const {EndlessChess}=await import('./src/wildbound-chess-endless.mjs');
   const {openEndless}=await import('./src/wildbound-chess-endless-ui.mjs');
   const dialog=document.querySelector('dialog');
   const g=new EndlessChess(31);g.units.clear();
   g.put('w','k',4,7);g.put('w','r',4,6);g.put('b','k',4,4);g.lost.push({role:'b',slot:2},{role:'n',slot:1});
   const api=openEndless({dialog,endlessWorld:g,dynamicShadows:true,teams:{w:{color:'Jade',undead:false},b:{color:'Crimson',undead:true}}},()=>{});
   const canvas=dialog.querySelector('.wb-endless canvas');
   for(const key of ['ArrowUp','Enter','ArrowUp','ArrowUp','Enter'])canvas.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
   const recoveryDeadline=performance.now()+8000;
   while(document.activeElement===canvas && performance.now()<recoveryDeadline)
     await new Promise(requestAnimationFrame);
   ok(g.recover&&document.activeElement.textContent==='Return Briar · Bishop','king recovery choice receives focus');
   window.recovery={api,g};
 })()`);
 await shot('endless-recovery');
 await run(`(()=>{
   const {api,g}=recovery;
   api.controller({buttons:[{pressed:true}],axes:[0,0]},[],{confirm:0,back:1});
   ok(!g.recover&&g.king('b')&&g.lost.length===1&&g.crowns===1,'one recovered unit and a fresh army');
   api.destroy();
 })()`);
 w.setContentSize(826,532);
 const resultGames={
   win:['e2e4','e7e5','d1h5','b8c6','f1c4','g8f6','h5f7'],
   loss:['f2f3','e7e5','g2g4','d8h4'],
   draw:Array(4).fill(['g1f3','g8f6','f3g1','f6g8']).flat()
 };
 for(const [kind,pairs] of Object.entries(resultGames)){
   await run(`(async()=>{
     const prev=document.querySelector('dialog');
     await new Promise(done=>{prev.addEventListener('close',done,{once:true});prev.close()});
     const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');
     const {chessIndex}=await import('./src/wildbound-chess.mjs');
     hero.field.wildboundChess={moves:${JSON.stringify(pairs)}.map(pair=>({from:chessIndex(pair.slice(0,2)),to:chessIndex(pair.slice(2))}))};
     if('${kind}'==='win')hero.field.wildboundChess.moves.pop();
     hero.field.chessArmies={wizard:'${kind}'!=='draw'};
     openWildboundChess({players:[hero]},hero);
     const panel=document.querySelector('.wb-chess-result');
     const dialog=panel.closest('dialog');
     if('${kind}'==='win'){
       // Finish the position with Qxf7# from the restored c4 cursor.
       const raf=window.requestAnimationFrame;
       let frame;
       window.requestAnimationFrame=fn=>{frame=fn;return 1;};
       for(const key of [...Array(5).fill('ArrowRight'),'ArrowUp','Enter','ArrowLeft','ArrowLeft','ArrowUp','ArrowUp','Enter']){
         dialog.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
       }
       ok(panel.hidden,'result waits for the final capture');
       frame(performance.now()+6000);
       window.requestAnimationFrame=raf;
     }
     ok(dialog.scrollHeight<=dialog.clientHeight+1,'compact ${kind} result controls fit '+dialog.scrollHeight+' / '+dialog.clientHeight);
     ok(panel.getClientRects().length && panel.dataset.result==='${kind}','visible ${kind} result');
     ok(panel.textContent.includes('${kind==='draw'?'Fivefold repetition':'Checkmate'}'),'end reason');
   })()`);
   await shot('result-'+kind);
 }
 const captures=await run(`(async()=>{
   const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');
   const {chessIndex}=await import('./src/wildbound-chess.mjs');
   const shots={};
   for(const [role,opening,from,to,times] of [
     ['classicSlide',[],'e2','e4',[0,110,240]],
     ['walk',[],'e2','e4',[0,325,650,975,1320]],
     ['bishop',['e2e4','e7e5','f1c4','b8c6'],'c4','f7',[0,280,440,660,790,1100,1350,1490,1660,1920,3400,4550]],
     ['rook',['a2a4','b7b5','a4b5','a7a5'],'a1','a5',[0,300,600,860,950,1100,1430,1650,1850,2150,2400]],
     ['castle',['e2e4','e7e5','g1f3','b8c6','f1c4','g8f6'],'e1','g1',[0,310,650,960,1320]],
     ['knight',['g1f3','e7e5'],'f3','e5',[0,245,650,1100,1390,1600,1920,2150,2490,2890]]
   ]){
     const dialog=document.querySelector('dialog');
     await new Promise(done=>{dialog.addEventListener('close',done,{once:true});dialog.close()});
     const moves=opening.map(pair=>({from:chessIndex(pair.slice(0,2)),to:chessIndex(pair.slice(2))}));
     hero.field.wildboundChess={moves,cursor:moves.length};
     hero.field.chessArmies={wizard:role!=='classicSlide'};
     openWildboundChess({players:[hero]},hero);
     const board=document.querySelector('dialog canvas');
     const raf=window.requestAnimationFrame;
     let frame;
     window.requestAnimationFrame=fn=>{frame=fn;return 1;};
     const random=Math.random;
     Math.random=()=>.05;
     let position=moves.at(-2)?.to??chessIndex('e2');
     const key=key=>board.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
     for(const name of [from,to]){
       const index=chessIndex(name),dx=index%8-position%8,dy=(index>>3)-(position>>3);
       for(let i=0;i<Math.abs(dx);i++)key(dx>0?'ArrowRight':'ArrowLeft');
       for(let i=0;i<Math.abs(dy);i++)key(dy>0?'ArrowDown':'ArrowUp');
       key('Enter');
       position=index;
     }
     Math.random=random;
     ok(hero.field.wildboundChess.cursor===opening.length+1,role+' move');
     const start=performance.now();
     for(const time of times){
       frame(start+time);
       shots[role+time]=board.toDataURL().split(',')[1];
     }
     window.requestAnimationFrame=raf;
   }
   const current=document.querySelector('dialog');
   await new Promise(done=>{current.addEventListener('close',done,{once:true});current.close()});
   const {chessView}=await import('./src/wildbound-chess-view.mjs');
   const moves=['f2f3','e7e5','e2e4','d8h4'].map(pair=>({from:chessIndex(pair.slice(0,2)),to:chessIndex(pair.slice(2))}));
   hero.field.wildboundChess={moves,cursor:4};
   hero.field.wildboundChessShowThreats=false;
   openWildboundChess({players:[hero]},hero);
   const dialog=document.querySelector('dialog'),canvas=dialog.querySelector('canvas');
   const [x,y]=chessView().point(4.5,7.5);
   let box,scale;
   const click=(cx,cy)=>canvas.dispatchEvent(new PointerEvent('pointerdown',{button:0,bubbles:true,
     clientX:box.left+box.width/2+(cx-196)*scale,clientY:box.top+box.height/2+(cy-135)*scale}));
   for(const [mode,offset] of [['wizard',46],['classic',33]]){
     box=canvas.getBoundingClientRect();
     scale=Math.min(box.width/(canvas.width/2),box.height/(canvas.height/2));
     shots[mode+'Check']=canvas.toDataURL().split(',')[1];
     const marker=[x,x+12,x-12].find(cx=>{
       const pixel=canvas.getContext('2d').getImageData(canvas.width/2+2*(cx-196),canvas.height/2+2*(y-offset+4-135),1,1).data;
       return pixel[0]===255 && pixel[1]===244;
     });
     ok(marker!=null,mode+' check marker');
     click(marker,y-offset+5);
     ok(!dialog.querySelector('.wb-chess-focus').textContent.startsWith('e1'),mode+' marker does not select king');
     click(x,y);
     ok(dialog.querySelector('.wb-chess-focus').textContent.startsWith('e1'),mode+' king remains clickable');
     click(x,y);
     [...dialog.querySelectorAll('button')].find(b=>b.textContent==='Wizard chess').click();
   }
   await new Promise(done=>{dialog.addEventListener('close',done,{once:true});dialog.close()});
   const win=['b2b4','a7a5','b4a5','b7b6','a5b6','c7b6','f2f3','e7e5','g2g4','d8h4'];
   hero.field.wildboundChess={moves:win.map(pair=>({from:chessIndex(pair.slice(0,2)),to:chessIndex(pair.slice(2))})),cursor:10};
   hero.field.chessArmies={wizard:true};
   openWildboundChess({players:[hero]},hero);
   const winner=document.querySelector('dialog');
   const board=winner.querySelector('canvas');
   const shot=()=>board.toDataURL().split(',')[1];
   const button=name=>[...winner.querySelectorAll('button')].find(b=>b.textContent===name);
   ok(winner.querySelector('.wb-chess-status').textContent.includes('checkmate'),'saved checkmate');
   const finalSize=boardSize(board);
   shots.victory=shot();
   ok(!winner.querySelector('.wb-chess-options').matches('[aria-expanded=true]'),'closed on load');
   button('Options').click();
   ok(!winner.querySelector('.wb-chess-settings').hidden,'click opens options');
   winner.dispatchEvent(new Event('cancel',{cancelable:true}));
   ok(winner.open && winner.querySelector('.wb-chess-settings').hidden,'escape collapses before closing');
   button('Options').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));
   ok(document.activeElement.textContent==='Show danger','keyboard enters options');
   button('Options').click();
   const {spectatorsAt,drawSpectator}=await import('./src/wildbound-chess-crowd.mjs');
   const crowded=document.createElement('canvas');
   crowded.width=board.width;crowded.height=board.height;
   const ctx=crowded.getContext('2d');
   ctx.drawImage(board,0,0);
   ctx.setTransform(2,0,0,2,board.width/2-392,board.height/2-270);
   const roster=pieces=>pieces.split('').map(capture=>({capture}));
   const crowd={drawnView:(await import('./src/wildbound-chess-view.mjs')).chessView(0),teams:{w:{color:'Azure',undead:false},b:{color:'Crimson',undead:true}},arrivals:new Map(),
    spectators:{w:roster('PPPPPPPPRRNNBBQ'),b:roster('pppppppprrnnbbq')}};
   for(const person of spectatorsAt(crowd,2010,'b').sort((a,b)=>a.y-b.y))drawSpectator(ctx,crowd,person);
   shots.crowded=crowded.toDataURL().split(',')[1];
   // The opening and review can already own the next animation frame.
   // Wait for the playable board before testing real keyboard rotations.
   const captureViews=async prefix=>{
     // The greeting advances by at most 150ms per presented frame, even
     // when the renderer stalls during the first load of an army.
     const until=performance.now()+45000;
     while(winner.dataset.chessPresentation!=='ready'){
       ok(performance.now()<until,'waiting for '+prefix+' board');
       await new Promise(requestAnimationFrame);
     }
     for(let i=0;i<8;i++){
       board.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',bubbles:true}));
       ok(winner.querySelector('.wb-chess-angle').textContent===((i+1)%8+1)+' / 8',prefix+' rotation '+i);
       await new Promise(resolve=>setTimeout(()=>requestAnimationFrame(resolve),310));
       shots[prefix+i]=shot();
     }
   };
   await captureViews('rail');
   button('Undo').click();
   ok(winner.querySelector('.wb-chess-result').hidden,'undo hides result');
   ok(boardSize(board)===finalSize,'same size after undo '+boardSize(board)+' vs '+finalSize);
   ok(!winner.querySelector('.wb-chess-status').textContent.includes('checkmate'),'undo checkmate');
   button('Redo').click();
   ok(winner.querySelector('.wb-chess-status').textContent.includes('checkmate'),'redo checkmate');
   button('New game').click();
   winner.querySelector('[data-level]').click();
   ok(hero.field.wildboundChess.cursor===0,'new game resets spectators');
   ok(winner.querySelector('.wb-chess-result').hidden,'new game clears result');
   ok(boardSize(board)===finalSize,'same size at checkmate and new game');
   shots.reset=shot();
   await captureViews('view');
   return shots;
 })().catch(e=>{console.error(e.stack);throw e})`);
 for(const [name,data] of Object.entries(captures))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data,'base64'));
 console.log('Wizard chess checks passed');
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
