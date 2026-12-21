const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const result=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:150000});process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');process.exit(result.status??1);}
const {app,BrowserWindow}=require('electron');
const base=require('node:url').pathToFileURL(path.resolve(process.env.WILDBOUND_VERIFY_APP||root)+path.sep).href;
const out=path.join(root,'test-output','wizard-chess',process.env.WILDBOUND_VERIFY_APP?'packaged':'');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1060,height:850,webPreferences:{backgroundThrottling:false,offscreen:true}});
 w.webContents.setAudioMuted(true);
 // Hidden desktop windows can deliver one frame per second during the greeting.
 w.webContents.setFrameRate(60);
 w.webContents.on('paint',()=>{});
 w.webContents.on('console-message',event=>{if(event.level==='error')console.error(event.message)});
 const page=path.join(out,'regular-army.html');
 fs.writeFileSync(page,'<meta charset="utf-8"><base href="'+base+'"><link rel="stylesheet" href="src/wildbound-chess.css"><body style="background:#474d40">');
 await w.loadFile(page);
 const run=code=>w.webContents.executeJavaScript(code);
 const shot=async name=>{
  await run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());
 };
 await run(`(async()=>{
   const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');
   const hero={inventory:[{type:'starter_wand',qty:1}],device:'keyboard',hp:10,id:1,field:{}};
   const world={players:[hero],persist(){}};
   const ok=(value,message)=>{if(!value)throw Error(message)};
   const wait=ms=>new Promise(r=>setTimeout(r,ms));
   const open=()=>{openWildboundChess(world,hero);return document.querySelector('dialog[open]')};
   let d=open();
   const button=text=>[...d.querySelectorAll('button')].find(b=>b.textContent===text);
   const restart=()=>{button('New game').click();d.querySelector('[data-level="0"]').click()};
   restart();
   ok(d.dataset.chessPresentation==='ready','regular restart skips ceremony');
   const board=d.querySelector('.wb-chess-canvas');
   board.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true}));
   ok(d.querySelector('.wb-chess-focus').textContent.includes('e2'),'regular board immediately usable');
   button('Wizard chess').click();
   restart();
   ok(d.dataset.chessPresentation==='opening','wizard restart retains ceremony');
   button('Wizard chess').click();
   ok(d.dataset.chessPresentation==='ready','disabling wizard clears active greeting');
   ok(!d.querySelector('.wb-chess-status').textContent.includes('taking their places'),'mode exit refreshes turn status');
   button('Wizard chess').click();
   const armies=[...d.querySelectorAll('.wb-chess-team')];
   for(const group of armies){
     const army=group.querySelector('button');
     for(let i=0;i<6&&army.textContent!=='Regular set';i++)army.click();
     ok(army.textContent==='Regular set','regular army available');
     const dye=group.querySelectorAll('button')[1];
     ok(!dye.hidden&&dye.textContent==='Original','original palette available');
   }
   ok(hero.field.chessArmies.w.regular&&hero.field.chessArmies.b.regular,'both regular teams saved');
   const dye=armies[1].querySelector('button:last-child');
   dye.click();
   ok(dye.textContent==='Crimson'&&hero.field.chessArmies.b.dyed&&!hero.field.chessArmies.w.dyed,'only Black dyed');
   restart();
   ok(d.dataset.chessPresentation==='opening','regular set still in wizard mode');
   for(let i=0;i<100&&d.dataset.chessPresentation!=='ready';i++)await wait(100);
   ok(d.dataset.chessPresentation==='ready','regular wizard ceremony completes');
   const {carving}=await import('./src/wildbound-chess-carvings.mjs');
   const {drawSoldier}=await import('./src/wildbound-chess-armies.mjs');
   for(const piece of 'PNBRQKpnbrqk'){
     const a=document.createElement('canvas'),b=document.createElement('canvas');
     a.width=b.width=80;a.height=b.height=80;
     carving(a.getContext('2d'),piece,40,50);
     drawSoldier(b.getContext('2d'),{piece,x:40,y:50},{regular:true});
     ok(a.toDataURL()===b.toDataURL(),'exact original carving '+piece);
     b.getContext('2d').clearRect(0,0,80,80);
     drawSoldier(b.getContext('2d'),{piece,x:40,y:50},hero.field.chessArmies.b);
     ok(a.toDataURL()!==b.toDataURL(),'team palette visible '+piece);
   }
   d.close();await wait(30);d=open();
   ok([...d.querySelectorAll('.wb-chess-team button')].filter(b=>b.textContent==='Regular set').length===2,'regular teams survive reopening');
   ok(d.querySelector('.wb-chess-team:last-child button:last-child').textContent==='Crimson','Black dye persists');
   button('Options').click();
   Object.assign(window,{hero,world,d,ok,button,wait});
 })()`);
 await shot('regular-wizard-armies');
 await run(`(()=>{
   const [white,black]=d.querySelectorAll('.wb-chess-team button:last-child');
   const seen=new Set();
   for(let i=0;i<6;i++){
     seen.add(black.textContent);black.click();
     ok(white.textContent==='Original','Black changes leave White unchanged');
   }
   ok(seen.size===6&&seen.has('Original')&&!seen.has('Azure'),'cycle includes original and skips opposing color');
   white.click();
   ok(white.textContent==='Azure'&&black.textContent==='Crimson','both colors selectable');
   d.querySelector('.wb-chess-options').click();
 })()`);
 for(const [width,height] of [[390,844],[667,375]]){
   w.setContentSize(width,height);
   await run(`new Promise(resolve=>setTimeout(resolve,250))`);
   await run(`d.querySelector('[aria-controls="wb-chess-rival-picker"]').click()`);
   await shot('rivals-'+width);
   await run(`(()=>{
     const choices=d.querySelectorAll('.wb-chess-rivals button');
     ok(choices.length===5&&d.querySelectorAll('.wb-chess-rivals [data-level]').length===3&&d.querySelector('.wb-chess-pass-play'),'three rivals, pass and play, and Cancel');
     for(const b of choices){
       const r=b.getBoundingClientRect();
       ok(r.width&&r.top>=0&&r.bottom<=innerHeight&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),'visible rival '+b.textContent);
     }
     [...choices].find(b=>b.textContent==='Cancel').click();
     ok(d.querySelector('.wb-chess-rivals').hidden,'cancel closes picker');
   })()`);
 }
 w.setContentSize(1060,850);
 await run(`d.querySelector('.wb-chess-options').click()`);
 await run(`d.querySelector('.wb-chess-team button').click();ok(!hero.field.chessArmies.w.regular,'cycling off regular clears flag');`);
 await shot('mixed-regular-armies');
 await run(`(async()=>{
   button('Options').click();
   const board=d.querySelector('.wb-chess-canvas');
   const {chessView}=await import('./src/wildbound-chess-view.mjs');
   const {chessIndex}=await import('./src/wildbound-chess.mjs');
   const until=async(test,message)=>{
     for(let i=0;i<100;i++){if(test())return;await wait(100)}
     throw Error(message);
   };
   const move=(from,to)=>{
     const rect=board.getBoundingClientRect(),scale=Math.min(rect.width/536,rect.height/358);
     for(const square of [chessIndex(from),chessIndex(to)]){
       const [x,y]=chessView(0).point((square&7)+.5,(square>>3)+.5);
       board.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',button:0,
         clientX:rect.left+rect.width/2+(x-196)*scale,clientY:rect.top+rect.height/2+(y-135)*scale,bubbles:true}));
     }
     const game=hero.field.wildboundChess,played=game.moves[game.cursor-1];
     ok(played?.from===chessIndex(from)&&played.to===chessIndex(to),'played '+from+' to '+to);
   };
   Object.assign(window,{move,until});
   move('e2','e4');
   ok(hero.field.wildboundChess.moves[0]?.from===52&&hero.field.wildboundChess.moves[0]?.to===36,'mixed army legal e2-e4 move');
   await until(()=>hero.field.wildboundChess.cursor===2,'regular army rival replies');
 })()`);
 await shot('regular-army-move');
 await run(`(async()=>{
   const saved=()=>hero.field.wildboundChess;
   const history=JSON.stringify(saved().moves);
   const switchPlayers=()=>{
     d.querySelector('.wb-chess-two-player').click();
     const panel=d.querySelector('.wb-chess-confirm');
     ok(panel&&!panel.hidden,'2P confirmation shown');
     const actions=[...panel.querySelectorAll('button')];
     ok(actions.some(b=>b.textContent==='Cancel'),'2P confirmation can be cancelled');
     actions.find(b=>b.textContent==='Confirm').click();
   };
   button('Options').click();
   button('Teacher mode').click();
   ok(!d.querySelector('.wb-teacher').hidden,'teacher active before handoff');
   switchPlayers();
   ok(saved().passAndPlay&&saved().cursor===2&&JSON.stringify(saved().moves)===history,'2P keeps the current game');
   ok(d.querySelector('.wb-teacher').hidden,'no teacher during shared play');
   button('New game').click();
   d.querySelector('.wb-chess-pass-play').click();
   ok(saved().passAndPlay&&!saved().cursor&&hero.field.chessArmies.wizard,'fresh shared Wizard game');
   await until(()=>d.dataset.chessPresentation==='ready','shared greeting completes');
   button('Options').click();
   const flip=button('Flip each turn');
   ok(flip.getAttribute('aria-pressed')==='true','shared game flips by default');
   flip.click();
   button('Options').click();
   // Fool's Mate with one touch device. Wait beyond the normal AI reply.
   move('f2','f3');
   await wait(1900);
   ok(saved().cursor===1&&d.querySelector('.wb-chess-status').textContent.includes('Black'),'Black waits for a tap');
   move('e7','e5');
   await wait(1500);
   move('g2','g4');
   await wait(1500);
   move('d8','h4');
   const result=d.querySelector('.wb-chess-result');
   await until(()=>!result.hidden,'shared checkmate displayed');
   ok(saved().cursor===4&&result.querySelector('strong').textContent==='Black wins'&&result.textContent.includes('0 – 1'),'Black named as winner');
   Object.assign(window,{switchPlayers,saved});
 })()`);
 await shot('pass-play-mate');
 await run(`(async()=>{
   button('Options').click();
   switchPlayers();
   ok(!saved().passAndPlay&&saved().level===0&&saved().cursor===4,'return to first rival preserves game');
   ok(!d.querySelector('.wb-teacher').hidden,'teacher restored');
   button('New game').click();
   d.querySelector('[data-level="0"]').click();
   await until(()=>d.dataset.chessPresentation==='ready','solo greeting completes');
   move('e2','e4');
   await until(()=>saved().cursor===2,'rival replies after shared play');
 })()`);
 console.log('PASS: regular greeting, wizard greeting, mode exit, both army selectors, persistence, exact 12 carving sprites, cycling, shared play, Black checkmate, return to AI');
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
