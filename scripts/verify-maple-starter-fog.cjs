const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{app,BrowserWindow}=require('electron');
const root=path.resolve(__dirname,'..'),base=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const baseline=process.argv.includes('--baseline');
const output=path.join(root,'test-output','maple-starter-fog',baseline?'baseline':'candidate');
fs.mkdirSync(output,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-maple-fog-')));
app.commandLine.appendSwitch('mute-audio');
const timer=setTimeout(()=>app.exit(1),150000);
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1240,height:780,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message)});
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  const {images,...result}=await win.webContents.executeJavaScript('('+survey+')('+baseline+')');
  for(const [name,image] of Object.entries(images))fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(image.split(',')[1],'base64'));
  const report={base,...result,errors};fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
  app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);app.exit(1)}finally{clearTimeout(timer)}
});
async function survey(baseline){
 await wildboundBoot.ready;
 const tools=wildboundPolishTest;
 const [{Game},{Renderer},{enterWildLands},mountain,{court,onCourt,offCourt},{northernMistDepth,drawHouseMist,drawMistDepth,wardBlocks,homesteadWard},mapleArt]=await Promise.all([
 import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/wild-mountain-layout.mjs'),
 import('./src/maple-court.mjs'),import('./src/final-expedition.mjs'),import('./src/maple-court-art.mjs')]);
 const requestFrame=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(r=>requestFrame(r));
 window.Worker=undefined;
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Fog Scout');
 g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;tools.game=g;
 const entered=enterWildLands(g,{persistent:true,homeStart:true,finalGame:true});
 if(!entered.ok)throw Error('Could not start real Maple expedition');
 tools.show('play');const canvas=document.getElementById('game-canvas'),renderer=new Renderer(canvas,tools.assets);
 tools.renderer=renderer;
 const t=g.trainTest,checks=[],images={},metrics={};
 const check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label)};
 check(onCourt(t),'Native final game starts inside Maple');
 const place=(x,y)=>{
  const z=mountain.mountainHeight(t.design,x,y);
  Object.assign(p,{x,y,trainGround:z,trainVisualLift:z,groundHeight:0,jumpHeight:0,jumpVelocity:0,swimming:false,underBridge:false,trainDeck:false,invuln:999,ui:null,moving:false,faceX:0,faceY:1});
  delete p.mountainDescent;
  t.finalGame.last[p.id]={x,y};t.preparing=false;t.noticeUntil=0;t.previous.clear();t.time=110;
  if(g.sky)g.sky.elapsed=120;
  g.update(.016,{keyboard:{}});
 };
 const ctx=renderer.ctx,oldFill=ctx.fill.bind(ctx),oldDraw=renderer.animator.draw.bind(renderer.animator);
 let order=[];
 ctx.fill=function(...args){
  if(args[0] instanceof Path2D&&args[1]==='evenodd')order.push('ring');
  return oldFill(...args);
 };
 renderer.animator.draw=function(c,a,...args){if(a.id===p.id)order.push('player');return oldDraw(c,a,...args)};
 const choose=(name,x,y)=>{
  place(x,y);
  renderer.trainScene=null;
  renderer.cameraOverride={x,y:y-12,zoom:1.3};
  renderer.draw(g,.016,{sealCapture:true});
  order=[];renderer.draw(g,.016,{sealCapture:true});
  images[name]=canvas.toDataURL();
  check(order.includes('player'),'actual player rendered at '+name);
  if(!baseline){
   const count=order.filter(s=>s==='ring').length,player=order.indexOf('player');
   if(name==='north')check(order.slice(0,player).includes('ring')&&!order.slice(player+1).includes('ring')&&count===4,'north curtain rendered before player; empty foreground pass culled '+JSON.stringify(order));
   if(name==='south'||name==='west'||name==='east')check(order.indexOf('ring')>player&&count===4,name+' mist rendered after player '+JSON.stringify(order));
   if(name==='interior')check(count===0,'No fog render at interior');
  }
  const samples=[];for(let n=0;n<18;n++){const before=performance.now();renderer.draw(g,.016,{sealCapture:true});samples.push(performance.now()-before);}
  samples.sort((a,b)=>a-b);metrics[name]={median:samples[9],p95:samples[17],order:order.slice(0,20)};
 };
 const cx=(court.left+court.right)/2,cy=(court.top+court.bottom)/2;
 // Player feet 12 units from rectangular limit; body overlaps fog north of it.
 choose('north',court.left+23*14,court.top+12);
 choose('south',court.left+139*14,court.bottom-12);
 choose('west',court.left+12,cy);
 choose('east',court.right-12,cy);
 choose('interior',cx,cy);
 check(wardBlocks(t,cx,court.top-1,8)&&offCourt(cx,court.top-1,8),'north collision remains at existing boundary');
 check(wardBlocks(t,court.right+1,cy,8)&&!wardBlocks(t,cx,cy,8),'side collision and open interior unchanged');
 const b={left:cx-300,right:cx+300,top:court.top-200,bottom:court.top+200};
 if(!baseline)check(northernMistDepth(t,b)===court.top,'north curtain real world depth equals boundary');
 check(northernMistDepth(t,{...b,top:cy-100,bottom:cy+100})===null,'north depth culled when not visible');
 // Direct fog-layer draws in the same native canvas at matching world bounds.
 const c=document.createElement('canvas');c.width=780;c.height=550;const pen=c.getContext('2d');
 const sample={left:cx-300,right:cx+300,top:court.top-212,bottom:court.top+212};
 const renderFog=()=>{
  pen.setTransform(1.3,0,0,1.3,-sample.left*1.3,-sample.top*1.3);
  if(baseline)mapleArt.drawCourtEdge(pen,sample);else{
   drawHouseMist(pen,t,sample,'north');drawMistDepth(pen,t,sample,'north');drawHouseMist(pen,t,sample,'foreground');drawMistDepth(pen,t,sample,'foreground');
  }
 };
 for(let k=0;k<8;k++)renderFog();
 const f=[];for(let k=0;k<120;k++){t.time=110+k/60;let s=performance.now();renderFog();f.push(performance.now()-s);}
 f.sort((a,b)=>a-b);metrics.fogCpu={median:f[60],p95:f[114]};
 if(!baseline){
  // Opaque dark exterior and no repeated dashes: inspect shared actual fog pixels.
  const alpha=new Set();for(let y=185;y<310;y++)for(let x=60;x<720;x+=4)alpha.add(pen.getImageData(x,y,1,1).data[3]);
  check(alpha.size>6,'Native fog contour has multiple opacity bands');
 }
 // Existing house ward keeps its same north-depth semantics.
 t.finalGame.neighborhood=false;
 const h=homesteadWard;
 check(northernMistDepth(t,{left:h.left,right:h.right,top:h.top-20,bottom:h.top+20})===h.top,'Original house ward still uses north depth');
 t.finalGame.opened=true;
 check(northernMistDepth(t,b)===null,'Opened Wilds disables start mist');
 return {checks,metrics,images};
}


