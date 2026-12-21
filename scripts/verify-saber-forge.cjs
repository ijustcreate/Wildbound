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
  for(const [name,width,height,mode] of [['missing',1200,820,'missing'],['ready',1200,820,'ready'],['small',640,480,'ready'],['phone',390,740,'ready'],['controller',1000,740,'controller'],['co-op',1200,820,'co-op']]){
   win.setContentSize(width,height);
   checks.push(...await win.webContents.executeJavaScript(`forgeVerification(${JSON.stringify(mode)})`));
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
  if(mode==='ready'&&items.count(p,'legendary_essence')===0){
   click('disenchant');expect(currentPanel.textContent.includes('within six seconds')&&currentPanel.textContent.includes('Pick up the essence'),'Daka explains confirmation and material pickup');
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
   document.querySelector('#controller-keyboard [data-keyboard-action="Cancel"]').click();render();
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
   if(partner){npc.npcDialogueAction(g,partner,'close');g.players=g.players.filter(a=>a!==partner);render();}
   click('bind');expect(items.count(p,'sister_saber_purple')===1,'Create button yields chosen saber');
   expect(items.count(p,'legendary_essence')===0&&items.count(p,'shadow_kyber_core')===0,'Create consumes exactly one of each material');
   expect(p.inventory.find(i=>i?.type==='sister_saber_purple').roll.customName==='Night Promise','Created item carries custom name');
   p.ui=null;g.openInventory(p);render();const itemIndex=p.inventory.findIndex(i=>i?.type==='sister_saber_purple');g.inventoryAction(p,'select:pack:'+itemIndex);render();
   expect(currentPanel.textContent.includes('Night Promise')||!!currentPanel.querySelector('[aria-label*="Night Promise"]'),'Inventory displays custom name');await new Promise(resolve=>setTimeout(resolve,100));return checks;
  }
  render();await new Promise(resolve=>setTimeout(resolve,80));render();
  expect(currentPanel.querySelectorAll('.saber-swatch').length===11,'Eleven clothing-style color swatches');
  for(const swatch of currentPanel.querySelectorAll('.saber-swatch')){
   const color=swatch.querySelector('span').getBoundingClientRect(),label=swatch.querySelector('small').getBoundingClientRect();
   expect(color.width>=24&&label.top>=color.bottom-1,'Color chip sits above its readable name');
  }
  expect(currentPanel.querySelectorAll('.saber-material').length===2,'Two chest-like recipe slots');
  const create=currentPanel.querySelector('.saber-create');expect(create.disabled===(mode==='missing'),'Create availability matches materials');
  const r=create.getBoundingClientRect(),panel=currentPanel.getBoundingClientRect();
  expect(r.width>100&&r.top>=panel.top&&r.bottom<=innerHeight&&r.right<=innerWidth,'Create button fits window');
  expect(currentPanel.scrollWidth<=currentPanel.clientWidth+2,'Panel has no horizontal overflow');
  expect(currentPanel.querySelector('.saber-forge-scroll').scrollWidth<=currentPanel.querySelector('.saber-forge-scroll').clientWidth+2,'Forge contents fit horizontally');
  if(mode==='missing')expect(currentPanel.textContent.includes('Missing: Legendary Essence'),'Missing essence is explicit');
  return checks;
 };
 return ['Loaded source game in an isolated Electron profile','Native temple scene and HeroUI rendered'];
}
