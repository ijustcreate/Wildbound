const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const run=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,encoding:'utf8',timeout:150000});
 console.log(run.stdout||'',run.stderr||'',run.error||'');process.exit(run.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-lobby-train-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:800,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),120000);
 try{
  // Avoid a debugger breakpoint on startup: exercise the real lobby class in a disposable scene.
  await w.loadFile(path.join(__dirname,'..','index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('window.wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  console.log(JSON.stringify({result,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;
 const {Game}=await import('./src/core.mjs'),{PlayableLobby}=await import('./src/playable-lobby.mjs');
 const game=new Game(()=>.5,{deferWorld:true}),p=game.addPlayer('keyboard');
 game.persist=()=>{};p.profileId='toy-train-test-profile';
 const root=document.createElement('div');root.innerHTML='<div class="party-heading"><h1></h1></div><div class="party-help"></div><div id="player-slots"></div>';
 root.style.cssText='position:fixed;inset:0;z-index:9999';document.body.append(root);
 const lobby=new PlayableLobby({root,game:()=>game,profiles:{},start:()=>{},sound:()=>{}});
 lobby.canvas.style.cssText='position:fixed;inset:0;width:1280px;height:800px';
 lobby.state.sync([p]);
 const member=lobby.state.members.get(p.id),practice=lobby.practice;
 Object.assign(member,{spawned:true,panel:null,x:290,y:330,faceX:1,faceY:0});
 practice.stepPractice(.02,[p],lobby.state.members,{});
 let checks=0;const ok=(pass,name)=>{if(!pass)throw Error(name);checks++};
 const use=(x,y)=>{Object.assign(member,{x,y,faceX:1,faceY:0});game.openInventory(p);p.ui.panel='pack';p.ui.index=0;game.inventoryAction(p,'use');return p.ui.notice;};
 p.inventory[0]={type:'toy_train',qty:1};
 const before={x:p.x,y:p.y};
 ok(/clear patch/.test(use(970,300)),'Reject track crossing lobby boundary');
 ok(!practice.toyTrains?.length,'No blocked spawn');
 ok(/running for 30/.test(use(290,330)),'Place train in open lobby using real inventory action');
 const toy=practice.toyTrains[0];ok(toy.x===370&&toy.y===330,'Track placed using visible lobby coordinates');
 ok(p.x===before.x&&p.y===before.y&&p.inventory[0].qty===1&&!game.toyTrains?.length,'No real hero position or expedition state mutation');
 ok(/already running/.test(use(290,330))&&practice.toyTrains.length===1,'One active train per owned trinket');
 p.ui=null;lobby.draw();const on=lobby.canvas.toDataURL();practice.toyTrains=[];lobby.draw();const off=lobby.canvas.toDataURL();practice.toyTrains=[toy];
 ok(on!==off,'Actual lobby canvas paints train');
 const {miniSupport,carsAt}=await import('./src/miniature-railway.mjs');
 const car=carsAt(toy,toy.angle)[0];const a=practice.players.find(q=>q.id===p.id);
 Object.assign(member,{x:car.x-3,y:car.y});Object.assign(a,member,{groundHeight:19,jumpHeight:0});
 ok(miniSupport(practice,a)===19,'Lobby roof supplies ride support');
 const previous={x:a.x,y:a.y};practice.stepPractice(.05,[p],lobby.state.members,{});ok(toy.angle>0&&toy.remaining<30,'Real lobby tick animates and times train');
 ok(Math.hypot(a.x-previous.x,a.y-previous.y)>1&&miniSupport(practice,a)===19,'Player rides moving engine');
 game.openInventory(p);toy.remaining=.01;practice.stepPractice(.05,[p],lobby.state.members,{});ok(practice.toyTrains.length===0,'Train expires without consuming item');
 ok(p.inventory[0].qty===1,'Toy retained');
 p.ui=null;ok(/running for 30/.test(use(290,330)),'Toy reusable');lobby.reset();ok(!lobby.practice.toyTrains?.length&&p.inventory[0].qty===1,'Lobby reset clears temporary tracks and retains owned trinket');
 return {checks};
}
