const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:240000,windowsHide:true});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-dry-supply-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),210000);
 try{
  await w.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','dry-supplies');fs.mkdirSync(output,{recursive:true});
  for(const shot of result.images)fs.writeFileSync(path.join(output,shot.name+'.png'),Buffer.from(shot.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,result:result.stats,images:result.images.map(i=>i.name),errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {syncStationAssets}=await import('./src/railway-station.mjs'),{wildHomestead}=await import('./src/wild-homestead-layout.mjs');
 const {wildBoardCards}=await import('./src/wild-board-cards.mjs'),{beginBoardEncounter}=await import('./src/wild-board-encounters.mjs');
 const {drySupplyInside}=await import('./src/dry-supply-event.mjs'),{trainPrompt}=await import('./src/train-test.mjs');
 const g=new Game(()=>.31,{deferWorld:true}),p=g.addPlayer('keyboard','Crate tester');g.persist=g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true,homeStart:true});g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);syncStationAssets(g);
 const h=wildHomestead(g.trainTest.design),s=g.trainTest.homesteadBoard={pawns:[{id:p.id,device:p.device,name:p.name,color:p.color,hp:p.hp,progress:0,boardProgress:0,rolls:0}],turnOrder:[p.id],locked:true,turn:0,round:1,rollCooldown:0,event:null};
 const q=beginBoardEncounter(g,s,wildBoardCards.find(c=>c.id==='wild-6'),{x:p.x,y:p.y},p.id,{x:p.x,y:p.y}),crates=q.drySupplies.crates;
 const c=document.createElement('canvas');c.width=960;c.height=700;document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 const checks=[],images=[],stats={},ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 const tick=(n=1,input={})=>{for(let i=0;i<n;i++)g.update(.05,{keyboard:input});};
 const press=()=>{tick(1,{interact:true});tick();};
 const capture=(name,x=p.x,y=p.y)=>{r.cameraOverride={x,y,zoom:1};r.trainScene=null;r.draw(g,.016);images.push({name,data:c.toDataURL('image/png')});};
 const walk=(axis,to)=>{for(let i=0;i<120&&Math.abs(p[axis]-to)>5;i++){tick(1,{[axis]:Math.sign(to-p[axis])});}if(Math.abs(p[axis]-to)>9)throw Error('Actual walking blocked '+axis+' '+p[axis]+'→'+to+' / '+JSON.stringify([p.x,p.y]));tick();};
 ok('exactly three unlocked-independent crate entities outside',crates.length===3&&crates.every(c=>!drySupplyInside(h,c.x,c.y)&&!g.blocked(c.x,c.y,10)&&!c.opened)&&!q.drySupplies.unlocked);
 const door=h.doors.find(d=>d.x===8182&&d.y===7354),doorX=door.x+door.w/2,outerY=crates[0].y+21;
 Object.assign(p,{x:crates[0].x,y:outerY,faceX:0,faceY:-1,hp:100,invincible:true});
 capture('01-three-outside',doorX,outerY-20);
 const startCoins=p.coins||0,startPotions=(p.inventory||[]).filter(i=>i?.type==='potion').reduce((n,i)=>n+i.qty,0);
 for(let i=0;i<3;i++){
  const crate=crates[i];
  if(i>0){walk('y',outerY);walk('x',crate.x);}
  ok('real crate '+(i+1)+' prompt shows pickup',trainPrompt(g,p).includes('PICK UP CRATE'));
  press();ok('real input picks crate '+(i+1),crate.carrier===p.id&&p.carryingItem==='dry_supply_crate');
  if(i===0)capture('02-held-crate',p.x,p.y);
  walk('x',doorX);walk('y',7408);
  if(!door.open){ok('door input remains accessible while carrying',trainPrompt(g,p).includes('OPEN DOOR'));press();ok('actual door opens with crate still held',door.open&&crate.carrier===p.id);}
  walk('y',7290-i*45);
  ok('physically carried through threshold rather than marker teleport',p.y<7370&&crate.carrier===p.id);
  press();ok('explicit set down '+(i+1)+' on ground inside',crate.carrier==null&&drySupplyInside(h,crate.x,crate.y)&&!p.carryingItem);
  ok('unlock only once all three simultaneously inside',q.drySupplies.unlocked===(i===2)&&q.drySupplies.secured===i+1);
  if(i===0)capture('03-one-locked-inside',doorX,7260);
 }
 capture('04-all-unlocked',doorX,7220);
 for(const crate of crates.slice().reverse()){
  walk('y',crate.y-10);walk('x',crate.x);
  ok('actual open prompt',trainPrompt(g,p).includes('OPEN DRY SUPPLIES'));
  press();ok('crate reward taken exactly once',crate.opened);
  if(!q.done){const beforeCoins=p.coins,beforePotion=p.inventory.filter(i=>i?.type==='potion').reduce((n,i)=>n+i.qty,0);press();ok('repeat does not duplicate reward',p.coins===beforeCoins&&p.inventory.filter(i=>i?.type==='potion').reduce((n,i)=>n+i.qty,0)===beforePotion);}
 }
 tick(2);const gold=crates.filter(c=>c.reward.type==='gold').reduce((n,c)=>n+c.reward.qty,0),potions=crates.filter(c=>c.reward.type==='potion').length;
 stats.gold=p.coins-startCoins;stats.potions=p.inventory.filter(i=>i?.type==='potion').reduce((n,i)=>n+i.qty,0)-startPotions;
 ok('real rewards total exact crate contents',stats.gold===gold&&stats.potions===potions);
 ok('all crates opened completes event once',q.done&&s.treasureMarks===1&&!s.quests.some(z=>z.group===q.group));
 capture('05-complete',doorX,7220);
 return {checks,images,stats};
}

