// Apply a validated capture before appending a new round to data.js.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {PNG}=require("pngjs"),items=require("./data.js").filter(i=>!i.room && !i.ui);
const folder=process.argv[2];
assert(/^Atlas-review-[a-zA-Z0-9_-]+$/.test(folder));
const staged=path.resolve(__dirname,"../../dist",folder,"review");
const images=path.join(__dirname,"images");
const archive=path.join(images,"round"+Math.max(...items.map(i=>i.batch||1)));
const files=["map.png",...Array.from({length:25},(_,i)=>i+".jpg"),...items.map(i=>"after/"+i.id+".png")];
const changes=[];
for(const name of files){
 const source=path.join(staged,path.basename(name)),dest=path.join(images,name);
 const bytes=fs.readFileSync(source);
 if(name.endsWith(".png")){
  const {width,height}=PNG.sync.read(bytes);
  assert.deepEqual([width,height],name==="map.png"?[1344,1280]:[720,432],name);
 }else assert(bytes.length>100&&bytes.readUInt16BE(0)===0xffd8,name);
 if(!fs.existsSync(dest)||!bytes.equals(fs.readFileSync(dest)))changes.push({name,source,dest});
}
for(const {name,source,dest} of changes){
 const old=path.join(archive,name);
 if(fs.existsSync(dest)&&!fs.existsSync(old)){
  fs.mkdirSync(path.dirname(old),{recursive:true});
  fs.copyFileSync(dest,old,fs.constants.COPYFILE_EXCL);
 }
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 fs.copyFileSync(source,dest);
}
console.log("Refreshed",changes.length,"of",files.length,"files",changes.map(c=>c.name).join(" "));
