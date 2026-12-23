const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',windowsHide:true,timeout:140000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-scrap-tooltip-')));
app.commandLine.appendSwitch('mute-audio');app.disableHardwareAcceleration();
const output=path.join(root,'test-output','scrap-chest-ui');fs.mkdirSync(output,{recursive:true});
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1000,height:720,useContentSize:true,webPreferences:{backgroundThrottling:false,offscreen:true}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 const timeout=setTimeout(()=>app.exit(1),125000);
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  await win.webContents.executeJavaScript('wildboundBoot.ready');
  const results=await win.webContents.executeJavaScript('('+setup.toString()+')()');
  await new Promise(resolve=>setTimeout(resolve,120));
  fs.writeFileSync(path.join(output,'desktop.png'),(await win.webContents.capturePage()).toPNG());
  for(const [name,w,h,mode] of [['compact',640,480,'controller'],['portrait',390,740,'touch']]){
   win.setContentSize(w,h);await new Promise(resolve=>setTimeout(resolve,100));
   results.push(...await win.webContents.executeJavaScript('robotTooltipCheck('+JSON.stringify(mode)+')'));
   await new Promise(resolve=>setTimeout(resolve,100));
   fs.writeFileSync(path.join(output,name+'.png'),(await win.webContents.capturePage()).toPNG());
  }
  results.push(...await win.webContents.executeJavaScript('robotTooltipClose()'));
  const report={checks:results,errors,muted:win.webContents.isAudioMuted()};fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
  clearTimeout(timeout);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);try{fs.writeFileSync(path.join(output,'failure.png'),(await win.webContents.capturePage()).toPNG());}catch{}clearTimeout(timeout);app.exit(1);}
});
async function setup(){
 const frame=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(frame);
 const {Game}=await import('./src/core.mjs'),{HeroUI}=await import('./src/hero-ui.mjs'),{ROOM_STATIONS}=await import('./src/shops.mjs');
 const {ITEMS,sellValue}=await import('./src/items.mjs');
 const loading=document.getElementById('loading');if(loading)loading.style.setProperty('display','none','important');const old=document.querySelector('#hero-overlays');old.id='robot-tooltip-original-overlay';const host=document.createElement('div');host.id='hero-overlays';document.body.append(host);
 host.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2147483647;background:#192f29;';
 const assets=wildboundPolishTest.assets, ui=new HeroUI(host);
 let g,p,panel,checks=[];
 const ok=(value,label)=>{if(!value)throw Error(label);checks.push(label);};
 const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
 const draw=()=>{ui.draw(g,assets);panel=ui.panels.get(p.id);return panel;};
 const slot=(view,i)=>panel.querySelector('.robot-item-slot[data-view="'+view+'"][data-index="'+i+'"]');
 const tip=()=>panel.querySelector('.item-tooltip');
 const visible=()=>!!tip()&&!tip().hidden;
 const inspect=(view,i)=>{
  const item=(view==='sell'?p.inventory:p.robotStock)[i],b=slot(view,i);
  ok(visible(),view+' slot '+i+' tooltip visible');
  ok(tip().querySelector('.item-name')?.textContent===ITEMS[item.type].name,view+' slot '+i+' real item name (got '+tip().querySelector('.item-name')?.textContent+', wanted '+ITEMS[item.type].name+')');
  const price=tip().querySelector('.item-tooltip-price')?.textContent||'';
  ok(price.includes('Stack ×'+item.qty)&&price.includes(sellValue(item.type)*item.qty+' gold')&&price.includes(view==='sell'?'to sell':'to buy back'),view+' slot '+i+' exact stack price and direction');
  ok(b.getAttribute('aria-describedby')===tip().id,view+' slot '+i+' tooltip accessible');
  return tip();
 };
 const geometry=label=>{
  const r=tip().getBoundingClientRect(),pr=panel.getBoundingClientRect(),actions=panel.querySelector('.robot-actions').getBoundingClientRect();
  ok(r.left>=pr.left-1&&r.top>=pr.top-1&&r.right<=pr.right+1&&r.bottom<=pr.bottom+1,label+' tooltip fits panel');
  ok(overlap(r,actions)<.1,label+' tooltip does not cover Sale/Buyback/Split controls');
  const wallet=panel.querySelector('.shop-wallet');if(wallet)ok(overlap(r,wallet.getBoundingClientRect())<.1,label+' keeps coin balance visible');
  ok(getComputedStyle(tip()).pointerEvents==='none',label+' compact tooltip cannot block pointer confirmations');
 };
 function open(device='keyboard'){
  // Actual world interaction at the already-repaired storage robot, not a
  // synthetic shop state. Disposable Game and profile; no user's data.
  g=new Game(()=>.42);p=g.addPlayer(device,'Inspection tester');g.phase='play';g.persist=()=>{};g.onSound=()=>{};
  p.robotRepaired=true;p.robotIntroduced=true;p.controllerFamily=device==='keyboard'?'generic':'switch';
  p.inventory=[{type:'starter_sword',qty:1},{type:'potion',qty:3},null,{type:'armor',qty:1}];
  p.robotStock=[{type:'arrow',qty:4},{type:'starter_shield',qty:1}];p.coins=100;
  g.portals=[{id:40,owner:p.id,closing:null}];
  Object.assign(p,{room:40,roomX:ROOM_STATIONS.robot.x,roomY:ROOM_STATIONS.robot.y+20});
  g.update(.05,{[device]:{interact:true}});
  ok(p.ui?.shop==='robot','native repaired SCRAP-9 interaction opens shop '+device);
  draw();ok(panel.classList.contains('scrap-shop')&&panel.classList.contains('storage-shop'),'actual private storage merchant panel');
 }
 function action(type){g.inventoryAction(p,type);draw();}
 function click(selector){const b=panel.querySelector(selector);if(!b||b.disabled)throw Error('Missing enabled '+selector);b.click();draw();}
 function pointer(node,event){node.dispatchEvent(new PointerEvent(event,{bubbles:event==='pointermove',pointerType:'mouse'}));}
 open();inspect('sell',0);geometry('desktop');
 ok(tip().querySelector('.item-tooltip-stats')?.textContent.includes('Damage'),'weapon tooltip contains native equipment stats');
 const initialCoins=p.coins;
 pointer(slot('sell',1),'pointerenter');inspect('sell',1);
 pointer(slot('sell',1),'pointerleave');inspect('sell',0);
 pointer(slot('sell',1),'pointermove');inspect('sell',1);
 pointer(slot('sell',1),'pointerleave');inspect('sell',0);
 // Keyboard/controller focus is verified through actual inventory navigation; hidden-window DOM focusing is unreliable.
 action('next');inspect('sell',1);action('next');ok(!visible(),'empty selected slot clears tooltip');
 click('.robot-item-slot[data-view="sell"][data-index="1"]');inspect('sell',1);
 ok(p.coins===initialCoins&&p.inventory[1].qty===3,'selection and hovering never sell items');
 action('split');ok(!!p.ui.split&&!visible(),'split dialog temporarily hides tooltip');
 action('close');ok(!p.ui.split&&p.ui.shop==='robot','cancel split preserves shop');inspect('sell',1);
 const price=sellValue('potion')*3;
 click('[data-action="robotSell"]');
 ok(p.coins===initialCoins+price&&!p.inventory[1]&&!visible(),'explicit Sell transfers stack and clears stale tooltip');
 click('[data-action="robot-view-buyback"]');let index=p.ui.robotIndex;inspect('buyback',index);geometry('desktop buyback');
 action('next');ok(p.ui.robotIndex!==index,'buyback navigation changes focus');inspect('buyback',p.ui.robotIndex);
 action('prev');index=p.ui.robotIndex;inspect('buyback',index);
 const beforeBuy=p.coins,bought=p.robotStock[index].type,amount=p.robotStock[index].qty,cost=sellValue(bought)*amount;
 click('[data-action="robotBuyback"]');ok(p.coins===beforeBuy-cost&&!p.robotStock[index]&&p.inventory.some(i=>i?.type===bought&&i.qty===amount),'explicit Buyback returns actual stack at same price');
 if(p.robotStock[p.ui.robotIndex])inspect('buyback',p.ui.robotIndex);
 click('[data-action="robot-view-sell"]');action('robotSelect:sell:0');inspect('sell',0);

 function crowded(label){
  p.robotStock=Array.from({length:40},(_,i)=>({type:i===39?'starter_shield':'potion',qty:1+i%3}));
  p.inventory=Array.from({length:32},(_,i)=>i===14?null:{type:i===0?'starter_sword':i%2?'arrow':'potion',qty:i===0?1:1+i%5});
  action('robotSelect:buyback:39');action('robotView:sell'); action('robotSelect:sell:0');
  const stock=panel.querySelector('.robot-buyback-slots'),pack=panel.querySelector('.robot-backpack-slots'),body=panel.querySelector('.robot-chest-grids');
  const stockRect=stock.getBoundingClientRect(),packRect=pack.getBoundingClientRect(),bodyRect=body.getBoundingClientRect();
  ok(stock.children.length===24,label+' stock first page shows 24 cells');
  ok(pack.children.length===32,label+' shows all 32 inventory cells');
  ok(getComputedStyle(stock).gridTemplateColumns.split(' ').length===8&&getComputedStyle(pack).gridTemplateColumns.split(' ').length===8,label+' both use eight columns');
  ok(stockRect.bottom<=packRect.top,label+' stock above pack');
  ok(packRect.bottom<=bodyRect.bottom+1,label+' all backpack slots visible');
  const occupied=stock.querySelector('button:not(.empty-slot)').getBoundingClientRect();
  ok(occupied.height>14&&occupied.width>14&&Math.abs(occupied.height-occupied.width)<=2,label+' square readable cells');
  ok(panel.querySelector('.robot-buyback').textContent.includes('40'),label+' total sold stock count');
  action('robotView:buyback');action('robotPage:next');let nextStock=panel.querySelector('.robot-buyback-slots');
  ok(nextStock.children.length===16,label+' remaining 16 cells on page two');ok(p.ui.robotIndex===15,label+' correct oldest-page selection');
  action('down');ok(p.ui.robotIndex===7&&p.ui.robotView==='buyback',label+' down moves within stock');
  action('down');ok(p.ui.robotView==='sell'&&p.ui.index===0,label+' down enters backpack from last row');
  action('up');ok(p.ui.robotView==='buyback'&&p.ui.robotIndex===7,label+' up returns to same stock page');
  action('robotPage:next');ok(p.ui.robotIndex===39,label+' pages wrap back to first');
  action('robotView:sell');action('robotSelect:sell:31');ok(slot('sell',31).classList.contains('selected'),label+' final backpack cell selectable');inspect('sell',31);geometry(label+' crowded final-slot');
  action('robotSelect:sell:14');ok(!visible(),label+' empty slot clears tooltip');
  action('robotSelect:sell:0');inspect('sell',0);
 }
 crowded('desktop');
 const results=[...checks];checks=[];
 window.robotTooltipCheck=mode=>{
  checks=[];
  if(mode==='controller'){
   p.ui=null;draw();open('pad:0');inspect('sell',0);geometry('compact controller');
   action('next');inspect('sell',1);geometry('compact controller moved');
   action('panel');inspect('buyback',p.ui.robotIndex);geometry('compact controller buyback');
   action('panel');action('robotSelect:sell:0');inspect('sell',0);
  }else{
   p.ui=null;draw();document.body.classList.add('touch-input-enabled');open('keyboard');
   const target=slot('sell',1);
   target.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch'}));
   target.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerType:'touch'}));target.click();draw();
   inspect('sell',1);geometry('portrait touch selection');
   ok(!tip().querySelector('.item-tooltip-hint'),'touch tooltip does not advertise an unavailable details button');
  }
  crowded(mode);return [...checks];
 };
 window.robotTooltipClose=()=>{
  checks=[];p.ui=null;draw();
  ok(!ui.panels.get(p.id)?.querySelector('.item-tooltip'),'closing shop removes tooltip');
  return [...checks];
 };
 return results;
}
