const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const src=fs.readFileSync(path.join(__dirname,'verify-maple-heritage.cjs'),'utf8');
const start=src.indexOf(' p.mapleWest=true;t.finalGame.western=true;');
const end=src.indexOf(' return {images,checks,failure:',start);
const body=`
 const {carProject}=await import('./src/car-projection.mjs');

 const {rvEntry,useRv}=await import('./src/rv-cabin.mjs');
 const rv=g.house.vehicles.find(v=>v.kind==='rv');
 if(!rv)throw Error('No RV');
 const at=(x,y)=>Object.assign(p,carProject(rv,x,y),{groundHeight:0,jumpHeight:0});
 at(-52,-51);check('driver door',rvEntry(g,rv,p)?.seat.id==='driver');
 interactHouseVehicle(g,p);
 shot('driver',{x:rv.x,y:rv.y-32,zoom:1.35});
 interactHouseVehicle(g,p);
 p.rvCabin=rv.id;p.groundHeight=24;at(0,16);
 const entry=rvEntry(g,rv,p);check('loft access',entry?.rv==='bed');useRv(g,p,entry);
 shot('loft',{x:rv.x,y:rv.y-32,zoom:1.35});
 delete p.rvCabin;delete p.rvRest;p.groundHeight=0;
 p.mapleWest=true;t.finalGame.western=true;


 for(const b of cottages){
  place((b.left+b.right)/2,(b.top+b.front)/2);
  overhead('shop'+b.index,b.left-35,b.top-65,b.right-b.left+70,b.front-b.top+115,1,
   (pen,objects)=>check("interior visible "+b.index,openCottage(pen,homes[b.index],g,objects)));
 }
 view('stable',X(117),Y(280));
`;
const file=path.join(__dirname,'.rv-loft-harness.cjs');
fs.writeFileSync(file,(src.slice(0,start)+body+src.slice(end)).replaceAll('maple-heritage','rv-loft').replace('images[name]=map.toDataURL();',`if(name.startsWith('shop')){
   const pixels=pen.getImageData(0,0,map.width,map.height).data;
   let opaque=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>0)opaque++;
   check('populated capture '+name,opaque>map.width*map.height*.35);
  }
  images[name]=map.toDataURL();`));
const r=cp.spawnSync(process.execPath,[file],{stdio:'inherit'});
fs.unlinkSync(file);process.exit(r.status??1);
