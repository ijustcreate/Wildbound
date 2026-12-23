const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',windowsHide:true,timeout:170000});console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-board-finale-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1100,height:720,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),155000);
 try{
  await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');await win.webContents.executeJavaScript('window.__vineBaseline='+JSON.stringify(process.env.WILDBOUND_TEST_LABEL==='before'));
  const data=await win.webContents.executeJavaScript('('+verify.toString()+')().catch(e=>({error:e.stack}))');if(data.error)throw Error(data.error);
  const out=path.join(root,'test-output','board-finale-polish',process.env.WILDBOUND_TEST_LABEL||'source');fs.mkdirSync(out,{recursive:true});
  for(const [name,image] of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(image.split(',')[1],'base64'));delete data.images;
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs');
 const {homesteadBoardView,tickHomesteadBoard}=await import('./src/homestead-board.mjs');
 const {drawBoard}=await import('./src/board.mjs'),{DEFAULT_BOARD_SETTINGS}=await import('./src/board-settings.mjs');
 const {boardFinaleHoldLabel,finalePawnPose}=await import('./src/board-finale-art.mjs');
 const g=new Game(()=>.1,{deferWorld:true}),p=g.addPlayer('keyboard','DAD');
 g.persist=g.onSound=()=>{};if(!enterWildLands(g,{persistent:true,homeStart:true}).ok)throw Error('Homestead entry');
 const t=g.trainTest,roll={playerId:p.id,resolved:true,centerLanding:true,elapsed:2.3,landingAt:1,dice:[]};
 const s=t.homesteadBoard={pawns:[{id:p.id,device:'keyboard',name:p.name,color:'#81dfb9',boardProgress:48,progress:48}],quests:[],roll,finale:{owner:p.id,age:1.2,hold:.28,released:false},event:{name:'Call WILDBOUND',tip:'Hold E / Xbox Y / Switch X to call out.'}};
 const checks=[],images={},metrics={},ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 const canvas=document.createElement('canvas');canvas.width=1120;canvas.height=760;
 const ctx=canvas.getContext('2d');const actual=ctx.fillText.bind(ctx);let labels=[];
 ctx.fillText=(text,...args)=>{labels.push(text);actual(text,...args);};
 function snap(name,settings=DEFAULT_BOARD_SETTINGS){
  labels=[];ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.translate(560,370);ctx.scale(15.6,15.6);ctx.imageSmoothingEnabled=false;
  drawBoard(ctx,homesteadBoardView(g,true),s.roll.elapsed,{closeup:true,settings});images[name]=canvas.toDataURL();return labels.slice();
 }
 let strings=snap('01-keyboard-lion');ok(strings.includes('HOLD Y / E TO SHOUT')&&strings.includes('“WILDBOUND!”'),'Native closeup explicit keyboard/Xbox shout label');
 const view=homesteadBoardView(g,true);ok(view.event.name==='Shout “WILDBOUND!”'&&view.event.tip.includes('Switch X')&&view.event.tip.includes('Touch Interact'),'Native footer retains other input labels');
 const a=finalePawnPose(s.finale);s.finale.age+=1;const b=finalePawnPose(s.finale);ok(Math.abs(a.x-1.4)<1.5&&Math.abs(b.x-1.4)<1.5&&a.y>2&&b.y>2&&a.hop!==b.hop,'Pawn bob is centered and bounded');snap('02-lion-bob');
 p.controllerFamily='switch';p.device='pad:0';strings=snap('03-switch');ok(strings.includes('HOLD X TO SHOUT'),'Switch uses its actual face-button label');
 p.controllerFamily='playstation';strings=snap('04-playstation');ok(strings.includes('HOLD TRIANGLE TO SHOUT'),'PlayStation face-button label');
 p.device='keyboard';delete p.controllerFamily;document.body.classList.add('touch-input-enabled');strings=snap('05-touch');ok(strings.includes('HOLD INTERACT TO SHOUT'),'Touch uses Interact');
 document.body.classList.remove('touch-input-enabled');
 const reduced={...DEFAULT_BOARD_SETTINGS,reducedMotion:true,pieces:['wolf',...DEFAULT_BOARD_SETTINGS.pieces.slice(1)]};snap('06-reduced-wolf',reduced);
 const r1=finalePawnPose(s.finale,true);s.finale.age+=2;const r2=finalePawnPose(s.finale,true);ok(JSON.stringify(r1)===JSON.stringify(r2),'Reduced motion stays still in center with actual alternate pawn');
 const calls=[];g.onSound=(name)=>calls.push(name);
 s.finale.hold=0;tickHomesteadBoard(g,.5,{[p.device]:{interact:true}});ok(!calls.includes('wildboundCall'),'Partial hold stays silent');
 tickHomesteadBoard(g,.05,{});ok(s.finale.hold===0,'Release resets charge');
 for(let i=0;i<24;i++)tickHomesteadBoard(g,.05,{[p.device]:{interact:true}});
 ok(s.finale.released&&calls.filter(n=>n==='wildboundCall').length===1,'Successful real hold invokes one existing shout');
 snap('07-released');return {checks,metrics,images};
}
