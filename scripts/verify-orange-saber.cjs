const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{cwd:root,env,stdio:'inherit',windowsHide:true,timeout:120000});
 process.exit(child.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-orange-saber-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:390,height:740,webPreferences:{backgroundThrottling:false}});win.webContents.setAudioMuted(true);
 try{
  await win.loadFile(path.join(root,'index.html'));
  const report=await win.webContents.executeJavaScript('('+ (async()=>{
   const [{Game},{enterWildLands},{travelTrial},{altarDoor},{REEDWATCH_CAST},{npcDialogueAction:act,npcDialogueView:view},items,{saberForgePanel}]=await Promise.all(['core','wild-lands','sister-trial','reedwatch-lessons','reedwatch-layout','npc-quests','items','saber-forge-ui'].map(n=>import('./src/'+n+'.mjs')));
   const checks=[],check=(ok,message)=>{if(!ok)throw Error(message);checks.push(message);};
   const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Acolyte');g.persist=g.onSound=()=>{};
   enterWildLands(g,{persistent:true});p.inventory=[];p.equipment={hand1:'old_acolyte_saber'};Object.assign(p,altarDoor);
   check(travelTrial(g,p,true),'Temple entered');
   Object.assign(g.trainTest.reedwatch.trials[g.trainTest.design.activeRoom],{stage:3,coreAwarded:true,daka:{...REEDWATCH_CAST.find(a=>a.id==='daka'),x:800,y:223}});
   p.ui={shop:'npc-dialogue',reedwatch:'daka',npcId:'reedwatch:daka',ownerDevice:p.device,index:0,color:0};
   for(const type of ['legendary_essence','shadow_kyber_core'])items.give(p.inventory,type);
   act(g,p,'forge');
   const panel=document.createElement('div');panel.npcDialogueControls={select:'Arrows',accept:'Enter',close:'Esc'};
   const render=()=>{
    panel.replaceChildren();
    const button=(label,id,fn)=>{const b=document.createElement('button');b.textContent=label;b.dataset.action=id;b.onclick=fn;return b;};
    saberForgePanel(panel,g,p,view(g,p),button);
   };
   const click=action=>{const i=view(g,p).choices.findIndex(c=>c.action===action);panel.querySelector('[data-action="npc-choice-'+i+'"]').click();render();};
   render();click('crystal:Orange');check(panel.textContent.includes('Quick recovery: 12% shorter normal melee attack cycles'),'Native Orange forge preview communicates quick recovery');
   check(panel.textContent.includes('90 reach')&&!panel.textContent.includes('102 reach'),'Native forge preview uses standard reach');
   click('material:legendary_essence');click('material:shadow_kyber_core');
   p.ui.saberName='Ember Tempo';act(g,p,'bind');p.ui=null;
   check(items.equip(p,p.inventory.findIndex(i=>i?.type==='sister_saber_orange')),'Named blade forged and equipped');
   check(items.itemStats('sister_saber_orange').includes('12%'),'Native inventory stat lists recovery');
   g.phase='play';g.openingBoard=false;
   const attack=slots=>{
    Object.assign(p,{equipment:slots,hp:100,attack:0,dashTime:0,room:null,ui:null,swimming:false,stun:0,frozen:0,sleeping:false});delete p.comboId;delete p.comboIndex;delete p.comboUntil;
    check(g.attack(p,0),'Weapon attack accepted');return p.attackDuration;
   };
   const blue=attack({hand1:'sister_saber_blue'}),orange=attack({hand1:'sister_saber_orange'}),doubleBlue=attack({hand1:'sister_saber_blue',hand2:'sister_saber_blue'}),doubleOrange=attack({hand1:'sister_saber_orange',hand2:'sister_saber_orange'});
   check(Math.abs(orange-blue*.88)<1e-9&&Math.abs(doubleOrange-doubleBlue*.88)<1e-9,'Actual single and dual sword attack cycles shorter by exactly 12%');
   return {checks,blue,orange,doubleBlue,doubleOrange};
  }).toString()+')()');
  console.log(JSON.stringify(report));win.destroy();app.exit(0);
 }catch(error){console.error(error);app.exit(1);}
});