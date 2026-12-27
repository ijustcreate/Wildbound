const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','ui-backlog');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'isolated-')));
app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:798,height:550,useContentSize:true,webPreferences:{backgroundThrottling:false,offscreen:true}});
 w.webContents.setAudioMuted(true);
 if(!w.webContents.isAudioMuted())throw Error('Mute failed');
 const run=s=>w.webContents.executeJavaScript(s);
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 async function resize(width,height){
  w.setContentSize(width,height);
  for(let pass=0;pass<5;pass++){
   await delay(550);
   const [x,y]=await run('[innerWidth,innerHeight]');
   if(x===width&&y===height)return;
   const [cw,ch]=w.getContentSize();
   w.setContentSize(cw+width-x,ch+height-y);
  }
  const [x,y]=await run('[innerWidth,innerHeight]');
  if(Math.abs(x-width)>1||Math.abs(y-height)>1)throw Error('Viewport mismatch '+x+' x '+y);
 }
 w.webContents.on('console-message',e=>{if(e.level==='error')console.error(e.message)});
 await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
 await run('wildboundBoot.ready');
 await resize(800,552);
 await run(`(async()=>{
 await showcase('game');
 const {FieldKit}=await import('./src/field-kit.mjs');
 const {game:g,profiles,heroUI:ui,assets}=wildboundPolishTest,p=g.players[0];
 const kit=new FieldKit({game:()=>g,profiles,onPause(){},onResume(){}});
 const q=s=>document.querySelector(s),ok=(v,m)=>{if(!v)throw Error(m)};
 Object.assign(window,{g,p,ui,assets,kit,q,ok});
 p.device='keyboard';p.inventory=[null,null,{type:'stick',qty:10}];
 g.sharedStash=[];g.openInventory(p,'shared');ui.draw(g,assets);
 })()`);
 async function shot(name){
 await run('new Promise(r=>setTimeout(r,350))');
 for(let i=0;i<5;i++){try{const shot=await w.webContents.capturePage();if(!shot.isEmpty()){fs.writeFileSync(path.join(out,name+'.png'),shot.toPNG());break}}catch(e){if(i===4)throw e}await new Promise(r=>setTimeout(r,500));}
 console.log(name,await run('[innerWidth,innerHeight,document.querySelector("dialog[open]")?.id]'));
 }
 await shot('stash');
 await run(`
 ok(p.ui.panel==='pack'&&p.ui.index===2,'empty stash');
 const panel=q('.shared-stash-session'),end=panel.querySelector('.storage-popup-actions').getBoundingClientRect().top;
 ok(panel.querySelector('.storage-capacity').textContent==='0 / 24','count');
 ok([...panel.querySelectorAll('.storage-slots button')].every(b=>b.getBoundingClientRect().bottom<=end),'visible rows');
 g.sharedStash=[null,{type:'arrow',qty:3}];g.openInventory(p,'shared');ui.draw(g,assets);
 ok(p.ui.panel==='chest'&&p.ui.index===1,'occupied stash');
 g.inventoryAction(p,'panel:pack');ok(p.ui.panel==='pack'&&p.ui.index===2,'switch to pack');
 `);
 await run(`
 const second=g.players[1],original=second.device;
 second.device='pad:5';second.controllerFamily='switch';g.openInventory(second,'shared');ui.draw(g,assets);
 const secondPanel=ui.panels.get(second.id);
 ok(secondPanel!==ui.panels.get(p.id)&&secondPanel.querySelector('.storage-switch-hint').textContent.includes('L / R'),'Switch controls');
 second.controllerFamily='xbox';ui.draw(g,assets);
 ok(secondPanel.querySelector('.storage-switch-hint').textContent.includes('LB / RB'),'Xbox controls');
 ok(p.ui.panel==='pack'&&second.ui.panel==='chest','independent panels');
 second.ui=null;second.device=original;p.ui=null;ui.draw(g,assets);kit.open(p);
 `);
 for(const tab of ['Craft','Skills','Combos']){
 await run('kit.selectTab("'+tab+'")');await shot(tab);
 if(tab==='Craft')await run("ok(kit.body.querySelector('.is-missing').textContent.startsWith('Needs Stone')&&!kit.dialog.querySelector('[data-focus=backups]'),'materials and backups')");
 if(tab==='Skills')await run("ok(kit.body.textContent.includes('0/5')&&kit.body.textContent.includes('+4 stacks'),'Ranger and Pack Mule');p.equipment.head='ranger_hood';kit.render();ok(kit.body.textContent.includes('1/5'),'Ranger partial');delete p.equipment.head");
 if(tab==='Combos')await run("ok(kit.body.textContent.includes('Undiscovered #1')&&kit.body.textContent.includes('campfire'),'combo hints')");
 }
 await run("kit.close();q('#pause-button').click()");
 for(const tab of ['camp','interface','audio','controls','graphics']){
 await run('q("#camp-tab-'+tab+'").click()');await shot(tab);
 if(tab==='camp')await run("q('#camp-backups').click();const backup=q('#field-kit-dialog[open]');ok(backup.textContent.includes('Export character backup'),'save menu');backup.querySelector('button').click()");
 if(tab==='audio')await run("ok(q('#master-volume').getBoundingClientRect().top<q('#music-volume').getBoundingClientRect().top,'master volume first');q('#audio-test').click();ok(q('#audio-test').textContent.includes('✓'),'sound indicator')");
 if(tab==='graphics')await run("const sample=q('#outline-sample'),initial=sample.toDataURL();q('#outline-width').value='0';q('#outline-width').dispatchEvent(new Event('change'));ok(initial!==sample.toDataURL(),'outline preview')");
 }
 await run("q('#close-settings').click();g.openInventory(p);p.ui.index=2;p.ui.notice='Item moved.';ui.draw(g,assets)");
 await shot('inventory-small');
 await run(`
 const labels=[...document.querySelectorAll('.equipment-slot-label')];
 ok(new Set(labels.map(b=>getComputedStyle(b).fontSize)).size===1,'equipment type');
 ok(q('.drop-stack')&&q('.inventory-help'),'stack and help');
 p.inventory[3]={type:'toy_train',qty:1};p.ui.index=3;ui.draw(g,assets);
 q('.inventory-workbench [data-mode=pack][data-index="3"]').showItemTooltip();
 const rule=q('.placement-rule');
 ok(rule&&rule.scrollHeight<=rule.clientHeight+1,'toy limit');
 `);
 await shot('toy');
 await run("p.ui.index=2;ui.draw(g,assets);g.message('Picked up supplies')");

 await resize(1152,720);await shot('inventory');
 await run(`
 const toast=q('#game-toast').getBoundingClientRect(),guide=q('.inventory-help').getBoundingClientRect();
 ok(toast.bottom<=guide.top||toast.top>=guide.bottom,'toast overlap');
 q('.preview-turn-right').click();ok(p.ui.previewDirection===1,'preview right');
 `);
 await run("p.ui=null;ui.draw(g,assets);q('#pause-button').click();q('#camp-tab-graphics').click();q('#audio-test').click()");
 await shot('audio-large');
 await run("q('#close-settings').click()");
 await resize(800,552);
 await run("window.selector=previewCharacterSelect();void 0");
 await shot('explorer');
 await run(`
 const actions=[...selector.lobby.nodes.get(selector.first.id).querySelectorAll('button')];
 const del=actions.findIndex(b=>b.textContent==='Delete'),choose=actions.findIndex(b=>b.textContent==='Choose');
 ok(choose>=0&&del-choose>=2,'separated delete');
 actions[del].click();ok(q('.delete-confirmation .lobby-focus').textContent==='Cancel','cancel selected');
 `);
 console.log('PASS backlog UI');
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
