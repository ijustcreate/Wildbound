const {app,BrowserWindow}=require('electron'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..');
app.disableHardwareAcceleration();
app.setPath('userData',path.join(root,'test-output/inventory-fit-profile'));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:900,useContentSize:true,webPreferences:{offscreen:true}});
 w.webContents.setAudioMuted(true);
 await w.loadFile(path.join(root,'index.html'));
 await w.webContents.executeJavaScript('window.wildboundBoot.ready');
 await w.webContents.executeJavaScript(`(async()=>{
  const {Game}=await import('./src/core.mjs'),{HeroUI}=await import('./src/hero-ui.mjs'),{ITEMS,SLOTS}=await import('./src/items.mjs');
  const host=document.createElement('div');
  document.getElementById('hero-overlays')?.removeAttribute('id');
  host.id='hero-overlays';host.style.cssText='position:fixed;inset:0;z-index:99999;background:#193128';document.body.append(host);
  const g=new Game(()=>.5),p=g.addPlayer('pad:0');p.name='DAD';p.controllerFamily='xbox';
  p.inventory=Array.from({length:32},(_,i)=>({type:['stick','potion','sword','torch','bow','arrow','pants','boots'][i%8],qty:1}));
  for(const slot of SLOTS)p.equipment[slot]=Object.keys(ITEMS).find(type=>ITEMS[type].slot===slot&&!ITEMS[type].gmOnly)||null;
  p.equipment.hand2=null;p.equipment.hand1='sword';g.openInventory(p);
  const ui=new HeroUI(host);
  window.measureFit=(height)=>{
   host.style.height=height+'px';ui.draw(g,{});ui.draw(g,{});
   const panel=ui.panels.get(p.id),grid=panel.querySelector('.inventory-window .item-grid');
   const size=s=>{const b=panel.querySelector(s).getBoundingClientRect();return [b.width,b.height]};
   const hand=slot=>panel.querySelector('[data-slot="'+slot+'"] .equipment-slot-label');
   if(hand('hand1').offsetHeight||!hand('hand2').offsetHeight)throw Error('Hand labels');
   if(grid.children.length!==32||grid.scrollHeight>grid.clientHeight+1)throw Error('Bag overflow');
   panel.querySelector('.item-tooltip')?.remove();
   return [height,grid.scrollHeight-grid.clientHeight,size('.inventory-character'),size('.paper-doll .item-icon'),size('.inventory-window button[data-index]'),panel.scrollHeight-panel.clientHeight];
  };
  measureFit(900);
  await ui.inventorySceneArt.decode();
  for(const family of ['playstation','switch','xbox']){
   p.controllerFamily=family;
   for(const index of [0,31]){
    p.ui.panel='pack';p.ui.index=index;g.uiRevision=(g.uiRevision||0)+1;
    measureFit(540);
    const grid=host.querySelector('.inventory-window .item-grid');
    if(!grid.children[index].classList.contains('selected')||grid.scrollTop)throw Error('Selection moved grid');
   }
  }
  p.ui.panel='gear';p.ui.index=SLOTS.indexOf('hand2');
 })()`);
 for(const h of [900,720,540,420]){
  await new Promise(r=>setTimeout(r,200));
  console.log(await w.webContents.executeJavaScript('measureFit('+h+')'));
  await new Promise(r=>setTimeout(r,150));
  fs.writeFileSync(path.join(root,'test-output/fit-'+h+'.png'),(await w.webContents.capturePage({x:0,y:0,width:540,height:h})).toPNG());
 }
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
