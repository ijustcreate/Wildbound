import {castleFurniture,drawCastleCandle,castleWall,drawCastleFloor,drawCastleFlagstones,drawCastleLanding} from './wild-castle-interior-art.mjs';
import {drawCastleStack} from './wild-castle-stack.mjs';
import {drawStationCargo} from './station-prop-art.mjs';
import {ensureSkeletonEquipment} from './skeleton-equipment.mjs';
import {creatureRenderSize} from './render-settings.mjs';
import {compilePixelRecipe} from './pixel-recipe.mjs';
import {drawPixelRecipe} from './pixel-recipe-canvas.mjs';
import lion from '../assets/pixel-recipes/vigil-lion.pixel.json' with {type:'json'};

export const slideLimit=54;
export const cellarCrates=(slide=0)=>({x:252-slide,y:486,w:40,h:25,kind:'crates'});
export const cellarStair={...cellarCrates(),direction:-1,destination:4,link:'vigil',spawn:{x:272,y:460}};
export const cryptStair={link:'vigil',x:455,y:530,w:50,h:30,direction:1,destination:1,spawn:{x:480,y:505}};
import {sentries} from './vigil-fight.mjs';
const fixtures=[
 ...sentries,
 ...[306,445].flatMap(y=>[348,612].map(x=>[x,y,34,16,'fire'])),
 ...[370,505].flatMap(y=>[327,633].map(x=>[x,y,34,28,'pillar'])),
];
export const cryptPlan={
 story:4,floors:[{x:310,y:250,w:340,h:277},{x:446,y:520,w:68,h:48}],
 stairs:[cryptStair],walls:[],voids:[],doorways:[],zones:[],rugs:[{kind:'lion',x:440,y:282,w:80,h:224}],towerCenters:[],seats:[],
 furniture:fixtures.map(([x,y,w,h,kind])=>({x:x-w/2,y:y-h,w,h,kind})),
};
const ink='#101225',jade='#93bead';
function box(c,x,y,w,h,color){
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 box(c,x-r,y-r,r*2,r*2,g);
}
export function drawHatch(c,slide){
 if(!slide)return;
 c.save();c.beginPath();c.rect(292-slide,485,slide,26);c.clip();
 box(c,253,485,38,26,ink);
 for(let i=0;i<5;i++){
  box(c,256,507-i*4,32,2,['#94775b','#796652','#514b45','#3b3b39','#222834'][i]);
  box(c,257,507-i*4,5,1,jade);
 }
 box(c,253,485,2,26,'#a28560');box(c,289,485,2,26,'#a28560');
 c.restore();
}
const relief=compilePixelRecipe(lion);
const ashlar=['#24262d','#494b49','#565854','#4b504e','#414748'];
const stone=['#343635','#565850','#696b5c','#848370','#aca688'];

// Project the same courses and mouldings into the arch piers and aisle columns.
function column(height){
 return Array.from({length:height+1},(_,z)=>{
  const end=Math.min(z,height-z);
  const band=end<9||end===12||end===13;
  const r=end<4?17:band?15:11;
  const shade=z===height||end===4||end===10?3:band?2:z%13===0?0:1;
  const layer=[];
  for(let row=-r;row<=r;row++){
   const w=Math.min(r,r*2-Math.abs(row)-Math.ceil(r*.55));
   layer.push([-w,row,2*w,1,stone[shade]]);
   if(z===height){
    layer.push([-w,row,2,1,stone[4]],[w-2,row,2,1,stone[1]]);
    const inner=Math.min(11,15-Math.abs(row));
    if(inner>0)layer.push([-inner,row,inner*2,1,stone[1]]);
    if(inner>2)layer.push([2-inner,row,inner*2-4,1,stone[2]]);
    if(row%6===0)layer.push([-w+2,row,w-3,1,stone[1]]);
    continue;
   }
   layer.push([-w,row,2,1,stone[Math.min(4,shade+1)]],[w-3,row,3,1,stone[0]]);
   if(row===r)for(const x of [-7,-2,3,8]){
    layer.push([x,row,2,1,stone[Math.max(0,shade-1)]],[x-1,row,1,1,stone[Math.min(4,shade+1)]]);
   }
  }
  return layer;
 });
}
const pier=column(117),shaft=column(57),jamb=column(43);
function pillar(c,x,y,layers){
 drawCastleStack(c,x,y,layers,{squash:.68});
}

function arch(c,x,y,r,width,base){
 // A stepped stone reveal. The sill and arch spring share an axis.
 const colors=['#171b22','#343734','#787967','#9c9980','#494b43','#282e30'];
 for(let i=0;i<width;i++){
  const radius=r+i,shade=colors[Math.floor(i*colors.length/width)];
  for(let dx=-radius;dx<=radius;dx++){
   const rise=Math.round(Math.sqrt(radius*radius-dx*dx));
   box(c,x+dx,y-rise,1,3,shade);
  }
  for(const sign of [-1,1])box(c,x+sign*radius,y,1,base-y,shade);
 }
 for(let j=1;j<12;j++){
  const a=Math.PI*j/12;
  for(let d=r;d<r+width;d++)box(c,x+Math.cos(a)*d,y-Math.sin(a)*d,1,2,'#22252b');
 }
}
function windowGlass(c,x,y,r,base){
 arch(c,x,y,r,6,base);
 for(let dx=1-r;dx<r;dx++){
  const top=y-Math.floor(Math.sqrt(r*r-dx*dx));
  box(c,x+dx,top,1,base-top,'#92c8a7');
  for(let py=top;py<base;py++){
   const u=dx/r,v=(py-y)/r;
   const rosette=Math.hypot(u,v);
   const petal=Math.abs(rosette-.51-.13*Math.cos(Math.atan2(v,u)*6));
   const leading=rosette<.88?petal<.07||Math.abs(rosette-.83)<.05||rosette<.12:
    Math.abs(dx)<1||Math.abs(Math.abs(dx)-r*.52)<.7||Math.abs((py-y+dx+60)%12-6)<.7||Math.abs((py-y-dx+60)%12-6)<.7;
   const color=leading?'#435d52':rosette<.82?'#e5ffbd':(Math.floor((py+dx)/12)%2?'#b8ecac':'#88ccb3');
   box(c,x+dx,py,1,1,color);
  }
 }
 box(c,x-r-5,base,2*r+11,4,stone[1]);box(c,x-r-6,base,2*r+13,1,stone[4]);
}
function sanctuary(c){
 drawCastleFlagstones(c,310,91,340,160,ashlar,24,13);
 for(const x of [332,402,558,628])pillar(c,x,240,pier);
 for(const x of [364,596]){
  windowGlass(c,x,151,13,192);
  castleFurniture(c,{kind:'banner',x:x-9,y:225,w:18,h:12},0);
 }
 windowGlass(c,480,115,23,158);
 for(const x of [310,550])castleWall(c,{kind:'outer',x,y:96,w:100,h:13,profile:'rear'});
 glow(c,480,126,108,'#92ffbf55');
 arch(c,480,204,40,15,250);
 for(let dx=-39;dx<=39;dx++){
  const top=204-Math.floor(Math.sqrt(1600-dx*dx));
  box(c,480+dx,top,1,250-top,'#141821');
 }
 for(const x of [431,529])pillar(c,x,241,jamb);
 c.save();c.translate(480,242);c.scale(1.6,1.6);drawPixelRecipe(c,relief,0);c.restore();
 for(const x of [470,490])glow(c,x,205,16,'#ff392b66');
 drawCastleLanding(c,{x:441,y:239,w:78,h:12});
}

function paintGround(c){
 c.save();
 c.beginPath();
 c.rect(295,75,370,465);c.rect(446,536,68,32);
 c.clip();
 drawCastleFloor(c,cryptPlan);
 for(const x of [296,650])castleWall(c,{x,y:246,w:14,h:282,kind:'outer',profile:'side'});
 for(const x of [296,514])castleWall(c,{x,y:527,w:150,h:12,kind:'outer',profile:'cutaway'});
 drawCastleLanding(c,{x:446,y:522,w:68,h:46});
 sanctuary(c);
 const shade=c.createRadialGradient(480,309,45,480,309,265);
 shade.addColorStop(0,'#10203835');shade.addColorStop(.68,'#10183181');shade.addColorStop(1,'#0d1021a8');
 box(c,290,53,380,518,shade);
 c.save();c.globalCompositeOperation='screen';
 glow(c,480,126,74,'#b3ffcf8c');
 for(const x of [364,596])glow(c,x,167,48,'#96ddb252');
 c.restore();
 for(const x of [470,490])glow(c,x,205,13,'#ff352a77');
 for(const [x,y,,,kind] of fixtures){
  if(kind==='fire')glow(c,x,y-15,75,'#ff842f68');
  if(kind==='pillar')glow(c,x,y-10,41,'#0a0e1ade');
 }
 c.restore();
}
let ground;
export function cryptGround(c){
 if(!ground){
  ground=document.createElement('canvas');ground.width=960;ground.height=768;
  paintGround(ground.getContext('2d'));
 }
 c.drawImage(ground,0,0);
}

function guard(x,y,chief){
 const kind=chief?'skeleton_boss':'skeleton';
 const actor={kind,sprite:kind,x,y,faceX:chief?0:x<480?.55:-.55,faceY:1,step:0,moving:false,
  state:'idle',animationAction:'idle',equipment:chief?{cape:'warlock_cape'}:{hand1:'lantern'}};
 return ensureSkeletonEquipment(actor);
}
const guards=new Map(fixtures.filter(f=>['warden','watch'].includes(f[4])).map(([x,y,,,kind])=>[x,guard(x,y,kind==='warden')]));
export function cryptSubjects(time,animator,stage){
 const offerings=[431,529].map(x=>({depth:249,paint(c){
  for(const [dx,dy] of [[-6,0],[3,-3],[6,2]])drawCastleCandle(c,x+dx,198+dy,time,x+dx);
  glow(c,x,190,26,'#ffb34d75');
 }}));
 return offerings.concat((stage?fixtures.slice(sentries.length):fixtures).map(([x,y,,,kind])=>({depth:y,paint(c){
  if(kind==='pillar'){
   pillar(c,x,y-11,shaft);
   const top=y-68;
   for(const [dx,dy] of [[-5,1],[1,-2],[6,3]])drawCastleCandle(c,x+dx,top+dy,time,x+dx);
   glow(c,x,top-8,23,'#ffb34d64');
  }
  else if(kind==='fire'){
   drawStationCargo(c,'brazier',x,y-2,time+x*.07);
   glow(c,x,y-28,37+Math.round(3*Math.sin(time*8+x)),'#ff922b56');
  }else{
   const actor=guards.get(x);
   box(c,x-11,y-2,22,5,'#17171866');
   animator.draw(c,actor,time,creatureRenderSize(actor.kind));
  }
 }})));
}
