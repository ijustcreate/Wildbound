// Electron renderer comparison. Use real patrol placement, motion, wing poses
// and pixel recipes. The deterministic collision fixture rejects the first
// stop at alternate sites. This isolates the schedule from world streaming.
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const out=fs.mkdtempSync(path.join(root,'test-output','patrols-'));
app.setPath('userData',out);
app.commandLine.appendSwitch('mute-audio');
async function compare(versions){
 async function load(url){
  const {treasureSites}=await import(url+'treasure-sites.mjs');
  const {tickDiagonCritters:tick,visitDiagonCritters:visit}=await import(url+'diagon-critters.mjs');
  const {drawCritter:draw}=await import(url+'diagon-critter-art.mjs');
  return {treasureSites,tick,visit,draw};
 }
 const builds=await Promise.all(versions.map(load));
 const size=144;
 const c=new OffscreenCanvas(size,size).getContext('2d',{willReadFrequently:true});
 const frame=(build,g,site)=>{
  c.clearRect(0,0,size,size);
  const visible=(v,r)=>Math.abs(v.x-site.x)<size/2+r&&Math.abs(v.y-site.y)<size/2+r;
  c.save();c.translate(size/2-site.x,size/2-site.y);
  build.visit(g,a=>{if(visible(a,40))build.draw(c,a,g.trainTest.time);},visible);
  c.restore();
  return new Uint32Array(c.getImageData(0,0,size,size).data.buffer);
 };
 let diff=0,frames=0,visiblePixels=0;
 for(let pair=0;pair<8;pair++){
  const games=builds.map(build=>{
   const g={players:[{x:460,y:-6800,hp:100},{x:19450,y:9000,hp:100}],trainTest:{time:0,design:{wildLands:true}}};
   const sites=build.treasureSites(g);
   g.blocked=(x,y)=>sites.some((s,i)=>i%2===1&&x===s.x-17&&y===s.y-10);
   build.tick(g,1/60);
   return {g,sites:sites.slice(pair*2,pair*2+2)};
  });
  for(let i=0;i<=192;i++){
   for(const [b,{g,sites}] of games.entries()){
    if(i===2)sites.forEach((site,n)=>Object.assign(g.players[n],{x:site.x,y:site.y}));
    if(i===154)g.trainTest.digging={found:{[sites[1].id]:true}};
    g.trainTest.time+=1/60;builds[b].tick(g,1/60);
   }
   if(i%8!==0)continue;
   for(let n=0;n<2;n++){
    const [a,b]=games.map(({g,sites},k)=>frame(builds[k],g,sites[n]));
    let ink=0;
    for(let j=0;j<a.length;j++){if(a[j])ink++;if(a[j]!==b[j])diff++;}
    if(!ink)throw Error('Empty reference frame '+i);
    visiblePixels+=ink;frames++;
   }
  }
 }
 return {frames,compared:frames*size*size,visiblePixels,diff};
}
app.whenReady().then(async()=>{
 const versions=process.argv.filter(a=>/^alphav\d+\.\d+$/.test(a)||a==='source');
 if(versions.length!==2)throw Error('Pass two builds or a build and source');
 const paths=versions.map(v=>pathToFileURL(path.join(v==='source'?root:path.join(root,'dist',v,'Wildbound-win32-x64/resources/app'),'src')+path.sep).href);
 const page=path.join(out,'check.html');
 fs.writeFileSync(page,'<!doctype html><title>Patrol comparison</title>');
 const win=new BrowserWindow({show:false});
 win.webContents.setAudioMuted(true);
 await win.loadFile(page);
 const result=await win.webContents.executeJavaScript('('+compare.toString()+')('+JSON.stringify(paths)+')');
 fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({versions,...result}));
 console.log(out,result);win.destroy();app.exit(result.diff===0&&result.frames===400?0:1);
}).catch(error=>{console.error(error);app.exit(1)});
setTimeout(()=>app.exit(2),120000);
