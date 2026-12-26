const {webkit,devices}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const out=path.resolve(process.env.QA_OUTPUT||path.join(__dirname,'../test-output/inventory-portrait'));fs.mkdirSync(out,{recursive:true});
const base=process.env.QA_URL||'http://127.0.0.1:8866/index.html?tools=1';
const checks=[],errors=[];
const check=(name,condition,detail={})=>{checks.push({name,ok:!!condition,detail});if(!condition)throw Error(name+' '+JSON.stringify(detail));};
async function boot(b,mobile=true){
 const c=await b.newContext(mobile?{...devices['iPhone 13'],viewport:{width:390,height:844},hasTouch:true}:{viewport:{width:1280,height:720}});
 await c.route('**/*',r=>/\.(wav|mp3|ogg|flac|m4a|aac|mid|midi|opus|aif|aiff|oga|weba|wma)(\?|$)/i.test(r.request().url())||/assets\/(music|sfx|audio)\//i.test(r.request().url())?r.abort():r.continue());
 const p=await c.newPage();p.on('pageerror',e=>{errors.push(e.message);console.error('ERROR',e.message)});
 await p.addInitScript(({mobile})=>{localStorage.setItem('wildbound-sound','off');localStorage.setItem('wildbound-music-volume','0');localStorage.setItem('wildbound-touch-controls',mobile?'on':'off')},{mobile});
 await p.goto(base,{timeout:90000,waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.wildboundPolishTest?.playableLobby&&document.querySelector('#loading')?.classList.contains('done'),undefined,{timeout:120000});
 if(mobile&&await p.locator('[data-start-touch]').isVisible())await p.locator('[data-start-touch]').tap({timeout:15000});
 await p.evaluate(()=>{const a=wildboundPolishTest,g=a.game,p=g.players.find(v=>v.device==='keyboard')||g.addPlayer('keyboard','Inventory QA');a.profiles.assign(p,a.profiles.create('Thistle Portrait QA'));const l=a.playableLobby;l.sync();const m=l.state.members.get(p.id);m.spawned=true;l.close(p);p.inventory=Array.from({length:32},(_,i)=>i===30||i%6===2?null:{type:['sword','potion','boots','stick','torch','starter_sword'][i%6],qty:i%6===1?4:1});p.inventory[31]={type:'sword',qty:1};p.level=13;p.coins=1234;p.xp=341;g.openInventory(p);a.updateHud()});
 await p.waitForSelector('.inventory-workbench',{timeout:10000});await p.waitForTimeout(500);
 return {p,c};
}
const metrics=page=>page.evaluate(()=>{
 const x=document.querySelector('.inventory-workbench'),g=x.querySelector('.inventory-window .item-grid'),a=x.querySelector('.current-inventory-actions'),s=x.querySelector('.storage-layout'),h=x.querySelector('header'),close=x.querySelector('button[data-action="close"]'),gear=x.querySelector('.equipment-window');
 const box=n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
 const b=box(x),ab=box(a),sb=box(s),cb=box(close);
 const slots=[...g.querySelectorAll('button[data-mode]')].map(n=>({...box(n),index:+n.dataset.index,empty:n.classList.contains('empty-slot')}));
 const actions=[...a.children].map(n=>({...box(n),label:n.querySelector('.inventory-action-label')?.textContent,disabled:n.disabled}));
 const controls=[...h.querySelectorAll('button')].map(n=>({...box(n),label:n.textContent}));
 const equip=[...gear.querySelectorAll('button[data-slot]')].map(n=>({...box(n),slot:n.dataset.slot}));
 const inside=(r)=>r.x>=b.x-.1&&r.right<=b.right+.1&&r.y>=b.y-.1&&r.bottom<=b.bottom+.1;
 const v=x.ownerDocument.defaultView;
 return {
 title:document.title,view:[v.innerWidth,v.innerHeight],classes:x.className,panel:b,header:box(h),titleBox:box(h.querySelector('.inventory-heading-text')),close:cb,gear:box(gear),gearCount:equip.length,gearMinHeight:Math.min(...equip.map(n=>n.h)),grid:box(g),storage:sb,storageScroll:[s.scrollTop,s.scrollHeight,s.clientHeight,s.scrollWidth,s.clientWidth],
 columns:getComputedStyle(g).gridTemplateColumns.split(/\s+/).length,rows:getComputedStyle(g).gridTemplateRows,uiColumns:wildboundPolishTest.game.players[0].ui.inventoryColumns,
 slots,actions,actionBox:ab,actionScroll:[a.scrollWidth,a.clientWidth],controls,
 actionsContain:actions.every(inside),closeContained:inside(cb),gridRightFits:slots.every(n=>n.x>=sb.x-.1&&n.right<=sb.right+.1),
 allHeaderButtonsContain:controls.every(n=>inside(n)&&n.right<=cb.x+.1),page:document.body.className};
});
async function measurePortrait(page,width,height){
 await page.setViewportSize({width,height});await page.waitForFunction(({width,height})=>innerWidth===width&&innerHeight===height,{width,height},{timeout:10000});await page.waitForFunction(({width,height})=>{const r=document.querySelector(".inventory-workbench")?.getBoundingClientRect();return !!r&&Math.abs(r.width-(width-12))<=2&&Math.abs(r.height-(height-12))<=2;},{width,height},{timeout:12000});await page.waitForTimeout(500);
 const m=await metrics(page);console.log('METRICS',width,height,JSON.stringify({...m,slots:m.slots.map(s=>[s.index,s.w,s.h]),actions:m.actions.map(a=>[a.label,a.w,a.h])}));
 check('portrait '+width+'×'+height+' 32 full-sized backpack cells / six rows',m.columns===6&&m.uiColumns===6&&m.slots.length===32&&m.slots.every(s=>s.h>=43.5&&s.w>=38)&&m.gridRightFits,{rows:m.rows,columns:m.columns,uiColumns:m.uiColumns,min:[Math.min(...m.slots.map(s=>s.w)),Math.min(...m.slots.map(s=>s.h))]});
 check('portrait '+width+'×'+height+' all eight action buttons visible',m.actions.length===8&&m.actions.every(a=>a.h>=43.5&&a.w>=44)&&m.actionsContain&&m.actionScroll[0]<=m.actionScroll[1]+1,{actions:m.actions.map(a=>a.label),scroll:m.actionScroll,box:m.actionBox});
 check('portrait '+width+'×'+height+' header controls clear of close',m.allHeaderButtonsContain&&m.closeContained&&m.close.w>=43.5&&m.close.h>=43.5&&m.titleBox.w>=75,{controls:m.controls,title:m.titleBox,close:m.close});
 check('portrait '+width+'×'+height+' equipment compact and complete',m.gearCount===11&&m.gear.h<=215&&m.gearMinHeight>=35,{gear:m.gear,min:m.gearMinHeight});
 check('portrait '+width+'×'+height+' storage scroll only and panel contained',m.storageScroll[3]<=m.storageScroll[4]+1&&m.panel.y>=0&&m.panel.bottom<=height+.5&&m.panel.right<=width+.5,{storage:m.storageScroll,panel:m.panel});
 await page.screenshot({path:path.join(out,'final-'+width+'x'+height+'.png')});
 return m;
}
(async()=>{let b;try{
 b=await webkit.launch({headless:true,timeout:20000});
 const {p,c}=await boot(b,true);check('actual web game booted (iPhone WebKit)',await p.evaluate(()=>document.body.classList.contains('portrait-web-game')&&!!wildboundPolishTest.playableLobby));
 const m390=await measurePortrait(p,390,844);
 await measurePortrait(p,393,852);
 const m375=await measurePortrait(p,375,667);check('short phone scrolls rather than crushing bag rows',m375.storageScroll[1]>m375.storageScroll[2]+10,m375.storageScroll);
 // Use native inventory action (same controller/keyboard routes) to test the exact topology.
 const nav=await p.evaluate(()=>{const g=wildboundPolishTest.game,q=g.players[0],a=x=>g.inventoryAction(q,x);a('panel:pack');a('select:0');a('down');let down=q.ui.index;a('down');let second=q.ui.index;a('select:1');a('up');let gear=q.ui.panel,gearIndex=q.ui.index;a('down');return {down,second,gear,gearIndex,returnPanel:q.ui.panel,returnIndex:q.ui.index};});
 check('controller/native inventory down/up and gear bridge match visible six columns',nav.down===6&&nav.second===12&&nav.gear==='gear'&&nav.returnPanel==='pack'&&nav.returnIndex===1,nav);
 // Last row must remain reachable on a short phone; and scroll position stays
 // stable after native selection redraws. The chrome remains fixed.
 const last=p.locator('.inventory-window button[data-index="31"]'),empty=p.locator('.inventory-window button[data-index="30"]');
 await p.waitForTimeout(800);
 await p.evaluate(()=>{const scroll=document.querySelector('.portrait-inventory>.storage-layout');scroll.scrollTop=scroll.scrollHeight;});
 await p.waitForTimeout(400);await empty.tap();await p.waitForFunction(()=>wildboundPolishTest.game.players[0].ui.index===30&&!!document.querySelector('.inventory-window button[data-index="30"].selected'),undefined,{timeout:10000});await p.waitForTimeout(350);
 const selected=await metrics(p);check('empty slot in last row can be selected and remains on screen',selected.storageScroll[0]>0&&selected.slots.find(x=>x.index===30).bottom<=selected.storage.bottom+1,{scroll:selected.storageScroll,slot:selected.slots[30],storage:selected.storage});
 await last.tap();await p.waitForFunction(()=>wildboundPolishTest.game.players[0].ui.index===31&&!!document.querySelector('.inventory-window button[data-index="31"].selected'),undefined,{timeout:10000});await p.waitForTimeout(350);
 const chosen=await metrics(p);check('occupied final slot is selectable without clipping toolbar',chosen.slots[31].bottom<=chosen.storage.bottom+1&&chosen.actionsContain&&chosen.storageScroll[0]>0,{scroll:chosen.storageScroll,slot:chosen.slots[31]});
 await p.screenshot({path:path.join(out,'final-375-last-slot.png')});
 await p.locator('.current-inventory-actions button[data-action="use"]').tap();
 await p.waitForFunction(()=>wildboundPolishTest.game.players[0].equipment.hand1==='sword',{timeout:10000});
 check('actual Equip action equips sword from final slot',await p.evaluate(()=>wildboundPolishTest.game.players[0].equipment.hand1==='sword'));
 await p.locator('.inventory-workbench button[data-action="close"]').tap();
 await p.waitForFunction(()=>!document.querySelector('.inventory-workbench'),{timeout:10000});check('native close button exits inventory',await p.evaluate(()=>!wildboundPolishTest.game.players[0].ui));
 // Reopen from native game. The storage affordance must remain clickable.
 await p.evaluate(()=>{const g=wildboundPolishTest.game;g.openInventory(g.players[0])});await p.waitForSelector('.inventory-workbench');
 const storage=p.locator('button[data-action="storage-portal"]');check('storage portal available on phone',await storage.isVisible());await storage.tap();
 await p.waitForFunction(()=>!document.querySelector('.inventory-workbench'),{timeout:10000});check('storage portal button routes to native storage',await p.evaluate(()=>wildboundPolishTest.game.players[0].room!=null||wildboundPolishTest.game.portals.some(x=>x.owner===wildboundPolishTest.game.players[0].id)));
 await c.close();
 const {p:d,c:dc}=await boot(b,false);const desk=await metrics(d);
 check('desktop 1280×720 remains regular 8×4 layout',desk.uiColumns===8&&desk.columns===8&&desk.slots.length===32&&!desk.classes.includes('portrait-inventory')&&desk.slots.every(s=>s.w>20&&s.h>20),{columns:desk.columns,classes:desk.classes,uiColumns:desk.uiColumns});
 await d.screenshot({path:path.join(out,'final-desktop-1280x720.png')});
 await dc.close();
 check('no native renderer/page exceptions',errors.length===0,{errors});
 }catch(e){console.error('FAILED',e);process.exitCode=1;checks.push({name:'exception',ok:false,error:String(e)})}finally{fs.writeFileSync(path.join(out,'native-portrait-receipt.json'),JSON.stringify({passed:checks.filter(c=>c.ok).length,total:checks.length,checks,errors},null,2));console.log('RECEIPT',JSON.stringify({passed:checks.filter(c=>c.ok).length,total:checks.length,checks,errors}));await b?.close()}})();
