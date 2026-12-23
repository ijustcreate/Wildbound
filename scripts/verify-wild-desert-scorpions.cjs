const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const run=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:150000});
 console.log(run.stdout||'',run.stderr||'',run.error||'');process.exit(run.status??1);
}
const {app,BrowserWindow}=require('electron');
const output=path.join(root,'test-output/wild-desert-scorpions');
fs.mkdirSync(output,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-scorpion-qa-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1100,height:780,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const deadline=setTimeout(()=>app.exit(1),140000);
 try{
  await w.loadFile(path.join(root,'index.html'));
  await w.webContents.executeJavaScript('window.wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript(`(${verify.toString()})()`);
  for(const [name,uri]of Object.entries(result.pictures))fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(uri.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,errors,muted:w.webContents.isAudioMuted(),output},null,2));clearTimeout(deadline);app.exit(errors.length?1:0);
 }catch(error){console.error(error,errors);clearTimeout(deadline);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const [{Game},{Assets},{Renderer},{enterWildLands},{wildLandsGround,wildLandsSurfaceAt},{tickWildBiomeSpawns,wildBiomeSafe},{clearShot}]=await Promise.all([
  import('./src/core.mjs'),import('./src/assets.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/wild-lands-world.mjs'),import('./src/wild-biome-spawns.mjs'),import('./src/navigation.mjs')]);
 const checks=[],pictures={},ok=(pass,label)=>{if(!pass)throw Error(label);checks.push(label)};
 const assets=new Assets();await assets.load();const g=new Game(()=>.5),p=g.addPlayer('keyboard','Desert QA explorer');g.start();g.openingBoard=false;g.spriteLibrary=assets.library;g.persist=()=>{};
 ok(enterWildLands(g,{persistent:true}).ok,'Normal persistent Wilds entry starts');
 const t=g.trainTest;t.preparing=false;
 Object.assign(p,{x:9500,y:-1050,ui:null,swimming:false});
 for(let i=0;i<64;i++)g.update(.05,{keyboard:{}});
 let scorpions=g.enemies.filter(e=>e.wildSpawnKey&&e.kind==='scorpion'&&e.hp>0);
 ok(scorpions.length>0,'Actual Wilds update wakes small desert scorpions');
 ok(scorpions.every(e=>e.wildSpawnBiome==='desert'&&wildLandsGround(t.design,e.homeX,e.homeY)==='desert'&&wildLandsSurfaceAt(t.design,e.homeX,e.homeY)==='grass'&&!wildBiomeSafe(t,e.homeX,e.homeY,e.wildSpawnKey)),'Desert-only safe native spawn anchors');
 ok(scorpions.every(e=>e.maxHp===34&&e.damage===10&&e.faction==='enemy'&&!e.boss),'Ordinary desert monster, not Dune Matriarch');
 const canvas=document.createElement('canvas');canvas.style.cssText='width:980px;height:700px';document.body.append(canvas);const renderer=new Renderer(canvas,assets);renderer.dynamicShadows=false;
 let enemy,approach;
 for(const e of scorpions){
  for(const [dx,dy]of [[32,0],[-32,0],[0,32],[0,-32],[24,24],[-24,-24]]){
   const q={x:e.x+dx,y:e.y+dy};
   if(!g.blocked(q.x,q.y,13)&&!wildBiomeSafe(t,q.x,q.y)&&clearShot(g,e,q)){enemy=e;approach=q;break;}
  }
  if(enemy)break;
 }
 ok(approach,'Native spawn has a traversable combat approach');
 Object.assign(p,{...approach,hp:100,maxHp:100,poison:0,invuln:0,equipment:{},ui:null});
 renderer.cameraOverride={x:enemy.x,y:enemy.y-10,zoom:1.8};renderer.trainScene=null;renderer.draw(g,.016);pictures['desert-scorpion']=canvas.toDataURL();
 const before=p.hp;enemy.cooldown=0;enemy.state='hunt';
 for(let i=0;i<25&&enemy.state!=='sting';i++){g.time+=.05;g.tickCombatActors(.05);}
 ok(enemy.state==='sting'&&p.hp===before,'Telegraphed sting begins before damage');
 renderer.trainScene=null;renderer.draw(g,.016);pictures['sting-tell']=canvas.toDataURL();
 for(let i=0;i<20&&p.hp===before;i++){g.time+=.05;g.tickCombatActors(.05);}
 ok(p.hp<before&&p.poison>0,'Actual native scorpion combat applies poison after tell');
 p.poison=0;Object.assign(p,{x:6000,y:4800});
 for(let i=0;i<4;i++){t.time+=.36;tickWildBiomeSpawns(g);}
 ok(!g.enemies.some(e=>e.wildSpawnKey&&e.kind==='scorpion'&&e.hp>0),'Distant desert monsters hibernate');
 return {checks,pictures};
}
