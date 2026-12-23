const {app,BrowserWindow}=require('electron');
const {mkdirSync,mkdtempSync,writeFileSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const base=path.resolve(__dirname,'..'),output=path.join(base,'test-output','rail-portal-entrances');
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-portal-entrances-')));
app.commandLine.appendSwitch('mute-audio');
mkdirSync(output,{recursive:true});
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1170,height:756,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  const result=await win.webContents.executeJavaScript(`(${playtest})().catch(error=>({failure:error.stack}))`);
  if(result.failure)throw Error(result.failure);
  for(const [name,data]of Object.entries(result.captures))writeFileSync(path.join(output,name+'.png'),Buffer.from(data,'base64'));
  delete result.captures;result.errors=errors;writeFileSync(path.join(output,'report.json'),JSON.stringify(result,null,2));
  if(errors.length)throw Error(errors.join('\n'));
  console.log(JSON.stringify(result));app.exit(0);
 }catch(error){console.error(error.stack,errors);app.exit(1);}
});
async function playtest(){
 await wildboundBoot.ready;
 const nextFrame=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=()=>0;
 await new Promise(resolve=>nextFrame(resolve));
 const {Game}=await import('./src/core.mjs');
 const {Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {nearestTrainTrack,sampleTrainRoute}=await import('./src/train-track.mjs');
 const {northernRailLandmarks}=await import('./src/northern-rail-art.mjs');
 const {NORTH_RAIL_ROUTE,WEST_RAIL_PORTAL,PEARLWATER_PORTAL,exposedRailSample}=await import('./src/northern-rail-layout.mjs');
 const {northernCoastMargin}=await import('./src/wild-north-geography.mjs');
 const Tools=wildboundPolishTest,g=new Game(()=>.37,{deferWorld:true}),p=g.addPlayer('keyboard','Rail Investigator');
 g.openingBoard=false;if(!enterWildLands(g,{persistent:true}).ok)throw Error('Could not enter normal Wilds');
 const t=g.trainTest;t.terrainStream?.worker.terminate();delete t.terrainStream;t.streamDisabled=true;t.preparing=false;
 Tools.game=g;g.persist=()=>{};Tools.show('play');g.sky.elapsed=160;
 const renderer=new Renderer(document.querySelector('#game-canvas'),Tools.assets);Tools.renderer=renderer;
 const route=[t.route,...t.otherRoutes].find(r=>r.id===NORTH_RAIL_ROUTE);
 const captures={},checks=[];
 const check=(v,label)=>{if(!v)throw Error(label);checks.push(label);};
 for(const [name,mouth,sign]of [['west',WEST_RAIL_PORTAL,-1],['east',PEARLWATER_PORTAL,1]]){
  const q=nearestTrainTrack(route,mouth.x,mouth.y);
  check(q.distance<3,name+': portal exactly on track');
  check(northernCoastMargin(q.x,q.y)<95,name+': portal close to coast');
  const approach=sampleTrainRoute(route,q.s+sign*95);
  Object.assign(p,{x:approach.x,y:approach.y,swimming:false,diveDepth:0,room:null,faceX:-sign*Math.cos(q.a),faceY:-sign*Math.sin(q.a)});
  const bounds={left:q.x-90,right:q.x+90,top:q.y-90,bottom:q.y+90};
  check(northernRailLandmarks(g,bounds).length===1,name+': one visible mouth');
  check(exposedRailSample(route,approach),name+': dry-side approach rails exposed');
  for(const [suffix,zoom]of [['walk',1.85],['coast',.85]]){
   renderer.cameraOverride={x:q.x,y:q.y-q.z-44,zoom};renderer.camera={...renderer.cameraOverride};renderer.trainScene=null;
   renderer.draw(g,.032,{sealCapture:true});
   captures[name+'-'+suffix]=renderer.canvas.toDataURL().split(',')[1];
  }
 }
 return {checks,captures,title:document.title};
}

