const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output','board-invitation-ui',base===root?'source':'packaged');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-board-ui-')));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1440,height:900,webPreferences:{backgroundThrottling:false,offscreen:true}});win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 try{
  await win.loadURL('about:blank');win.webContents.debugger.attach('1.3');await win.webContents.debugger.sendCommand('Debugger.enable');await win.webContents.debugger.sendCommand('Debugger.setBreakpointByUrl',{urlRegex:'src/debug-tools\\.mjs$',lineNumber:3,condition:'(window.boardQaContext=ctx,false)'});await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');
  const {checks,images,...rest}=await win.webContents.executeJavaScript(`(async()=>{
   const raf=requestAnimationFrame;window.requestAnimationFrame=()=>0;await new Promise(raf);window.Worker=undefined;
   const t=wildboundPolishTest,ctx=window.boardQaContext,{Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{wildHomesteadBoardTable}=await import('./src/wild-homestead-layout.mjs'),{drawBoardInvitation,boardInvitationLayout,boardInvitationLabels}=await import('./src/board-invitation.mjs'),{onCourt}=await import('./src/maple-court.mjs');
   const canvas=document.getElementById('game-canvas'),checks=[],images={};let pads=[],g,r,p;
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>pads});
   const check=(v,m)=>{if(!v)throw Error(m+' after '+checks.join(', '));checks.push(m)};
   const setup=(family,duo=false)=>{
    ctx.keys.clear();ctx.previousPads.clear();pads=family?[{id:family,index:0,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}]:[];
    if(duo)pads.push({id:'Nintendo Switch Pro Controller',index:1,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
    g=new Game(()=>.1,{deferWorld:true});p=g.addPlayer(family?'pad:0':'keyboard','ASTRAL');if(duo)g.addPlayer('pad:1','EMBER');r=new Renderer(canvas,t.assets);
    g.persist=g.onSound=()=>{};g.spriteLibrary=t.assets.library;t.game=g;t.renderer=r;t.show('play');if(t.paused)t.resume();
    check(enterWildLands(g,{persistent:true,homeStart:true,finalGame:true}).ok,'Actual Wildbound starter '+(family||'keyboard'));
    g.trainTest.preparing=false;const b=wildHomesteadBoardTable(g.trainTest.design);Object.assign(p,{x:b.x+32,y:b.y+56});if(duo)Object.assign(g.players[1],{x:b.x+106,y:b.y+56});
   };
   const step=()=>{const input=t.inputFrame();g.update(.05,input);return input;};
   const press=(idx,button,hold=true)=>{pads[idx].buttons[button]={pressed:hold,value:+hold};return step();};
   const release=(idx,button)=>press(idx,button,false);
   const frame=(name)=>{r.draw(g,.02,{sealCapture:true});drawBoardInvitation(r,g);images[name]=canvas.toDataURL();return boardInvitationLayout(r.viewport,g.trainTest.boardInvitation.players.length);};
   for(const [id,accept,cancel] of [['Xbox Wireless Controller','A','B'],['Nintendo Switch Pro Controller','B','A'],['Sony DualSense Wireless Controller','Cross','Circle']]){
    setup(id);step();press(0,3);check(!!g.trainTest.boardInvitation,id+' opens real table with gameplay interaction');press(0,0);
    check(g.trainTest.boardInvitation.ready.size===0,id+' racing confirm not accepted while opening');release(0,3);release(0,0);
    const labels=boardInvitationLabels(p);check(labels.accept===accept&&labels.cancel===cancel,id+' actual controller labels');
    const l=frame(id.split(' ')[0]+'-before-cancel');check(l.width*l.scale<=r.viewport.w*.72+1,id+' compact desktop modal');
    const input=press(0,1);check(input['pad:0'].close&&!g.trainTest.boardInvitation&&onCourt(g.trainTest),id+' right face cancels actual modal');
    step();release(0,1);press(0,3);check(!!g.trainTest.boardInvitation,id+' opens again');release(0,3);
    const accepted=press(0,0);check(accepted['pad:0'].use&&!g.trainTest.boardInvitation&&!onCourt(g.trainTest),id+' bottom face accepts actual modal');
    step();check((p.jumpHeight||0)===0,id+' held accept does not jump after dismissing');release(0,0);
   }
   setup('Xbox Wireless Controller',true);step();press(0,3);release(0,3);press(0,0);release(0,0);
   check(g.trainTest.boardInvitation.ready.size===1,'First ready does not accept for partner');frame('split-party');
   press(1,0);check(!g.trainTest.boardInvitation&&!onCourt(g.trainTest),'Second controller independently accepts');
   setup(null);step();ctx.keys.add('KeyE');step();ctx.keys.delete('KeyE');step();check(!!g.trainTest.boardInvitation,'Keyboard opens actual table');
   let l=frame('keyboard-desktop'),rect=canvas.getBoundingClientRect(),v=r.viewport;
   const click=(x,y,pointerType='mouse')=>canvas.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerType,clientX:rect.left+(l.left+x*l.scale)*rect.width/v.w,clientY:rect.top+(l.top+y*l.scale)*rect.height/v.h}));
   click(l.width-60,250);step();check(!g.trainTest.boardInvitation&&onCourt(g.trainTest),'Actual canvas cancel pointer click');
   step();ctx.keys.add('KeyE');step();ctx.keys.delete('KeyE');step();check(!!g.trainTest.boardInvitation,'Keyboard reopens after click cancel');
   l=frame('keyboard-reopen');rect=canvas.getBoundingClientRect();v=r.viewport;click(l.width-148,250,'touch');step();
   check(!g.trainTest.boardInvitation&&!onCourt(g.trainTest),'Actual touch pointer accept');
   // Draw the same real modal on a phone-sized logical viewport without
   // stretching the picture. The actual hit layout remains shared.
   setup(null);step();ctx.keys.add('KeyE');step();ctx.keys.delete('KeyE');step();
   const phone=document.createElement('canvas');phone.width=430;phone.height=800;const c=phone.getContext('2d');c.scale(2,2);c.fillStyle='#275047';c.fillRect(0,0,215,400);
   drawBoardInvitation({ctx:c,viewport:{w:215,h:400}},g);images['portrait-modal']=phone.toDataURL();const compact=boardInvitationLayout({w:215,h:400},1);check(compact.compact&&compact.width*compact.scale<=215*.90+1,'Phone compact invitation has real margins and readable footer');
   // Actual keyboard Escape event is intercepted instead of pausing gameplay.
   window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true,cancelable:true}));step();window.dispatchEvent(new KeyboardEvent('keyup',{key:'Escape',code:'Escape',bubbles:true}));check(!g.trainTest.boardInvitation&&onCourt(g.trainTest)&&!t.paused,'Escape cancels without pausing');
   window.boardInvitationQA={reopen:()=>{setup(null);step();ctx.keys.add('KeyE');step();ctx.keys.delete('KeyE');step();},render:()=>{const l=frame('portrait-native');return {png:images['portrait-native'],viewport:r.viewport,layout:l};}};return {checks,images};
  })()`);
  win.setContentSize(430,800);await new Promise(r=>setTimeout(r,200));await win.webContents.executeJavaScript('boardInvitationQA.reopen()');const phone=await win.webContents.executeJavaScript('boardInvitationQA.render()');if(!phone.layout.compact||phone.layout.width*phone.layout.scale>phone.viewport.w*.90+1)throw Error('Actual portrait canvas fit '+JSON.stringify(phone.viewport));checks.push('Actual resized native portrait renderer fits entire modal');images['portrait-native']=phone.png;
  for(const [name,image] of Object.entries(images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(image.split(',')[1],'base64'));
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors,...rest,base},null,2));console.log(JSON.stringify({checks,errors,base}));app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);app.exit(1);}
}).catch(e=>{console.error(e);app.exit(1);});
