const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root,baseline=process.argv.includes('--baseline');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio',...process.argv.slice(2)],{env,cwd:root,encoding:'utf8',timeout:180000});
 console.log(r.stdout||'',r.stderr||'',r.error||'',r.status,r.signal);process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-ice-organic-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:900,height:650,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);console.log(e.message)});
 const timer=setTimeout(()=>{console.error('native timeout');app.exit(1)},155000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')('+JSON.stringify(baseline)+')');
  const output=path.join(root,'test-output','ice-organic-'+(baseline?'alpha201-before':'candidate'));fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,metrics:result.metrics,output,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(baseline){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const ice=await import('./src/wild-native-biomes.mjs'),{waterAt}=await import('./src/environment.mjs');
 const art=await import('./src/wild-ice-lake-art.mjs'),{wildIceRenderPatches,wildIceMeltAt}=await import('./src/wild-ice-heat.mjs');
 const {prepareWaterSurface}=await import('./src/water-surface.mjs'),assets=wildboundPolishTest.assets;
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Organic ice QA');
 g.start();g.openingBoard=false;g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;enterWildLands(g,{persistent:true});
 const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const canvas=document.createElement('canvas');canvas.width=900;canvas.height=650;canvas.style.cssText='position:fixed;inset:0;width:900px;height:650px';document.body.append(canvas);const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 const checks=[],images=[],metrics={},ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 const place=(x,y)=>Object.assign(p,{x,y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null});
 const tick=(n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};
 const capture=(name,x,y,zoom)=>{console.log('capture '+name);const old={x:p.x,y:p.y,swimming:p.swimming,underWildIce:p.underWildIce,diveDepth:p.diveDepth};Object.assign(p,{x,y,swimming:waterAt(g,x,y)==='water',underWildIce:false,diveDepth:0});r.cameraOverride={x,y,zoom};Object.assign(r.camera,r.cameraOverride);for(let i=0;i<12;i++){r.trainScene=null;r.draw(g,.016);}images.push({name,data:canvas.toDataURL('image/png')});Object.assign(p,old);};
 for(let i=0;i<30&&!prepareWaterSurface();i++)await new Promise(res=>setTimeout(res,80));
 const center={x:8792,y:2584};place(center.x,center.y);p.equipment.hand1='torch';p.equipment.hand2=null;
 tick(20);capture('01-held-heat-one-second',center.x,center.y,3);
 if(!baseline){ok('one second of held heat still leaves solid cover',ice.nativeIceAt(t,center.x,center.y)&&!p.swimming);ok('thermal progress recorded but preview not drawn',wildIceRenderPatches(t).some(v=>v.heat&&v.progress>0));}
 tick(28);capture('02-after-thaw',center.x,center.y,3);
 if(!baseline)ok('actual roughly two-second held heat melts ice',wildIceMeltAt(t,center.x,center.y)&&p.swimming);
 p.equipment.hand1=null;place(9112,6056);
 const shore={x:9096,y:6056},land={x:9080,y:6056};
 capture('03-warm-grass-bank',9112,6056,2.1);
 if(!baseline){
  ok('natural shoreline is water-side shallow while intact ice remains walkable',ice.nativeWarmIceWaterAt(t,shore.x,shore.y)==='shallow'&&waterAt(g,shore.x,shore.y)==='shallow'&&ice.nativeIceAt(t,9112,6056));
  ok('warm grass is not painted as water in gameplay',waterAt(g,land.x,land.y)==='grass'&&!ice.nativeWarmIceWaterAt(t,land.x,land.y));
  ok('warm shallow bank cannot be opened or refrozen by damage',!ice.hitNativeWildIce(t,shore.x,shore.y)&&ice.nativeWildIceDepthAt(t,shore.x,shore.y)===null);
  place(shore.x,shore.y);tick(4);ok('player wades in natural shallow bank without swimming',!p.swimming&&waterAt(g,p.x,p.y)==='shallow');
  for(let i=0;i<300;i++){t.time+=.15;ice.tickNativeWildIceHeat(g);}
  ok('natural warm bank persists after 45s and remains shallow',waterAt(g,shore.x,shore.y)==='shallow');
 }
 // Match the user screenshot shape at the same cell locations in both builds.
 const holes=[],p2={x:8872,y:2672};place(p2.x+150,p2.y+150);
 for(let y=-2;y<=2;y++)for(let x=-3;x<=3;x++){
  if(y===-2&&x===-3||y===2&&x>=1||x===3&&y>=1)continue;
  const cx=p2.x+x*16,cy=p2.y+y*16;holes.push({x:Math.floor(cx/16)*16,y:Math.floor(cy/16)*16,size:16,open:true,depth:'water'});
  for(let k=0;k<10;k++)ice.hitNativeWildIce(t,cx,cy);
 }
 capture('04-connected-hole',p2.x,p2.y,3);
 const c=document.createElement('canvas');c.width=160;c.height=112;const pen=c.getContext('2d',{willReadFrequently:true});pen.translate(80-p2.x,56-p2.y);
 const b={left:p2.x-80,right:p2.x+80,top:p2.y-56,bottom:p2.y+56},state={time:0};
 art.drawIceDamagePatches(pen,null,state,b,holes);
 const pixels=pen.getImageData(0,0,160,112).data;let outside=0,darkRows=new Set();
 for(let y=0;y<112;y++)for(let x=0;x<160;x++){
  const i=(y*160+x)*4,wx=p2.x+x-80,wy=p2.y+y-56,a=pixels[i+3];
  if(a&&!holes.some(h=>wx>=h.x&&wx<h.x+16&&wy>=h.y&&wy<h.y+16))outside++;
  if(x>42&&x<117&&a&&pixels[i]<90&&pixels[i+1]<140){darkRows.add(y);}
 }
 if(!baseline)ok('actual rendered water/rims remain within authoritative open cells',outside===0);
 // Count first dark water height variations across a long flat logical row:
 // old grid lip is almost flat. Curved bank creates appreciably more variation.
 const heights=[];for(let x=45;x<110;x++){let first=-1;for(let y=0;y<112;y++){const i=(y*160+x)*4;if(pixels[i+3]>150&&pixels[i]<90&&pixels[i+1]<140){first=y;break;}}if(first>=0)heights.push(first);}
 metrics.topWaterHeightRange=Math.max(...heights)-Math.min(...heights);metrics.topDistinctPixelHeights=new Set(heights).size;
 if(!baseline)ok('long bank has organic varying pixel silhouette',new Set(heights).size>=4&&metrics.topWaterHeightRange>=3);
 images.push({name:'05-bank-mask',data:c.toDataURL('image/png')});
 return {checks,metrics,images};
}
