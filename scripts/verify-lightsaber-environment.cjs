const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const outputRoot=path.resolve(__dirname,'..'),arg=process.argv.find(x=>x.startsWith('--runtime=')),root=arg?arg.slice(10):(process.env.WILDBOUND_TEST_TARGET||outputRoot);
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio',...process.argv.slice(2)],{env,cwd:outputRoot,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-saber-environment-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),120000);
 try{
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')('+JSON.stringify(!!arg)+')');
  const output=path.join(outputRoot,'test-output','saber-environment'+(arg?'-baseline':''));fs.mkdirSync(output,{recursive:true});
  for(const shot of result.images)fs.writeFileSync(path.join(output,shot.name+'.png'),Buffer.from(shot.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,result:result.result,images:result.images.map(i=>i.name),errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(baseline){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {syncStationAssets}=await import('./src/railway-station.mjs'),{wildHomestead}=await import('./src/wild-homestead-layout.mjs');
 const {wildLandsProps}=await import('./src/wild-lands-art.mjs'),{propBase}=await import('./src/environment.mjs');
 const {setDamageDebug,snapshotDamageDebug}=await import('./src/damage-range-debug.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Saber tester');g.start();g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);syncStationAssets(g);
 const c=document.createElement('canvas');c.width=960;c.height=700;c.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 const checks=[],images=[],result={},ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 const tick=(n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.025,{keyboard:input});}};
 const damage=b=>Object.values(b.sectionDamage||{}).reduce((n,c)=>n+c.damage,0);
 function place(x,y,fx,fy,id='energy_blade_blue'){Object.assign(p,{x,y,faceX:fx,faceY:fy,hp:100,charge:0,attack:0,gatherTime:0,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,trainVisualLift:0,slideX:0,slideY:0,ui:null,consumeInput:false,equipment:{hand1:id},attackReach:1,attackArc:90,inventory:[]});g.loot=[];}
 function capture(name,x=p.x,y=p.y){r.cameraOverride={x,y,zoom:1};r.trainScene=null;r.draw(g,.016);images.push({name,data:c.toDataURL('image/png')});}
 const hit=()=>{tick(1,{attack:true});tick(6);};
 setDamageDebug('player',true);
 const home=wildHomestead(g.trainTest.design),wall=home.walls.find(b=>b.kind==='wall'&&b.x===7880&&b.y===6730);
 ok('native homestead wall destructible',wall&&wall.destructible!==false&&g.house.walls.includes(wall));
 place(7950,6662,0,1,'sister_saber_orange');tick(3);capture('01-wall-before',7950,6700);
 hit();capture('02-wall-contact',7950,6700);tick(12);result.wall=damage(wall);ok('real tap attack damages native wall',result.wall>0);
 if(!baseline)ok('saber uses its physical swing damage instead of fixed 20',result.wall>20);
 const beforeCharge=damage(wall);tick(48,{attack:true,block:true,aimY:1});tick(1,{block:true});tick(20);result.dash=damage(wall)-beforeCharge;capture('03-wall-terminal-cut',7950,6700);
 if(!baseline)ok('real charged terminal strike applies physical damage once',result.dash>0);
 const completed=damage(wall);tick(20);ok('idle neither damages nor adds more ticks',damage(wall)===completed);
 const props=wildLandsProps(g.trainTest,{left:8870,top:4500,right:9700,bottom:5150});
 const candidates=props.filter(o=>['tree','snow_tree','palm','leafless_tree'].includes(o.kind)&&!o.depleted&&!o.falling).map(o=>({o,b:propBase(o)}));
 let lane=null;
 for(const v of candidates){
  const from={x:v.b.x-52,y:v.b.y-14};if(g.blocked(from.x,from.y,7))continue;
  const nearer=props.filter(o=>o!==v.o&&['tree','snow_tree','palm','leafless_tree','grave_forest_tree','rock','ice_rock','ice_spire','frozen_log'].includes(o.kind)&&!o.depleted&&!o.falling).map(propBase).some(b=>b.x>from.x&&Math.hypot(b.x-from.x,b.y-(from.y+14))<52&&Math.abs(b.y-(from.y+14))<b.x-from.x);
  if(!nearer){lane={...v,from};break;}
 }
 ok('real native Wilds tree has unobstructed approach',!!lane);
 place(lane.from.x,lane.from.y,1,0,'energy_blade_green');tick(2);capture('04-tree-before',lane.b.x-30,lane.b.y);
 let actual=g.scenery.find(s=>s.id===lane.o.id);ok('real game renderer supplies target',!!actual);
 // Deterministically place common native grass next to the real target; this
 // recreates the dense vegetation path without modifying live world state.
 const grass={kind:'tall_grass',x:p.x+31,y:p.y-11,rootY:p.y+14,size:72,id:'saber-audit-grass',procedural:true};
 g.scenery.push(grass);const before=actual.harvest||0;hit();result.tree=actual.harvest||0;result.grass=!!grass.charred;result.gather=p.gatherTime||0;
 if(!baseline){ok('real sword contact scorches grass',result.grass);ok('same contact physically harvests tree behind grass',result.tree>before||actual.falling);ok('saber remains in attack pose',!result.gather);ok('actual scenery contact in debug overlay',snapshotDamageDebug(g,'player').some(o=>o.label==='Saber physical scenery contact'));}
 capture('05-tree-grass-contact',lane.b.x-30,lane.b.y);tick(15);
 // Blade remains retracted when idle and cannot deal environmental damage.
 p.energyBladeActive=false;p.energyBladeIdle=10;p.energyBladeItem=p.equipment.hand1;const previous=actual.harvest||0;tick(15);
 ok('retracted blade stays retracted and idle hit unchanged',p.energyBladeActive===false&&(actual.harvest||0)===previous);
 setDamageDebug('player',false);ok('debug remains independently disableable',snapshotDamageDebug(g,'player').length===0);
 return {checks,result,images};
}

