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
 const w=new BrowserWindow({show:false,width:1100,height:780,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);console.log(e.message)});
 const timer=setTimeout(()=>{console.error('native timeout');app.exit(1)},155000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')('+JSON.stringify(baseline)+')');
  const output=path.join(root,'test-output','hollowdeep-redesign-'+(baseline?'alpha203-before':'candidate'));fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,metrics:result.metrics,output,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(baseline){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {wildLandsTravel,wildLandsInteract,wildLandsBlocked,WILD_LANDS_EXIT}=await import('./src/wild-lands-world.mjs');
 const {nativeWildTile,nativeWildProps}=await import('./src/wild-native-biomes.mjs');
 const {WILD_LANDS_SITES}=await import('./src/wild-lands-content.mjs');
 const {drawWildLandsRealmMap}=await import('./src/wild-lands-realm-map.mjs');
 const assets=wildboundPolishTest.assets;
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Hollowdeep explorer');
 g.start();g.phase='play';g.bloom=3;g.openingBoard=false;g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;enterWildLands(g,{persistent:true});
 wildLandsTravel(g,'caverns');wildLandsInteract(g,p);const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const checks=[],images=[],metrics={},ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 ok('entered actual Caverns gate',t.design.activeRoom==='caverns');
 const canvas=document.createElement('canvas');canvas.width=1100;canvas.height=780;canvas.style.cssText='position:fixed;inset:0;width:1100px;height:780px';document.body.append(canvas);const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 const place=(x,y)=>Object.assign(p,{x,y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null});
 const capture=(name,x,y,zoom)=>{console.log('capture '+name);place(x,y);r.cameraOverride={x,y,zoom};Object.assign(r.camera,r.cameraOverride);for(let i=0;i<2;i++){r.trainScene=null;r.draw(g,.016);}images.push({name,data:canvas.toDataURL('image/png')});};
 const targets=[['gallery',8000,4384],['moonstone',7700,4100],['survey',8300,4080],['west-pocket',6780,4780],['slime-basin',8000,4800],['echo-east',8540,4790],['mushroom',7600,5580],['pilgrim',8460,5570]];
 capture('01-gallery',8000,4384,1);
 const map=document.createElement('canvas');map.width=1000;map.height=740;const pen=map.getContext('2d');pen.fillStyle='#101923';pen.fillRect(0,0,1000,740);
 const mr={ctx:pen,webPopupMap:true,splitChild:false};drawWildLandsRealmMap(mr,g,1000,740);images.push({name:'02-expanded-minimap',data:map.toDataURL('image/png')});
 const cells=[],open=new Set();for(let y=3952;y<5870;y+=32)for(let x=6544;x<9470;x+=32){const tile=nativeWildTile(t,x,y);if(tile!=='cave_void'){open.add(x+':'+y);cells.push([x,y]);}}
 const dry=([x,y])=>nativeWildTile(t,x,y)==='cave_floor';
 metrics.openCells=cells.length;metrics.dryCells=cells.filter(dry).length;metrics.centers=targets.map(([n,x,y])=>[n,nativeWildTile(t,x,y)]);
 const nearest=(x,y)=>[Math.floor(x/32)*32+16,Math.floor(y/32)*32+16];const first=nearest(WILD_LANDS_EXIT.x,WILD_LANDS_EXIT.y-150),queue=[first],seen=new Set([first.join(':')]);
 for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy]of [[32,0],[-32,0],[0,32],[0,-32]]){const nx=x+dx,ny=y+dy,k=nx+':'+ny;if(open.has(k)&&!seen.has(k)&&nativeWildTile(t,nx,ny)==='cave_floor'){seen.add(k);queue.push([nx,ny]);}}}
 metrics.connectedDry=seen.size;
 const grotto=WILD_LANDS_SITES.find(s=>s.id==='grotto');const grottoCell=nearest(grotto.x,grotto.y);ok('existing Crystal Grotto remains dry reachable',nativeWildTile(t,grotto.x,grotto.y)==='cave_floor'&&seen.has(grottoCell.join(':')));
 if(!baseline){
  ok('all eight authored chambers reached via dry routes from entry',targets.every(([n,x,y])=>seen.has(nearest(x,y).join(':'))));
  ok('boss arena floor and 215 radius are dry',Array.from({length:24},(_,i)=>[8000+Math.cos(i*Math.PI/12)*215,4800+Math.sin(i*Math.PI/12)*215]).every(([x,y])=>nativeWildTile(t,x,y)==='cave_floor'&&!wildLandsBlocked(t.design,x,y,t,8)));
  const {hollowdeepContourDistance}=await import('./src/hollowdeep-contour.mjs');let rounded=0;
  const at=(x,y)=>nativeWildTile(t,x*32+16,y*32+16)!=='cave_void';
  for(let y=4000;y<5800;y+=12)for(let x=6600;x<9400;x+=12){const contour=hollowdeepContourDistance(x,y,at),tile=nativeWildTile(t,x,y),solid=tile==='cave_void';if(solid!==(contour>=0)){rounded++;if(wildLandsBlocked(t.design,x,y,t)!==(contour>=0))throw Error('rounded edge collision mismatched');}}
  metrics.roundedSamples=rounded;ok('contour sculpts edge and collision agrees',rounded>50);
  const {HOLLOWDEEP_PROPS,HOLLOWDEEP_PROP_SITES}=await import('./src/hollowdeep-props.mjs');
  const props=nativeWildProps(t,{left:6530,top:3930,right:9470,bottom:5870}).filter(o=>o.hollowdeepAuthored);
  metrics.authoredProps=props.length;ok('all 11 hand-designed props are present in the native layer with unique IDs',props.length===11&&new Set(props.map(o=>o.id)).size===11);
  ok('every authored prop sits on dry terrain',props.every(o=>nativeWildTile(t,o.x,o.rootY)==='cave_floor'));
  for(const [i,[name,x,y]]of targets.slice(1).entries())capture(String(i+3).padStart(2,'0')+'-'+name,x,y,1.05);
  place(8000,5250);for(let i=0;i<24;i++){g.enemies=[];g.update(.05,{keyboard:{y:-1}});}metrics.actualMove=5250-p.y;ok('player moves along real southern approach',metrics.actualMove>55&&!p.swimming);
 }
 return {checks,metrics,images};
}