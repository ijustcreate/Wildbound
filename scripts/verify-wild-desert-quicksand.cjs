const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-desert-quicksand-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:720,height:540,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),120000);
 try{
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','wild-desert-quicksand');fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,images:result.images.map(i=>i.name),errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {WILD_DESERT_QUICKSAND,wildDesertQuicksandAt}=await import('./src/wild-desert-quicksand.mjs');
 const {waterAt}=await import('./src/environment.mjs'),{drawWildDesertQuicksand}=await import('./src/wild-desert-quicksand-art.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Sand explorer');g.start();g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const c=document.createElement('canvas');c.width=720;c.height=540;c.style.cssText='position:fixed;inset:0;width:720px;height:540px';document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 const checks=[],images=[],ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 function place(f,dx=0){Object.assign(p,{x:f.x+dx,y:f.y,room:null,trainRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,jumpHeight:0,jumpVelocity:0,groundHeight:0,sink:0,quicksandUnder:false,ui:null});}
 function capture(f,name){r.cameraOverride={x:f.x,y:f.y,zoom:1.35};r.trainScene=null;r.draw(g,.016);images.push({name,data:c.toDataURL('image/png')});}
 const f=WILD_DESERT_QUICKSAND[0];
 for(const basin of WILD_DESERT_QUICKSAND){place(basin);ok(basin.id+' classified and visible',waterAt(g,p.x,p.y)==='quicksand'&&drawWildDesertQuicksand(c.getContext('2d'),{left:p.x-200,right:p.x+200,top:p.y-150,bottom:p.y+150},0)===1);}
 place(f);tick(40);ok('grounded player sinks without swimming',p.sink>4&&!p.swimming);capture(f,'sinking');
 const start=p.x;tick(3,{x:1});ok('movement slowed',p.x-start>1&&p.x-start<15);
 const depth=p.sink;tick(1,{jump:true});ok('jump reverses sink',p.sink<depth);tick(15,{jump:true,x:1});ok('jump advances',p.x>start+15);capture(f,'escaping');
 place(f,f.rx*1.4);p.sink=24;tick(10);ok('firm ground restores standing',p.sink===0&&!p.quicksandUnder&&!p.swimming);
 for(const basin of WILD_DESERT_QUICKSAND.slice(1)){place(basin);capture(basin,basin.id);}
 function tick(n,input={}){for(let i=0;i<n;i++)g.update(.05,{keyboard:input});}
 return {checks,images};
}
