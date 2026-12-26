
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=process.cwd(),out=path.join(root,'test-output','field-guide-native');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1127,height:797,useContentSize:true,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try {
 await w.loadURL('about:blank');w.webContents.debugger.attach('1.3');await w.webContents.debugger.sendCommand('Debugger.enable');await w.webContents.debugger.sendCommand('Debugger.setBreakpointByUrl',{urlRegex:'src/debug-tools\\.mjs$',lineNumber:3,condition:'(window.qaContext=ctx,false)'});
 await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('window.wildboundBoot.ready');
 await w.webContents.insertCSS('*{transition:none!important;animation:none!important}');
 w.show();w.focus();w.webContents.focus();
 await w.webContents.executeJavaScript(`(async()=>{
 const ctx=qaContext,g=ctx.game,kit=ctx.fieldKit,checks=[],assert=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 g.players=[];const p=g.addPlayer('pad:0','EMBER FOX');g.phase='play';g.openingBoard=false;ctx.show('play');p.inventory=[{type:'stone',qty:6},{type:'bone_shard',qty:2}];
 await new Promise(r=>setTimeout(r,200)); const raf=requestAnimationFrame;window.qaRaf=raf;window.requestAnimationFrame=()=>0;await new Promise(raf);
 const field=kit.button.getBoundingClientRect(),board=document.querySelector('#board-button').getBoundingClientRect();assert(board.left>=field.right&&Math.abs(board.bottom-field.bottom)<2,'Board is next to field guide');
 assert(!document.querySelector('#game-controls-help'),'Old pop-up removed');
 assert(kit.button.getAttribute('aria-label')==='Field Guide','Guide button uses new label');
 kit.open(p);assert(kit.dialog.querySelector('.field-guide-spread'),'Physical book');
 assert(kit.dialog.querySelectorAll('nav button').length===4,'Four chapters');
 let head=kit.dialog.querySelector('.field-card-select');head.focus();assert(kit.dialog.querySelector(':popover-open'),'Recipe detail');
 kit.moveFocus(1);assert(document.activeElement.classList.contains('field-craft-action'),'Controller focus reaches recipe action');
 document.activeElement.click();await new Promise(r=>setTimeout(r,30));assert(p.inventory.some(x=>x.type==='azure_bead'),'Crafts item');assert(p.inventory.find(x=>x.type==='stone').qty===3,'Craft consumes materials');
 kit.hideCardTooltip();kit.dialog.querySelector('header button').focus();
 window.fgQA={ctx,g,kit,p,checks,assert};
 })()`);
 const snap=async n=>{await new Promise(r=>setTimeout(r,180));await w.webContents.executeJavaScript('new Promise(r=>qaRaf(()=>qaRaf(r)))');fs.writeFileSync(path.join(out,n+'.png'),(await w.webContents.capturePage()).toPNG())};
 await snap('craft');
 await w.webContents.executeJavaScript(`(()=>{let {kit,assert}=fgQA;kit.cycleTab(1);assert(kit.tab==='Skills','Controller chapter cycling');assert(kit.dialog.querySelector('.field-skill-grid'),'Skills present');kit.dialog.querySelector('header button').focus();kit.hideCardTooltip()})()`);await snap('skills');
 await w.webContents.executeJavaScript(`(()=>{let {kit,assert}=fgQA;kit.cycleTab(1);assert(kit.tab==='Combos','Combo chapter');assert(kit.dialog.querySelectorAll('.field-combo-entry').length>10,'Combo list preserved');kit.dialog.querySelector('summary').click();assert(kit.dialog.querySelector('details.field-combo-entry').open,'Combo detail opens');kit.dialog.querySelector('header button').focus()})()`);await snap('combos');
 await w.webContents.executeJavaScript(`(()=>{let {kit,assert}=fgQA;kit.cycleTab(1);assert(kit.tab==='Controls','Controls chapter');assert(kit.dialog.querySelector('.game-control-groups section dl'),'Control mappings retained');kit.dialog.querySelector('header button').focus()})()`);await snap('controls');
 w.setContentSize(390,844);await w.webContents.executeJavaScript(`document.body.classList.add('touch-input-enabled','touch-input-playing')`);await new Promise(r=>setTimeout(r,120));await snap('portrait-controls');
 await w.webContents.executeJavaScript(`(()=>{const {kit,assert}=fgQA;kit.selectTab('Craft');const r=kit.dialog.getBoundingClientRect();assert(r.right<=innerWidth&&r.bottom<=innerHeight,'Portrait guide in viewport');assert(kit.dialog.querySelector('nav button').getBoundingClientRect().height>=44,'Touch-sized tabs');assert(kit.body.scrollHeight>kit.body.clientHeight,'Recipe list scrolls');kit.dialog.querySelector('header button').focus();kit.hideCardTooltip()})()`);await snap('portrait-craft');
 await w.webContents.executeJavaScript(`(()=>{const {kit,g,assert}=fgQA;kit.close();let p2=g.addPlayer('pad:1','ASTRAL');kit.open(p2);assert(kit.dialog.dataset.ownerDevice==='pad:1','Second controller opens own guide');assert(kit.dialog.querySelector('header h2').textContent==='ASTRAL','Correct owner');kit.close();assert(!kit.dialog.open,'Close restores dialog state')})()`);
 const checks=await w.webContents.executeJavaScript('fgQA.checks');if(errors.length)throw Error(errors.join('\n'));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,rendererErrors:errors},null,2));console.log(JSON.stringify({checks:checks.length,rendererErrors:errors}));app.exit(0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
