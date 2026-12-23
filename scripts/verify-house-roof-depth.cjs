
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output','roof-occlusion',base===root?'source':process.env.WILDBOUND_EXPECT_ROOF_BUG==='1'?'baseline':'packaged');
const {app,BrowserWindow}=require('electron');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-roof-depth-')));app.commandLine.appendSwitch('mute-audio');
const timeout=setTimeout(()=>app.exit(1),120000);
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1240,height:780,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await win.webContents.executeJavaScript('('+audit+')().catch(e=>({failure:e.stack}))');if(result.failure)throw Error(result.failure);const {images,...results}=result;
  for(const [key,img] of Object.entries(images))fs.writeFileSync(path.join(out,key+'.png'),Buffer.from(img.split(',')[1],'base64'));
  const report={base,...results,errors};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
  app.exit(errors.length||(process.env.WILDBOUND_EXPECT_ROOF_BUG==='1'?results.passed:!results.passed)?1:0);
 }catch(err){console.error(err.stack,errors);app.exit(1)}finally{clearTimeout(timeout)}
});
async function audit(){
 const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(raf);window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs');
 const {wildHomestead}=await import('./src/wild-homestead-layout.mjs'),{visibleRoofGeometry}=await import('./src/house-roof.mjs');
 const {defaultHouse}=await import('./src/house-design.mjs');
 const {growthScale}=await import('./src/strange-mushroom.mjs');
 const tools=wildboundPolishTest,images={},checks=[];
 const check=(name,pass,details)=>checks.push({name,pass:!!pass,details});
 const canvas=document.getElementById('game-canvas');tools.show('play');
 const newGame=(deferWorld=true)=>{const g=new Game(()=>.5,{deferWorld}),p=g.addPlayer('keyboard','Roof QA');g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;return {g,p}};
 function suite(g,p,house,key){
  const floor=house.floors.filter(f=>f.w>=180&&f.h>=130).sort((a,b)=>b.w*b.h-a.w*a.h)[0];
  if(!floor)throw Error('No suitable main house floor');
  const front=floor.y+floor.h,x=floor.x+floor.w/2,center={x,y:front-25,zoom:1.65};
  let rv=house.vehicles.find(v=>v.kind==='rv');
  if(!rv){rv={id:'qa-rv',kind:'rv',x,y:front+75,w:96,h:190,heading:0,hp:100,occupiable:true,seats:{}};house.vehicles.push(rv);}
  const renderer=new Renderer(canvas,tools.assets);renderer.dynamicShadows=false;tools.renderer=renderer;tools.game=g;
  Object.assign(g,{time:16,weather:null,sky:{elapsed:120,days:0,phase:'day'},explored:new Set(Array.from({length:2500},(_,i)=>i)),visionEnabled:false});
  const roof=()=>visibleRoofGeometry({house,players:g.players,sky:g.sky,time:g.time}).find(o=>o.floor===floor);
  function place(x,y,scale=1){
   Object.assign(p,{x,y,room:null,hp:100,trainGround:0,trainVisualLift:0,groundHeight:0,jumpHeight:0,jumpVelocity:0,vehicleId:null,vehicleSeat:null,trainRide:null,swimming:false,underBridge:false,trainDeck:false,invuln:999,ui:null,moving:false,walking:false,faceX:0,faceY:-1,field:scale===2?{...p.field,mushroomRemaining:12}:{...p.field,mushroomRemaining:0}});
   if(g.trainTest){g.trainTest.previous.clear();g.trainTest.preparing=false;g.trainTest.noticeUntil=0}
  }
  const ctx=renderer.ctx,draw=ctx.drawImage.bind(ctx),paint=renderer.animator.draw.bind(renderer.animator);
  let sequence=[],subject='rv';
  ctx.drawImage=function(img,...args){
   const target=roofGeom?.bounds;
   if(target&&args.length===2&&args[0]===target.x&&args[1]===target.y&&img.width===Math.ceil(target.w)&&img.height===Math.ceil(target.h))sequence.push('roof');
   const size=Math.ceil(Math.max(rv.w||96,rv.h||144)*2+64);
   if(args.length===2&&img.width===size&&img.height===size&&args[0]===Math.round(rv.x)-Math.floor(size/2)&&args[1]===Math.round(rv.y)-Math.floor(size*.65))sequence.push('rv');
   return draw(img,...args);
  };
  renderer.animator.draw=function(c,actor,...args){
   if(actor.id===p.id&&c===ctx)sequence.push('hero');
   return paint(c,actor,...args);
  };
  let roofGeom;
  function shot(name,order,region=center){
   roofGeom=roof();renderer.trainScene=null;renderer.cameraOverride=g.trainTest?region:null;
   renderer.camera={x:region.x,y:region.y,zoom:region.zoom};
   sequence=[];
   const a=performance.now();renderer.draw(g,0);const ms=performance.now()-a;
   images[key+'-'+name]=canvas.toDataURL();
   if(order){const [first,last]=order;check(key+' '+name,sequence.includes(first)&&sequence.includes(last)&&sequence.lastIndexOf(first)<sequence.lastIndexOf(last),{sequence,ms,roof:!!roofGeom,scale:growthScale(p),floor,rv:{x:rv.x,y:rv.y}})}
   else check(key+' '+name,!sequence.includes('roof'),{sequence,ms,cutaway:!roofGeom});
  }
  place(x+105,front+84);Object.assign(rv,{x,y:front+70,heading:0,seats:{},sink:0});shot('rv-front',['roof','rv']);
  place(x+105,floor.y-92);Object.assign(rv,{x,y:floor.y-44,heading:Math.PI,seats:{},sink:0});shot('rv-behind',['rv','roof'],{x,y:floor.y,zoom:1.65});
  Object.assign(rv,{x:x+950,y:front+800,seats:{}});
  place(x,front+13,2);shot('giant-front',['roof','hero']);check(key+' giant growth active',growthScale(p)===2);
  place(x,floor.y-12,2);shot('giant-behind',['hero','roof'],{x,y:floor.y,zoom:1.65});
  place(x,front+13,1);shot('normal-front',['roof','hero']);
  place(x,floor.y+floor.h/2,1);shot('interior-cutaway',null,{x,y:floor.y+floor.h/2,zoom:1.45});
  // Real movement control keeps the adult actor on the ground, roof ownership unchanged.
  place(x,front+32,1);const before=p.x;g.update(.05,{keyboard:{x:1,y:0}});check(key+' normal real movement',p.x>before);
 }
 const a=newGame(),enter=enterWildLands(a.g,{persistent:true,homeStart:true,finalGame:true});if(!enter.ok)throw Error('Unable to enter Maple/Wilds');
 const d=a.g.trainTest.design,house=wildHomestead(d);suite(a.g,a.p,house,'maple');
 const b=newGame(false);Object.assign(b.g,{house:defaultHouse(),generatedEnvironment:'house',environment:'house',phase:'play',openingBoard:false,enemies:[],scenery:[],portals:[]});
 b.g.blocked=()=>false;suite(b.g,b.p,b.g.house,'classic');
 return {passed:checks.every(c=>c.pass),checks,images};
}




