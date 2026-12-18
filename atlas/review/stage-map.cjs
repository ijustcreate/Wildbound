const {app,nativeImage}=require("electron");
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {PNG}=require("pngjs");
const items=require("./data.js").filter(i=>!i.room && !i.ui);
const folder=process.argv.find(x=>/^Atlas-review-[a-zA-Z0-9_-]+$/.test(x));
assert(folder,"Pass the fresh export folder name");
const root=path.resolve(__dirname,"../../dist",folder),raw=path.join(root,"raw/wild");
const stage=path.join(root,"review");
const map=require("../../scripts/atlas-maps.json").find(m=>m.id==="wild");
app.setPath("userData",fs.mkdtempSync(path.join(require("node:os").tmpdir(),"wild-grid-")));
app.commandLine.appendSwitch("mute-audio");
app.whenReady().then(()=>{
 fs.mkdirSync(stage,{recursive:true});
 const overview=new PNG({width:map.w/16,height:map.h/16});
 const partial=process.argv.includes("--preview-sections");
 const crops=items.map(i=>({i,left:i.x-map.x-360,top:i.y-map.y-216,png:new PNG({width:720,height:432}),pixels:0}));
 let count=0;
 for(let j=0;j<5;j++)for(let i=0;i<5;i++){
  if(partial&&fs.existsSync(path.join(stage,"check-"+(j*5+i)+".jpg")))continue;
  if(partial&&!fs.existsSync(path.join(raw,(i*4096+(i===4?4096:2048))+"-"+(j*4096+2048)+".png")))continue;
  const section=new PNG({width:i===4?1280:1024,height:1024});
  for(let b=0;b<2;b++)for(let a=0;a<(i===4?3:2);a++){
   const x=i*4096+a*2048,y=j*4096+b*2048;
   const data=fs.readFileSync(path.join(raw,x+"-"+y+".png"));
   const tile=nativeImage.createFromBuffer(data),size=tile.getSize();
   assert.equal(size.width,Math.min(2048,map.w-x));assert.equal(size.height,2048);
   count++;
   for(const [dest,d,u,v] of [[section,4,a*512,b*512],[overview,16,x/16,y/16]]){
    const thumb=PNG.sync.read(tile.resize({width:size.width/d,quality:"best"}).toPNG());
    PNG.bitblt(thumb,dest,0,0,thumb.width,thumb.height,u,v);
   }
   let source;
   for(const q of crops){
    const l=Math.max(q.left,x),t=Math.max(q.top,y),w=Math.min(q.left+720,x+size.width)-l,h=Math.min(q.top+432,y+size.height)-t;
    if(w<=0||h<=0)continue;
    source??=PNG.sync.read(data);
    PNG.bitblt(source,q.png,l-x,t-y,w,h,l-q.left,t-q.top);
    q.pixels+=w*h;
   }
  }
  fs.writeFileSync(path.join(stage,(j*5+i)+".jpg"),nativeImage.createFromBuffer(PNG.sync.write(section)).toJPEG(93));
  if(partial)fs.writeFileSync(path.join(stage,"check-"+(j*5+i)+".jpg"),nativeImage.createFromBuffer(PNG.sync.write(section)).resize({height:600}).toJPEG(94));
 }
 if(partial){console.log("Previewed",count,"fresh tiles");app.quit();return;}
 assert.equal(count,110);
 fs.writeFileSync(path.join(stage,"map.png"),PNG.sync.write(overview));
 for(const q of crops){
  assert.equal(q.pixels,720*432,q.i.id);
  fs.writeFileSync(path.join(stage,q.i.id+".png"),PNG.sync.write(q.png));
 }
 console.log("Validated",count,"tiles and staged",crops.length,"locations and 25 sections",stage);
 app.quit();
}).catch(e=>{console.error(e);app.exit(1);});
