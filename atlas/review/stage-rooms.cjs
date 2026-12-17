const fs = require("node:fs"), path = require("node:path"), {PNG} = require("pngjs");
const maps = require("../../scripts/atlas-maps.json");
const ids=process.argv.slice(3).filter(s=>/^WL-\d+$/.test(s));
const items = require("./data.js").filter(i => i.room && (!ids.length || ids.includes(i.id)));
const dir = path.resolve(__dirname,"../../dist",process.argv[2],"raw");
const images = path.join(__dirname,"images");
const original = process.argv.includes("--original");
for (const id of new Set(items.map(i=>i.s))) {
  const m = maps.find(j=>j.id===id);
  const p = new PNG({width:m.w,height:m.h});
  for(let x=0;x<m.w;x+=2048) for(let y=0;y<m.h;y+=2048) {
    const t=PNG.sync.read(fs.readFileSync(path.join(dir,id,x+"-"+y+".png")));
    PNG.bitblt(t,p,0,0,t.width,t.height,x,y);
  }
  const scale=Math.max(1,Math.ceil(m.w/1024));
  const overview=new PNG({width:Math.ceil(m.w/scale),height:Math.ceil(m.h/scale)});
  for(let y=0;y<overview.height;y++) for(let x=0;x<overview.width;x++) {
    const offset=4*scale*(y*m.w+x);
    p.data.copy(overview.data,4*(y*overview.width+x),offset,offset+4);
  }
  fs.writeFileSync(path.join(images,id+".png"),PNG.sync.write(overview));
  for(const i of items.filter(i=>i.s===id)) {
    const left=i.x-m.x-360, top=i.y-m.y-216;
    const x=Math.max(0,left), y=Math.max(0,top);
    const crop=new PNG({width:720,height:432});
    PNG.bitblt(p,crop,x,y,Math.min(m.w,left+720)-x,Math.min(m.h,top+432)-y,x-left,y-top);
    const file=path.join(images,original?"":"after",i.id+".png");
    if(!original || !fs.existsSync(file)) fs.writeFileSync(file,PNG.sync.write(crop));
  }
}
