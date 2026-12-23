const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-ice-art-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:720,height:540,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),140000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','wild-ice-lake-art');fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,images:result.images.map(i=>i.name),shader:result.shader,muted:w.webContents.isAudioMuted(),errors},null,2));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const [{Game},{Renderer},{enterWildLands},{stopRailwayStream},{nativeWildIceDepthAt,hitNativeWildIce},{wildIceRenderPatches},{drawWildIceLakeDamage,drawUnderWildIceSwimmer},{prepareWaterSurface,waterShaderStatus}]=await Promise.all([
  import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/railway-stream.mjs'),
  import('./src/wild-native-biomes.mjs'),import('./src/wild-ice-heat.mjs'),import('./src/wild-ice-lake-art.mjs'),import('./src/water-surface.mjs')]);
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice explorer');g.start();g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const c=document.createElement('canvas');c.width=720;c.height=540;c.style.cssText='position:fixed;inset:0;width:720px;height:540px';document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 const checks=[],images=[],ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 const deep={x:9208,y:5912},shallow={x:9208,y:5720};
 ok('known native lake and small ice patch have distinct underlying depths',nativeWildIceDepthAt(t,deep.x,deep.y)==='water'&&nativeWildIceDepthAt(t,shallow.x,shallow.y)==='shallow');
 const adjacent=[[16,0],[-16,0],[0,16],[0,-16]].map(([x,y])=>({x:deep.x+x,y:deep.y+y})).filter(q=>nativeWildIceDepthAt(t,q.x,q.y)==='water');
 const second=adjacent[0],under=adjacent[1];ok('adjacent deep lake tiles allow a joined opening and intact ceiling',second&&under);
 Object.assign(p,{x:deep.x+32,y:deep.y+80,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,jumpHeight:0,jumpVelocity:0,groundHeight:0,sink:0,ui:null});
 p.equipment.hand1=null;p.equipment.hand2=null;
 for(let tries=0;tries<30&&!prepareWaterSurface();tries++)await new Promise(res=>setTimeout(res,80));
 const shader=waterShaderStatus();ok('actual shared water shader initialized to WebGL or explicit platform fallback',shader==='webgl'||shader==='fallback');
 function capture(name,point=deep){r.cameraOverride={x:point.x,y:point.y,zoom:1.6};r.trainScene=null;r.draw(g,.016);images.push({name,data:c.toDataURL('image/png')});}
 function artPixels(point){const img=document.createElement('canvas');img.width=96;img.height=96;const pen=img.getContext('2d',{willReadFrequently:true});pen.fillStyle='#85afbd';pen.fillRect(0,0,96,96);pen.translate(48-point.x,48-point.y);
  drawWildIceLakeDamage(pen,t,{left:point.x-48,top:point.y-48,right:point.x+48,bottom:point.y+48},g);
  return {image:img,pixels:pen.getImageData(40,40,16,16).data};
 }
 function delta(a,b){let pixels=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])pixels++;return pixels;}
 function mean(a){let n=0;for(let i=0;i<a.length;i+=4)n+=(a[i]+a[i+1]+a[i+2])/3;return n/(a.length/4);}
 // Native authored big lake: no partial block can appear during warmup.
 const lake={x:8790,y:2570};
 ok('new large lake center is authored deep ice',nativeWildIceDepthAt(t,lake.x,lake.y)==='water');
 function coverSample(cx,cy){
  const img=document.createElement('canvas');img.width=320;img.height=320;const pen=img.getContext('2d',{willReadFrequently:true});
  pen.fillStyle='#85afbd';pen.fillRect(0,0,320,320);pen.translate(160-cx,160-cy);
  drawWildIceLakeDamage(pen,t,{left:cx-160,right:cx+160,top:cy-160,bottom:cy+160},g);
  const pixels=pen.getImageData(0,0,320,320).data;let colored=0;
  for(let i=0;i<pixels.length;i+=4)if(pixels[i]!==133||pixels[i+1]!==175||pixels[i+2]!==189)colored++;
  return colored;
 }
 if(shader==='webgl'){
  const samples=[];
  for(let i=0;i<12;i++)samples.push(coverSample(lake.x,lake.y));
  ok('big lake shows no incremental rectangular tint during shader warmup',samples[0]===0&&samples.every(n=>n===0||n===320*320)&&samples.at(-1)===320*320);
  const moveSamples=[];
  for(let i=0;i<12;i++)moveSamples.push(coverSample(lake.x+320,lake.y));
  ok('moving to neighboring big lake viewport never reveals partial masks',moveSamples.every(n=>n===0||n===320*320)&&moveSamples.at(-1)===320*320);
 }
 Object.assign(p,{x:lake.x,y:lake.y});
 capture('08-big-lake-warming',lake);
 for(let i=0;i<25;i++){r.trainScene=null;r.draw(g,.016);}
 capture('09-big-lake-settled',lake);
 Object.assign(p,{x:lake.x+320,y:lake.y});
 capture('10-big-lake-moving',{x:p.x,y:p.y});
 for(let i=0;i<25;i++){r.trainScene=null;r.draw(g,.016);}
 capture('11-big-lake-move-settled',{x:p.x,y:p.y});
 Object.assign(p,{x:deep.x+32,y:deep.y+80});
 // Warm the incremental local coverage with ordinary renderer passes; full
 // camera imagery is still captured from the existing native renderer.
 for(let i=0;i<8;i++){r.cameraOverride={x:deep.x,y:deep.y,zoom:1.6};r.trainScene=null;r.draw(g,.016);}
 capture('01-intact-shader');for(let i=0;i<4;i++)artPixels(under);const iceA=artPixels(under);g.time+=1.25;const iceB=artPixels(under);
 if(shader==='webgl')ok('intact ice reveals animated native water shader',delta(iceA.pixels,iceB.pixels)>0);
 g.time-=1.25;
 hitNativeWildIce(t,deep.x,deep.y);capture('02-hairline');const hair=artPixels(deep);
 for(let i=0;i<8;i++)hitNativeWildIce(t,deep.x,deep.y);
 capture('03-heavy-fracture');const fractured=artPixels(deep);
 ok('progressive jump cracks alter native tile pixels',delta(hair.pixels,fractured.pixels)>10);
 ok('ninth impact remains intact',!wildIceRenderPatches(t).find(q=>deep.x>=q.x&&deep.x<q.x+q.size&&deep.y>=q.y&&deep.y<q.y+q.size)?.open);
 ok('tenth impact opens the selected deep lake tile',hitNativeWildIce(t,deep.x,deep.y));
 for(let i=0;i<10;i++)hitNativeWildIce(t,second.x,second.y);
 capture('04-deep-connected-water');const waterA=artPixels(deep);g.time+=1.25;const waterB=artPixels(deep);
 ok('visible open water animates rather than a static filled sprite',delta(waterA.pixels,waterB.pixels)>0);
 g.time-=1.25;
 for(let i=0;i<10;i++)hitNativeWildIce(t,shallow.x,shallow.y);Object.assign(p,{x:shallow.x+16,y:shallow.y+48});capture('05-shallow-water',shallow);
 const shallowPixels=artPixels(shallow);
 ok('shallow native shader reveals a lighter floor than deep water',mean(shallowPixels.pixels)>mean(waterA.pixels)+12);
 // Simulate presentation flags explicitly; mechanics and jump-input checks
 // belong to the separate game integration verification.
 Object.assign(p,{x:under.x,y:under.y,swimming:true,underWildIce:true,diveDepth:.7,faceX:1,faceY:0},);
 capture('06-swimmer-beneath-intact-ice',under);
 const swim=document.createElement('canvas');swim.width=64;swim.height=64;const pen=swim.getContext('2d');
 ok('under-ice rendering owns only flagged swimmers',drawUnderWildIceSwimmer(pen,{...p,x:32,y:32},g.time,48)&&!drawUnderWildIceSwimmer(pen,{...p,underWildIce:false,x:32,y:32},g.time,48));
 const sw=pen.getImageData(0,0,64,64).data;let translucent=0,opaque=0;
 for(let i=3;i<sw.length;i+=4){if(sw[i]===255)opaque++;else if(sw[i]>0)translucent++;}
 ok('swimmer silhouette beneath intact ice has only translucent pixels',translucent>30&&opaque===0);
 Object.assign(p,{x:deep.x,y:deep.y,underWildIce:false,diveDepth:0});capture('07-swimmer-at-open-hole',deep);
 return {checks,images,shader};
}

