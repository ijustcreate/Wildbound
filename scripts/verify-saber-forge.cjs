const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{cwd:root,env,stdio:'inherit',windowsHide:true,timeout:180000});
 if(child.error)console.error(child.error);process.exit(child.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-saber-forge-')));
app.commandLine.appendSwitch('mute-audio');
const output=path.join(root,'test-output/saber-forge');fs.mkdirSync(output,{recursive:true});
const timeout=setTimeout(()=>app.exit(1),170000);
app.whenReady().then(async()=>{
 const win=new BrowserWindow({width:1200,height:820,show:false,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];
 win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 try{
  await win.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  const initial=await win.webContents.executeJavaScript(`(${setup})()`);
  const checks=[...initial];
  for(const [name,width,height,mode] of [['advice',1200,820,'advice'],['advice-small',640,480,'advice'],['advice-phone',390,740,'advice'],['missing',1200,820,'missing'],['ready',1200,820,'ready'],['small',640,480,'ready'],['phone',390,740,'ready'],['controller',1000,740,'controller'],['co-op',1200,820,'co-op'],['four-player',1200,820,'four-player']]){
   win.setContentSize(width,height);
   checks.push(...await win.webContents.executeJavaScript(`forgeVerification(${JSON.stringify(mode)})`));
   await win.webContents.executeJavaScript('forgePresented()');
   // Let the compositor present the final resized layout before capturePage.
   await new Promise(resolve=>setTimeout(resolve,150));
   fs.writeFileSync(path.join(output,name+'.png'),(await win.webContents.capturePage()).toPNG());
  }
  checks.push(...await win.webContents.executeJavaScript(`forgeVerification('create')`));
  fs.writeFileSync(path.join(output,'created.png'),(await win.webContents.capturePage()).toPNG());
  const report={checks,errors,muted:win.webContents.isAudioMuted(),source:true};
  fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
  app.exit(errors.length?1:0);
 }catch(error){console.error(error.stack);fs.writeFileSync(path.join(output,'failure.png'),(await win.webContents.capturePage()).toPNG());app.exit(1);}
 finally{clearTimeout(timeout);}
});

async function setup(){
 await wildboundBoot.ready;
 const load=name=>import('./src/'+name+'.mjs');
 const [{Game},{HeroUI},{Renderer},lands,trial,layout,items,npc,art]=await Promise.all(['core','hero-ui','render','wild-lands','sister-trial','reedwatch-layout','items','npc-quests','reedwatch-art'].map(load));
 const tools=wildboundPolishTest,frame=requestAnimationFrame;window.requestAnimationFrame=()=>0;await new Promise(resolve=>frame(resolve));window.Worker=undefined;
 window.forgePresented=()=>new Promise(resolve=>frame(()=>frame(resolve)));
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Saber keeper');g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;
 tools.game=g;tools.show('play');lands.enterWildLands(g,{persistent:true});g.trainTest.preparing=false;
 p.inventory=[];p.equipment={hand1:'old_acolyte_saber'};p.x=13646;p.y=2349;trial.travelTrial(g,p,true);
 const q=g.trainTest.reedwatch.trials[g.trainTest.design.activeRoom];
 Object.assign(q,{stage:3,coreAwarded:true,daka:{...layout.REEDWATCH_CAST.find(a=>a.id==='daka'),x:800,y:223}});
 p.x=800;p.y=270;g.trainTest.noticeUntil=0;
 await art.readyReedwatchCast();
 const renderer=new Renderer(document.querySelector('#game-canvas'),tools.assets);tools.renderer=renderer;renderer.cameraOverride={x:800,y:300,zoom:1.5};renderer.draw(g,.05);
 const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;z-index:9999;pointer-events:none';document.body.append(host);
 const ui=new HeroUI(host);let currentPanel,partner;
 const open=()=>{p.ui={shop:'npc-dialogue',reedwatch:'daka',npcId:'reedwatch:daka',ownerDevice:p.device,index:0,color:0};npc.npcDialogueAction(g,p,'forge');};open();
 const render=()=>{ui.draw(g,renderer);currentPanel=ui.panels.get(p.id);currentPanel.style.pointerEvents='auto';};
 render();
 window.forgeVerification=async mode=>{
  const checks=[],expect=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  const click=action=>{const index=npc.npcDialogueView(g,p).choices.findIndex(c=>c.action===action);currentPanel.querySelector(`[data-action="npc-choice-${index}"]`).click();render();};
  if(!p.ui.forge){g.inventoryAction(p,'use');render();}
  if(mode==='advice'){
   click('material:legendary_essence');
   // Wait for the player's brief reply to finish so the capture shows Daka.
   await new Promise(resolve=>setTimeout(resolve,1350));render();
   expect(!currentPanel.querySelector('.saber-forge')&&!!currentPanel.querySelector('.npc-dialogue'),'Missing essence returns to normal Daka conversation');
   expect(currentPanel.querySelector('.npc-dialogue-text').textContent.includes('little spark'),'Daka explains essence in character');
   expect(currentPanel.querySelector('.npc-dialogue-choice.selected').textContent.includes('Return to my blade'),'Controller can return directly to the forge');
   const body=currentPanel.querySelector('.npc-dialogue-body');
   expect(body.scrollHeight<=body.clientHeight+2,'Daka advice and replies fit without scrolling');
   return checks;
  }
  if(mode==='ready'&&items.count(p,'legendary_essence')===0){
   items.give(p.inventory,'legendary_essence');items.give(p.inventory,'shadow_kyber_core');render();
   click('material:legendary_essence');click('material:shadow_kyber_core');
   for(const color of Object.keys((await load('reedwatch-gear')).saberColors)){
    click('crystal:'+color);expect(currentPanel.querySelector(`[aria-label="${color}"]`).getAttribute('aria-pressed')==='true',color+' selects preview');
   }
   click('crystal:Purple');const input=currentPanel.querySelector('input');input.value='Night Promise';input.dispatchEvent(new Event('input',{bubbles:true}));
   expect(currentPanel.querySelector('.saber-preview-name').textContent==='Night Promise','Name previews live');
  }
  if(mode==='controller'){
   p.device='pad:0';p.controllerFamily='xbox';p.ui.ownerDevice=p.device;p.ui.revision++;render();
   const before=p.ui.index;g.inventoryAction(p,'right');render();expect(p.ui.index!==before,'Controller direction advances forge focus');
   click('name');await Promise.resolve();expect(!!document.querySelector('#controller-keyboard'),'Controller name keyboard opens');
   const {navigateControllerKeyboard}=await load('controller-keyboard');
   const pad={index:0,id:'Xbox',buttons:Array.from({length:16},()=>({pressed:false}))};
   const dialog=document.querySelector('#controller-keyboard');
   navigateControllerKeyboard(dialog,{right:true},{...pad,index:1},[]);
   expect(document.activeElement===dialog.querySelector('button'),'Other controller cannot navigate naming keyboard');
   navigateControllerKeyboard(dialog,{accept:true},pad,[]);
   pad.buttons[9].pressed=true;navigateControllerKeyboard(dialog,{},pad,[]);render();
   expect(!document.querySelector('#controller-keyboard')&&p.ui.saberName==='Night Promise1','Controller types and accepts a blade name');
   expect(npc.npcDialogueView(g,p).choices[p.ui.index].action==='name','Naming keeps forge focus on Rename');
   click('name');await Promise.resolve();
   navigateControllerKeyboard(document.querySelector('#controller-keyboard'),{back:true},pad,[]);render();
   expect(!document.querySelector('#controller-keyboard')&&p.ui.saberName==='Night Promise1','Controller cancels naming without changes');
   const input=currentPanel.querySelector('input');input.value='Night Promise';input.dispatchEvent(new Event('input',{bubbles:true}));
   for(const [family,accept,back] of [['xbox','A','B'],['playstation','Cross','Circle'],['switch','B','A']]){
    p.controllerFamily=family;p.ui.revision++;render();
    expect(currentPanel.querySelector('.saber-controls').textContent.includes(accept+' · Select')&&currentPanel.querySelector('.saber-controls').textContent.includes(back+' · Close'),family+' controller hints match physical menu buttons');
   }
  }
  if(mode==='co-op'){
   partner=g.addPlayer('pad:1','Second acolyte');partner.equipment={hand1:'old_acolyte_saber'};partner.inventory=[];partner.x=13646;partner.y=2349;
   trial.travelTrial(g,partner,true);
   Object.assign(g.trainTest.reedwatch.trials[g.trainTest.design.activeRoom],{stage:3,coreAwarded:true,daka:{...q.daka}});
   partner.x=800;partner.y=270;partner.ui={shop:'npc-dialogue',reedwatch:'daka',npcId:'reedwatch:daka',ownerDevice:partner.device,index:0,color:0};
   npc.npcDialogueAction(g,partner,'forge');render();
   const index=p.ui.index;g.inventoryAction(partner,'right');render();expect(p.ui.index===index,'Partner navigation leaves first forge unchanged');
   const second=ui.panels.get(partner.id),a=currentPanel.getBoundingClientRect(),b=second.getBoundingClientRect();
   expect(a.right<=b.left||b.right<=a.left,'Two forge panels do not overlap');
   expect(second.querySelector('.saber-create').disabled&&!currentPanel.querySelector('.saber-create').disabled,'Partners have independent material requirements');
  }
  if(mode==='create'){
   if(partner){for(const other of g.players.filter(a=>a!==p))npc.npcDialogueAction(g,other,'close');g.players=[p];render();}
   const index=npc.npcDialogueView(g,p).choices.findIndex(c=>c.action==='bind');
   for(let n=0;p.ui.index!==index&&n<20;n++){g.inventoryAction(p,'next');render();}
   g.inventoryAction(p,'use');render();expect(items.count(p,'sister_saber_purple')===1,'Controller Create yields chosen saber');
   expect(p.ui.index===0,'Created confirmation has a valid controller selection');
   expect(items.count(p,'legendary_essence')===0&&items.count(p,'shadow_kyber_core')===0,'Create consumes exactly one of each material');
   expect(p.inventory.find(i=>i?.type==='sister_saber_purple').roll.customName==='Night Promise','Created item carries custom name');
   p.ui=null;g.openInventory(p);render();const itemIndex=p.inventory.findIndex(i=>i?.type==='sister_saber_purple');g.inventoryAction(p,'select:pack:'+itemIndex);render();
   expect(currentPanel.textContent.includes('Night Promise')||!!currentPanel.querySelector('[aria-label*="Night Promise"]'),'Inventory displays custom name');await new Promise(resolve=>setTimeout(resolve,100));return checks;
  }
  if(mode==='four-player'){
   for(let i=2;i<4;i++){
    const other=g.addPlayer('pad:'+i,'Acolyte '+(i+1));other.equipment={hand1:'old_acolyte_saber'};other.inventory=[];other.x=13646;other.y=2349;
    trial.travelTrial(g,other,true);
    Object.assign(g.trainTest.reedwatch.trials[g.trainTest.design.activeRoom],{stage:3,coreAwarded:true,daka:{...q.daka}});
    other.x=800;other.y=270;other.ui={shop:'npc-dialogue',reedwatch:'daka',npcId:'reedwatch:daka',ownerDevice:other.device,index:0,color:0};
    npc.npcDialogueAction(g,other,'forge');
   }
   render();
   const panels=g.players.map(other=>ui.panels.get(other.id).getBoundingClientRect());
   for(let i=0;i<panels.length;i++)for(let j=i+1;j<panels.length;j++){
    const a=panels[i],b=panels[j];expect(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top,'Four-player forge panels do not overlap');
   }
  }
  render();await new Promise(resolve=>setTimeout(resolve,80));render();
  expect(currentPanel.querySelectorAll('.saber-swatch').length===11,'Eleven clothing-style color swatches');
  for(const swatch of currentPanel.querySelectorAll('.saber-swatch')){
   const color=swatch.querySelector('span').getBoundingClientRect(),label=swatch.querySelector('small').getBoundingClientRect();
   expect(color.width>=24&&label.top>=color.bottom-1,'Color chip sits above its readable name');
  }
  expect(currentPanel.querySelectorAll('.saber-material').length===2,'Two chest-like recipe slots');
  expect(!currentPanel.querySelector('.npc-dialogue-portrait,.saber-mentor,.saber-guide'),'Forge has no mentor header or separate guide');
  expect(!currentPanel.textContent.includes('Getting essence'),'Forge has no separate essence guide action');
  const create=currentPanel.querySelector('.saber-create');expect(create.disabled===(mode==='missing'),'Create availability matches materials');
  const r=create.getBoundingClientRect(),panel=currentPanel.getBoundingClientRect();
  expect(r.width>100&&r.top>=panel.top&&r.bottom<=innerHeight&&r.right<=innerWidth,'Create button fits window');
  expect(currentPanel.scrollWidth<=currentPanel.clientWidth+2,'Panel has no horizontal overflow');
  expect(currentPanel.querySelector('.saber-forge-scroll').scrollWidth<=currentPanel.querySelector('.saber-forge-scroll').clientWidth+2,'Forge contents fit horizontally');
  const preview=currentPanel.querySelector('.saber-preview').getBoundingClientRect();
  expect(preview.top>=panel.top&&preview.bottom<=currentPanel.querySelector('.saber-forge-footer').getBoundingClientRect().top,'Complete blade preview stays above the footer');
  const fitsAll=mode!=='co-op'&&mode!=='four-player';
  if(fitsAll){
   const scroll=currentPanel.querySelector('.saber-forge-scroll');
   expect(scroll.scrollHeight<=scroll.clientHeight+2,mode+' '+innerWidth+'x'+innerHeight+' whole forge fits without scrolling ('+scroll.scrollHeight+'/'+scroll.clientHeight+')');
   const area=scroll.getBoundingClientRect();
   for(const control of scroll.querySelectorAll('button,input')){
    const c=control.getBoundingClientRect();
    expect(c.top>=area.top-1&&c.bottom<=area.bottom+1,mode+' entire control is visible: '+(control.getAttribute('aria-label')||control.textContent));
   }
  }
  // Exercise actual Game -> NPC dialogue -> forge routing at every layout size.
  const visited=new Set(),choices=npc.npcDialogueView(g,p).choices;
  for(let i=0;i<choices.length;i++){
   g.inventoryAction(p,'right');render();visited.add(p.ui.index);
   const selected=currentPanel.querySelector('.npc-dialogue-choice.selected'),r=selected.getBoundingClientRect();
   const scroll=selected.closest('.saber-forge-scroll'),visible=(scroll||currentPanel).getBoundingClientRect();
   expect(r.top>=visible.top-1&&r.bottom<=visible.bottom+1&&r.left>=visible.left-1&&r.right<=visible.right+1,mode+' controller selection stays visible: '+choices[p.ui.index].action);
   const blade=currentPanel.querySelector('.saber-preview').getBoundingClientRect();
   expect(Math.abs(blade.top-preview.top)<1&&Math.abs(blade.bottom-preview.bottom)<1,mode+' controller navigation never scrolls the preview away');
  }
  expect(visited.size===choices.length,mode+' controller reaches every forge action');
  const rows=p.ui.forgeRows;
  p.ui.index=rows[0][0].index;render();g.inventoryAction(p,'down');render();
  expect(rows[1].some(cell=>cell.index===p.ui.index),mode+' Down follows the next visible row');
  g.inventoryAction(p,'up');render();expect(rows[0].some(cell=>cell.index===p.ui.index),mode+' Up returns to the previous visible row');
  if(innerWidth>=1000&&mode!=='co-op'&&mode!=='four-player'){
   const scroll=currentPanel.querySelector('.saber-forge-scroll');
   expect(scroll.scrollHeight<=scroll.clientHeight+2,'All desktop forge controls fit without scrolling');
  }
  // Return the capture to its natural top, with the chosen crystal highlighted.
  p.ui.index=choices.findIndex(c=>c.action==='crystal:Purple');if(p.ui.index<0)p.ui.index=0;render();
  if(mode==='missing')expect(currentPanel.textContent.includes('Missing: Legendary Essence'),'Missing essence is explicit');
  return checks;
 };
 return ['Loaded source game in an isolated Electron profile','Native temple scene and HeroUI rendered'];
}
