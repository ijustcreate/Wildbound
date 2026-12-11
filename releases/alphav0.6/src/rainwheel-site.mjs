// Ground coordinates are the original Jade Courtyard lot. Fixtures, collision,
// terrain height and the editor all use the same objects.
const sites = new WeakMap();
const left = 2980, top = 2550;
const baseId = 'jungle-temple';
// Keep the previous editor keys for the fixtures that were rebuilt in place.
const torchIds=['temple-torch-2:520:1050','temple-torch-3:1064:1050','temple-torch-0:520:510','temple-torch-1:1064:510'];
const statueIds=['temple-statue-0:523:616','temple-statue-1:1051:616','temple-statue-2:523:896','temple-statue-3:1051:896'];
const rect = (x,y,w,h) => ({x:left+x,y:top+y,w,h});
const tier = (name,x,y,w,h,height,corner) => ({...rect(x,y,w,h),name,height,corner});
const fixture = (part,cx,foot,w,h,options={}) => ({
  ...rect(cx-w/2,foot-h,w,h),id:baseId+':'+part+':'+cx+':'+foot,
  kind:'temple_'+part,rainPart:part,destructible:!['wheel','coffer','lectern','valve'].includes(part),...options
});
const stair = (x,y,w,h,low,high,axis='north',id) => ({
  ...rect(x,y,w,h),kind:'rug',rainPart:'stair',id:id||baseId+':stair:'+x+':'+y,low,high,axis
});
const wall = (x,y,w,h,rise) => ({
  ...rect(x,y,w,h),id:baseId+':wall:'+x+':'+y,kind:'wall',rainPart:'parapet',rise
});

function makeSite(){
  const floors=[
    tier('court',0,453,640,177,7,35),
    tier('archive',58,245,524,165,24,25),
    tier('crown',124,0,392,198,44,28)
  ];
  const stairs=[
    stair(267,630,106,40,0,7),
    stair(260,410,120,43,7,24,'north','jungle-temple:rug:1008:558'),
    stair(264,198,112,47,24,44),
    stair(14,310,44,58,0,24,'east'),
    stair(582,272,44,58,0,24,'west')
  ];
  const walls=[
    wall(40,613,209,11,12),wall(391,613,209,11,12),
    wall(24,490,11,83,14),wall(605,490,11,83,14),
    wall(90,391,163,13,16),wall(387,391,163,13,16),
    wall(145,181,112,12,20),wall(383,181,112,12,20),
    wall(139,44,13,99,16),wall(488,44,13,99,16)
  ];
  const furniture=[...stairs,
    fixture('wheel',320,65,120,43),fixture('coffer',320,286,38,17),
    fixture('lectern',157,330,28,16),fixture('valve',199,120,28,16),
    fixture('seal',320,202,90,7,{kind:'rug'}),
    fixture('arch',320,604,132,7,{kind:'rug'}),fixture('pier',258,604,25,18),fixture('pier',382,604,25,18),
    fixture('gallery',197,285,92,7,{kind:'rug'}),fixture('pier',153,285,22,15),fixture('pier',241,285,22,15),
    fixture('gallery',444,285,92,7,{kind:'rug'}),fixture('pier',400,285,22,15),fixture('pier',488,285,22,15),
    fixture('turret',224,54,48,26),fixture('turret',416,55,48,26),
    ...[[41,466,0],[571,433,1],[90,393,2],[548,254,1],[110,203,2],[512,204,0],
      [146,31,1],[477,53,0],[207,418,2],[419,420,0],[56,623,1],[588,612,2]].map(
      ([x,y,i])=>fixture('jungle_bed',x,y,23,12,{kind:'rug',variant:i})),
    fixture('spout',152,405,50,20,{id:baseId+':'+statueIds[0]}),fixture('spout',488,405,50,20,{id:baseId+':'+statueIds[1]}),
    ...[[73,581],[563,574],[110,283],[525,310],[192,77],[448,77]].map(
      ([x,y],i)=>fixture(i===1?'broken':'column',x,y,30,15,{variant:i})),
    ...[[250,625],[390,625],[248,400],[392,400],[250,193],[390,193]].map(
      ([x,y],i)=>fixture('brazier',x,y,16,13,{variant:i,light:true,lightRadius:70,...(torchIds[i]?{id:baseId+':'+torchIds[i]}:{})})),
    fixture('stele',94,506,29,17,{id:baseId+':'+statueIds[2]}),fixture('stele',547,513,29,17,{id:baseId+':'+statueIds[3],variant:1}),
    // A ground-level runnel below each jaguar mouth and native growth in the cracks.
    ...[152,488].map(x=>fixture('basin',x,506,48,45,{kind:'rug'})),
    ...[[28,610,0],[78,444,1],[587,472,2],[603,598,1],[506,380,2],
      [92,261,0],[543,244,1],[143,42,2],[473,34,0],[396,66,1],
      [211,608,1],[94,387,2],[437,173,0]].map(([x,y,i])=>fixture('fern',x,y,20,10,{kind:'rug',variant:i}))
  ];
  return {id:baseId,name:'Rainwheel Temple',temple:true,floors,walls,furniture,doors:[],paths:[],
    floorZones:[],rooms:[],trees:[],pools:[],vehicles:[],destructionRevision:0,
    stairs,braziers:furniture.filter(b=>b.rainPart==='brazier'),focus:Object.fromEntries(furniture.filter(f=>['wheel','coffer','lectern','valve','seal'].includes(f.rainPart)).map(f=>[f.rainPart,f]))};
}
export function rainwheelSite(design){
  if(!design?.wildLands||design.activeRoom)return null;
  let site=sites.get(design);
  if(!site){site=makeSite();sites.set(design,site);}
  return site;
}
const contains=(r,x,y)=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
export function inTempleTier(f,x,y){
  if(!contains(f,x,y))return false;
  const dx=Math.min(x-f.x,f.x+f.w-x),dy=Math.min(y-f.y,f.y+f.h-y);
  return dx+dy>=f.corner;
}
export function rainwheelHeight(design,x,y){
  const site=rainwheelSite(design);
  if(!site)return 0;
  const court=site.floors[0];
  if(x<court.x-60||x>court.x+court.w+60||y<court.y-530||y>court.y+court.h+65)return 0;
  for(const s of site.stairs)if(contains(s,x,y)){
    const progress=s.axis==='north'?1-(y-s.y)/s.h:s.axis==='east'?(x-s.x)/s.w:1-(x-s.x)/s.w;
    return s.low+(s.high-s.low)*progress;
  }
  for(const f of site.floors)if(inTempleTier(f,x,y))return f.height;
  return 0;
}
export function rainwheelOpen(g){
  return !!(g.rainwheelTemple?.defeated||g.templeTigersSummoned&&!g.ghosts?.some(a=>a.ritualTiger&&a.hp>0));
}
export function rainwheelBlocked(g,x,y,r,from,height,projectile){
  const d=g.trainTest.design,site=rainwheelSite(d);
  if(!site)return false;
  const gate=site.focus.seal;
  if(x+r>=gate.x-14&&x-r<=gate.x+gate.w+14&&y+r>=gate.y&&y-r<=gate.y+gate.h&&height<45&&!rainwheelOpen(g))return true;
  if(!from||projectile||from.broomMount||from.wingHover||from.flying)return false;
  return rainwheelHeight(d,x,y)-rainwheelHeight(d,from.x,from.y)>Math.max(8,height+4);
}
export function rainwheelLights(design){
  const site=rainwheelSite(design);
  if(!site)return [];
  return site.braziers.filter(b=>!b.destroyed).map(b=>{
    const {x,y}=templeFoot(b),groundLift=rainwheelHeight(design,x,y-1);
    return {x,y,groundLift,height:groundLift+34,radius:82,intensity:.83,color:'#ffc47b',owner:b.id};
  });
}
export const templeFoot=f=>({x:f.x+f.w/2,y:f.y+f.h});
