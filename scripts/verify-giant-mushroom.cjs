const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-giant-mushroom-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),120000);
 try{
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','giant-mushroom-combat');fs.mkdirSync(output,{recursive:true});
  for(const shot of result.images)fs.writeFileSync(path.join(output,shot.name+'.png'),Buffer.from(shot.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,images:result.images.map(i=>i.name),errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {syncStationAssets}=await import('./src/railway-station.mjs'),{wildHomestead}=await import('./src/wild-homestead-layout.mjs');
 const {growthScale,STRANGE_MUSHROOM}=await import('./src/strange-mushroom.mjs'),{meleeProfile}=await import('./src/melee-geometry.mjs');
 const {wildLandsProps}=await import('./src/wild-lands-art.mjs'),{propBase}=await import('./src/environment.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Giant tester');g.start();g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);
 syncStationAssets(g);
 const c=document.createElement('canvas');c.width=960;c.height=700;c.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 const checks=[],images=[],ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 const tick=(n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};
 const damage=b=>Object.values(b.sectionDamage||{}).reduce((n,c)=>n+c.damage,0);
 function place(x,y,fx,fy){Object.assign(p,{x,y,faceX:fx,faceY:fy,hp:100,charge:0,attack:0,gatherTime:0,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,trainVisualLift:0,slideX:0,slideY:0,ui:null,consumeInput:false,equipment:{hand1:'sword'},attackReach:1,attackArc:90,inventory:[{type:STRANGE_MUSHROOM,qty:2}]});g.arrows=[];g.loot=[];}
 function capture(name,x=p.x,y=p.y){r.cameraOverride={x,y,zoom:1};r.trainScene=null;r.draw(g,.016);images.push({name,data:c.toDataURL('image/png')});}
 function grow(){p.ui={panel:'pack',index:0};g.inventoryAction(p,'use');p.ui=null;tick(21);ok('actual inventory mushroom reaches full growth',growthScale(p)>1.99);}
 function hit(){tick(1,{attack:true});tick(9,{});}
 const home=wildHomestead(g.trainTest.design);const wall=home.walls.find(b=>b.kind==='wall'&&b.x===7880&&b.y===6730);
 ok('native authored homestead wall is destructible',wall&&wall.destructible!==false&&g.house.walls.includes(wall));
 place(7950,6640,0,1);tick(2);const normalReach=meleeProfile(p).range;
 ok('normal explorer stands clear outside home',!g.blocked(p.x,p.y,7));capture('01-normal-wall',7950,6700);
 hit();ok('normal reach cannot hit distant wall',damage(wall)===0);
 grow();ok('giant contact range is twice original',meleeProfile(p).range===2*normalReach);capture('02-giant-wall',7950,6700);
 hit();ok('actual enlarged sword input damages native wall from longer range',damage(wall)>=80);
 const afterFirst=damage(wall);hit();hit();
 ok('giant repeated impact breaks native wall section quickly',Object.values(wall.sectionDamage||{}).some(v=>v.broken)&&damage(wall)>=afterFirst);capture('03-giant-wall-break',7950,6700);
 g.tickHeroVitals(p,15);ok('giant goes back to ordinary size',growthScale(p)===1);
 const props=wildLandsProps(g.trainTest,{left:8870,top:4500,right:9700,bottom:5150});
 const candidates=props.filter(o=>['tree','snow_tree','palm','leafless_tree'].includes(o.kind)&&!o.depleted&&!o.falling).map(o=>({o,b:propBase(o)}));
 let lane=null;
 for(const v of candidates){const from={x:v.b.x-100,y:v.b.y-14};if(g.blocked(from.x,from.y,7))continue;
  const nearer=props.filter(o=>o!==v.o&&['tree','snow_tree','palm','leafless_tree','grave_forest_tree','rock','ice_rock','ice_spire','frozen_log'].includes(o.kind)&&!o.depleted&&!o.falling).map(propBase).some(b=>b.x>from.x&&Math.hypot(b.x-from.x,b.y-(from.y+14))<100&&Math.abs(b.y-(from.y+14))<b.x-from.x); 
  if(!nearer){lane={...v,from};break;}}
 ok('native Wilds tree has clear extended-range approach',!!lane);
 place(lane.from.x,lane.from.y,1,0);g.scenery=props;tick(2);const before=lane.o.harvest||0;hit();
 ok('ordinary-size sword does not reach distant native tree',(lane.o.harvest||0)===before);
 grow();capture('04-giant-tree',lane.b.x-35,lane.b.y);const actual=g.scenery.find(s=>s.id===lane.o.id);ok('native visible tree rendered from actual scene',!!actual);lane.o=actual;hit();
 ok('giant native harvest strike reaches and applies increased impact '+JSON.stringify({id:lane.o.id,kind:lane.o.kind,base:lane.b,position:[p.x,p.y],face:[p.faceX,p.faceY],range:meleeProfile(p).range,attack:p.attack,swimming:p.swimming,gather:p.gatherAction,harvest:lane.o.harvest,fallen:lane.o.falling,nearby:g.scenery.filter(o=>o.hitAt>=g.time-2).map(o=>[o.id,o.harvest])}),(lane.o.harvest||0)>before||lane.o.falling>0);
 if(!lane.o.falling){hit();hit();}
 ok('native tree falls under enlarged impact',lane.o.falling>0||lane.o.depleted);capture('05-giant-tree-fall',lane.b.x-35,lane.b.y);
 return {checks,images};
}
