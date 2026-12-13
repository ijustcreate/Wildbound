import {drawForestAsset} from './forest-props.mjs';
import {drawHouseWall,drawHouseDoor,drawHouseFloor} from './house-architecture-art.mjs';
import {drawWindow,drawHouseCar} from './house-render.mjs';
import {drawHouseRoof} from './house-roof.mjs';
import {drawGardenBed,drawGardenBench,drawGardenLamp} from './diagon-mage-garden.mjs';
import {drawForestTree,drawLeafShade} from './forest-tree-art.mjs';
import {X,Y,unit,trees,homes} from './maple-court.mjs';

const grove=new Map(trees.map(([x,y],i)=>[trees[i],{
 kind:'tree',procedural:true,treeType:['oak','birch','maple','pine','oak'][i%5],
 x:X(x),y:Y(y),rootY:Y(y),size:88+(i*17%41),seed:901+i*73,
}]));
export function shadeTree(c,item,g){
 drawLeafShade(c,grove.get(item),g.time,g.sky?.elapsed);
}
export function paintTree(c,item,g){
 const p=grove.get(item);
 if(g.players?.some(a=>!a.room&&Math.abs(a.x-p.x)<p.size*.72&&a.y<=p.y&&a.y>p.y-2*p.size))c.globalAlpha*=.43;
 drawForestTree(c,p,g.time,g);
 for(const side of [-1,1]){
  const x=p.x+side*29,y=p.y+8;
  drawForestAsset(c,{x,y,rootY:y,size:50,kind:side===1?'forest_moss_rock_pair':p.seed%3?'forest_round_shrub_small':'forest_fly_agaric_pair'},g.time,g);
 }
}
export function parkedCar(c,item,g){
 const [x,y,id]=item;
 drawHouseCar(c,{x:X(x),y:Y(y),w:72,h:144,heading:id%2?Math.PI/2:-Math.PI/2,sink:0,wheelRotation:0,wheelAngle:0},g);
}

const box=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const cottages=new Map(homes.map(([x,y,w,h,style],i)=>{
 const width=w*unit,height=h*unit,left=X(x)-width/2,front=Y(y)+height/2;
 const floor={x:left,y:front-height,w:width,h:height};
 const bays=width>500?[.31,.42,.27]:style%2?[.62,.38]:[1];
 let offset=0;
 const floors=bays.map((fraction,j)=>{
  const end=j===bays.length-1?width:offset+Math.round(fraction*width);
  const part={...floor,x:left+offset,w:end-offset};offset=end;return part;
 });
 const door={x:X(x)-24,y:front-14,w:48,h:14};
 const windows=[];
 for(const side of [-1,1]){
  const n=Math.max(1,Math.floor((width/2-40)/90));
  for(let k=0;k<n;k++)windows.push({x:Math.round(X(x)+side*(39+(k+.5)*(width/2-48)/n))-22,y:front-14,w:44,h:14});
 }
 return [homes[i],{floors,doors:[door],windows,style,floor}];
}));

export function paintCottage(c,item,g,mini){
 const house=cottages.get(item),{floor:f,doors:[door],windows,style}=house;
 const front=f.y+f.h;
 if(!mini&&g.players.some(p=>p.y<f.y&&p.y>f.y-70&&p.x>f.x-15&&p.x<f.x+f.w+15))c.globalAlpha*=.5;
 drawHouseFloor(c,house);
 drawHouseWall(c,{x:f.x,y:front-40,w:f.w,h:40});
 for(const window of windows)drawWindow(c,window);
 drawHouseDoor(c,door);
 drawHouseRoof(c,{house,players:[]},undefined,false);
 if(mini)return;
 const x=door.x+24;
 for(const side of [-1,1]){
  drawGardenLamp(c,{x:x+side*46,y:front+14},g.time);
 }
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
export function playground(c,x,w,time){
 if(x!==59&&x!==132){drawGardenBench(c,{x:0,y:0,w:w/2});return;}
 const span=w/2-16;
 for(const side of [-1,1]){
  const a=side*span;
  for(const sign of [-1,1]){
   beam(c,a,-88,a+14*sign,sign*20,9,'#533b30','#bd8954');
   box(c,'#383c39',a+14*sign-6,sign*20,12,6);
  }
  beam(c,a-10,-25,a+10,-17,5,'#764b37','#e4b471');
  const angle=Math.sin(time*2.2+side*2+x)*.12,dy=64*Math.cos(angle),dx=64*Math.sin(angle);
  const mid=a*.48;
  for(const offset of [-13,13]){
   const sx=mid+offset;
   beam(c,sx,-85,sx+dx,-85+dy,2,'#353839');
   for(let i=1;i<16;i++)box(c,'#cec5a0',sx+dx*i/16,-85+dy*i/16,1,2);
  }
  box(c,'#26373360',mid+dx-15,5,35,6);
  box(c,'#413334',mid+dx-17,-87+dy,34,8);
  box(c,side===1?'#459385':'#be5741',mid+dx-16,-87+dy,32,5);
  box(c,'#edc785',mid+dx-15,-87+dy,30,1);
 }
 beam(c,-span-9,-90,span+9,-90,10,'#613a30','#d89952');
}
export function flowerBed(c,w,seed,g){
 const r=w/2;
 for(let i=0;i<r*2;i+=4){
  const y=Math.round(Math.sqrt(Math.max(0,r*r-(i-r)**2))*.53);
  box(c,'#544337',i-r,-y,4,2*y+5);
  box(c,'#72533c',i-r,-y,4,2*y);
 }
 const n=Math.round(r*.32);
 for(let i=0;i<n;i++){
  const a=i*2*Math.PI/n,x=r*Math.cos(a),y=r*.53*Math.sin(a);
  box(c,'#534c43',x-10,y-5,21,12);box(c,'#94836a',x-9,y-6,18,9);
  box(c,'#cbb896',x-8,y-6,15,3);
 }
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
  if(r<50&&(j||i))continue;
  drawGardenBed(c,{x:i*r*.49,y:j*r*.24,kind:['daisy','heather','iris','fern'][(seed+i+j+4)%4],seed:seed+i*7+j},g);
 }
}
