const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','touch-arcade');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:true,width:844,height:390,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const timer=setTimeout(()=>app.exit(1),90000);
 try{
  await win.loadURL('about:blank');const debug=win.webContents.debugger;debug.attach('1.3');
  await debug.sendCommand('Debugger.enable');
  await debug.sendCommand('Debugger.setBreakpointByUrl',{urlRegex:'src/debug-tools\\.mjs$',lineNumber:3,condition:'(window.touchQA=ctx,false)'});
  await win.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await win.webContents.executeJavaScript('wildboundBoot.ready');
  const checks=await win.webContents.executeJavaScript(`(async()=>{
   const ctx=touchQA,g=ctx.game,lobby=ctx.playableLobby,checks=[],wait=ms=>new Promise(r=>setTimeout(r,ms));
   const assert=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
   const select=document.querySelector('#touch-input-mode');select.value='on';select.dispatchEvent(new Event('change'));
   g.players=[];const p=g.addPlayer('keyboard','Explorer');g.phase='lobby';ctx.show('lobby');document.querySelector('.lobby-landing').hidden=true;
   lobby.reset();lobby.sync();const s=lobby.state.members.get(p.id);Object.assign(s,{spawned:true,panel:null,x:723,y:234});
   const actor=lobby.practice.players.find(a=>a.id===p.id);if(actor)Object.assign(actor,{x:723,y:234});
   ctx.inputFrame();await wait(400);
   const pad=document.querySelector('.touch-pad'),dpad=document.querySelector('.touch-arcade'),overlay=document.querySelector('.touch-controls');
   const base=pad.getBoundingClientRect().top;
   lobby.open(p,'television');assert(lobby.television.players.has(p.id),'Interact joins lobby TV');ctx.inputFrame();await wait(4000);
   assert(overlay.classList.contains('touch-arcade-active')&&!dpad.inert,'D-pad appears on TV interaction');
   assert(Math.abs(base-pad.getBoundingClientRect().top-146)<2,'Joystick rises 146px: '+JSON.stringify({base,top:pad.getBoundingClientRect().top,transform:getComputedStyle(pad).transform,hidden:overlay.hidden}));
   assert([...dpad.children].every(b=>b.getBoundingClientRect().width>=44),'D-pad has 44px targets');
   const box=dpad.getBoundingClientRect();assert(box.left>=0&&box.bottom<=innerHeight&&pad.getBoundingClientRect().top>=0,'Raised controls fit landscape viewport');
   const press=(el,id,x,y)=>{el.setPointerCapture=()=>{};el.onpointerdown({pointerId:id,button:0,clientX:x,clientY:y,preventDefault(){}});};
   const right=dpad.querySelector('[data-touch-action="tvright"]');press(right,2,0,0);
   let input=ctx.inputFrame().keyboard;assert(input.tvRight&&!input.walkX&&!input.walkY,'D-pad drives arcade without moving explorer');
   right.onpointercancel({pointerId:2,type:'pointercancel'});assert(!ctx.inputFrame().keyboard.tvRight,'Cancelled D-pad press clears');
   const r=pad.getBoundingClientRect();press(pad,3,r.left+r.width/2,r.bottom);
   input=ctx.inputFrame().keyboard;assert(input.walkY>.9&&!input.tvDown,'Raised joystick moves explorer without steering arcade');
   lobby.update(.016,{keyboard:input},false);assert(lobby.television.players.has(p.id),'Small walk stays connected until leaving TV range');
   for(let i=0;i<100&&lobby.television.players.has(p.id);i++)lobby.update(.016,{keyboard:ctx.inputFrame().keyboard},false);
   assert(!lobby.television.players.has(p.id),'Walking away releases TV');ctx.inputFrame();
   assert(dpad.inert,'Exiting D-pad stops accepting input immediately');
   await wait(4000);assert(Math.abs(base-pad.getBoundingClientRect().top)<2,'Joystick settles at original height');
   assert(getComputedStyle(dpad).opacity==='0','D-pad slides out and fades');
   pad.onpointerup({pointerId:3});
   return checks;
  })()`);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,muted:win.webContents.isAudioMuted()},null,2));
  console.log(JSON.stringify({checks}));clearTimeout(timer);app.exit(0);
 }catch(e){console.error(e);clearTimeout(timer);app.exit(1);}
});


