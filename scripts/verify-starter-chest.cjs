const {app,BrowserWindow}=require('electron');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const base=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const version=base===root?'source':JSON.parse(fs.readFileSync(path.join(base,'package.json'),'utf8')).version;
const output=path.join(root,'test-output','starter-chest-layout',version);
fs.mkdirSync(output,{recursive:true});
app.disableHardwareAcceleration();
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-starter-chest-')));

app.whenReady().then(async()=>{
 const window=new BrowserWindow({show:false,width:1280,height:850,useContentSize:true,
  webPreferences:{offscreen:true,backgroundThrottling:false}});
 window.webContents.setAudioMuted(true);
 const errors=[];
 window.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 const run=source=>window.webContents.executeJavaScript(source);
 const settle=()=>new Promise(resolve=>setTimeout(resolve,200));
 const capture=async name=>fs.writeFileSync(path.join(output,`${name}.png`),(await window.webContents.capturePage()).toPNG());
 const timer=setTimeout(()=>app.exit(2),110000);
 try{
  await window.loadURL('about:blank');
  window.webContents.debugger.attach('1.3');
  await window.webContents.debugger.sendCommand('Debugger.enable');
  await window.webContents.debugger.sendCommand('Debugger.setBreakpointByUrl',{
   urlRegex:'src/debug-tools\\.mjs$',lineNumber:3,condition:'(window.starterTestContext=ctx,false)'});
  await window.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  await run('window.wildboundBoot.ready');
  const controlChecks=await run(`(${verifyControls})()`);
  await capture('01-stocked-chest');
  await run(`(async()=>{
   const {g,p}=window.starterVerification;
   const {ITEMS}=await import('./src/items.mjs');
   p.inventory=Object.entries(ITEMS).filter(([,item])=>item.slot).slice(0,32).map(([type])=>({type,qty:1}));
   g.inventoryAction(p,'select:23');
  })()`);
  await settle();
  await capture('02-full-32-slot-inventory');
  await run(`(()=>{const {g,p}=window.starterVerification;g.inventoryAction(p,'panel:pack');g.inventoryAction(p,'select:31');})()`);
  await settle();
  await capture('02b-item-tooltip');
  const layouts=[];
  for(const [width,height] of [[1280,850],[780,600],[600,430]]){
   window.setContentSize(width,height);
   await settle();
   layouts.push(await run(`(()=>{
    const {g,p:hero}=window.starterVerification;
    const panel=[...document.querySelectorAll('.hero-panel.starter-chest-session')].find(p=>p.hero===hero);
    const pack=panel.querySelector('.storage-slots[data-container=pack]');
    const chest=panel.querySelector('.storage-slots[data-container=chest]');
    const title=[...panel.querySelectorAll('.storage-container-heading')].map(heading=>heading.firstChild.textContent);
    if(title.join()!=='Starter chest,Your inventory'||panel.querySelector('.storage-switch-hint,.starter-stock-help,.chest-menu-title'))throw Error('Unexpected starter headings or help');
    if(pack.children.length!==32||chest.children.length!==24||!pack.querySelector('[data-index="31"]'))throw Error('Lost active inventory or chest slots');
    const rect=panel.getBoundingClientRect();
    for(const cell of panel.querySelectorAll('.storage-slots button')){
     const box=cell.getBoundingClientRect();
     if(Math.abs(box.width-box.height)>1||box.width<20||box.left<rect.left||box.right>rect.right)throw Error('Clipped or stretched starter slot '+cell.dataset.action+' '+JSON.stringify(box.toJSON()));
    }
    const surface=panel.querySelector('.storage-containers');
    if(surface.scrollHeight>surface.clientHeight+1||surface.scrollTop>0)throw Error('Starter scroll '+JSON.stringify([surface.scrollHeight,surface.clientHeight,pack.offsetHeight,rect.height]));
    if(chest.getBoundingClientRect().bottom>=pack.getBoundingClientRect().top)throw Error('Inventory and chest are out of order');
    for(const button of panel.querySelectorAll('.storage-popup-actions button,[data-action=close]')){
     const b=button.getBoundingClientRect();if(b.top<rect.top||b.bottom>rect.bottom)throw Error('Clipped starter action '+button.dataset.action);
    }
    g.inventoryAction(hero,'panel:pack');g.inventoryAction(hero,'select:23');g.inventoryAction(hero,'down');
    if(hero.ui.index!==31||hero.ui.panel!=='pack')throw Error('Last inventory row is unreachable');
    g.inventoryAction(hero,'panel:chest');g.inventoryAction(hero,'select:23');g.inventoryAction(hero,'down');
    if(hero.ui.index!==7||hero.ui.panel!=='pack')throw Error('Down does not enter the matching inventory column');
    g.inventoryAction(hero,'up');
    if(hero.ui.index!==23||hero.ui.panel!=='chest')throw Error('Up does not return to the matching chest column');
    return {viewport:[innerWidth,innerHeight],panel:[rect.width,rect.height],slots:[pack.children.length,chest.children.length],cell:pack.firstElementChild.clientWidth};
   })()`));
  }
  await capture('03-compact');
  await run(`window.starterVerification.p.ui.notice='Your inventory is full.'`);
  await settle();
  await run(`(()=>{
   const surface=document.querySelector('.starter-chest-session .storage-containers');
   if(surface.scrollHeight>surface.clientHeight+1)throw Error('Notice clipped the inventory');
   window.starterVerification.p.ui.notice='';
  })()`);
  const overflow=await run(`(()=>{
   const {p}=window.starterVerification;
   p.starterChest.push(...Array.from({length:28},()=>({type:'moon_blade',qty:1})));return p.starterChest.length;
  })()`);
  await settle();
  await run(`(()=>{
   const panel=document.querySelector('.hero-panel.starter-chest-session');
   panel.querySelector('[data-action=storage-page-chest-next]').click();
  })()`);
  await settle();
  const receipts=await run(`(()=>{
   const panel=document.querySelector('.hero-panel.starter-chest-session');
   const {p,q}=window.starterVerification;
   const [first]=panel.querySelector('.storage-slots[data-container=chest]').children;
   const surface=panel.querySelector('.storage-containers');
   if(surface.scrollHeight>surface.clientHeight+1)throw Error('Chest pagination clipped the inventory');
   if(first.dataset.index!=='24'||p.ui.panel!=='chest'||q.ui)throw Error('Overflow page or ownership failed');
   if(panel.querySelector('.storage-slots[data-container=pack]').children.length!==32)throw Error('Chest pages moved the inventory grid');
   return {overflowPageStartsAt:Number(first.dataset.index),owner:p.id,other:q.id};
  })()`);
  const report={version,base,muted:window.webContents.isAudioMuted(),controlChecks,layouts,overflow,receipts,errors};
  fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
  app.exit(errors.length?1:0);
 }catch(error){console.error(error.stack,errors);app.exit(1);}
 finally{clearTimeout(timer);}
});

async function verifyControls(){
 const ctx=window.starterTestContext;
 const {LOBBY_OBJECTS}=await import('./src/playable-lobby.mjs');
 const starter=LOBBY_OBJECTS.find(object=>object.id==='starter-chest');
 ctx.newLobby();
 const g=ctx.game,lobby=ctx.playableLobby;
 const pads=['Xbox Wireless Controller','Nintendo Switch Pro Controller'].map((id,index)=>({
  index,id,mapping:'standard',connected:true,axes:[0,0,0,0],
  buttons:Array.from({length:17},()=>({pressed:false,value:0})),
 }));
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>pads});
 ctx.previousPads.clear();ctx.keys.clear();
 const [keyboard,p,q]=['keyboard','pad:0','pad:1'].map(device=>g.addPlayer(device));
 lobby.sync();
 for(const [i,hero] of [keyboard,p,q].entries()){
  hero.profileId='starter-controls-'+i;hero.inventory=[];
  Object.assign(lobby.state.members.get(hero.id),{spawned:true,panel:null,x:i?starter.x+20*i-30:300,y:i?starter.y+24:440});
  lobby.close(hero);
 }
 const step=()=>{lobby.update(.05,ctx.inputFrame());ctx.heroUI.draw(g,ctx.renderer);};
 const press=(pad,button)=>{
  pads[pad].buttons[button]={pressed:true,value:1};step();
  pads[pad].buttons[button]={pressed:false,value:0};step();
 };
 const check=(valid,message)=>{if(!valid)throw Error(message);};
 step();
 press(0,g.mapping.interact);
 check(p.ui?.storage==='starter'&&!p.inventory.length&&p.starterChest.filter(Boolean).length===9,'Mapped Interact did not open the stock chest without looting.');
 press(1,g.mapping.interact);
 check(q.ui?.storage==='starter'&&q.starterChest!==p.starterChest,'Controller two did not open a separately owned chest.');
 check(ctx.heroUI.panels.get(p.id).querySelectorAll('.storage-slots button').length===56,'Missing inventory or starter slots.');
 g.openInventory(keyboard);step();ctx.heroUI.panels.get(keyboard.id).querySelector('button').focus();
 press(0,15);
 check(p.ui.index===1&&q.ui.index===0&&keyboard.ui.index===0,'Controller focus leaked to another owner.');
 press(0,0);
 check(p.inventory.some(item=>item?.type==='starter_sword')&&!q.inventory.length&&q.starterChest.filter(Boolean).length===9,'Withdrawal affected the wrong explorer.');
 press(0,1);press(0,g.mapping.interact);
 check(p.starterChest.filter(Boolean).length===8,'Closing and reopening restocked supplies.');
 keyboard.ui=null;q.ui=null;step();
 const panel=ctx.heroUI.panels.get(p.id);
 p.inventory=[{type:'moon_blade',qty:1,sockets:['azure_bead']}];step();
 panel.querySelector('[data-action=pack-slot-0]').click();step();
 panel.querySelector('[data-action=storage-transfer]').click();step();
 const deposit=p.starterChest.findIndex(item=>item?.type==='moon_blade');
 check(deposit>=0,'Selected deposit failed.');
 panel.querySelector(`[data-action=chest-slot-${deposit}]`).click();step();
 panel.querySelector('[data-action=storage-transfer]').click();step();
 check(p.inventory.some(item=>item?.sockets?.[0]==='azure_bead'),'The deposit round-trip lost item metadata.');
 p.inventory=Array.from({length:32},()=>({type:'hat',qty:1}));
 g.inventoryAction(p,'panel:chest');g.inventoryAction(p,'select:0');step();
 const stock=JSON.stringify(p.starterChest);
 panel.querySelector('[data-action=storage-transfer]').click();step();
 check(JSON.stringify(p.starterChest)===stock&&p.ui.notice.includes('full'),'A full pack lost chest supply.');
 p.inventory=[];g.inventoryAction(p,'lootAll');step();
 check(!p.starterChest.some(Boolean),'Withdraw all left items.');
 g.start();check(p.starterChest.filter(Boolean).length===9,'The next level did not restock.');
 g.phase='lobby';g.openInventory(p,'starter');step();lobby.draw();
 window.starterVerification={g,lobby,p,q};
 return {playerId:p.id,checks:'Mapped Xbox/Switch Interact, independent focus and withdrawals, reopen, socket-preserving deposit, full pack refusal, withdraw all and next-level restock'};
}
