const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','chest-inventory');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1100,height:900,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const timer=setTimeout(()=>app.exit(1),120000);
 try{
  await win.loadFile(path.join(root,'index.html'));await win.webContents.executeJavaScript('wildboundBoot.ready');
  win.webContents.debugger.attach('1.3');const checks=[];
  for(const [width,height] of [[1100,900],[390,844],[844,390]]){
   win.setContentSize(width,height);await new Promise(r=>setTimeout(r,150));
   checks.push(...await win.webContents.executeJavaScript(`(async()=>{
    const {Game}=await import('./src/core.mjs'),{HeroUI}=await import('./src/hero-ui.mjs');
    const {openSupplyChest}=await import('./src/supply-chests.mjs');
    const {openHouseChest}=await import('./src/house-vehicles.mjs');
    const g=new Game(()=>.5),p=g.addPlayer('keyboard','Thistle'),checks=[];
    const assert=(ok,label)=>{if(!ok)throw Error(innerWidth+'x'+innerHeight+': '+label);checks.push(innerWidth+'x'+innerHeight+': '+label);};
    document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelector('.lobby-landing')?.remove();
    document.body.classList.add('touch-input-enabled');
    document.querySelectorAll('#hero-overlays').forEach(el=>el.id='old-hero-overlays');const old=document.getElementById('chest-qa');old?.remove();
    const root=document.createElement('div');root.id='hero-overlays';root.style.cssText='position:fixed;inset:0;z-index:99999;pointer-events:auto;background:#13251f';document.body.append(root);
    const ui=new HeroUI(root);g.phase='lobby';p.inventory=[{type:'sword',qty:1},{type:'potion',qty:3}];
    const draw=()=>ui.draw(g,null),slot=(mode,index)=>root.querySelector('button[data-mode="'+mode+'"][data-index="'+index+'"]');
    for(const storage of ['starter','shared','temple','victory']){
     if(storage==='temple')g.templeChest=[{type:'potion',qty:2}];if(storage==='victory')g.victoryRewards=[{type:'potion',qty:2}];
     g.openInventory(p,storage);draw();
     const sections=[...root.querySelectorAll('.storage-container')];
     assert(sections.length===2&&sections[0].dataset.container==='chest'&&sections[1].dataset.container==='pack',storage+' chest above inventory');
     assert(root.querySelectorAll('.storage-slots[data-container="pack"] button').length===32,storage+' shows all 32 backpack slots');
     const close=root.querySelector('[data-action=close]').getBoundingClientRect(),heading=sections[0].getBoundingClientRect();assert(close.bottom<=heading.top,'close button stays above chest contents');const panel=root.querySelector('.hero-panel').getBoundingClientRect();assert(panel.left>=-1&&panel.right<=innerWidth+1&&panel.bottom<=innerHeight+1,storage+' panel fits viewport');
    }
    g.openInventory(p,'starter');draw();
    const reveal=el=>{const scroll=el.closest('.storage-containers')||el.closest('.item-grid');const box=scroll.getBoundingClientRect(),r=el.getBoundingClientRect(),scale=el.closest('.hero-panel').menuScale||1;if(r.bottom>box.bottom)scroll.scrollTop+=(r.bottom-box.bottom)/scale+8;if(r.top<box.top)scroll.scrollTop-=(box.top-r.top)/scale+8;};
    const move=(from,to,cancel=false)=>{
     reveal(from);const a=from.getBoundingClientRect();
     const fire=(el,type,x,y)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:17,pointerType:'touch',isPrimary:true,button:0,clientX:x,clientY:y}));
     // Synthetic events do not own a native pointer; exercise the same handlers.
     root.setPointerCapture=()=>{};root.hasPointerCapture=()=>false;
     fire(from,'pointerdown',a.x+a.width/2,a.y+a.height/2);
     fire(root,'pointermove',a.x+a.width/2+12,a.y+a.height/2);reveal(to);const b=to.getBoundingClientRect();
     fire(root,'pointermove',b.x+b.width/2,b.y+b.height/2);
     fire(root,cancel?'pointercancel':'pointerup',b.x+b.width/2,b.y+b.height/2);
    };
    move(slot('pack',0),slot('pack',7));assert(p.inventory[7]?.type==='sword'&&!p.inventory[0],'touch moves to empty backpack cell');draw();
    const before=JSON.stringify(p.inventory);move(slot('pack',7),slot('pack',6),true);assert(JSON.stringify(p.inventory)===before,'cancelled touch leaves items unchanged');
    assert(!document.querySelector('.inventory-drag-ghost'),'drag ghost cleared');
    move(slot('pack',7),slot('chest',12));assert(p.starterChest[12]?.type==='sword'&&!p.inventory[7],'touch deposits into selected chest cell');draw();
    move(slot('chest',12),slot('pack',9));assert(p.inventory[9]?.type==='sword'&&!p.starterChest[12],'touch withdraws into selected backpack cell');
    p.ui.panel='chest';p.ui.index=0;draw();const glow=getComputedStyle(slot('chest',0),'::after');
    assert(glow.backgroundImage.includes('radial-gradient')&&glow.animationName==='inventory-rarity-pulse','rarity glow pulses behind selected asset');
    g.supplyChests=[{x:p.x,y:p.y,potions:2,name:'Supplies'}];const beforePack=JSON.stringify(p.inventory);openSupplyChest(g,p);draw();assert(JSON.stringify(p.inventory)===beforePack&&g.storageFor(p).length===2,'supply chest shows loot without granting items');
    g.house={furniture:[{kind:'chest',x:p.x-24,y:p.y-16,w:48,h:32,loot:[{type:'car_key',qty:1}]}]};openHouseChest(g,p);draw();assert(g.storageFor(p)[0].type==='car_key','house chest uses same loot menu');
    g.openInventory(p);draw();move(slot('pack',9),slot('pack',10));assert(p.inventory[10]?.type==='sword','touch also reorders regular inventory');
    g.openInventory(p,'starter');p.ui.panel='chest';p.ui.index=0;draw();root.querySelector('.storage-containers').scrollTop=0;
    window.chestQA={g,p,ui,root,draw};delete root.setPointerCapture;delete root.hasPointerCapture;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));draw();const final=root.querySelector('.hero-panel').getBoundingClientRect();assert(final.left>=0&&final.right<=innerWidth+1,'final chest fits after inventory transition '+JSON.stringify({left:final.left,right:final.right,width:innerWidth}));return checks;
   })()`));
   if(width===390){
    const points=await win.webContents.executeJavaScript(`(()=>{const {root,p,draw}=chestQA;p.ui.panel='pack';p.ui.index=10;draw();const slots=[10,11].map(i=>root.querySelector('button[data-mode="pack"][data-index="'+i+'"]'));return slots.map(el=>{const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});})()`);
    const touch=async(type,point)=>win.webContents.debugger.sendCommand('Input.dispatchTouchEvent',{type,touchPoints:point?[{...point,id:1,radiusX:3,radiusY:3,force:1}]:[]});
    await touch('touchStart',points[0]);await touch('touchMove',{x:points[0].x+12,y:points[0].y});await touch('touchMove',points[1]);await touch('touchEnd');
    const moved=await win.webContents.executeJavaScript(`(()=>{const {p,draw}=chestQA;const ok=p.inventory[11]?.type==='sword'&&!p.inventory[10];draw();return ok;})()`);
    if(!moved)throw Error('Native touch capture failed');checks.push('Native Chromium touch input moves a backpack item');
   }
   await new Promise(r=>setTimeout(r,200));fs.writeFileSync(path.join(out,`${width}x${height}.png`),(await win.webContents.capturePage()).toPNG());
  }
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,muted:win.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({checks}));clearTimeout(timer);app.exit(0);
 }catch(e){fs.writeFileSync(path.join(out,'failure.png'),(await win.webContents.capturePage()).toPNG());console.error(e);clearTimeout(timer);app.exit(1);}
});
