import {drawMaplePorchAwning,drawMapleAwningPost} from './maple-porch-awning.mjs';
import {roomTextiles,furnishings} from './maple-court-trim.mjs';
import {dormers} from './maple-court-details.mjs';
import {frontierFront} from './maple-frontier.mjs';
import {businesses} from './maple-court.mjs';
import {streetTrim,tradeFloor,tradeProp} from './maple-trade-art.mjs';
import {roofs,chimney,portico} from './maple-court-gardens.mjs';
import {drawBathroomFront} from './maple-court-bathroom.mjs';
import {drawRoofFragments} from './house-roof-damage.mjs';
import {homeEffects} from './maple-court-home-art.mjs';
import {furnitureArtSupportedAt} from './furniture-art.mjs';
import {drawBreakable,drawStructureDebris} from './structure-destruction.mjs';
import {drawForestAsset} from './forest-props.mjs';
import {drawHouseWall,drawHouseDoor,drawHouseFloor} from './house-architecture-art.mjs';
import {drawWindow,drawFurniture} from './house-render.mjs';
import {drawHouseRoof} from './house-roof.mjs';
import {drawGardenBed,drawGardenBench,drawGardenLamp} from './diagon-mage-garden.mjs';
import {drawForestTree,drawLeafShade,treeSeason} from './forest-tree-art.mjs';
import {swingOffset} from './maple-court-life.mjs';
import {X,Y,unit,trees,homes,courtStructures,inCottage,doorNear} from './maple-court.mjs';

export const grove=new Map(trees.map(([x,y,height,species],i)=>[trees[i],{
 kind:'tree',procedural:true,treeType:species||['oak','birch','maple','pine','oak'][i%5],
 x:X(x),y:Y(y),rootY:Y(y),size:height||102+(i*17%48),seed:901+i*73,
}]));
export function shadeTree(c,item,g){
 const p=grove.get(item);drawLeafShade(c,g.trainTest?.finalGame?.western?{...p,season:treeSeason(p,g)}:p,g.time,g.sky?.elapsed);
}
export function paintTree(c,item,g){
 const p=grove.get(item);
 if(g.players?.some(a=>!a.room&&Math.abs(a.x-p.x)<p.size*.72&&a.y<=p.y&&a.y>p.y-2*p.size))c.globalAlpha*=.43;
 drawForestTree(c,p,g.time,g);
 if(g.trainTest?.finalGame?.western)return;
 for(const side of [-1,1]){
  const x=p.x+side*29,y=p.y+8;
  drawForestAsset(c,{x,y,rootY:y,size:50,kind:side===1?'forest_moss_rock_pair':p.seed%3?'forest_round_shrub_small':'forest_fly_agaric_pair'},g.time,g);
 }
}

const box=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const cottages=new Map(homes.map(([x,y,w,h,style],i)=>{
 const width=w*unit,height=h*unit,left=X(x)-width/2,front=Y(y)+height/2;
 const floor={x:left,y:front-height,w:width,h:height};
 const bays=width>500?[.31,.42,.27]:style%2?[.62,.38]:[1];
 let offset=0;
 const floors=bays.map((fraction,j)=>{
  const end=j===bays.length-1?width:offset+Math.round(fraction*width);
  const part={...floor,x:left+offset,w:end-offset,roofColors:roofs[i]};offset=end;return part;
 });
 const layout=courtStructures().cottages[i];
 const door={...layout.doors[0],open:false};
 const windows=layout.walls.filter(w=>w.kind==='window'&&w.y===front-12);
 const deck=layout.porch?{floors:[{...layout.porch,roofColors:roofs[i]}]}:null;
 return [homes[i],{deck,floors,doors:[door],windows,style,floor}];
}));

function cottageFurniture(c,f,g){
 if(f.kind==='porch_post'&&f.awningPostHeight){drawMapleAwningPost(c,f);return;}
 drawFurniture(c,f,g);
 const x=f.x+f.w/2,y=f.y+f.h/2;
 if(!furnitureArtSupportedAt(f,x,y))return;
 furnishings(c,f);
 if(f.lamp)drawFurniture(c,{kind:'lamp',x:x-7,y:y-23,w:14,h:14},g);
 if(f.flowers){
  if(f.kind==='table')drawFurniture(c,{kind:'plant',x:x-7,y:y-23,w:14,h:14},g);
  c.save();c.translate(x,y-(f.kind==='table'?26:14));c.scale(.58,.58);
  drawGardenBed(c,{x:0,y:0,seed:f.x,kind:'daisy'},g);c.restore();
 }
}
function queueFurniture(objects,g,f){
 if(f.kind==='shower'||f.kind==='toilet')
  objects.push({depth:f.y+f.h+.2,courtPaint:pen=>drawBathroomFront(pen,f,g.time)});
 objects.push({depth:f.kind==='shower'?f.y:f.y+f.h,courtPaint:pen=>{
  drawBreakable(pen,g,f,(ctx,shape)=>cottageFurniture(ctx,shape,g),'furniture:'+f.kind);
  if(!f.destroyed)homeEffects(pen,f,g);
 }});
}
function porchFloor(c,house){
 drawHouseFloor(c,house.deck);
 const {x,y,w,h}=house.deck.floors[0];
 for(let i=0;i<3;i++){
  box(c,'#593e2b',x+232-i*2,y+h+i*9,116+i*4,10);
  box(c,'#c49362',x+234-i*2,y+h+i*9,112+i*4,7);
  box(c,'#eac38b',x+234-i*2,y+h+i*9,112+i*4,2);
 }
 box(c,'#392a2724',x,y,w,h);
}
export function openCottage(c,item,g,objects){
 const western=g.trainTest?.finalGame?.western;
 const b=(western?businesses:courtStructures(g.trainTest?.finalGame).cottages)[homes.indexOf(item)];
 const house=cottages.get(item),{floor:f,doors:[door]}=house;
 const {x,y,nx,ny}=b.rear;
 c.save();c.translate(x,y);c.rotate(Math.atan2(-nx,ny));
 for(let j=0;j<4;j++){
  box(c,'#52392c',-32,j*8,64,8);
  box(c,'#bb8554',-31,j*8,62,6);
  box(c,'#efc788',-31,j*8,62,1);
 }
 c.restore();
 const open=g.players.some(p=>!p.room&&(inCottage(b,p)||!p.vehicleId&&doorNear(b,p)));
 const damaged=b.doors.some(d=>d.sectionDamage||d.destroyed)||b.walls.some(w=>w.sectionDamage||w.destroyed);
 const roof={house:{floors:house.floors,walls:b.walls},players:[],time:g.time};
 if(b.porch){
  porchFloor(c,house);
  for(const prop of b.furniture)if(prop.y>=b.front)queueFurniture(objects,g,prop);
  const underCover=g.players.some(p=>!p.room&&p.x>b.left&&p.x<b.right&&p.y>=b.front&&p.y<b.front+b.porch.h+55);
  if(!g.trainTest?.finalGame?.western&&!open&&!underCover&&!damaged&&!b.furniture.some(f=>f.y>=b.front&&f.sectionDamage))
   objects.push({depth:b.front+b.porch.h+1,courtPaint:pen=>drawMaplePorchAwning(pen,b.porch)});
 }
 if(!open&&!damaged)return false;
 if(western){
  drawHouseFloor(c,house);tradeFloor(c,b);
  for(const wall of b.walls)objects.push({depth:wall.y+wall.h,courtPaint:pen=>
   wall.kind==='window'?drawWindow(pen,wall):drawHouseWall(pen,wall)});
  for(const d of b.doors)drawHouseDoor(c,d,{progress:d.h>d.w?-1:1});
  for(const f of b.furniture)objects.push({depth:f.y+f.h,courtPaint:pen=>tradeProp(pen,f,g)});
  return true;
 }
 if(!open)objects.push({depth:b.front+.5,courtPaint:pen=>drawHouseRoof(pen,roof,undefined,false)});
 else if(damaged)objects.push({depth:b.front+.5,courtPaint:pen=>drawRoofFragments(pen,roof,true,()=>true)});
 {
  house.interior??={floors:[f],floorZones:[{...b.bathroom,material:'checker'}]};
  drawHouseFloor(c,house.interior);
  for(const rug of b.rugs)drawFurniture(c,rug,g);
  roomTextiles(c,b);
 }
 if(damaged)drawRoofFragments(c,roof,false,()=>true);
 for(const w of b.walls){
  if(w.destroyed)drawStructureDebris(c,g,w);
  else objects.push({depth:w.y+w.h,courtPaint:pen=>drawBreakable(pen,g,w,w.kind==='window'?drawWindow:drawHouseWall,w.kind)});
 }
 for(const d of b.doors)if(!d.destroyed)drawHouseDoor(c,d,{progress:d.h>d.w?-1:1});
 for(const prop of b.furniture)if(prop.y<b.front)queueFurniture(objects,g,prop);
 return true;
}
export function paintCottage(c,item,g,mini){
 const house=cottages.get(item),{floor:f,doors:[door],windows,style}=house;
 const front=f.y+f.h;
 if(!mini&&g.players.some(p=>p.y<f.y&&p.y>f.y-70&&p.x>f.x-15&&p.x<f.x+f.w+15))c.globalAlpha*=.5;
 drawHouseFloor(c,house);
 drawHouseWall(c,{x:f.x,y:front-40,w:f.w,h:40});
 for(const window of windows)drawWindow(c,window);
 if(door.y===front-12)drawHouseDoor(c,door);
 const garden=courtStructures().cottages[homes.indexOf(item)].doors.at(-1);
 if(garden.y===front-12)drawHouseDoor(c,{...garden,open:false});
 drawHouseRoof(c,{house,players:[]},undefined,false);
 const layout=courtStructures().cottages[homes.indexOf(item)];
 dormers(c,house,layout.index,g);
 chimney(c,f.x+Math.floor(f.w*(layout.index%2?.76:.24)),f.y+f.h*.23,layout.index);
 portico(c,layout);
 if(g.trainTest?.finalGame?.western){
  frontierFront(c,f,layout.index);streetTrim(c,f,layout);return;
 }
 if(house.deck||mini)return;
 for(const [i,win] of windows.entries()){
  box(c,'#47352b',win.x-3,front+2,50,8);
  box(c,'#966143',win.x-1,front+3,46,5);
  drawGardenBed(c,{x:win.x+22,y:front+4,seed:i+f.x,kind:['iris','heather','daisy','catmint'][style]},g);
 }
}

// Timber A-frames and two independently suspended seats beside the garden benches.
function beam(c,x,y,u,v,w,color,edge){
 const n=Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y)));
 for(let i=0;i<=n;i++)box(c,color,x+(u-x)*i/n-w/2,y+(v-y)*i/n-w/2,w,w);
 if(edge)beam(c,x-1,y-1,u-1,v-1,Math.max(1,w/3),edge);
}
export function playground(c,x,w,g,front=false){
 if(x!==59&&x!==132){drawGardenBench(c,{x:0,y:0,w:w/2});return;}
 const span=w/2-16;
 for(const side of [-1,1]){
  const a=side*span;
  for(const sign of [front?1:-1]){
   beam(c,a,-88,a+14*sign,sign*20,9,'#533b30','#bd8954');
   box(c,'#383c39',a+14*sign-6,sign*20,12,6);
  }
  if(front)continue;
  beam(c,a-10,-25,a+10,-17,5,'#764b37','#e4b471');
  const {dx,dy}=swingOffset(g,x,side);
  const mid=a*.48;
  for(const offset of [-13,13]){
   const sx=mid+offset;
   beam(c,sx,-85,sx+dx,-85+dy,2,'#353839');
   for(let i=1;i<16;i++)box(c,'#cec5a0',sx+dx*i/16,-85+dy*i/16,1,2);
  }

  // A flexible seat sags gently between its chain attachments.
  const seatX=mid+dx,seatY=-87+dy;
  const seatColor=side===1?'#459385':'#be5741';
  for(const [offset,width,dip] of [[-17,5,0],[-12,5,2],[-7,14,3],[7,5,2],[12,5,0]]){
   box(c,'#413334',seatX+offset,seatY+dip,width,6);
   box(c,seatColor,seatX+offset,seatY+dip,width,4);
   box(c,'#edc785',seatX+offset,seatY+dip,width,1);
  }
 }
 if(front)beam(c,-span-9,-90,span+9,-90,10,'#613a30','#d89952');
}
export function flowerBed(c,w,seed,g){
 // Loose drifts of native flowers and ferns, with no stone border.
 const kinds=['daisy','heather','iris','catmint'];
 for(const [i,side] of [-1,1,0].entries()){
  drawGardenBed(c,{x:side*w*.28,y:i===2?6:-4,kind:kinds[(seed+i)%4],seed:seed+i*7},g);
 }
}
