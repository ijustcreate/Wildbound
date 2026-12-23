if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,encoding:'utf8',timeout:150000});
 process.stdout.write(r.stdout||'');process.stderr.write(r.stderr||'');if(r.error)console.error(r.error);process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output','hollowdeep-props');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1280,height:850,webPreferences:{backgroundThrottling:false}});win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('window.wildboundBoot.ready');
 const result=await win.webContents.executeJavaScript('('+verify.toString()+')('+JSON.stringify(process.env.HOLLOWDEEP_REQUIRE_PLACEMENT==='1')+')');
 for(const [name,url] of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(url.split(',')[1],'base64'));delete result.images;
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...result,errors,base},null,2));console.log(JSON.stringify({...result,errors}));app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);app.exit(1);}
});
async function verify(requirePlacement){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs');
 const {wildLandsTravel,wildLandsInteract}=await import('./src/wild-lands-world.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {HOLLOWDEEP_PROPS:defs,HOLLOWDEEP_PROP_SITES:sites,hollowdeepAuthoredProps}=await import('./src/hollowdeep-props.mjs');
 const {hollowdeepView,hollowdeepArtCacheStats}=await import('./src/hollowdeep-prop-art.mjs');
 const {drawRealmProp}=await import('./src/realm-art.mjs');
 const {nativeWildWorld,nativeWildProps,nativeWildTile}=await import('./src/wild-native-biomes.mjs');
 const {realmProp}=await import('./src/realm-layout.mjs');
 const g=new Game(()=>.5,{deferWorld:true});g.addPlayer('keyboard','Cave prop review');g.environment='forest';g.seed=42;g.start();g.phase='play';g.openingBoard=false;
 g.persist=()=>{};g.onSound=()=>{};g.weather=null;g.time=12;g.bloom=3;g.enemies=[];const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});const travel=wildLandsTravel(g,'caverns'),p=g.players[0];const interacted=wildLandsInteract(g,p);
 const t=g.trainTest;if(t.design.activeRoom!=='caverns')throw Error('Cave entry failed '+JSON.stringify({travel,interacted,room:t.design.activeRoom,player:{x:p.x,y:p.y,wildLandsRoom:p.wildLandsRoom}}));t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);
 const checks=[],images={},ok=(label,v)=>{if(!v)throw Error(label);checks.push(label)};
 const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=850;document.body.append(canvas);const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 const c=document.createElement('canvas');c.width=8*150;c.height=3*160+3*100+5*62;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#495258';ctx.fillRect(0,0,c.width,c.height);ctx.font='12px monospace';ctx.imageSmoothingEnabled=false;
 let yy=0;
 for(const [kind,d] of Object.entries(defs)){
  const row=d.class==='large'?160:d.class==='medium'?100:62,hashes=[];
  for(let heading=0;heading<8;heading++){
   const a=hollowdeepView(kind,heading),x=heading*150+75,y=yy+row-18;
   ctx.fillStyle=heading%2?'#3f4b50':'#465259';ctx.fillRect(heading*150+1,yy+1,148,row-2);
   ok(kind+' view '+heading+' has visible native pixels and ground anchor',a.pixels.some(Boolean)&&a.anchorX>=0&&a.anchorY>=0&&a.anchorY<a.height);
   hashes.push(a.pixels.join(','));
   drawRealmProp(ctx,{...realmProp(kind,x,y,0),heading:hollowdeepView(kind,heading).view,size:d.size,collisionWidth:d.collisionWidth,collisionDepth:d.collisionDepth},0,g,{spriteLibrary:assets.library,dynamicShadows:false});
  }
  ok(kind+' all eight directional silhouettes are distinct',new Set(hashes).size===8);
  ctx.fillStyle='#d3e0d5';ctx.fillText(d.label,4,yy+12);yy+=row;
 }
 images['eight-view-sheet']=c.toDataURL();
 // Use normal cavern traversal/renderer, and require all authored placements
 // after integration. Before integration the same draws are reviewed in the
 // actual cave via a separate native art gallery (not saved world changes).
 const regionKeys=new Set(sites.map(([,x,y])=>Math.floor(x/1600)+','+Math.floor(y/1600)));
 let registered=[];
 for(const key of regionKeys){const [cx,cy]=key.split(',').map(Number),record=nativeWildWorld(t,cx*1600+800,cy*1600+800,'caverns');registered.push(...record.props.filter(q=>q.hollowdeepAuthored));}
 if(requirePlacement){
  ok('all eleven props generated by actual native cave region flow',registered.length===11);
  for(const q of registered)ok(q.kind+' grounded on authored cavern floor',nativeWildTile(t,q.x,q.rootY)==='cave_floor');
  for(const [name,x,y] of [['north',7700,4100],['vault',8300,4080],['west',6780,4780],['southwest',7600,5580],['southeast',8460,5570]]){
   Object.assign(p,{x,y});r.camera={x,y,zoom:1};r.trainScene=null;r.draw(g,.016);r.trainScene=null;r.draw(g,.016);images['native-'+name]=canvas.toDataURL();
  }
 }else{
  Object.assign(p,{x:8000,y:4384});r.camera={x:p.x,y:p.y,zoom:1};r.trainScene=null;r.draw(g,.016);images['native-reference']=canvas.toDataURL();
  // Actual renderer's drawRealmProp at walking scale using the actual cave
  // background and native player for proportion review (no collision claim).
  const pen=canvas.getContext('2d'),origin={x:640,y:430};
  pen.setTransform(1,0,0,1,0,0);
  let list=Object.entries(defs);
  for(let i=0;i<list.length;i++){const [kind,d]=list[i],col=i<6?i%3:i-6,row=i<3?0:i<6?1:2,x=110+col*(row===2?220:410),y=[360,545,630][row];
   drawRealmProp(pen,{...realmProp(kind,x,y,i),heading:i%8,size:d.size,collisionWidth:d.collisionWidth,collisionDepth:d.collisionDepth},g.time,g,{spriteLibrary:assets.library});}
  images['native-cave-scale-gallery']=canvas.toDataURL();
 }
 const stats=hollowdeepArtCacheStats();ok('cache is bounded at eleven by eight',stats.indexed<=88&&stats.rasters<=88&&stats.rasters>=48);
 const times=[];for(let j=0;j<120;j++){const start=performance.now();for(const [kind,d] of Object.entries(defs))drawRealmProp(ctx,{...realmProp(kind,75,140),heading:j%8,size:d.size,collisionWidth:d.collisionWidth,collisionDepth:d.collisionDepth},0,g,{spriteLibrary:assets.library});times.push(performance.now()-start);}
 times.sort((a,b)=>a-b);
 return {checks,metrics:{median11Cached:times[60],p95:times[113],stats},images};
}

