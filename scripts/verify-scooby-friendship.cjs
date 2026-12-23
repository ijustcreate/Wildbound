const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-scooby-friendship-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:390,height:720,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),120000);
 try{
  await w.loadFile(path.join(__dirname,'..','index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  console.log(JSON.stringify({result,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {trainPrompt,trainInteraction}=await import('./src/train-test.mjs');
 const {mysteryVisitors}=await import('./src/mystery-inc.mjs');
 const {npcDialoguePanel}=await import('./src/npc-dialogue-ui.mjs');
 const {give,count}=await import('./src/items.mjs');
 const {ownsScooby}=await import('./src/scooby-pet.mjs');
 const {tickHunterPets}=await import('./src/hunter-pets.mjs');
 const {drawHunterPet}=await import('./src/hunter-pet-render.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Friendship test');g.start();g.persist=()=>{};g.onSound=()=>{};
 g.spriteLibrary=wildboundPolishTest.assets.library;
 enterWildLands(g,{persistent:true});g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.enemies=[];
 (p.npcQuests??={}).scoobyPet={active:false,hp:79};g.update(.016,{keyboard:{}});
 const checks=[],ok=(label,value)=>{if(!value)throw Error(label);checks.push(label);};
 const panel=document.createElement('div');document.body.append(panel);
 const button=(label,id,handler)=>{const b=document.createElement('button');b.textContent=label;b.id=id;b.onclick=handler;return b};
 const show=()=>{panel.replaceChildren();npcDialoguePanel(panel,g,p,button);};
 const click=label=>{const b=[...panel.querySelectorAll('.npc-dialogue-choice')].find(b=>b.textContent.includes(label));if(!b)throw Error('Missing '+label);b.click();showIfOpen()};
 const showIfOpen=()=>{if(p.ui)show();else panel.replaceChildren();};
 const gang=mysteryVisitors(g),dog=gang.find(n=>n.dog),shaggy=gang.find(n=>n.id==='shaggy');
 const at=(a)=>Object.assign(p,{x:a.x,y:a.y+15,ui:null,room:null,trainRide:null,jumpHeight:0,swimming:false});
 at(shaggy);ok('unfed Shaggy does not offer whistle',trainInteraction(g,p));show();ok('no offer',!panel.textContent.includes('I would love'));click('Good luck');
 at(dog);ok('actual Scooby prompt',trainPrompt(g,p).includes('SCOOBY')&&trainInteraction(g,p));show();ok('no lost whistle or snack choice without item',!panel.textContent.includes('lost your whistle')&&!panel.textContent.includes('Give Scooby a Scooby Snack'));click('Good luck');
 give(p.inventory,'scooby_snack');at(dog);trainInteraction(g,p);show();click('Give Scooby a Scooby Snack');ok('consumed exactly one snack, no whistle yet',count(p,'scooby_snack')===0&&count(p,'scooby_whistle')===0&&!ownsScooby(p));ok('happy Scooby dialogue and visual state',panel.textContent.includes('friend')&&mysteryVisitors(g).find(n=>n.dog)?.heartTime>0);click('Good luck');
 at(shaggy);ok('Shaggy prompt',trainPrompt(g,p).includes('SHAGGY')&&trainInteraction(g,p));show();ok('Shaggy notices new friendship',panel.textContent.includes('really likes you'));click('I would love');ok('whistle from Shaggy only and existing health',count(p,'scooby_whistle')===1&&ownsScooby(p)&&p.scoobyPet.hp===79);click('Good luck');
 const pet=p.scoobyPet;pet.heartTime=0;
 Object.assign(p,{x:shaggy.x-92,y:shaggy.y});Object.assign(pet,{x:p.x-40,y:p.y});
 let greeted=false;for(let i=0;i<250;i++){g.time+=.02;tickHunterPets(g,.02);if(pet.heartTime>0){greeted=true;break}}
 ok('actual companion reaches Shaggy with heart',greeted&&Math.hypot(pet.x-shaggy.x,pet.y-shaggy.y)<40);
 const c=document.createElement('canvas');c.width=c.height=180;const ctx=c.getContext('2d'),paint=(heart)=>{ctx.clearRect(0,0,180,180);drawHunterPet(ctx,{...pet,x:90,y:110,heartTime:heart},p,g.time);return ctx.getImageData(0,0,180,180).data;};
 const happy=paint(pet.heartTime),quiet=paint(0);ok('native heart appears above pet',happy.some((v,i)=>v!==quiet[i]));
 return checks;
}
