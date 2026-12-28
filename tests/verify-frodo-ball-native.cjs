const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','frodo-ball-native');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-frodo-ball-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:800,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const run=code=>w.webContents.executeJavaScript(code),snap=async name=>fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());
 try {
  await w.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});
  await run(`(async()=>{await wildboundBoot.ready;const api=wildboundPolishTest,{Game}=await import('./src/core.mjs'),{FRODO}=await import('./src/lobby-board-cat.mjs');
   const checks=[],check=(v,m)=>{if(!v)throw Error(m);checks.push(m)},g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard');
   api.profiles.assign(p,api.profiles.create('Frodo Ball Explorer'));api.game=g;api.show('lobby');const lobby=api.playableLobby;lobby.reset();lobby.keepSelectedPlayers();
   const member=lobby.state.members.get(p.id),f=lobby.state.frodo,ball=lobby.state.fireplaceBall;
   Object.assign(member,{x:590,y:390,faceX:1,faceY:0,spawned:true});Object.assign(f,{stage:'active',x:FRODO.x,y:FRODO.y,away:0,ballCooldown:0});Object.assign(ball,{x:615,y:390,vx:0,vy:0,lastKicker:null,lastTouch:null});
   const frame=()=>new Promise(requestAnimationFrame),frames=async(n=5)=>{for(let i=0;i<n;i++)await frame()},until=async(fn,label)=>{for(let i=0;i<400;i++){if(fn())return;await frame()}throw Error('timeout '+label)};
   window.frodoBallQA={api,lobby,p,member,f,ball,checks,check,frames,until};
   await frames(5);check(lobby.interactionFor(p)?.id==='fireplace-ball','actual kick interaction available near Frodo, no dialogue collision');check(ball.vx===0&&ball.lastTouch===null,'idle ball does not start autonomous chase');return true})()`);
  await snap('before-kick');
  await run(`(async()=>{const {p,member,lobby,f,ball,check,until}=frodoBallQA;window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',key:'e',bubbles:true,cancelable:true}));await until(()=>ball.lastKicker===p.id,'real player kick');window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyE',key:'e',bubbles:true,cancelable:true}));await until(()=>ball.lastTouch==='board-cat'&&Number.isFinite(f.ballPaw),'actual lobby tick bat and native swipe state');check(ball.lastKicker===p.id&&ball.vx<0,'same ball returned toward player');check(f.stage==='ball-play'&&f.ballPaw>=.4&&f.ballPaw<=1,'readable paw animation state');check(lobby.state.fireplaceBall===ball&&!ball.hits&&!ball.goalTime,'same ball without combat hit or goal');return true})()`);
  await snap('paw-return');
  const report=await run(`(async()=>{const {f,ball,lobby,frames,until,check,checks}=frodoBallQA;const x=ball.x;await frames(18);check(ball.x<x,'native ball physics rolls toward kicker after paw contact');await until(()=>f.stage==='active'&&!Number.isFinite(f.ballPaw),'Frodo returns to active stance');check(ball.lastTouch==='board-cat','no autonomous rebat');return {checks}})()`);
  await snap('recovered');
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...report,muted:w.webContents.isAudioMuted(),errors},null,2));
  console.log(JSON.stringify(report),errors);app.exit(errors.length?1:0);
 }catch(error){console.error(error,errors);fs.writeFileSync(path.join(out,'error.txt'),String(error.stack||error)+'\n'+errors.join('\n'));app.exit(1);}
});
