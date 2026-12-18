const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),sample=process.argv.includes('--sample');
const out=path.join(root,sample?'test-output/shield-sample':'shield-review/motion');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(root,'test-output/shield-motion-')));
app.disableHardwareAcceleration();
async function setup(){
 const pm=await import('./src/player-motion.mjs'),{DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
 const {DEFAULT_COMBOS}=await import('./src/combat-combos.mjs');
 const combo=DEFAULT_COMBOS.find(v=>v.kind==='sword_shield').steps;
 for(let n=0;n<200&&!pm.playerMotion.nativeHumanoidRevision;n++)await new Promise(resolve=>setTimeout(resolve,100));
 const model=pm.playerModelFor({device:0});
 if(!model.gameplayScale)throw Error('No gameplay rig');
 const cycle=(action,n)=>Array.from({length:n},(_,i)=>({playerFrame:model.clips[action].length*i/n}));
 const attack=(clip,duration,n,extra={})=>Array.from({length:n},(_,i)=>({attackClip:clip,attackDuration:duration,attack:duration*(1-i/n),...extra}));
 const frames={
  carry:cycle('idle',16),
  walk:cycle('walk',16).map(v=>({...v,moving:true,walking:true})),
  run:cycle('run',16).map(v=>({...v,moving:true})),
  block:cycle('block',20).map((v,i)=>({...v,blocking:true,...(i>=8?{shieldContactAt:.4}:{})})),
  combo:combo.flatMap(({clip},i)=>attack(clip,i===2?.46:.30,i===2?14:9)),
  charge:[...Array.from({length:24},(_,i)=>({charge:(i+1)/20,swordChargeAim:true})),...attack('swipe_big',.46,10,{swordReleasePower:1})],
 };
 window.capture=(id,key,flip)=>{
  const list=frames[key],s=128,canvas=document.createElement('canvas');
  canvas.width=8*s;canvas.height=s*list.length;
  const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
  for(const [i,f] of list.entries())for(let d=0;d<8;d++){
   const [faceX,faceY]=pm.directionVector(d);
   const actor={faceX,faceY,hp:100,device:0,appearance:{...DEFAULT_APPEARANCE},equipment:flip?{hand1:id,hand2:'sword'}:{hand1:'sword',hand2:id},...f};
   c.save();c.translate(d*s+64,i*s+101);c.scale(2,2);pm.drawPlayer(c,actor,i/(key==='combo'?30:20));c.restore();
  }
  // Detect a sword ribbon crossing into the preceding frame, even at the
  // top of a heavy release. Every cell must have a clear outer pixel.
  const pixels=c.getImageData(0,0,canvas.width,canvas.height).data;
  const opaque=(x,y)=>pixels[(y*canvas.width+x)*4+3]!==0;
  for(let y=0;y<canvas.height;y+=s)for(let x=0;x<canvas.width;x+=s){
   for(let k=0;k<s;k++){
    if(opaque(x+k,y)||opaque(x+k,y+s-1)||opaque(x,y+k)||opaque(x+s-1,y+k))
     throw Error([id,key,'edge contact',x/s,y/s].join(' '));
   }
  }
  return canvas.toDataURL().split(',')[1];
 };
 return Object.fromEntries(Object.entries(frames).map(([k,v])=>[k,v.length]));
}
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
 const run=code=>w.webContents.executeJavaScript(code);
 await run('window.wildboundBoot.ready');
 const frames=await run('('+setup+')()');
 console.log(frames);
 const {shieldIds}=await import('../src/shield-art.mjs');
 if(!sample){
  const {ITEMS}=await import('../src/items.mjs');
  const stats=shieldIds.map(id=>{
   const {name,blockChance,guardChance,shieldReduction}=ITEMS[id];
   return {id,name,blockChance,guardChance,shieldReduction};
  });
  fs.writeFileSync(path.join(out,'../stats.js'),'const shields='+JSON.stringify(stats,null,2)+';\n');
 }
 for(const id of sample?['moon_shield']:shieldIds){
  for(const flip of [false,true])for(const k of Object.keys(frames)){
   if(process.argv.includes('--charge')&&k!=='charge')continue;
   const data=await run("capture('"+id+"','" + k + "',"+flip+")");
   fs.writeFileSync(path.join(out,id+'-'+k+(flip?'-flip':'')+'.png'),Buffer.from(data,'base64'));
  }
  console.log(id);
 }
 app.exit();
}).catch(e=>{console.error(e);app.exit(1)});
