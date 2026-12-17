const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'undead-review-')));
app.commandLine.appendSwitch('mute-audio');
async function review(){
 await window.wildboundBoot.ready;
 const {Animator}=await import('./src/animation.mjs');
 const {drawZombieTells}=await import('./src/zombies.mjs');
 const a=new Animator({}),c=document.createElement('canvas').getContext('2d');
 c.canvas.width=924;c.canvas.height=748;
 const variants=['shambler','one_arm','broken_jaw','runner','gravebell'];
 for(const [i,zombieVariant] of variants.entries()){
  c.fillStyle=i%2?'#78875d':'#637857';c.fillRect(0,i*130,924,130);
  for(let j=0;j<11;j++){
   const angle=j*Math.PI/4,size=zombieVariant==='gravebell'?64:43;
   const actor={id:i+1,kind:'zombie',hp:80,faceX:-Math.sin(angle),faceY:Math.cos(angle),zombieVariant,
     x:0,y:0,moving:true,step:1.5};
   if(j>7)Object.assign(actor,{houseSiege:true,faceX:1,faceY:0,moving:false,zombieWindup:j===8?.1:0,attack:j===9?.26:0,hp:j===10?0:80});
   c.save();c.translate(42+84*j,110+i*130);c.scale(1.7,1.7);a.drawActor(c,actor,1,size);c.restore();
   if(j===0){
    const e={...actor,x:75+183*i,y:728,zombieWindup:.23,zombieWindupDuration:.7,zombieAim:{x:1,y:0}};
    c.fillStyle='#344837';c.fillRect(183*i,650,183,98);
    drawZombieTells(c,{enemies:[e]});a.drawActor(c,e,1,size);
   }
  }
 }
 const pen=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
 pen.canvas.width=pen.canvas.height=128;
 function box(actor,houseSiege,zoom){
  pen.clearRect(0,0,128,128);
  pen.save();
  pen.translate(64,90);
  pen.scale(zoom,zoom);
  pen.translate(-64,-90);
  a.drawActor(pen,{...actor,x:zoom===1?64:64.38,y:zoom===1?90:90.74,houseSiege},1,43);
  pen.restore();
  const data=pen.getImageData(0,0,128,128).data;
  let left=128,right=0,top=128,bottom=0;
  for(let i=0;i<128*128;i++)if(data[i*4+3]){
   left=Math.min(left,i%128);right=Math.max(right,i%128);
   top=Math.min(top,i>>7);bottom=Math.max(bottom,i>>7);
  }
  return [left,top,right,bottom];
 }
 let checked=0,worst=0;
 for(const zombieVariant of variants.slice(0,4))for(let j=0;j<8;j++)for(const [animationAction,playerFrame] of [['idle',0],[zombieVariant==='runner'?'run':'walk',2],['claw',4],['hurt',1]]){
  const actor={kind:'zombie',hp:80,id:3,faceX:-Math.sin(j*Math.PI/4),faceY:Math.cos(j*Math.PI/4),zombieVariant,animationAction,playerFrame};
  if(!a.zombieStamp({...actor,x:64,y:90,houseSiege:true},1,43))throw Error('Missing siege stamp for '+zombieVariant+' '+animationAction);
  for(const zoom of [1,1.15,.75]){
   const normal=box(actor,false,zoom),cached=box(actor,true,zoom);
   if(normal[3]-normal[1]<12*zoom)throw Error('Missing '+zombieVariant+' '+animationAction);
   worst=Math.max(worst,...normal.map((v,i)=>Math.abs(v-cached[i])));checked++;
  }
 }
 return {png:c.canvas.toDataURL(),checked,worst};
}
async function scene(){
 const errors=[];
 window.addEventListener('error',e=>errors.push(e.message));
 window.addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));
 await window.wildboundBoot.ready;
 const {Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs');
 const {startHouseHorde}=await import('./src/homestead-board.mjs');
 const ctx=window.wildboundPolishTest,g=ctx.game;
 g.players=[];g.seed=273;g.random=()=>.31;
 const p=g.addPlayer('keyboard','Defender');
 enterWildLands(g,{persistent:true,homeStart:true});
 g.trainTest.finalGame={opened:true,cells:{},last:{},neighborhood:false,lionDrawn:true};
 const r=ctx.renderer=new Renderer(document.getElementById('game-canvas'),ctx.assets);
 g.sky={elapsed:100};ctx.show('play');if(ctx.paused)ctx.resume();
 const wait=()=>new Promise(res=>requestAnimationFrame(res));
 for(let i=0;i<240&&(i<5||g.trainTest.preparing||!g.trainTest.streamCoverage?.groundReady);i++)await wait();
 const result=startHouseHorde(g,p.id,25);
 if(!result.ok)throw Error(result.message);
 const {x,y}=result.quest.home,actors=g.enemies.filter(e=>e.houseSiege);
 // Pose one of each in the same plane, outside the homestead.
 const row=['shambler','one_arm','broken_jaw','runner','gravebell'].map(k=>actors.find(e=>e.zombieVariant===k));
 const update=g.update.bind(g);g.update=()=>{};
 g.enemies=row;
 Object.assign(p,{x:x-129,y:y+402,faceX:1,faceY:0});
 for(const [i,e] of row.entries())Object.assign(e,{x:x-89+i*39,y:p.y,faceX:-.4,faceY:.9,moving:true,step:1.5});
 const boss=row.at(-1);
 Object.assign(boss,{moving:false,zombieWindup:.45,zombieWindupDuration:1.15,zombieAim:{x:-1,y:0}});
 r.hordeCamera={x:x-28,y:p.y-24,zoom:1.15};
 for(let i=0;i<22;i++)await wait();
 if(errors.length)throw Error(JSON.stringify(errors));
 const png=r.canvas.toDataURL();g.update=update;
 return {png};
}
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:984,height:588,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 const source=process.argv.find(v=>v.startsWith('alphav'));
 await w.loadFile(path.join(source?path.join(root,'dist',source,'Wildbound-win32-x64/resources/app'):root,'index.html'),{query:{tools:'1'}});
 const world=process.argv.includes('--scene');
 const {png,checked,worst}=await w.webContents.executeJavaScript('('+(world?scene:review).toString()+')()');
 fs.writeFileSync(path.join(out,'undead-'+(source||'source')+(world?'-scene':'')+'.png'),Buffer.from(png.split(',')[1],'base64'));
 if(!world)console.log({checked,worst});
 if(worst>1)throw Error('Zombie bounds diverged by '+worst+' pixels');
 w.destroy();app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
setTimeout(()=>app.exit(2),90000);

