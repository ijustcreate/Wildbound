const {app,BrowserWindow}=require('electron');
const {mkdirSync,mkdtempSync,writeFileSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const base=path.resolve(root,process.env.WILDBOUND_VERIFY_APP||'.');
const out=path.join(root,'test-output','easter-detail-art');
mkdirSync(out,{recursive:true});
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-easter-details-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1200,height:820,webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  const {samples,images}=await win.webContents.executeJavaScript(`(${review})()`);
  for(const [name,data]of Object.entries(images))writeFileSync(path.join(out,name+'.png'),Buffer.from(data,'base64'));
  const report={base,title:await win.webContents.getTitle(),muted:win.webContents.isAudioMuted(),errors,samples};
  writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
  if(errors.length)throw Error(errors.join('\n'));
  console.log(JSON.stringify(report));app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}
});

async function review(){
 await wildboundBoot.ready;
 const {Game}=await import('./src/core.mjs');
 const {Renderer}=await import('./src/render.mjs');
 const {EASTER_DETAIL_KINDS,EASTER_ANIMATED_DETAILS,drawEasterDetail,easterDetailBounds}=await import('./src/easter-village-detail-art.mjs');
 const game=new Game(()=>.5,{deferWorld:true});
 const hero=game.addPlayer('keyboard','Scale reference');
 const renderer=new Renderer(document.querySelector('#game-canvas'),wildboundPolishTest.assets);
 const samples=[];
 const hash=bytes=>{let n=2166136261;for(const byte of bytes)n=Math.imul(n^byte,16777619);return n>>>0;};
 const crop=document.createElement('canvas');crop.width=128;crop.height=96;
 const pen=crop.getContext('2d',{willReadFrequently:true});
 for(const kind of EASTER_DETAIL_KINDS){
  const frames=new Set();
  let minX=128,maxX=0,minY=96,maxY=0;
  const prop={kind,x:64,y:63,scale:1},bounds=easterDetailBounds(prop);
  for(let frame=0;frame<10;frame++){
   pen.clearRect(0,0,128,96);
   drawEasterDetail(pen,prop,frame/7);
   const data=pen.getImageData(0,0,128,96).data;
   frames.add(hash(data));
   for(let i=0;i<data.length;i+=4)if(data[i+3]>=30){
    const x=i/4%128,y=Math.floor(i/4/128);
    minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
   }
  }
  const animated=EASTER_ANIMATED_DETAILS.includes(kind);
  if(animated!==(frames.size>1)||minX<bounds.left||maxX>=bounds.right||minY<bounds.top||maxY>=bounds.bottom||
   maxY-prop.y>8||maxX-minX<10||prop.y-minY<9)throw Error('Easter detail failed its crop, contact or motion: '+JSON.stringify({kind,animated,frames:frames.size,minX,maxX,minY,maxY,bounds}));
  samples.push({kind,frames:frames.size,width:maxX-minX+1,aboveGround:prop.y-minY,belowGround:maxY-prop.y});
 }

 const make=(scale)=>{
  const canvas=document.createElement('canvas');
  canvas.width=880;canvas.height=570;
  const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
  c.fillStyle='#253e36';c.fillRect(0,0,canvas.width,canvas.height);
  c.fillStyle='#d9d7b5';c.font='bold 19px system-ui';c.fillText('Easter village details · '+scale+'× native pixels',25,31);
  EASTER_DETAIL_KINDS.forEach((kind,i)=>{
   const col=i%5,row=Math.floor(i/5),x=col*172+12,y=row*143+46;
   c.fillStyle=(i%2?'#74835f':'#586e51');c.fillRect(x,y,163,118);
   c.fillStyle='#adb28a30';
   for(let n=0;n<44;n++)c.fillRect(x+3+(n*1771+i*39)%153,y+4+(n*711+i*67)%105,2+n%4,1);
   if(i<9){c.fillStyle='#9b8c6e';c.fillRect(x+10,y+71,146,31);c.fillStyle='#ad9c78';
    for(let u=15;u<145;u+=17)c.fillRect(x+u,y+73+(u%3)*8,10,2);
   }
   drawEasterDetail(c,{kind,x:x+81,y:y+102,scale,variant:i%4},i*.087);
   c.fillStyle='#d9d7b5';c.font='13px system-ui';c.fillText(kind.replaceAll('-',' '),x+7,y+134);
  });
  c.fillStyle='#60755a';c.fillRect(12,490,163,66);
  renderer.animator.draw(c,{...hero,x:95,y:546,faceX:0,faceY:1},0,43);
  c.fillStyle='#d9d7b5';c.fillText('Original explorer at size 43',190,525);
  return canvas.toDataURL().split(',')[1];
 };
 return {samples,images:{'01-details-native':make(1),'02-details-enlarged':make(2)}};
}
