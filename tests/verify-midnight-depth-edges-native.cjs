const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','midnight-depth-edges-native');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-midnight-depth-')));app.commandLine.appendSwitch('mute-audio');
const timeout=setTimeout(()=>app.exit(2),120000);
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1280,height:720,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});win.webContents.setAudioMuted(true);
 const errs=[];win.webContents.on('console-message',e=>{if(e.level==='error')errs.push(e.message)});
 try{
 await win.loadFile(path.join(process.cwd(),'tests','felix-arcade-checkpoints.browser.html'));
 const data=await win.webContents.executeJavaScript(`(async()=>{
 const {createSurvivorGame}=await import('../src/felix-arcade-survivor.mjs'),{HUNT_WORLD_WIDTH:W,HUNT_WORLD_HEIGHT:H}=await import('../src/felix-arcade-survivor-world.mjs');
 const cv=document.createElement('canvas'),game=createSurvivorGame({seed:4321,canvas:cv});await game.assetsReady;game.start();const s=game.exportSave(),house=game.inspect().buildings.find(b=>b.style==='snow');
 s.enemies=[];s.spawnClock=99;s.burstClock=99;s.waveBanner=0;s.time=19;s.p.inv=0;
 const images={},checks=[],fill=CanvasRenderingContext2D.prototype.fillRect,drawImage=CanvasRenderingContext2D.prototype.drawImage;
 function probe(name,x,y,inside=true){
  Object.assign(s.p,{x,y,dir:0});if(!game.importSave(s))throw Error('fixture '+name);const p=game.inspect().player;
  const cx=Math.round(Math.max(0,Math.min(W-384,p.x-192))),cy=Math.round(Math.max(-31,Math.min(H-216+12,p.y-108))),bx=Math.round(house.x-cx),by=Math.round(house.y-cy),order=[];let hero;
  CanvasRenderingContext2D.prototype.fillRect=function(xx,yy,w,h){if(this.canvas===cv){
   if(xx===bx&&yy===by-7&&w===house.w&&h===10)order.push('rear');
   if(xx===bx&&yy===by-3&&w===4&&h===house.h+3)order.push('left');
   if(xx===bx+house.w-4&&yy===by-3&&w===4&&h===house.h+3)order.push('right');
   if(xx===bx&&yy===by+house.h-3&&w===house.w/2-7&&h===4)order.push('front');
  }return fill.apply(this,arguments)};
  CanvasRenderingContext2D.prototype.drawImage=function(...a){if(this.canvas===cv&&a.length===9&&a[0]?.naturalWidth===512&&a[2]<256&&a[3]===32&&a[4]===32){order.push('hero');hero={x:a[5],y:a[6],width:a[7],height:a[8]}}return drawImage.apply(this,a)};
  try{game.draw()}finally{CanvasRenderingContext2D.prototype.fillRect=fill;CanvasRenderingContext2D.prototype.drawImage=drawImage;}
  if(!hero)throw Error('hero atlas not rendered '+name);
  if(inside){const i=order.indexOf('hero');if(!['rear','left','right'].every(k=>order.indexOf(k)>=0&&order.indexOf(k)<i)||order.indexOf('front')<=i)throw Error(name+' wrong order '+order);}
  images[name]=cv.toDataURL();checks.push({name,order,hero,p:{x:p.x,y:p.y}});
  return hero;
 }
 probe('indoors-rear',house.x+house.w/2,house.y+5);
 probe('indoors-left',house.x+4,house.y+15);
 probe('indoors-right',house.x+house.w-4,house.y+15);
 probe('indoors-front',house.x+5,house.y+house.h-3);
 probe('outside-snow',house.x+house.w/2,house.y+house.h+10,false);
 for(const [name,x,y] of [['top',1450,12],['bottom',1450,H-8],['left',9,460],['right',W-9,460]]){
  const h=probe('edge-'+name,x,y,false);
  if(h.x<0||h.y<31||h.x+h.width>384||h.y+h.height>204)throw Error('clipped sprite '+name+': '+JSON.stringify(h));
 }
 return {images,checks};
 })()`);
 for(const [name,uri]of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(uri.split(',')[1],'base64'));
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks:data.checks,errors:errs,muted:win.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({checks:data.checks,errors:errs}));clearTimeout(timeout);app.exit(errs.length?1:0);
 }catch(e){fs.writeFileSync(path.join(out,'error.txt'),String(e.stack||e));console.error(e,errs);clearTimeout(timeout);app.exit(1)}
});
