const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const run=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000});
 console.log(run.stdout||'');console.error(run.stderr||'');process.exit(run.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-maple-summons-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const checks=await w.webContents.executeJavaScript(`(async()=>{
   window.requestAnimationFrame=()=>0;window.Worker=undefined;
   const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
   const {enterWildLands}=await import('./src/wild-lands.mjs');
   const {X,Y,cottages,onCourt}=await import('./src/maple-court.mjs');
   const {hovercarsFor,tickHovercarPlayer}=await import('./src/museum-hovercar.mjs');
   const {recruitScooby,activeScoobyPet}=await import('./src/scooby-pet.mjs'),{hunterPets,tickHunterPets}=await import('./src/hunter-pets.mjs'),{mysteryMachineScoobyPassenger,drawMysteryMachine}=await import('./src/mystery-machine-art.mjs');
   const {mapleVehicleFree}=await import('./src/portable-vehicle-ground.mjs'); const {courtMaterial}=await import('./src/maple-ground.mjs');
   const {drawTrainTest}=await import('./src/train-world-art.mjs');
   const a=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Vehicle test');
   g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=a.library;
   const checks=[],ok=(label,value)=>{if(!value)throw Error(label);checks.push(label)};
   ok('normal Maple entry',enterWildLands(g,{persistent:true,homeStart:true,finalGame:true}).ok&&onCourt(g.trainTest));
   const put=(x,y)=>Object.assign(p,{x,y,faceX:1,faceY:0,room:null,trainRide:null,pirateRide:null,broomMount:null,wingHover:false,trainDeck:false,swimming:false,vehicleId:null,jumpHeight:0});
   const use=i=>{p.ui={panel:'pack',index:i};g.inventoryAction(p,'use')};
   const key='mystery_machine_key',brief='futuristic_briefcase';
   p.inventory[0]={type:key,qty:1};p.inventory[1]={type:brief,qty:1};
   put(X(100),Y(70));use(0);
   let van=hovercarsFor(g).find(v=>v.carryItem===key);
   ok('road summons owned van with key retained',van&&p.inventory[0]?.type===key&&van.scene==='maple:surface');
   ok('safe full footprint',mapleVehicleFree(g,p,van,van.heading,van.w,van.h));
   const canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(canvas);
   const renderer=new Renderer(canvas,a);renderer.dynamicShadows=false;
   renderer.cameraOverride={x:van.x,y:van.y,zoom:1};renderer.trainScene=null;
   let vanPaint=0;const fill=renderer.ctx.fill.bind(renderer.ctx),rect=renderer.ctx.fillRect.bind(renderer.ctx); const accents=new Set(['#429eb6','#68bfd2','#8fb94c','#e77f33']); renderer.ctx.fill=(...args)=>{if(accents.has(renderer.ctx.fillStyle))vanPaint++;return fill(...args)}; renderer.ctx.fillRect=(...args)=>{if(accents.has(renderer.ctx.fillStyle))vanPaint++;return rect(...args)};drawTrainTest(renderer,g,.016);
   ok('van visible in real scene',hovercarsFor(g).includes(van)&&vanPaint>0);
   put(van.x+20,van.y);p.inventory[5]={type:'scooby_snack',qty:1};ok('recruit real Scooby near van',recruitScooby(g,p));const dog=p.scoobyPet;
   ok('can board van',tickHovercarPlayer(g,p,{},true,0)&&p.vehicleId===van.id);
   ok('no ground Scooby and one window passenger',!hunterPets(g).includes(dog)&&!activeScoobyPet(p)&&mysteryMachineScoobyPassenger(van,g,'front')===dog);
   const art=document.createElement('canvas');art.width=art.height=240;const ac=art.getContext('2d');
   let visibleAngles=0;for(let i=0;i<8;i++){
    const copy={...van,x:120,y:150,heading:i*Math.PI/4};
    const draw=()=>{ac.clearRect(0,0,240,240);drawMysteryMachine(ac,g,copy);return ac.getImageData(0,0,240,240).data;};
    const boarded=draw();dog.mysteryMachineAboard=false;const empty=draw();dog.mysteryMachineAboard=true;
    if(boarded.some((value,j)=>value!==empty[j]))visibleAngles++;
   }
   ok('native van window art changes with Scooby aboard',visibleAngles>0);
   ok('can drive van',tickHovercarPlayer(g,p,{x:0,y:-1,attack:true},false,.016));
   tickHunterPets(g,.016);ok('Scooby stays out of world AI while driving',!hunterPets(g).includes(dog)&&dog.attack===0);van.speed=0;ok('can dismount van',tickHovercarPlayer(g,p,{},true,0)&&!p.vehicleId);ok('same Scooby returns to ground on exit',activeScoobyPet(p)===dog&&hunterPets(g).includes(dog)&&Math.hypot(dog.x-p.x,dog.y-p.y)<=40.01);
   put(van.x+20,van.y);use(0);ok('park without consuming key',!hovercarsFor(g).includes(van)&&p.inventory[0]?.type===key);
   put(X(100),Y(90));ok('lawn is grass',courtMaterial(p.x,p.y)==='grass');use(0);van=hovercarsFor(g).find(v=>v.carryItem===key);ok('lawn summons van',van);put(van.x+20,van.y);use(0);put(X(94),Y(85));ok('sidewalk paving',courtMaterial(p.x,p.y)==='stone');use(0);van=hovercarsFor(g).find(v=>v.carryItem===key);ok('paving summons van',van);put(van.x+20,van.y);use(0);put(X(100),Y(70));use(1);ok('hover requires fuel',p.inventory[1]?.type===brief&&!hovercarsFor(g).some(v=>v.carryItem===brief));
   p.inventory[2]={type:'magic_essence',qty:4};use(1);
   ok('hover briefcase consumed only on successful spawn',p.inventory[1]?.type!==brief&&hovercarsFor(g).some(v=>v.carryItem===brief)); const hover=hovercarsFor(g).find(v=>v.carryItem===brief);let hoverPaint=0;renderer.ctx.fillRect=(x,y,w,h)=>{if(['#365863','#5baabd','#e4d9b5'].includes(renderer.ctx.fillStyle)&&Math.abs(x-hover.x)<100&&Math.abs(y-hover.y)<100)hoverPaint++;return rect(x,y,w,h)};renderer.cameraOverride={x:hover.x,y:hover.y,zoom:1};renderer.trainScene=null;drawTrainTest(renderer,g,.016);ok('hover car art visible in native scene',hoverPaint>0);
   put((cottages[0].left+cottages[0].right)/2,(cottages[0].top+cottages[0].front)/2);use(0);
   ok('cottage interior rejects van',!hovercarsFor(g).some(v=>v.carryItem===key));
   put(X(100),Y(70));use(0);van=hovercarsFor(g).find(v=>v.carryItem===key);
   ok('van recalled in Maple',van);
   g.trainTest.finalGame.opened=true;
   ok('Maple objects absent from expedition scene',!hovercarsFor(g).includes(van)&&!hovercarsFor(g).some(v=>v.carryItem===brief));
   put(X(100),Y(70));use(0);
   ok('same owner recalls van across scenes, no duplicate',(g.relicHovercars||[]).filter(v=>v.carryItem===key).length===1);
   return checks;
  })()`);
  console.log(JSON.stringify({checks,errors}));app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);app.exit(1)}
});
