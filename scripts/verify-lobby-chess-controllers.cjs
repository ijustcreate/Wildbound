const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output','lobby-chess-controllers');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-chess-controller-')));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1150,height:800,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});const timer=setTimeout(()=>app.exit(2),150000);
 try{await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');await win.webContents.executeJavaScript('new Promise(resolve=>{const check=()=>document.querySelector("#loading.done")?resolve():setTimeout(check,100);check()})');const result=await win.webContents.executeJavaScript(`(async()=>{
  const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(raf);
  const T=window.wildboundPolishTest,g=T.game,lobby=T.playableLobby,{LOBBY_CHESS_TABLE}=await import('./src/lobby-geometry.mjs');T.show('lobby');g.players=[];lobby.reset();
  const p=g.addPlayer('pad:0','White Tester');p.name='White Tester';p.profileId='chess-fixture';p.inventory=[];p.equipment={};lobby.state.sync(g.players);const m=lobby.state.members.get(p.id);Object.assign(m,{spawned:true,panel:null,x:LOBBY_CHESS_TABLE.x,y:LOBBY_CHESS_TABLE.y-20,faceX:0,faceY:1});
  const pads=[0,1,2].map(index=>({index,id:'Xbox Wireless Controller '+index,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}));let attached=pads;Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>attached});
  const checks=[],ok=(v,m)=>{if(!v)throw Error(m+'; prior '+JSON.stringify(checks.slice(-6)));checks.push(m)};const tick=()=>T.inputFrame();const press=(i,k)=>{pads[i].buttons[k]={pressed:true,value:1};tick();pads[i].buttons[k]={pressed:false,value:0};tick()};
  const wait=()=>new Promise(r=>setTimeout(r,340));const open=()=>{lobby.open(p,'chess-table');const dialog=document.querySelector('#wildbound-chess[open]');ok(dialog,'Actual lobby chess-table interaction opens board');return dialog};const button=(d,s,where=d)=>[...where.querySelectorAll('button')].find(b=>b.textContent===s&&!b.closest('[hidden],[inert]'));const choose=(d,b,i=0)=>{ok(b,'Visible choice exists');b.focus();press(i,0)};const focus=d=>d.querySelector('.wb-chess-focus').textContent;const status=d=>d.querySelector('.wb-chess-status')?.textContent||d.textContent;const owner=(d,id)=>d.dataset.ownerDevice==='pad:'+id;const close=async d=>{d.close();await new Promise(r=>setTimeout(r,50));tick()};
  let d=open();tick();choose(d,button(d,'New game'));ok(button(d,'2P · One controller')&&button(d,'2P · Separate controllers'),'Picker exposes both control modes');choose(d,button(d,'2P · Separate controllers'));ok(d.querySelector('#wb-chess-invite-text').textContent.includes('controller 2'),'Explicit waiting for second controller');press(0,0);ok(d.querySelector('.wb-chess-invite').hidden,'Host can cancel waiting');choose(d,button(d,'New game'));choose(d,button(d,'2P · Separate controllers'));press(1,0);ok(owner(d,0)&&d.querySelector('.wb-chess-invite').hidden&&document.activeElement.tagName==='CANVAS','Second controller joins as Black; White owns first turn with board focused');ok(g.players.length===1,'Unassigned chess pad does not add an adventure character');
  const angle=()=>Number(d.querySelector('.wb-chess-angle').textContent.split('/')[0])-1;
  const angleCount=()=>Number(d.querySelector('.wb-chess-angle').textContent.split('/')[1]);
  const turnBy=(pad,button,step,label)=>{const old=angle(),count=angleCount();press(pad,button);ok(angle()===(old+step+count)%count,label)};
  const cycleRotation=async(pad,label)=>{
    const origin=angle(),count=angleCount();
    for(let j=0;j<count;j++)turnBy(pad,7,1,label+' rapid clockwise '+(j+1));
    ok(angle()===origin,label+' complete 360-degree cycle');
    for(let j=0;j<3;j++)turnBy(pad,6,-1,label+' rapid counterclockwise '+(j+1));
    for(let j=0;j<3;j++)turnBy(pad,7,1,label+' reverse rotation '+(j+1));
    ok(angle()===origin,label+' returns to original perspective');
    await wait();tick();
  };
  const originalAngle=angle();press(1,7);press(2,6);ok(angle()===originalAngle,'Only current seat rotates board');
  await cycleRotation(0,'White');
  const before=focus(d);press(1,12);press(2,12);ok(focus(d)===before,'Black and unrelated third controller cannot move White cursor');press(0,0);press(0,12);press(0,0);ok(owner(d,1),'White pawn move passes ownership to Black');turnBy(1,7,1,'Black rotation accepted during automatic handoff');turnBy(1,6,-1,'Black reverse accepted during automatic handoff');await wait();tick();await cycleRotation(1,'Black');const blackBefore=focus(d);press(0,12);ok(focus(d)===blackBefore,'White controller cannot move the Black cursor');press(1,0);press(1,12);press(1,0);ok(owner(d,0),'Black pawn move returns ownership to White');await wait();await close(d);
  d=open();choose(d,button(d,'New game'));choose(d,button(d,'2P · One controller'));ok(owner(d,0),'Pass and play stays on opening controller');await cycleRotation(0,'Shared controller White');const passBefore=focus(d);press(1,0);press(1,12);ok(focus(d)===passBefore&&d.querySelector('.wb-chess-invite').hidden,'Other controller cannot join or move shared-controller mode');press(0,0);press(0,12);press(0,0);ok(owner(d,0),'Shared controller also owns Black after White move');await wait();tick();await cycleRotation(0,'Shared controller Black');press(0,0);press(0,12);press(0,0);ok(owner(d,0),'Shared controller can play both sides');await close(d);
  d=open();choose(d,button(d,'New game'));choose(d,d.querySelector('[data-level="0"]'));press(1,0);ok(!d.querySelector('.wb-chess-invite').hidden&&owner(d,1),'Direct second pad press offers separate controller game');press(1,0);ok(owner(d,0)&&d.querySelector('.wb-chess-invite').hidden,'Second controller confirms direct invitation');attached=[pads[0],null,pads[2]];await wait();tick();ok(owner(d,0)&&!d.textContent.includes('Local match'),'Disconnected opponent restores solo board and controller');await close(d);ok(g.players.length===1,'Practice did not mutate lobby party');attached=pads;tick();const p2=g.addPlayer('pad:1','Ember Tester');p2.name='Ember Tester';p2.profileId='existing-profile';lobby.state.sync(g.players);Object.assign(lobby.state.members.get(p2.id),{spawned:true,panel:null,x:LOBBY_CHESS_TABLE.x+20,y:LOBBY_CHESS_TABLE.y});d=open();choose(d,button(d,'New game'));choose(d,button(d,'2P · Separate controllers'));press(1,0);ok(d.textContent.includes('Ember Tester')&&d.textContent.includes('Black')&&g.players.length===2&&p2.profileId==='existing-profile','Joined lobby explorer takes named Black seat without another character');await close(d);
  // Real players, including a sparse native Switch controller index, must get
  // their character back when either participant leaves, regardless of turn.
  const m2=lobby.state.members.get(p2.id);
  p2.device='pad:16';pads[1].index=16;pads[1].id='Nintendo Switch Pro Controller (057e/2009)';
  attached=[pads[0],null,pads[2]];attached[16]=pads[1];
  const moveBoth=(label)=>{const input=tick();ok(input['pad:0']?.x===.8&&input['pad:16']?.x===-.8,label+' both original characters receive immediate movement');const before=[m.x,m2.x];for(let i=0;i<5;i++)lobby.update(.05,input,false);ok(m.x>before[0]&&m2.x<before[1],'Both characters actually walk after chess');};
  const neutral=()=>{pads[0].axes[0]=pads[1].axes[0]=0;pads[0].buttons[1]=pads[1].buttons[1]={pressed:false,value:0};tick()};
  const leaveSetup=()=>{Object.assign(m,{x:LOBBY_CHESS_TABLE.x,y:LOBBY_CHESS_TABLE.y-35});Object.assign(m2,{x:LOBBY_CHESS_TABLE.x+40,y:LOBBY_CHESS_TABLE.y-35});d=open();choose(d,button(d,'New game'));choose(d,button(d,'2P · Separate controllers'));press(1,0);ok(owner(d,0),'Sparse native controller joins match');};
  leaveSetup();press(2,1);ok(d.open,'Unrelated third controller cannot exit match');
  pads[0].axes[0]=.8;pads[1].axes[0]=-.8;
  pads[1].buttons[1]={pressed:true,value:1};tick();ok(!d.open,'Black can leave while White owns the turn');await new Promise(r=>setTimeout(r,50));
  ok(!document.querySelector('dialog[open]'),'Chess releases modal ownership');
  moveBoth('Black exit');ok(tick()['pad:16'].close===false,'Held exit button does not bleed into gameplay');
  neutral();ok(g.players.length===2&&p.device==='pad:0'&&p2.device==='pad:16','Both original device assignments remain intact');
  leaveSetup();press(0,0);press(0,12);press(0,0);ok(owner(d,16),'Black owns the turn');await wait();
  pads[0].axes[0]=.8;pads[1].axes[0]=-.8;pads[0].buttons[1]={pressed:true,value:1};tick();ok(!d.open,'White can leave while Black owns the turn');
  await new Promise(r=>setTimeout(r,50));moveBoth('White exit');neutral();
  leaveSetup();pads[0].axes[0]=.8;pads[1].axes[0]=-.8;d.querySelector('.wb-chess-close').click();ok(!d.open,'Mouse Close actually closes board');await new Promise(r=>setTimeout(r,50));moveBoth('Mouse exit');neutral();
  leaveSetup();pads[0].axes[0]=.8;pads[1].axes[0]=-.8;d.dispatchEvent(new Event('cancel',{cancelable:true}));ok(!d.open,'Escape can close controller-owned board');await new Promise(r=>setTimeout(r,50));moveBoth('Escape exit');neutral();
  leaveSetup();pads[0].axes[0]=.8;pads[1].axes[0]=-.8;pads[0].buttons[1]={pressed:true,value:1};tick();ok(!d.open,'Active controller can leave');await new Promise(r=>setTimeout(r,50));moveBoth('Active player exit');neutral();
  // Keyboard-owned local pass-and-play must use the same responsive turn path.
  window.requestAnimationFrame=raf; // Allow the real chess animation to render while the world loop remains stopped.
  p.device='keyboard';Object.assign(m,{x:LOBBY_CHESS_TABLE.x,y:LOBBY_CHESS_TABLE.y-35});
  d=open();button(d,'New game').click();button(d,'2P · One controller').click();
  ok(d.dataset.ownerDevice==='keyboard','Keyboard owns pass-and-play');
  const keyboardOrigin=angle(),count=angleCount(),canvas=d.querySelector('.wb-chess-canvas');
  canvas.focus();const priorPixels=canvas.toDataURL();
  for(let j=1;j<=3;j++){d.querySelector('[aria-label="Rotate board right"]').click();ok(angle()===(keyboardOrigin+j)%count,'Rapid mouse rotation '+j)}
  await wait();canvas.blur();canvas.focus();await new Promise(raf);ok(canvas.toDataURL()!==priorPixels,'Canvas visibly renders the changed board perspective');
  for(let j=1;j<=3;j++){canvas.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyQ',key:'q',bubbles:true,cancelable:true}));ok(angle()===(keyboardOrigin+3-j)%count,'Rapid keyboard rotation '+j)}
  await close(d);ok(g.players.length===2,'Party remains intact after rotation and exit tests');
  return {checks,party:g.players.length,physicalHardware:false};
 })()`);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({result,errors},null,2));console.log(JSON.stringify({result,errors}));app.exit(errors.length?1:0);}catch(e){console.error(e.stack,errors);try{fs.writeFileSync(path.join(out,'failure.png'),(await win.webContents.capturePage()).toPNG())}catch{};app.exit(1)}finally{clearTimeout(timer)}
});