const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),stage=process.argv.includes('--before')?'before':'after';
const flip=process.argv.includes('--flip');
const out=path.join(root,'sword-review',stage+(flip?'-flip':''));
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(root,'test-output/swords-')));
app.disableHardwareAcceleration();
async function setup(flip){
 const pm=await import('./src/player-motion.mjs'),{DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
 const {ITEMS,itemKind}=await import('./src/items.mjs'),{drawItem}=await import('./src/item-art.mjs');
 for(let n=0;n<200&&!pm.playerMotion.nativeHumanoidRevision;n++)await new Promise(resolve=>setTimeout(resolve,100));
 const model=pm.playerModelFor({device:0});
 if(!model.gameplayScale)throw Error('No gameplay rig');
 const cycle=(action,n)=>Array.from({length:n},(_,i)=>({playerFrame:model.clips[action].length*i/n}));
 const attack=(clip,duration,n,extra={})=>Array.from({length:n},(_,i)=>({attackClip:clip,attackDuration:duration,attack:duration*(1-i/n),...extra}));
 const frames={
  Hold:cycle('idle',3),
  Walk:cycle('walk',6).map(v=>({...v,moving:true,walking:true})),
  Run:cycle('run',6).map(v=>({...v,moving:true})),
  Guard:cycle('block',2).map(v=>({...v,blocking:true})),
  Slash:attack('slash',.30,6),
  Combo:[...attack('swipe_one',.30,7),...attack('swipe_two',.30,7),...attack('swipe_big',.46,10)],
  Charge:[...Array.from({length:7},(_,i)=>({charge:(i+1)*1.2/7,swordChargeAim:true})),...attack('swipe_big',.46,10,{swordReleasePower:1})],
 };
 const ids=Object.keys(ITEMS).filter(id=>ITEMS[id].albumTool==='blade'||(itemKind(id)==='sword'&&!['cursed_axe','stick','skeleton_long_axe'].includes(id)&&ITEMS[id].style!=='whip'));
 const s=144;
 window.capture=async(id,chargeOnly,holdOnly)=>{
  const list=Object.values(frames).flat(),canvas=document.createElement('canvas');
  canvas.width=8*s;canvas.height=s*list.length;
  const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
  const edges=[];
  const start=chargeOnly?list.length-frames.Charge.length:0;
  const end=holdOnly?list.findIndex((v,i)=>i>=start&&v.attackClip):list.length;
  if(chargeOnly){
   const previous=new Image();
   previous.src='sword-review/after'+(flip?'-flip':'')+'/'+id+'.png';
   await previous.decode();
   if(previous.width!==canvas.width||previous.height!==canvas.height)throw Error('Capture layout changed');
   c.drawImage(previous,0,0);
   c.clearRect(0,start*s,canvas.width,(end-start)*s);
  }
  for(let i=start;i<end;i++)for(let d=0;d<8;d++){
   const f=list[i];
   const [faceX,faceY]=pm.directionVector(d);
   const equipment=ITEMS[id].slot==='hand2'?{hand1:'reedwatch_duel_blade',hand2:id}:{hand1:id};
   if(flip)[equipment.hand1,equipment.hand2]=[equipment.hand2,equipment.hand1];
   const actor={faceX,faceY,hp:100,device:0,appearance:{...DEFAULT_APPEARANCE},equipment,...f};
   c.save();c.translate(d*s+72,i*s+110);c.scale(2,2);pm.drawPlayer(c,actor,i/20);c.restore();
  }
  const pixels=c.getImageData(0,0,canvas.width,canvas.height).data;
  const opaque=(x,y)=>pixels[(y*canvas.width+x)*4+3]!==0;
  for(let y=0;y<canvas.height;y+=s)for(let x=0;x<canvas.width;x+=s){
   for(let k=0;k<s;k++)if(opaque(x+k,y)||opaque(x+k,y+s-1)||opaque(x,y+k)||opaque(x+s-1,y+k)){
    edges.push([x/s,y/s]);break;
   }
  }
  return [canvas.toDataURL().split(',')[1],edges];
 };
 const icons=document.createElement('canvas');icons.width=48;icons.height=48*ids.length;
 ids.forEach((id,i)=>drawItem(icons.getContext('2d'),id,24,i*48+24,48));
 return {catalog:ids.map(id=>({id,name:ITEMS[id].name,slot:ITEMS[id].slot})),clips:Object.entries(frames).map(([k,v])=>[k,v.length]),icons:icons.toDataURL().split(',')[1]};
}
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
 const run=code=>w.webContents.executeJavaScript(code);
 await run('window.wildboundBoot.ready');
 const {catalog,clips,icons}=await run('('+setup+')('+flip+')');
 console.log(stage,catalog.length,clips);
 const save=(id,data)=>fs.writeFileSync(path.join(out,id+'.png'),Buffer.from(data,'base64'));
 if(stage==='before'&&fs.existsSync(path.join(out,'icons.png')))throw Error('Preserve existing baseline');
 save('icons',icons);
 fs.writeFileSync(path.join(out,'../catalog.js'),'const catalog='+JSON.stringify(catalog)+',clips='+JSON.stringify(clips)+';\n');
 for(const {id} of catalog){
  if(process.argv.includes('--sample')&&!['sword','moon_blade','sister_saber_black','sun_blade','excalibur'].includes(id))continue;
  const [data,edges]=await run('capture('+JSON.stringify(id)+','+process.argv.includes('--charge')+','+(process.argv.includes('--charge')&&process.argv.includes('--hold-only'))+')');
  save(id,data);console.log(id,edges);
 }
 app.exit();
}).catch(e=>{console.error(e);app.exit(1)});
