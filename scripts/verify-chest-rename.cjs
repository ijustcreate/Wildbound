const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','chest-rename');
fs.mkdirSync(out,{recursive:true});app.disableHardwareAcceleration();app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-chest-rename-')));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1240,height:780,webPreferences:{backgroundThrottling:false}}),errors=[];
 w.webContents.setAudioMuted(true);w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const run=s=>w.webContents.executeJavaScript(s),results=[];
 try{
 await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});await run('window.wildboundBoot.ready');await run('verifyVendingUI("xbox")');
 await run('(async()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(raf);})()');
 for(const [width,height,device,idx,name] of [[1240,780,'keyboard',0,'Equipment'],[400,700,'keyboard',1,'Ingredients'],[1240,780,'pad:0',2,'3']]){
 w.setContentSize(width,height);await new Promise(r=>setTimeout(r,120));
 const result=await run(`(async()=>{const {g,p,panel,draw}=vendingUIQA;const assert=(v,m)=>{if(!v)throw Error(m)};p.ui=null;p.device=${JSON.stringify(device)};g.openInventory(p,${idx});draw();draw();const old=JSON.stringify(g.storageFor(p));assert(panel.querySelector('[data-action=rename-chest]'),'Rename missing');
 if(p.device==='keyboard')panel.querySelector('[data-action=rename-chest]').click();else{g.inventoryAction(p,'panel:chest');g.inventoryAction(p,'select:0');g.inventoryAction(p,'up');draw();assert(panel.querySelector('[data-action=rename-chest].selected'),'controller header selection missing');g.inventoryAction(p,'use');}
 draw();await Promise.resolve();const input=panel.querySelector('input[aria-label="Chest name"]');assert(input,'missing rename input');
 if(p.device==='keyboard'){input.value=${JSON.stringify(name)};input.dispatchEvent(new Event('input',{bubbles:true}));}
 else{const kb=document.querySelector('#controller-keyboard');assert(kb?.open,'controller keyboard not open');kb.querySelector('[data-keyboard-action=Clear]').click();kb.querySelector('[data-letter="3"]').click();kb.querySelector('[data-keyboard-action=Done]').click();assert(input.value==='3','controller keyboard data missing');}
 return {old,draft:p.ui.chestRename.draft, before:p.chestNames[${idx}]};})()`);
 fs.writeFileSync(path.join(out,'rename-'+width+'-'+device.replace(':','')+'.png'),(await w.webContents.capturePage()).toPNG());
 const saved=await run(`(()=>{const {g,p,panel,draw}=vendingUIQA;const assert=(v,m)=>{if(!v)throw Error(m)};if(p.device==='keyboard')panel.querySelector('[data-action=chestRenameSave]').click();else g.inventoryAction(p,'use');draw();assert(p.chestNames[${idx}]===${JSON.stringify(name)},'name not saved');assert(panel.querySelector('.chest-menu-title').textContent===${JSON.stringify(name)},'name not refreshed');assert(JSON.stringify(g.storageFor(p))===${JSON.stringify(result.old)},'chest content changed');g.inventoryAction(p,'close');p.ui=null;g.openInventory(p,${idx});draw();assert(panel.querySelector('.chest-menu-title').textContent===${JSON.stringify(name)},'reopen name missing');g.inventoryAction(p,'chestRenameOpen');draw();g.inventoryAction(p,'chestRenameCancel');draw();assert(p.chestNames[${idx}]===${JSON.stringify(name)},'cancel changed name');return p.chestNames;})()`);results.push({width,height,device,...result,saved});
 }
 if(errors.length)throw Error(errors.join('\n'));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({results,errors},null,2));app.exit(0);
 }catch(e){fs.writeFileSync(path.join(out,'error.txt'),e.stack);app.exit(1)}
});
