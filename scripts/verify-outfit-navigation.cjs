const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output','outfit-navigation-'+Date.now());
fs.mkdirSync(out,{recursive:true});app.disableHardwareAcceleration();app.setPath('userData',path.join(out,'profile'));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1240,height:780,webPreferences:{backgroundThrottling:false}}),errors=[];
 win.webContents.setAudioMuted(true);win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const run=s=>win.webContents.executeJavaScript(s);
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await run('window.wildboundBoot.ready');await new Promise(r=>setTimeout(r,500));await run('verifyVendingUI("xbox")');
  await run('(async()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(raf);})()');
  const checks=[];
  for(const [width,height]of [[1240,780],[640,480],[400,700]]){
   win.setContentSize(width,height);for(let retries=0;retries<15;retries++){await new Promise(r=>setTimeout(r,100));if(await run('innerWidth')===width)break;await win.webContents.capturePage();}if(await run('innerWidth')!==width)throw Error('Unable to resize native viewport to '+width);
   checks.push(await run(`(async()=>{
    const {g,p,panel,draw}=vendingUIQA,{SLOTS}=await import('./src/items.mjs'),{openOutfitKeeper,unlockOutfit}=await import('./src/outfit-keeper.mjs');
    const assert=(v,m)=>{if(!v)throw Error(m);};
    p.ui=null;p.outfits=undefined;p.activeOutfit=0;p.inventory=Array(32).fill(null);p.inventory[0]={type:'legendary_essence',qty:2};p.inventory[2]={type:'keeper_robes',qty:1};
    p.previousInput={};p.menuRepeat=0;assert(openOutfitKeeper(g,p),'No dialogue');
    const press=a=>{g.tickAdventure(.016,{[p.device]:{[a]:true}});g.tickAdventure(.016,{[p.device]:{}});draw();};
    const selected=()=>panel.querySelector('.outfit-paper-doll .selected');
    const rect=b=>b.getBoundingClientRect();
    press('use');press('down');assert(selected()?.dataset.slot==='head','head not selected');
    const visited=[];
    for(const [dir,slot]of [['down','neck'],['next','cape'],['next','cape'],['down','shoulders'],['prev','chest'],['up','neck'],['prev','back'],['down','gloves'],['down','hand1'],['next','pants'],['next','hand2'],['down','feet']]){
     const before=rect(selected());const prior=selected().dataset.slot;press(dir);const after=rect(selected());assert(selected()?.dataset.slot===slot,dir+' '+slot+' got '+selected()?.dataset.slot);
     if(prior!==slot)assert(dir==='next'?after.x>before.x:dir==='prev'?after.x<before.x:dir==='up'?after.y<before.y:after.y>before.y,'Moved opposite requested direction');
     visited.push(slot);
    }
    press('down');let selectedPack=()=>panel.querySelector('.outfit-pack-grid .selected');assert(selectedPack(),'Feet failed to enter backpack');
    g.inventoryAction(p,'outfitPack:7');draw();press('next');assert(selectedPack().dataset.index==='7','Right boundary wraps');const top=rect(selectedPack());press('down');assert(selectedPack().dataset.index==='15'&&Math.abs(rect(selectedPack()).x-top.x)<2,'Down not same column');
    press('up');press('up');assert(selected()?.dataset.slot==='feet','Up from pack misses equipment');press('down');assert(selectedPack().dataset.index==='7','Return lost column');
    g.inventoryAction(p,'outfitPack:31');draw();press('down');assert(panel.querySelector('.outfit-actions .selected'),'Action focus missing');press('up');assert(selectedPack().dataset.index==='31','Return from actions lost slot');
    g.inventoryAction(p,'outfitBack');g.openInventory(p);g.inventoryAction(p,'panel:gear');g.inventoryAction(p,'select:'+SLOTS.indexOf('neck'));draw();
    const normal=()=>panel.querySelector('.paper-doll .selected');
    assert(normal()?.dataset.slot==='neck','Ordinary inventory neck');
    for(const [dir,slot]of [['next','cape'],['next','cape'],['down','shoulders'],['prev','chest'],['down','pants'],['down','feet']]){
     press(dir);assert(normal()?.dataset.slot===slot,'Ordinary inventory '+dir+' expected '+slot+' got '+normal()?.dataset.slot);
    }
    press('down');assert(p.ui.panel==='pack','Ordinary inventory down to bag');g.inventoryAction(p,'select:7');draw();press('next');assert(p.ui.index===7,'Normal right wraps');press('up');assert(normal()?.dataset.slot==='feet','Normal up to feet');press('down');assert(p.ui.index===7,'Normal return column lost');
    const strip=()=>Array.from(panel.querySelectorAll('.outfit-tabs .outfit-tab'));
    const focusTab=()=>strip().findIndex(b=>b.classList.contains('selected'));
    const setChecks=[];
    for(const [n,expected]of [[1,[0]],[2,[0,2]],[3,[0,1,2]]]){
     if(n===2){assert(unlockOutfit(p,2),'Could not unlock set 3');draw();}
     if(n===3){assert(unlockOutfit(p,1),'Could not unlock set 2');draw();}
     assert(strip().length===3&&strip().filter(b=>!b.disabled).length===n,'Wrong unlocked buttons');
     g.inventoryAction(p,'outfitSwitch:0');g.inventoryAction(p,'panel:gear');g.inventoryAction(p,'select:'+SLOTS.indexOf('head'));draw();press('up');
     assert(p.ui.outfitSwitchFocus&&focusTab()===0,'Up from head not active outfit');assert(!normal(),'Gear cursor remains lit');
     for(const set of expected.slice(1)){press('next');assert(focusTab()===set,'Skipped unlocked or landed on locked tab');}
     press('next');assert(focusTab()===expected.at(-1),'Tab right wraps');press('use');assert(p.activeOutfit===expected.at(-1),'Could not equip selected tab');
     press('up');assert(p.ui.petCareSelected&&!p.ui.outfitSwitchFocus,'Pets above tabs inaccessible');assert(focusTab()===-1,'Tab highlight remains while Pets focused');
     press('down');assert(focusTab()===p.activeOutfit,'Pets down missing tabs');
     for(const set of expected.slice(0,-1).reverse()){press('prev');assert(focusTab()===set,'Left landed wrong tab');}
     press('use');assert(p.activeOutfit===0,'Switch back failed');press('down');
     assert(normal()?.dataset.slot==='head'&&!p.ui.outfitSwitchFocus,'Tabs down not Head');
     setChecks.push(n);
    }
    return {width:innerWidth,height:innerHeight,visited,pack:'same-column and clamped edges',ordinary:'matches Hemming',sets:setChecks};
   })()`));
  }
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({packaged:base!==root,checks,errors},null,2));if(errors.length)throw Error(errors.join('\n'));console.log(out);app.exit(0);
 }catch(e){fs.writeFileSync(path.join(out,'error.txt'),e.stack+'\n'+errors.join('\n'));console.error(e);app.exit(1)}
});
