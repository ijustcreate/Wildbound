const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const child=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',windowsHide:true,timeout:240000});console.log(child.stdout||'',child.stderr||'',child.error||'');process.exit(child.status??1);}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-workbench-qa-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({width:1200,height:800,show:false,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const output=path.join(root,'test-output','workbench-ui',process.env.WILDBOUND_TEST_LABEL||'source');fs.mkdirSync(output,{recursive:true});
 const errors=[],timer=setTimeout(()=>app.exit(1),225000);w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');
  const checks=await w.webContents.executeJavaScript('('+setup.toString()+')()');
  for(const [name,width,height,phase] of [
   ['01-desktop-home',1200,800,'home'],['02-desktop-improve',1200,800,'improve'],['03-desktop-temper',1200,800,'temper'],['04-desktop-tempered',1200,800,'tempered'],
   ['05-phone-home',390,740,'phone-home'],['06-phone-gear',390,740,'phone-gear'],['07-phone-salvage',390,740,'phone-salvage'],['08-phone-confirm',390,740,'confirm'],
   ['09-phone-recovered',390,740,'recovered'],['10-phone-craft',390,740,'craft'],['11-phone-crafted',390,740,'crafted'],['12-desktop-locked',1200,800,'locked']]){
   w.setContentSize(width,height);for(let j=0;j<20;j++){await new Promise(r=>setTimeout(r,70));const size=await w.webContents.executeJavaScript('[innerWidth,innerHeight]');if(Math.abs(size[0]-width)<3&&Math.abs(size[1]-height)<3)break;}
   checks.push(...await w.webContents.executeJavaScript('workbenchQA('+JSON.stringify(phase)+')'));
   await new Promise(r=>setTimeout(r,120));fs.writeFileSync(path.join(output,name+'.png'),(await w.webContents.capturePage()).toPNG());
  }
  const report={target,checks,errors};fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);fs.writeFileSync(path.join(output,'failure.png'),(await w.webContents.capturePage()).toPNG());app.exit(1);}finally{clearTimeout(timer);}
});
async function setup(){
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{HeroUI}=await import('./src/hero-ui.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs');
 const {generateWorld}=await import('./src/world.mjs'),{HOUSE_KEY}=await import('./src/house-design.mjs');
 const {wildHomestead}=await import('./src/wild-homestead-layout.mjs'),{garageBench,workshopRows,workshopGearStats}=await import('./src/treasure-workshop.mjs');
 const {interactWildHomestead}=await import('./src/wild-homestead.mjs'),{ITEMS,count}=await import('./src/items.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 localStorage.setItem(HOUSE_KEY,JSON.stringify({active:'qa',designs:[{id:'qa',house:(await import('./src/published-garden-villa.mjs')).default}]}));
 const tools=wildboundPolishTest,g=new Game(()=>.5),p=g.addPlayer('pad:0','DAD');
 g.start();Object.assign(g,generateWorld(42,'house'),{seed:42,environment:'house',generatedEnvironment:'house',phase:'play',openingBoard:false,bloom:3,event:null,weather:null,enemies:[]});
 g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;tools.game=g;tools.show('play');
 if(!enterWildLands(g,{homeStart:true,persistent:true,finalGame:true}).ok)throw Error('Wildbound bench scene entry failed');
 const t=g.trainTest;t.preparing=false;t.streamDisabled=true;t.noticeUntil=0;stopRailwayStream(t);
 const b=garageBench(wildHomestead(t.design));if(!b)throw Error('Real garage workbench missing');
 p.controllerFamily='xbox';Object.assign(p,{x:b.x,y:b.y+12,ui:null,invuln:999,swimming:false,groundHeight:0,jumpHeight:0,jumpVelocity:0});
 p.inventory=[{type:'iron_sword',qty:1,sockets:['starheart']},{type:'hunter_bow',qty:1},{type:'firebolt',qty:1},{type:'summit_crown',qty:1,roll:{type:'summit_crown',rank:3,affixes:[]}},{type:'relic_dust',qty:5},{type:'magic_essence',qty:2},{type:'legendary_essence',qty:1}];
 const renderer=new Renderer(document.querySelector('#game-canvas'),tools.assets);tools.renderer=renderer;renderer.cameraOverride={x:b.x,y:b.y,zoom:1.1};renderer.setDynamicShadows(false);
 const host=document.querySelector('#hero-overlays');host.replaceChildren();host.style.cssText='position:fixed;inset:0;z-index:9999;pointer-events:none';const ui=new HeroUI(host);
 const calls=[];g.onSound=name=>calls.push(name);
 const check=(v,m)=>{if(!v)throw Error(m);return m;};
 const render=()=>{renderer.draw(g,.016);ui.draw(g,renderer);};const select=action=>{const index=workshopRows(g,p).findIndex(r=>r.action===action);if(index<0)throw Error('Row missing: '+action);g.inventoryAction(p,'select:'+index);render();};
 const tap=action=>{const index=workshopRows(g,p).findIndex(r=>r.action===action);if(index<0)throw Error('Row missing: '+action);const button=host.querySelector('[data-action="treasure-row-'+index+'"]');if(!button)throw Error('Native button missing: '+action);button.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true}));button.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',bubbles:true}));button.click();render();};
 const press=action=>{g.update(.05,{[p.device]:{[action]:true}});g.update(.05,{[p.device]:{}});render();};
 const close=()=>{g.inventoryAction(p,'close');render();};
 if(!interactWildHomestead(g,p)||p.ui?.shop!=='treasure')throw Error('Actual garage interaction did not open bench');
 render();
 window.workbenchQA=phase=>{
  const checks=[];const ok=(v,m)=>checks.push(check(v,m));
  if(phase==='home'){
   ok(p.ui.mode==='workshop','Actual garage bench opens root with three actions');
   ok(workshopRows(g,p).map(r=>r.action).join(',')==='open-craft,open-improve,open-salvage,collection','Separate craft, improve, salvage and progression');
  }else if(phase==='improve'){
   press('down');press('use');ok(p.ui.mode==='improve','Actual controller down and accept choose Improve');
   ok(workshopRows(g,p).every(r=>ITEMS[r.item.type].slot),'Only eligible unequipped equipment appears in Improve');
  }else if(phase==='temper'){
   press('use');ok(p.ui.mode==='improve-detail','Actual controller selects individual iron longsword');
   const st=workshopGearStats(p.inventory[0]);ok(host.textContent.includes('Damage')&&host.textContent.includes(String(st.current))&&host.textContent.includes(String(st.next))&&host.textContent.includes('5 owned'),'Native item displays current→next damage and material cost/owned');
  }else if(phase==='tempered'){
   press('use');ok(p.inventory[0].roll.rank===1&&count(p,'relic_dust')===2,'Actual controller temper consumes three dust exactly once');
   ok(host.textContent.includes('Need 6 Relic Dust')&&host.textContent.includes('2 owned'),'Native insufficient next upgrade is disabled with reason');
  }else if(phase==='phone-home'){
   close();close();document.body.classList.add('touch-input-enabled');p.device='keyboard';render();ok(p.ui.mode==='workshop','Phone root remains reachable');
  }else if(phase==='phone-gear'){
   tap('open-salvage');ok(p.ui.mode==='salvage'&&workshopRows(g,p).some(r=>r.item.type==='firebolt'),'Touch Salvage offers brooms and appropriate gear');
  }else if(phase==='phone-salvage'){
   tap('gear');ok(p.ui.mode==='salvage-detail'&&host.textContent.includes('You recover')&&host.textContent.includes('Relic Dust')&&host.textContent.includes('Starheart'),'Touch gear opens explicit return materials with sockets');
  }else if(phase==='confirm'){
   tap('salvage');ok(p.ui.confirm&&p.inventory[0].type==='iron_sword'&&workshopRows(g,p)[0].action==='cancel','Touch destructive action asks explicit confirm with Cancel as default');
  }else if(phase==='recovered'){
   tap('confirm');ok(!p.inventory.some(i=>i?.type==='iron_sword')&&count(p,'relic_dust')===5&&count(p,'starheart')===1,'Touch confirm returns exactly original materials and socket');
  }else if(phase==='craft'){
   close();tap('open-craft');ok(host.textContent.includes('Craft 6 arrows')&&host.textContent.includes('5 owned')&&host.textContent.includes('You receive'),'Phone recipe separates costs and output');
  }else if(phase==='crafted'){
   tap('arrows');ok(count(p,'arrow')===6&&count(p,'relic_dust')===3,'Touch craft uses two dust and adds six arrows');
  }else if(phase==='locked'){
   close();p.field.favorites=['hunter_bow'];tap('open-improve');render();
   ok(host.textContent.includes('Unlock this item in Field Kit first.'),'Locked item displays actual eligibility reason');
  }
  render();const panel=host.querySelector('.hero-panel.treasure-window.workbench-window');if(!panel)throw Error('Native workbench panel missing');
  const rect=panel.getBoundingClientRect();ok(rect.left>=-2&&rect.right<=innerWidth+2&&rect.top>=-2&&rect.bottom<=innerHeight+2,phase+' within viewport');
  return checks;
 };
 return ['Native real Villa garage bench interaction', 'Existing item rules and inventory state used'];
}
