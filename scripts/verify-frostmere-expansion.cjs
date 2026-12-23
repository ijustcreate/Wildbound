const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const q=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:170000});
 console.log(q.stdout||'',q.stderr||'',q.error||'');process.exit(q.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-frostmere-expansion-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:900,height:640,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),150000);
 try{
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','frostmere-expansion');fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,images:result.images.map(i=>i.name),travel:result.travel,error:errors,muted:w.webContents.isAudioMuted()}));
  clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const [{Game},{Renderer},{enterWildLands},{stopRailwayStream},{nativeWildBiome,nativeWildTile,nativeWildIceDepthAt},{wildLandsSurface,wildLandsTravel},{drawWildLandsMap,wildMapTerrainColor},{FROSTMERE_FROZEN_LAKE,frostmereFrozenLakeDepthAt},{northDesertBiome},{wildLandsTop}]=await Promise.all([
  import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/railway-stream.mjs'),
  import('./src/wild-native-biomes.mjs'),import('./src/wild-lands-world.mjs'),import('./src/wild-lands-art.mjs'),
  import('./src/frostmere-lake-layout.mjs'),import('./src/wildbound-north-desert.mjs'),import('./src/wild-north-geography.mjs')]);
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Frostmere explorer');g.start();g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;enterWildLands(g,{persistent:true});
 const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];t.notice='';t.noticeUntil=0;
 const d=t.design,c=document.createElement('canvas');c.width=900;c.height=640;c.style.cssText='position:fixed;inset:0;width:900px;height:640px';document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 const checks=[],images=[],ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 const place=(point)=>Object.assign(p,{...point,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null});
 const tick=(n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};
 function capture(name,point,zoom=1){
  r.cameraOverride={x:point.x,y:point.y,zoom};r.trainScene=null;for(let frame=0;frame<12;frame++)r.draw(g,.016);
  images.push({name,data:c.toDataURL('image/png')});
 }
 // The minimap path is the actual cached native world painter, not a sampled diagnostic.
 const map=document.createElement('canvas');map.width=960;map.height=Math.ceil(960*(d.height-wildLandsTop(d))/d.width);
 const pen=map.getContext('2d',{willReadFrequently:true});drawWildLandsMap(pen,t,0,0,map.width,map.height);
 images.push({name:'01-native-overview-map',data:map.toDataURL('image/png')});
 const sx=map.width/d.width,sy=map.height/(d.height-wildLandsTop(d)),top=wildLandsTop(d);
 const crop=document.createElement('canvas');crop.width=720;crop.height=690;
 const cropPen=crop.getContext('2d');cropPen.imageSmoothingEnabled=false;
 cropPen.drawImage(map,Math.floor(6400*sx),Math.floor((450-top)*sy),Math.ceil(4500*sx),Math.ceil(6700*sy),0,0,720,690);
 images.push({name:'02-frostmere-north-map-detail',data:crop.toDataURL('image/png')});
 const pointColor=(x,y)=>Array.from(pen.getImageData(Math.floor(x*sx),Math.floor((y-top)*sy),1,1).data).slice(0,3);
 const lakeColor=pointColor(8790,2570),snowColor=pointColor(9000,3300);
 ok('native map lake appears blue against surrounding white snow',lakeColor[0]<snowColor[0]-15&&lakeColor[2]>lakeColor[0]+20&&snowColor[0]>150);
 ok('native map swatch directly identifies the authored deep basin',wildMapTerrainColor(d,8790,2570)==='#83aebb');
 ok('snowfield reaches north near the desert without changing desert interior',nativeWildBiome(d,8800,1088)==='ice'&&northDesertBiome(9000,-1700)==='desert');
 ok('original Frostmere station and Lamppost Clearing remain dry ice biome',[[8200,4300],[9584,4832]].every(([x,y])=>nativeWildBiome(d,x,y)==='ice'&&wildLandsSurface(d,x,y)==='grass'));
 ok('new authored lake center and shallow shelf are breakable native ice',nativeWildTile(t,8790,2570)==='ice'&&nativeWildIceDepthAt(t,8790,2570)==='water'&&nativeWildIceDepthAt(t,8240,2576)==='shallow');
 ok('frozen lake is not part of ordinary rail water or river mask',wildLandsSurface(d,8790,2570)==='grass');
 place({x:8800,y:1088});capture('03-north-snow-forest-shoulder',{x:8800,y:1070},.55);
 let northLane=null;
 for(let x=8500;x<=9150&&!northLane;x+=16){
  for(let y=920;y<=1240&&!northLane;y+=8){
   if(nativeWildBiome(d,x,y)!=='forest'||nativeWildBiome(d,x,y+112)!=='ice'||wildLandsSurface(d,x,y)!=='grass')continue;
   if(Array.from({length:15},(_,i)=>y+i*8).every(v=>wildLandsSurface(d,x,v)==='grass'&&!g.blocked(x,v,8)))northLane={x,y};
  }
 }
 ok('northern foothills contain an unobstructed forest-to-snow walking lane',!!northLane);
 place(northLane);const northStart={x:p.x,y:p.y};
 for(let i=0;i<95&&(nativeWildBiome(d,p.x,p.y)!=='ice'||p.y<northStart.y+40);i++)tick(1,{y:1});
 ok('actual explorer traverses northern forest into new snow without swimming',p.y>northStart.y+36&&nativeWildBiome(d,p.x,p.y)==='ice'&&!p.swimming);
 capture('03b-north-forest-snow-crossing',p,.85);
 // At the selected western lake shore, find a clear dry approach on the
 // actual generated world, then exercise the running game's movement.
 let lane=null;
 for(let y=2448;y<=2672&&!lane;y+=16){
  for(let x=8070;x<=8260&&!lane;x+=8){
   if(frostmereFrozenLakeDepthAt(x,y)>-5||frostmereFrozenLakeDepthAt(x+112,y)<12)continue;
   if(Array.from({length:15},(_,i)=>x+i*8).every(u=>!g.blocked(u,y,8)))lane={x,y};
  }
 }
 ok('native collision exposes a walkable shore approach',!!lane);
 place(lane);capture('04-frozen-lake-shore-before',p,1.25);const start={x:p.x,y:p.y};
 for(let i=0;i<95&&frostmereFrozenLakeDepthAt(p.x,p.y)<88;i++)tick(1,{x:1});
 ok('actual explorer crosses from snowy shore onto intact native lake',p.x>start.x+48&&frostmereFrozenLakeDepthAt(p.x,p.y)>5&&nativeWildIceDepthAt(t,p.x,p.y)!=null&&!p.swimming);
 capture('05-frozen-lake-crossing',p,1.15);
 place({x:FROSTMERE_FROZEN_LAKE.x,y:FROSTMERE_FROZEN_LAKE.y});capture('06-frozen-lake-center',p,.65);
 const traveled=wildLandsTravel(g,'ice');ok('existing Frostmere station travel entry still works',traveled.ok);
 capture('07-frostmere-arrival',p,.65);
 place({x:9584,y:4894});capture('08-lamppost-clearing-preserved',p,1.15);
 return {checks,images,travel:{northLane,lane,start,arrival:traveled.message}};
}

