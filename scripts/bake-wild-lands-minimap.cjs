const {app,BrowserWindow}=require('electron');
const {mkdtempSync,writeFileSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-minimap-bake-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async()=>{
 const window=new BrowserWindow({show:false});
 window.webContents.setAudioMuted(true);
 try{
  await window.loadFile(path.join(root,'index.html'));
  const data=await window.webContents.executeJavaScript(`(${bake})().catch(error=>({error:error.stack}))`);
  if(data.error)throw Error(data.error);
  const output=path.join(root,'assets','wild-lands-minimap-preview.json');
  writeFileSync(output,JSON.stringify(data,null,1)+'\n');
  console.log(`Baked ${data.width}×${data.height} Wild Lands minimap from the native painter.`);
  app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}
});

async function bake(){
 await wildboundBoot.ready;
 const {wildLandsDesign}=await import('./src/wild-lands.mjs');
 const {wildLandsTop}=await import('./src/wild-north-geography.mjs');
 const {drawWildLandsMap}=await import('./src/wild-lands-art.mjs');
 const design=wildLandsDesign(),top=wildLandsTop(design);
 const width=128,height=Math.ceil(width*(design.height-top)/design.width);
 const canvas=new OffscreenCanvas(width,height),pen=canvas.getContext('2d',{willReadFrequently:true});
 drawWildLandsMap(pen,{design,streamDisabled:true},0,0,width,height);
 const raster=pen.getImageData(0,0,width,height).data;
 const keys=new Map(),pixels=new Uint8Array(width*height),colors=[];
 for(let i=0;i<pixels.length;i++){
  const r=raster[4*i]&248,g=raster[4*i+1]&248,b=raster[4*i+2]&248,key=(r<<16)|(g<<8)|b;
  if(!keys.has(key)){
   if(keys.size===256)throw Error('Preview quantization exceeded the 256-color palette.');
   keys.set(key,keys.size);
   colors.push(r,g,b);
  }
  pixels[i]=keys.get(key);
 }
 const encode=bytes=>btoa(String.fromCharCode(...bytes));
 return {width,height,worldWidth:design.width,worldHeight:design.height,worldTop:top,colors:encode(colors),pixels:encode(pixels)};
}
