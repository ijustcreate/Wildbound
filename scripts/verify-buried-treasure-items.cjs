const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{cwd:root,env,stdio:'inherit',windowsHide:true,timeout:120000});
 process.exit(child.status??1);
}
const {app,BrowserWindow}=require('electron');
const out=path.join(root,'test-output/buried-treasures');
fs.mkdirSync(out,{recursive:true});app.disableHardwareAcceleration();app.setPath('userData',path.join(out,'profile'));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 try{
  await win.loadFile(path.join(root,'index.html'));
  const result=await win.webContents.executeJavaScript('('+ (async()=>{
   const {ITEMS}=await import('./src/items.mjs');
   const {detailedItemCanvas,itemCanvas}=await import('./src/item-art.mjs');
   const {BURIED_TREASURE_ITEMS}=await import('./src/buried-treasure-items.mjs');
   const ids=Object.keys(BURIED_TREASURE_ITEMS),sheet=document.createElement('canvas');
   sheet.width=6*160;sheet.height=236;
   const ctx=sheet.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.fillStyle='#26302f';ctx.fillRect(0,0,sheet.width,sheet.height);
   const assert=(ok,label)=>{if(!ok)throw Error(label);};
   const checks=[];
   for(const [i,id] of ids.entries()){
    assert(ITEMS[id]===BURIED_TREASURE_ITEMS[id],id+' inventory registration');
    const detailed=detailedItemCanvas(id),small=itemCanvas(id);
    assert(detailed.width===48&&small.width===24,id+' dimensions');
    for(const image of [detailed,small]){
     const {width:n}=image,p=image.getContext('2d').getImageData(0,0,n,n).data;
     let opaque=0,colors=new Set();
     for(let y=0;y<n;y++)for(let x=0;x<n;x++){const q=(y*n+x)*4;if(p[q+3]){assert(x>0&&y>0&&x<n-1&&y<n-1,id+' non-clipped');opaque++;colors.add(p.slice(q,q+3).join(','));}}
     assert(opaque>n*n*.2&&colors.size>=5,id+' silhouette/palette');
    }
    const x=i*160;
    ctx.drawImage(small,x+12,12);ctx.drawImage(detailed,x+64,8);
    ctx.drawImage(detailed,x+8,76,144,144);
    checks.push(id);
   }
   assert(new Set(ids.slice(0,5).map(id=>ITEMS[id].sellPrice)).size===5,'distinct sell prices');
   assert(ids.slice(0,5).every(id=>ITEMS[id].sellPrice>0)&&ITEMS.buried_wishing_penny.sellPrice===0,'merchants and keepsake');
   return {checks,sheet:sheet.toDataURL()};
  }).toString()+')()');
  fs.writeFileSync(path.join(out,'icons.png'),Buffer.from(result.sheet.split(',')[1],'base64'));delete result.sheet;
  console.log(JSON.stringify(result));win.destroy();app.exit(0);
 }catch(error){console.error(error);app.exit(1);}
});