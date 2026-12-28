const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','midnight-exit-native');fs.mkdirSync(out,{recursive:true});
const label=process.argv.includes('--before')?'before':'after';
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-hunt-exit-')));app.commandLine.appendSwitch('mute-audio');
const deadline=setTimeout(()=>app.exit(2),180000);
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1150,height:780,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
 await win.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});
 const result=await win.webContents.executeJavaScript(`(async()=>{
 await wildboundBoot.ready;const api=wildboundPolishTest,raf=requestAnimationFrame.bind(window),queued=[];window.requestAnimationFrame=fn=>{queued.push(fn);return 0};await new Promise(raf);
 window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs'),{enableExpeditionLayers,focusExpeditionLayer}=await import('./src/expedition-player-layers.mjs'),host=await import('./src/felix-arcade-cabinet.mjs'),store=await import('./src/felix-arcade-persistence.mjs'),{createSurvivorGame}=await import('./src/felix-arcade-survivor.mjs');
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('pad:0','Arcade exit QA');g.persist=g.onSound=()=>{};g.spriteLibrary=api.assets.library;api.game=g;enterWildLands(g,{persistent:true});g.phase='play';g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.enemies=[];
 enableExpeditionLayers(g);p.wildLandsRoom='felix-arcade';g.trainTest.design.activeRoom='felix-arcade';focusExpeditionLayer(g);
 api.profiles.assign(p,api.profiles.create('Arcade exit QA'));p.coins=100;p.hp=1000;p.maxHp=1000;
 const renderer=new Renderer(document.getElementById('game-canvas'),api.assets);api.renderer=renderer;api.show('play');if(api.paused)api.resume();// Run the intercepted native host callback once beyond the warmup deadline.
 // Otherwise synthetic keyboard events are correctly blocked by the game's
 // warmup curtain even though direct controller polls still work.
 for(let i=0;i<20&&queued.length;i++){const fn=queued.shift();fn(performance.now()+9000);if(document.getElementById('loading').classList.contains('done'))break;}
 document.getElementById('loading').style.display='none';
 const pad={index:0,id:'Xbox Wireless Controller (STANDARD GAMEPAD)',mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
 const clear=()=>{pad.axes.fill(0);pad.buttons=Array.from({length:17},()=>({pressed:false,value:0}));};
 const press=i=>pad.buttons[i]={pressed:true,value:1},release=i=>pad.buttons[i]={pressed:false,value:0};
 const place=()=>{Object.assign(p,{x:260,y:185,room:null,ui:null,consumeInput:false,interactUsed:false,previousInput:{},invuln:999,swimming:false,trainRide:null,groundHeight:0,jumpHeight:0});g.trainTest.previous.clear();};
 function frame(){const begin=performance.now(),inputs=api.inputFrame(),poll=performance.now()-begin;if(host.isFelixArcadeOpen()){host.tickFelixArcadeCabinet(g,renderer,1/60);}else g.update(1/60,inputs);return {input:inputs[p.device]||{},x:p.x,y:p.y,poll,consume:p.consumeInput,open:host.isFelixArcadeOpen()};}
 const checks=[],measurements=[];
 function open(id){place();clear();frame();if(!host.openFelixArcadeCabinet({game:g,playerId:p.id,seed:4321,gameId:id}))throw Error('cannot open '+id);frame();const d=document.querySelector('#felix-arcade-cabinet');if(!d)throw Error('missing modal');
  const newBtn=[...d.querySelectorAll('button')].find(b=>b.textContent==='New Game');if(!newBtn)throw Error('New Game unavailable '+id);newBtn.click();frame();if(d.dataset.phase!=='playing')throw Error(id+' phase '+d.dataset.phase);return d;}
 // Optional realistic crowded snapshot rehydration, based exclusively on
 // existing valid spawn records and bounded collections, then exit from the
 // actual cabinet using the same controller path as the normal session.
 const hunt=createSurvivorGame({seed:4321});hunt.start();for(let i=0;i<180;i++)hunt.update(1/60,{});const crowded=hunt.exportSave(),template=crowded.enemies[0];
 if(!template)throw Error('missing actual creature template');
 crowded.enemies=Array.from({length:138},(_,i)=>({...template,uid:i+10,x:1200+i%18*25,y:700+Math.floor(i/18)*18,hp:100,maxHp:100,age:1}));
 crowded.uid=300;crowded.gems=Array.from({length:160},(_,i)=>({x:1300+i%20*13,y:500+Math.floor(i/20)*15,kind:'xp',xp:1,age:1}));
 crowded.spawnClock=99;crowded.burstClock=99;crowded.waveBanner=0;crowded.time=180;
 if(!hunt.importSave(crowded))throw Error('crowded fixture invalid');const crowdedValidated=hunt.exportSave();store.writeArcadeSave('midnight-hunt',p,crowdedValidated,'AAA');store.rememberArcadeInitials('midnight-hunt',p,'AAA');
 function openCrowded(){place();clear();frame();if(!host.openFelixArcadeCabinet({game:g,playerId:p.id,seed:4321,gameId:'midnight-hunt'}))throw Error('cannot open crowded hunt');frame();const dialog=document.querySelector('#felix-arcade-cabinet'),btn=[...dialog.querySelectorAll('button')].find(b=>b.textContent==='Continue');if(!btn)throw Error('No Continue');btn.click();frame();const use=dialog.querySelector('.cab-profile-use');if(use){use.click();frame();}if(dialog.dataset.phase!=='playing')throw Error('crowded continuation '+dialog.dataset.phase);return dialog;}
 const original=Storage.prototype.setItem,writeTimes=[];Storage.prototype.setItem=function(k,v){const t=performance.now(),n=String(v).length,r=original.apply(this,arguments);writeTimes.push({key:String(k).slice(0,50),n,ms:performance.now()-t});return r};
 try{
  for(const [id,late] of [['midnight-hunt',true],['star-runner',false],['midnight-hunt',false]]){
   const d=late?openCrowded():open(id);
   pad.axes[0]=.90;for(let i=0;i<8;i++)frame();press(1);press(0);press(2);const w0=writeTimes.length,exit=frame();if(exit.open)throw Error('B exit did not close '+id);
   const start=p.x,frames=[];for(let i=0;i<8;i++)frames.push(frame());
   release(1);release(0);release(2);for(let i=0;i<8;i++)frames.push(frame());
   const heldDistance=p.x-start,heldInputs=frames.filter(f=>f.input.x>.2).length,blockedButtons=frames.every(f=>!f.input.attack&&!f.input.interact&&!f.input.jump&&!f.input.dash&&!f.input.loot&&!f.input.block&&!f.input.use&&!f.input.store&&!f.input.panel);
   clear();frame();const fresh=p.x;pad.axes[0]=-.85;const freshFrame=frame();const freshDistance=p.x-fresh;clear();frame();
   const m={id,late,pollMs:exit.poll,firstHeldInput:frames[0].input.x||0,heldDistance,heldInputs,blockedButtons,freshInput:freshFrame.input.x,freshDistance,writes:writeTimes.slice(w0)};
   if(late){const saved=store.readArcadeSave(id,p,'AAA');m.saved={time:saved?.time,enemyCount:saved?.enemies?.length,gemCount:saved?.gems?.length,bytes:saved?JSON.stringify(saved).length:0};const restore=createSurvivorGame({seed:4321});restore.start();m.saved.restored=!!saved&&restore.importSave(saved);}
   measurements.push(m);
  }
 } finally {Storage.prototype.setItem=original;}
 // Close by the cabinet's screen button with the analog already active;
 // this also covers close paths between native pad polls.
 open('midnight-hunt');pad.axes[0]=.90;for(let i=0;i<4;i++)frame();document.querySelector('#felix-arcade-cabinet .cab-exit').click();const touchStart=p.x,touchReturn=frame();measurements.push({id:'midnight-touch-exit',firstHeldInput:touchReturn.input.x||0,heldDistance:p.x-touchStart,blockedButtons:!touchReturn.input.attack&&!touchReturn.input.jump});clear();frame();
 // Keyboard ownership still uses its intentional release guard, but a real
 // fresh movement key after exit must work on the very first frame.
 p.device='keyboard';open('midnight-hunt');const dialog=document.querySelector('#felix-arcade-cabinet');dialog.querySelector('.cab-exit').click();const keyExit=frame();if(keyExit.open)throw Error('keyboard owner exit did not close');
 const keyStart=p.x;document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD',key:'d',bubbles:true,cancelable:true}));const keyReturn=frame();
 document.body.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD',key:'d',bubbles:true,cancelable:true}));frame();
 measurements.push({id:'midnight-keyboard',device:p.device,exit:keyExit,returned:keyReturn,dialog:document.querySelector('dialog[open]')?.id||null,freshInput:keyReturn.input.x||0,freshDistance:p.x-keyStart,blockedButtons:!keyReturn.input.attack&&!keyReturn.input.jump});
 return {measurements,checks};
 })()`);
 if(label==='after'){
 const m=result.measurements,assert=(v,name)=>{if(!v)throw Error(name+' '+JSON.stringify(m));result.checks.push(name);};
 for(const row of m.slice(0,3)){
  assert(row.blockedButtons&&row.freshInput<-.2&&row.freshDistance<0,row.id+' fresh input and held actions isolated');
  if(row.id==='midnight-hunt')assert(row.firstHeldInput>.2&&row.heldInputs===16&&row.heldDistance>2,row.id+' analog immediately resumes without neutral gate');
  else assert(row.heldInputs===0&&row.heldDistance===0,'other cabinet policy untouched');
 }
 assert(m[0].saved?.restored&&m[0].saved.enemyCount>=138&&m[0].saved.gemCount===160,'crowded checkpoint committed and rehydrates');
 assert(m[3].firstHeldInput>.2&&m[3].heldDistance>0&&m[3].blockedButtons,'touch exit while pad held resumes safe movement');
 assert(m[4].freshInput>.2&&m[4].freshDistance>0&&m[4].blockedButtons,'keyboard fresh movement immediately returns');
 }
 fs.writeFileSync(path.join(out,label+'-report.json'),JSON.stringify({...result,errors,muted:win.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({...result,errors}));clearTimeout(deadline);app.exit(errors.length?1:0);
 }catch(e){fs.writeFileSync(path.join(out,label+'-error.txt'),String(e.stack||e));console.error(e,errors);clearTimeout(deadline);app.exit(1);}
});
