const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const base=path.resolve(process.env.WILDBOUND_VERIFY_APP||path.join(__dirname,'..'));const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-scooby-shore-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1240,height:800,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),150000);
 try{
  await w.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');const out=path.join(__dirname,'..','test-output','scooby-shore',process.env.WILDBOUND_VERIFY_TAG||'candidate');fs.mkdirSync(out,{recursive:true});
  for(const [name,img]of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(img.split(',')[1],'base64'));
  delete result.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({base,...result,errors},null,2));console.log(JSON.stringify({base,...result,errors}));clearTimeout(timer);app.exit(errors.length||result.failure?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 await wildboundBoot.ready;
 const requestFrame=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(resolve=>requestFrame(resolve));window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs'),{mysteryVisitors}=await import('./src/mystery-inc.mjs'),{wildLandsSurface,wildLandsGround}=await import('./src/wild-lands-world.mjs'),{trainWorldBlocked,trainPrompt}=await import('./src/train-test.mjs'),{greywakeShoreAt,drawGreywakeShore}=await import('./src/wild-mountain-shore.mjs');
 const tools=wildboundPolishTest,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Shore scout');
 g.start();g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;tools.game=g;
 enterWildLands(g,{persistent:true});const t=g.trainTest,d=t.design;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];tools.show('play');if(g.sky)g.sky.elapsed=120;
 const canvas=document.getElementById('game-canvas'),renderer=new Renderer(canvas,tools.assets);tools.renderer=renderer;
 const images={},checks=[],samples={};const expect=(v,name)=>{if(!v)throw Error(name);checks.push(name)};
 const set=(x,y)=>Object.assign(p,{x,y,trainGround:0,trainVisualLift:0,groundHeight:0,jumpHeight:0,jumpVelocity:0,swimming:wildLandsSurface(d,x,y)==='water',diveDepth:0,underBridge:false,trainDeck:false,invuln:999,ui:null,moving:false});
 const shot=(name,x,y,zoom)=>{set(x,y);t.noticeUntil=0;renderer.trainScene=null;renderer.cameraOverride={x,y,zoom};renderer.draw(g,.05,{sealCapture:true});images[name]=canvas.toDataURL()};
 const gang=mysteryVisitors(g);expect(gang.length===5,'All five visitors on surface');samples.gang=gang.map(n=>({id:n.id,x:n.x,y:n.y,surface:wildLandsSurface(d,n.x,n.y),ground:wildLandsGround(d,n.x,n.y),blocked:trainWorldBlocked(g,n.x,n.y,8,false,true)}));
 expect(samples.gang.every(n=>n.surface==='grass'&&n.ground==='beach'&&!n.blocked),'All five visitors have dry unblocked feet'); shot('01-gang',16860,8340,.96);shot('02-coast-wide',16875,8360,.52);shot('03-west-beach',16140,8160,.80);shot('04-east-beach',17400,8380,.80);
 samples.profile=[];for(let x=16320;x<=17600;x+=80){let last=null;const transitions=[];for(let y=7950;y<=8600;y+=2){const s=wildLandsSurface(d,x,y)+'/'+greywakeShoreAt(x,y);if(s!==last){transitions.push([y,s]);last=s}}samples.profile.push({x,transitions})}
 const shaggy=gang.find(n=>n.id==='shaggy');set(shaggy.x,shaggy.y+15);expect(trainPrompt(g,p).includes('SHAGGY'),'Shaggy remains interactive');
 set(16880,8380);const seen=new Set();for(let i=0;i<110;i++){g.update(.05,{keyboard:{x:0,y:1}});seen.add(wildLandsSurface(d,p.x,p.y))}samples.swimCrossing={x:p.x,y:p.y,seen:[...seen]};expect(seen.has('shallow')&&seen.has('water')&&p.swimming,'Actual walking to shallow then swimming');
 const returnSeen=new Set();for(let i=0;i<150;i++){g.update(.05,{keyboard:{x:0,y:-1}});returnSeen.add(wildLandsSurface(d,p.x,p.y));if(returnSeen.has('grass')&&!p.swimming)break}expect(returnSeen.has('shallow')&&returnSeen.has('grass')&&!p.swimming,'Swimming back to dry sand succeeds');
 // Warm static shore raster draws only; actual full-frame timing would be
 // sensitive to other agents and unrelated streaming workloads.
 const bench=document.createElement('canvas');bench.width=1240;bench.height=800;const c=bench.getContext('2d'),bounds={left:16240,top:7960,right:17480,bottom:8760};c.translate(-bounds.left,-bounds.top);
 drawGreywakeShore(c,bounds); const times=[];for(let i=0;i<120;i++){const t0=performance.now();drawGreywakeShore(c,bounds);times.push(performance.now()-t0)}times.sort((a,b)=>a-b);samples.cachedSandCpuMs={median:times[60],p95:times[114],count:times.length};
 return {images,checks,samples}
}