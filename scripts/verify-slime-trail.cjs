const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const p=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000});console.log(p.stdout||'');console.error(p.stderr||'');process.exit(p.status??1);}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-slime-trail-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(typeof e==='object'&&e.level==='error')errors.push(e.message)});
 try{
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript(`(async()=>{
   window.requestAnimationFrame=()=>0;window.Worker=undefined;
   const {slimeTrailFootprint,drawSlimeTrail}=await import('./src/slime-motion.mjs');
   const {Animator}=await import('./src/animation.mjs');
   const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
   const {WILD_SLIME_BOSS_SCALE}=await import('./src/wild-slime-boss-combat.mjs');
   const {enterWildLands}=await import('./src/wild-lands.mjs');
   const assets=wildboundPolishTest.assets,anim=new Animator(assets),checks=[];
   const ok=(label,value)=>{if(!value)throw Error(label);checks.push(label)};
   const sample=document.createElement('canvas');sample.width=sample.height=240;const pen=sample.getContext('2d');
   const sheet=document.createElement('canvas');sheet.width=8*240;sheet.height=3*240;const c=sheet.getContext('2d');c.fillStyle='#344e39';c.fillRect(0,0,sheet.width,sheet.height);c.imageSmoothingEnabled=false;
   const bbox=ctx=>{const {data}=ctx.getImageData(0,0,240,240);let left=240,right=-1;for(let y=0;y<240;y++)for(let x=0;x<240;x++)if(data[(y*240+x)*4+3]){left=Math.min(left,x);right=Math.max(right,x)}return right-left+1};
   const widths=[];
   for(const [row,size] of [43,47,43*WILD_SLIME_BOSS_SCALE].entries())for(let d=0;d<8;d++){
    const faceX=-Math.sin(d*Math.PI/4),faceY=Math.cos(d*Math.PI/4),x=120+faceX*30,y=130+faceY*30;
    const actor={id:100+row*8+d,kind:'slime',sprite:'slime',x,y,faceX,faceY,hp:46,maxHp:46,slimeBiome:'forest',moving:true,step:d*2,oozeTrail:Array.from({length:12},(_,i)=>({x:x-faceX*(12-i)*7,y:y-faceY*(12-i)*7,time:1+i/11}))};
    pen.clearRect(0,0,240,240);anim.draw(pen,actor,2,size);const body=bbox(pen);
    pen.clearRect(0,0,240,240);drawSlimeTrail(pen,actor,2,m=>m===actor.oozeTrail.at(-1),size);const head=bbox(pen);
    ok('body-matched head '+size+' facing '+d,Math.abs(head-body)<=Math.max(3,body*.10));widths.push({size,d,body,head});
    pen.clearRect(0,0,240,240);drawSlimeTrail(pen,actor,2,()=>true,size);anim.draw(pen,actor,2,size);c.drawImage(sample,d*240,row*240);
   }
   const g=new Game(()=>.5,{deferWorld:true}),hero=g.addPlayer('keyboard','Trail tester');g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;
   ok('normal Wild Lands scene entry',enterWildLands(g,{persistent:true}).ok);
   const world=document.createElement('canvas');world.style.cssText='width:960px;height:700px';document.body.append(world);const r=new Renderer(world,assets);r.resize();r.camera={x:hero.x,y:hero.y,zoom:1};
   const boss={id:12345,kind:'slime',hp:100,maxHp:100,slimeBiome:'forest',wildSlimeRole:'boss',faceX:0,faceY:1,x:hero.x,y:hero.y+20,oozeTrail:[{x:hero.x,y:hero.y+20,time:g.time}]};
   g.enemies.push(boss);
   let max=0;const rect=r.ctx.fillRect.bind(r.ctx);r.ctx.fillRect=(x,y,w,h)=>{if(r.ctx.fillStyle==='#2b7139')max=Math.max(max,w);return rect(x,y,w,h)};
   r.drawCombatGround(g,480,350,{omitTelegraphs:true,skipReflections:true});
   ok('actual ground renderer selects boss-sized trail',Math.abs(max-2*slimeTrailFootprint(boss,43*WILD_SLIME_BOSS_SCALE).rx)<=2);
   return {checks,widths,sheet:sheet.toDataURL('image/png')};
  })()`);
  const out=path.join(root,'test-output','slime-trail');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'all-directions.png'),Buffer.from(result.sheet.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,widths:result.widths,errors}));app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);app.exit(1)}
});
