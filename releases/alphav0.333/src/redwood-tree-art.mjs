import {paintConiferBough,paintPineTier} from './forest-pine-art.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {REDWOOD_HEIGHTS,REDWOOD_HOMES,redwoodDeckAt} from './redwood-layout.mjs';
import {drawRedwoodDepthImage} from './redwood-depth-art.mjs';
import {railwayRasterReady,watchRailwayRaster} from './railway-raster-health.mjs';
import {drawTwilightShelves} from './twilight-environment-art.mjs';

const images=new WeakMap(),forms=new WeakMap(),fadeRasters=new Map(),compactTrees=new Map(),compactMotion=new Map();
const MAX_FADE_RASTERS=6;
const fraction=value=>value-Math.floor(value);
const sample=(seed,index)=>fraction(Math.sin(seed*93.61+index*163.73)*43758.5453);
const poly=(c,color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const line=(c,color,x,y,a,b,w)=>pixelLine(c,{x,y},{x:a,y:b},color,w);
const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const oldBark=['#302c26','#3c3028','#4d392e','#654436','#79513a','#976244','#b28157'];
const needles=[
 ['#25372d','#314737','#3c513c','#425842','#507547','#759448','#a0b761'],
 ['#23382e','#304837','#3c5548','#465e49','#49745a','#659661','#93b96d'],
 ['#293b2b','#344836','#40553c','#496045','#59764a','#7c9952','#adb960'],
];

function sequoiaForm(tree){
 const {x,y,rx,height}=tree,seed=x*.02137+y*.13421,oldGrowth=tree.kind==='crown';
 const slope=(sample(seed,7)-.52)*rx*(oldGrowth?.68:1.22);
 const spineProfile=[
  [0,0,1.0,.96],[.018,-.025,.81,.74],[.055,.05,.72,.68],[.12,.09,.64,.61],
  [.23,.23,.58,.54],[.38,.3,.52,.53],[.5,.47,.48,.48],[.62,.58,.41,.42],
  [.73,.7,.34,.34],[.84,.82,.28,.25],[.92,.91,.18,.17],[1,1,.09,.07],
 ];
 const spine=spineProfile.map(([level,offset,left,right],i)=>({
  y:4-height*level,x:offset*slope+(i===0?0:(sample(seed,i+414)-.5)*rx*.12),
  left:Math.max(1,(left+(sample(seed,i+231)-.5)*.19)*rx),
  right:Math.max(1,(right+(sample(seed,i+376)-.5)*.16)*rx),
 }));
 const crownLevels=oldGrowth?[.25,.37,.48,.58,.66,.74,.82,.88,.935,.975,.995]:
  [.29,.41,.52,.62,.70,.78,.86,.925,.973,.995];
 const sidePreference=sample(seed,103)<.55?-1:1;
 const branches=crownLevels.flatMap((level,i)=>{
  const right=(i%4===1||i%4===2?1:-1)*sidePreference;
  const sides=i>=5&&(i%2===1||i===crownLevels.length-1)?[right,-right]:[right];
  return sides.map((side,j)=>{
   const slot=i*3+j,rootY=-height*(level+(sample(seed,slot+59)-.5)*.05);
   const stem=stemSlice(spine,rootY),front=sample(seed,slot+311)>.41;
   const startX=stem.x+side*(front?.17:.49)*(side<0?stem.left:stem.right);
   const span=rx*(1.30+sample(seed,slot+81)*1.10+Number(oldGrowth)*.25)*(1.15-level*.54)*(j?.8:1)*(level>.90?.52+(1-level)*3:1);
   const dip=2+sample(seed,slot+91)*14,rise=3+sample(seed,slot+102)*16;
   // Prune boughs beside built routes where their tips would pass through the deck or its approach.
   const occupied=REDWOOD_HEIGHTS.some((lift,tier)=>tier&&Math.abs(rootY+lift)<37&&
    redwoodDeckAt(tier,x+startX+side*span*.85,y+rootY+lift+dip*.4,7));
   const inward=tree.portalDoor&&side*tree.portalDoor.faceX>.26;
   const houseFace=REDWOOD_HOMES.some(home=>{const by=home.y-REDWOOD_HEIGHTS[home.tier],lo=Math.min(x+startX,x+startX+side*span),hi=Math.max(x+startX,x+startX+side*span);return y+rootY+12>by-(home.kind==='cottage'?114:home.kind==='bear'?90:65)&&y+rootY-15<by&&lo<home.x+home.width*.58&&hi>home.x-home.width*.58&&Math.abs(tree.y-home.y)<210;});
   const reach=Math.max(i>=crownLevels.length-2?11:18,span)*(occupied?.38:houseFace?.40:inward?.73:1);
   const bendX=startX+side*reach*.48,bendY=rootY+dip;
   const tipX=startX+side*reach,tipY=rootY+dip*.42-rise;
   return {startX,rootY,bendX,bendY,tipX,tipY,side,front,reach,slot,
    stock:Math.max(2,(side<0?stem.left:stem.right)*(.31+sample(seed,slot+730)*.3)),
    dead:occupied||houseFace||i===0&&sample(seed,slot+406)>.66||sample(seed,slot+14)>.94};
  });
 }).sort((a,b)=>a.rootY-b.rootY);
 // Native leafy crowns have a broken lower skirt, then interlocking broad
 // needle tiers tapering to the terminal spire. Prune only the side of a
 // particular band occupied by an actual village route; never the whole tree.
 const profile=oldGrowth?[[.25,1.45],[.38,2.12],[.50,2.67],[.62,2.54],[.73,2.16],[.82,1.78],[.90,1.23],[.958,.65]]:[[.32,1.48],[.45,2.25],[.57,2.52],[.69,2.22],[.79,1.80],[.88,1.28],[.95,.72]];
 const masses=profile.map(([level,width],i)=>{
  const rootY=-height*level,stem=stemSlice(spine,rootY),ry=Math.max(13,height*(i<2?.054:.071)*(level>.88?.66:1));
  const reach=side=>{
   let w=rx*width*(.86+sample(seed,i*11+(side<0?201:207))*.24);
   const occupied=REDWOOD_HEIGHTS.some((lift,tier)=>tier&&Math.abs(rootY+lift)<ry*.72+17&&redwoodDeckAt(tier,x+stem.x+side*w*.72,y+rootY+lift,10));
   const houseFace=REDWOOD_HOMES.some(home=>{const baseY=home.y-REDWOOD_HEIGHTS[home.tier],top=baseY-(home.kind==='cottage'?114:home.kind==='bear'?90:65),lo=Math.min(x+stem.x,x+stem.x+side*w),hi=Math.max(x+stem.x,x+stem.x+side*w);return y+rootY+ry*.6>top&&y+rootY-ry*.6<baseY&&lo<home.x+home.width*.58&&hi>home.x-home.width*.58&&Math.abs(tree.y-home.y)<210;});
   if(occupied)w*=.53;else if(houseFace)w*=.65;if(i===0&&sample(seed,415+i+side*3)<.34)w*=.46;
   return w;
  };
  const facadeClear=REDWOOD_HOMES.some(home=>{const by=home.y-REDWOOD_HEIGHTS[home.tier];return Math.abs(x+stem.x-home.x)<home.width*.62&&tree.y>=home.y-15&&Math.abs(tree.y-home.y)<205&&tree.y+rootY+ry*.7>by-(home.kind==='cottage'?114:home.kind==='bear'?90:65)&&tree.y+rootY-ry*.6<by;});
  return {x:stem.x,y:rootY,left:reach(-1),right:reach(1),ry,seed:seed+i*4.1,level,facadeClear};
 }).filter(m=>!m.facadeClear);
 const margin=Math.ceil(Math.max(rx*2.7+20,...masses.map(m=>Math.abs(m.x)+Math.max(m.left,m.right)+20),...branches.map(b=>Math.max(Math.abs(b.tipX),Math.abs(b.bendX))+b.reach*.38+20)));
 const woodMargin=Math.ceil(Math.max(rx*1.5+10,...branches.map(b=>Math.max(Math.abs(b.tipX),Math.abs(b.bendX))+12)));
 return {seed,spine,branches,masses,margin,woodMargin,oldGrowth,palette:needles[oldGrowth?0:1+Number(sample(seed,3)>.66)]};
}

function woodyBough(c,branch){
 const {startX,rootY,bendX,bendY,tipX,tipY,side,front,stock,reach,dead}=branch;
 const colors=front?[oldBark[0],oldBark[4]]:[oldBark[0],oldBark[2]];
 taper(c,startX,rootY,stock,bendX,bendY,stock*.57,colors);
 taper(c,bendX,bendY,stock*.64,tipX,tipY,1.3,colors);
 if(dead){
  taper(c,bendX,bendY,stock*.36,bendX+side*reach*.24,bendY+7,1.1,colors);
  line(c,oldBark[5],tipX-side*3,tipY,tipX,tipY);
 }
}

function sequoiaTrunk(c,tree,form,paintHollow){
 const {spine,branches,seed,oldGrowth}=form,{rx,height}=tree;
 const roots=[[-1,1.13,.33,1.21],[-1,.8,.54,.57],[-1,.43,.25,.74],
  [1,.77,.52,.82],[1,1.16,.29,1.09],[1,.47,.25,.56],[-1,.26,.18,.83]];
 for(let i=0;i<roots.length;i++){
  const [side,extent,width,drop]=roots[i],target=side*extent*rx,foot=drop*tree.ry*.6+sample(seed,i*13)*4;
  const startX=side*rx*(.24+sample(seed,i+64)*.26),startY=-rx*(.57+sample(seed,i+36)*.46),
   elbowX=side*(width+extent*.52)*rx,elbowY=-rx*(.13+sample(seed,i+52)*.17);
  const root=[ [startX-side*rx*width*.62,startY],[startX+side*rx*width*.27,startY+rx*.2],
   [elbowX+side*rx*width*.13,elbowY],[target+side*rx*.16,foot-2],[target,foot+2],
   [target-side*rx*.25,foot],[elbowX-side*rx*width*.12,elbowY+rx*.33],
   [startX-side*rx*width*.4,10] ];
  poly(c,i%2?oldBark[1]:oldBark[0],root);
  poly(c,side<0?oldBark[4]:oldBark[3],[root[0],root[2],root[3],[target-side*rx*.22,foot-3],root[6]]);
  if(i%2===0)line(c,oldBark[2],elbowX,elbowY+4,target,foot,2);
 }
 for(const branch of branches)if(branch.front&&branch.dead)woodyBough(c,branch);
 plane(c,spine,0,1,oldBark[0]);
 plane(c,spine,.04,.94,oldBark[2]);
 const point=(z,t)=>{
  const row=-height*z,stem=stemSlice(spine,row);
  return [stem.x-stem.left+(stem.left+stem.right)*t,row];
 };
 const rib=(a,b,offset,width,color,k)=>{
  const steps=7,points=[];
  for(let i=0;i<=steps;i++){
   const z=a+(b-a)*i/steps;
   const meander=(sample(seed,k+i*4)-.5)*.078;
   points.push([z,offset+meander]);
  }
  const left=points.map(([z,t])=>point(z,t));
  const right=points.slice().reverse().map(([z,t],i)=>point(z,t+width*(.24+.76*Math.sin((i+.63)*Math.PI/(steps+1)))));
  poly(c,color,[...left,...right]);
 };
 for(const [i,bottom,top,x,width,tone] of [
  [10,0,.98,.09,.31,3],[21,0,1,.22,.31,4],[33,0,.86,.33,.15,5],[40,0,.69,.51,.23,3],
  [61,0,.99,.70,.23,1],[72,0,.8,.61,.10,2],[88,0,.72,.13,.047,5],[91,.14,.63,.46,.044,6],
  [92,0,.53,.83,.11,1],[106,0,.72,.37,.052,2],[111,.43,.99,.46,.12,4],
 ])rib(bottom,top,x,width,oldBark[tone],i);
 for(let i=0;i<(oldGrowth?35:26);i++){
  const base=sample(seed,728+i*7)*.91,t=.06+sample(seed,630+i*7)*.86,group=sample(seed,i+641);
  const z1=Math.min(.99,base+(9+group*35)/height),z2=Math.min(.994,z1+(5+group*22)/height);
  const step=(i%2?1:-1)*(.022+group*.03),gap=.018+group*.03,shortRun=(3+group*8)/height;
  const a=point(base,t),b=point(z1,t+step),end=point(z2,t+step*.24);
  poly(c,oldBark[i%4?1:0],[a,point(z1,t+step-gap),end,point(z1-shortRun,t+step+gap*.22)]);
  if(t<.67&&i%3!==2){
   const light=oldBark[i%5===0?6:5],start=point(base+.012,t+gap);
   line(c,light,...start,...point(z1,t+step+gap),i%4===0?2:1);
  }
  if(group>.67)line(c,oldBark[2],...b,...point(z1+shortRun,t+step*.54),1);
 }
 for(let i=0;i<9;i++){
  const x=(-.86+sample(seed,i+208)*1.69)*rx,y=2+sample(seed,i+20)*7;
  const moss=['#424936','#53583b','#646947'][i%3];
  poly(c,moss,[[x-3,y],[x-4,y-2],[x-1,y-3],[x,y-5],[x+5,y-3],[x+6,y],[x+2,y+1]]);
 }
 for(const branch of branches)if(branch.front&&!branch.dead)woodyBough(c,branch);
 if(tree.portalDoor?.visible)paintPortalHollow(c,tree.portalDoor);
 else if(tree.kind==='hollow')paintHollow(c,0,-6,1.1);
}

const portalPigment={easter:'#d2a1bb',harvest:'#cea578','sealed-east':'#82907a'};
function paintPortalHollow(c,door){
 const x=Math.round(door.faceX*8),y=-24,angle=Math.abs(door.faceX),rx=Math.round(20-angle*5),ry=25;
 const oval=(cx,cy,w,h,color)=>{
  for(let row=-h;row<=h;row+=2){
   const span=Math.round(w*Math.sqrt(Math.max(0,1-(row/h)**2)));
   rect(c,color,cx-span,cy+row,span*2+1,2);
  }
 };
 oval(x,y,rx+4,ry+2,'#493428');
 oval(x-1,y-2,rx+1,ry-1,'#b58158');
 oval(x+1,y+1,rx-2,ry-3,'#72523d');
 oval(x+1,y,rx-4,ry-5,'#211e20');
 if(door.room)oval(x+2,y+4,rx-7,ry-9,'#4d423e');
 const color=portalPigment[door.id]||'#aa8c67';
 for(const dx of [-6,-3,0,3,6])rect(c,dx===0?'#846b56':'#352e2f',x+dx,y-12,1,26-Math.abs(dx));
 rect(c,color,x-3,y-10,7,2);rect(c,color,x-1,y-13,3,8);
 rect(c,'#c79e6c',x+rx-10,y+6,2,4);
 rect(c,'#987952',x-rx+3,1,rx*2-5,3);
}

// Dense but articulated evergreen fans. Each mass is a short, jagged bough
// tier, not a smooth green triangle; alternating shadow/front branches give
// the very tall trunks recognisable pointed redwood crowns.
function paintNeedleMass(c,m,palette,front){
 const x=m.x,y=m.y+(front?3:-4),ry=m.ry*(front?.89:1),l=m.left*(front?.91:1),r=m.right*(front?.91:1),n=(i)=>sample(m.seed,i);
 const xx=u=>x+(u<0?u*l:u*r),yy=v=>y+v*ry;
 const silhouette=[[0,-.88],[-.21,-.61],[-.38,-.57],[-.50,-.32],[-.69,-.41],[-.79,-.11],[-1,.03],[-.86,.23],[-.96,.46],[-.66,.39],[-.57,.68],[-.38,.54],[-.22,.83],[0,.60],[.18,.87],[.38,.58],[.57,.72],[.69,.35],[.91,.45],[.82,.17],[1,-.03],[.79,-.13],[.62,-.45],[.44,-.31],[.31,-.66],[.15,-.61]];
 poly(c,palette[front?2:0],silhouette.map(([u,v],i)=>[xx(u)*(1)+Math.round((n(i+901)-.5)*3),yy(v)+(n(i+100)-.5)*ry*.13]));
 for(const side of [-1,1]){
  const reach=side<0?l:r;
  for(let i=0;i<4;i++){
   const t=i/3,bx=x+side*reach*(.07+t*.34),by=y-ry*.42+t*ry*.51,tip=reach*(.83-t*.27);
   paintConiferBough(c,bx,by,side*tip,(n(i+side*17)-.42)*ry*.52+ry*(.12+t*.18),ry*(.39-t*.055),palette,{shade:front?(i===1?5:4):3,highlights:front&&i!==3});
  }
  if(front)for(let i=0;i<3;i++){
   const t=i/2,bx=x+side*reach*(.23+t*.39),by=y+ry*(.08+t*.16);
   paintConiferBough(c,bx,by,side*reach*(.38-t*.10),ry*(.42-t*.14),ry*.24,palette,{shade:i%2?4:5,highlights:i===0});
  }
 }
 // Broad central sprays, rather than a vertical dark stripe between side
 // fans. Needle highlights stay on scattered sun-facing branch tips.
 if(front){paintPineTier(c,x,y-ry*.12,Math.min(l,r)*.70,ry*.72,palette,m.seed);if(m.level>.88)paintPineTier(c,x,y-ry*.45,Math.min(l,r)*.65,ry*.69,palette,m.seed+3,{top:true});}
}
function sequoiaNeedles(c,tree,form,front){
 const {spine,branches,masses,palette,seed}=form;
 for(const m of masses.slice().reverse())paintNeedleMass(c,m,palette,front);
 for(const branch of branches){
  if(branch.front!==front)continue;
  const {startX,rootY,bendX,bendY,tipX,tipY,side,reach,slot,dead}=branch;
  if(!front)woodyBough(c,branch);
  if(dead)continue;
  const thick=Math.min(18,Math.max(6,reach*.30));
  const forks=reach>38?4:3;
  const crownHeight=Math.abs(rootY)/tree.height;
  const shoulderX=startX+(bendX-startX)*.61,shoulderY=rootY+(bendY-rootY)*.61;
  paintConiferBough(c,shoulderX,shoulderY+2,side*(reach*.95),(tipY-bendY)*.64+5,thick,
   palette,{shade:front?4:3});
  if(crownHeight>.60){
   // A dark pendant fan beneath a shorter sun-facing spray.
   paintConiferBough(c,bendX,bendY+2,side*reach*.54,thick*.92,thick*.8,palette,{shade:3});
   paintConiferBough(c,bendX,bendY-2,side*reach*.42,-thick*.74,thick*.65,
    palette,{shade:side<0?5:4,highlights:front});
   paintConiferBough(c,shoulderX,shoulderY,side*(reach*.7),(tipY-bendY)*.44-4,thick*.9,
    palette,{shade:4,highlights:front});
  }
  for(let i=0;i<forks;i++){
   const t=.12+i*.78/(forks-1),dy=(sample(seed,slot*7+i*8)-.5)*5;
   const bx=bendX+(tipX-bendX)*t,by=bendY+(tipY-bendY)*t+dy;
   const length=reach*(.44+sample(seed,slot+i*21)*.33)*(1-.38*t);
   const tipRise=2+sample(seed,slot+i*29)*10;
   const angle=i%2?-.75:.95;
   const shade=i%3===0&&front?5:i%2?4:3;
   paintConiferBough(c,bx,by,side*length*(i%2?.94:.72),tipRise*angle,thick*(.47+sample(seed,slot+i*78)*.25),
    palette,{shade,highlights:front&&i%3!==2});
  }
  if(front&&sample(seed,slot+333)>.32){
   paintConiferBough(c,bendX,bendY,side*reach*.48,reach*.24,thick*.56,palette,{shade:3});
   paintConiferBough(c,bendX,bendY+3,side*reach*.34,reach*.24,thick*.38,palette,{shade:4});
  }
 }
 if(front){
  const top=spine.at(-1);
  const spread=Math.min(25,tree.rx*.76),leader=Math.min(31,tree.height*.083);
  paintPineTier(c,top.x,top.y+11,spread,16,palette,seed);
  poly(c,palette[0],[[top.x-spread*.60,top.y+8],[top.x-spread*.44,top.y-8],[top.x-4,top.y-leader+7],[top.x+1,top.y-leader],[top.x+6,top.y-leader+9],[top.x+spread*.46,top.y-6],[top.x+spread*.65,top.y+9]]);
  paintConiferBough(c,top.x,top.y+5,1,-leader,spread*.46,palette,{shade:4,highlights:true});
  for(const side of [-1,1])for(let i=0;i<3;i++)paintConiferBough(c,top.x,top.y-5+i*6,side*spread*(.45+i*.20),7+i*2,5+i*1.5,palette,{shade:front?5:3,highlights:front});
 }
}

function stemSlice(spine,y){
 for(let i=1;i<spine.length;i++){
  const a=spine[i-1],b=spine[i];
  if(y>b.y||i===spine.length-1){
   const t=(y-a.y)/(b.y-a.y);
   return {x:a.x+(b.x-a.x)*t,left:a.left+(b.left-a.left)*t,right:a.right+(b.right-a.right)*t};
  }
 }
 return spine[0];
}

const plane=(c,spine,l,r,color)=>poly(c,color,[
 ...spine.map(({x,y,left,right})=>[x-left+(left+right)*l,y]),
 ...spine.slice().reverse().map(({x,y,left,right})=>[x-left+(left+right)*r,y]),
]);

function taper(c,x,y,w,a,b,end,palette){
 const length=Math.hypot(a-x,b-y)||1,nx=(y-b)/length,ny=(a-x)/length;
 const beam=(halfStart,halfEnd,shift)=>[
  [x+nx*(halfStart+shift),y+ny*(halfStart+shift)],[a+nx*(halfEnd+shift),b+ny*(halfEnd+shift)],
  [a+nx*(-halfEnd+shift),b+ny*(-halfEnd+shift)],[x+nx*(-halfStart+shift),y+ny*(-halfStart+shift)],
 ];
 poly(c,palette[0],beam(w*.5,end*.5,0));
 if(w>=3)poly(c,palette[1],beam(w*.3,Math.max(.45,end*.21),-.65));
}

function raster(tree,form,bottom,content,paintHollow,margin=form.margin){
 const top=Math.ceil(tree.height+44);
 // Preserve native accelerated rendering; watch retained layers so a
 // restored backing store never leaves a tree persistently blank.
 const canvas=new OffscreenCanvas(margin*2,top+bottom),context=canvas.getContext('2d');
 watchRailwayRaster(canvas,'redwood-tree');
 if(!railwayRasterReady(canvas))return {canvas,x:tree.x-margin,y:tree.y-top};
 context.translate(margin,top);
 content(context,tree,form,paintHollow);
 return {canvas,x:tree.x-margin,y:tree.y-top};
}

function treeForm(tree){
 let form=forms.get(tree);
 if(!form){form=sequoiaForm(tree);forms.set(tree,form);}
 return form;
}

function drawShelfLayer(c,tree,{spine}){
 drawTwilightShelves(c,tree,y=>stemSlice(spine,y));
}

function reveal(value,edge){
 const t=Math.max(0,Math.min(1,value/edge));
 return t*t*(3-2*t);
}

// The reveal follows the same spine and asymmetric boughs that supply the art.
// Actor y is the ground-depth coordinate. The sampled body is in display space.
export function redwoodTreeReveal(tree,actors,depth=tree.y,top=-Infinity,bottom=Infinity){
 const result={wood:0,rear:0,front:0};
 if(!actors.length)return result;
 const {spine,branches,masses,margin}=treeForm(tree);
 for(const {x,foot,depth:actorDepth} of actors){
  const behind=reveal(depth-actorDepth+1,13);
  if(!behind||Math.abs(x-tree.x)>margin+12||foot<tree.y-tree.height-11||foot-40>tree.y+22)continue;
  const px=x-tree.x;
  for(const rise of [4,15,26,37]){
   const worldY=foot-rise;
   if(worldY<top||worldY>=bottom)continue;
   const y=worldY-tree.y;
   const stem=stemSlice(spine,Math.max(-tree.height,Math.min(4,y)));
   if(y>=-tree.height-5&&y<=24){
    const dx=px-stem.x,edge=dx<0?stem.left:stem.right;
    const root=y>1?Math.min(8,y*.5):0;
    result.wood=Math.max(result.wood,behind*reveal(edge+root+10-Math.abs(dx),16));
   }
   for(const m of masses){
    const side=px<m.x?-1:1,w=(side<0?m.left:m.right)+9;
    const dist=Math.hypot((px-m.x)/w,(y-m.y)/(m.ry+9));
    const overlap=behind*reveal(1.13-dist,.48);
    result.front=Math.max(result.front,overlap);result.rear=Math.max(result.rear,overlap*.92);
   }
   for(const branch of branches){
    const {startX,bendX,bendY,rootY,tipY,reach,side,front,dead}=branch;
    const width=dead?reach*.54:reach*.83,centerX=bendX+side*reach*.37;
    const centerY=(rootY+bendY+tipY)/3;
    const height=dead?8:Math.min(23,11+reach*.15);
    const distance=Math.hypot((px-centerX)/(width+9),(y-centerY)/(height+5));
    const overlap=behind*reveal(1.16-distance,.48);
    if(front){result.wood=Math.max(result.wood,dead?overlap:overlap*.34);if(!dead)result.front=Math.max(result.front,overlap);}
    else if(!dead||Math.abs(px-startX)<reach)result.rear=Math.max(result.rear,overlap);
   }
  }
 }
 return result;
}

export function redwoodTreeCrownWidth(tree){return treeForm(tree).margin;}
export function redwoodTreeRasterBudget(tree){const f=treeForm(tree),top=Math.ceil(tree.height+44),last=Math.ceil(Math.max(...f.branches.map(b=>b.rootY),...f.masses.map(m=>m.y+m.ry))+38);return {margin:f.margin,top,woodPixels:f.woodMargin*2*(top+24),leafPixels:f.margin*2*(top+last),basePixels:f.margin*2*(top+24),ordinaryPixels:f.margin*2*(2*top+24+last),compactPixels:f.margin*2*(top+24)};}
export function drawRedwoodTreeCollar(c,tree,lift){
 const seat=stemSlice(treeForm(tree).spine,4-lift),x=tree.x+seat.x,y=tree.y-lift+4;
 const l=x-seat.left,r=x+seat.right;
 poly(c,'#513a2bb5',[[l-6,y-2],[r+3,y-4],[r+8,y],[r+5,y+5],[l+1,y+7],[l-8,y+3]]);
 poly(c,'#845c3e',[[l-4,y-2],[r+4,y-2],[r+5,y+1],[r,y+4],[l+2,y+4],[l-5,y+1]]);
 line(c,'#684a34',l-2,y+3,r+1,y+2,2);
 line(c,'#b78a5e',l+1,y+4,r,y+3,1);
 rect(c,'#453626',l-3,y+1,2,2);rect(c,'#453626',r+2,y+1,2,2);
}

export function drawRedwoodTree(c,tree,woodOpacity,leafOpacity,time,paintHollow,rows){
 c.save();
 const backOpacity=rows?.rearOpacity??leafOpacity,viewTier=rows?.viewTier||0;
 if(rows){
  const margin=redwoodTreeCrownWidth(tree)+2;
  const top=rows.top??tree.y-tree.height-48,bottom=rows.bottom??tree.y+26;
  c.beginPath();c.rect(tree.x-margin,top,margin*2,bottom-top);c.clip();
 }
 const rawTree=()=>{
  const form=treeForm(tree);
  c.translate(tree.x,tree.y);
  const alpha=c.globalAlpha;
  c.globalAlpha=alpha*backOpacity;sequoiaNeedles(c,tree,form,false);
  c.globalAlpha=alpha*woodOpacity;sequoiaTrunk(c,tree,form,paintHollow);
  if(rows?.twilight)drawShelfLayer(c,tree,form);
  c.globalAlpha=alpha*leafOpacity;sequoiaNeedles(c,tree,form,true);
  };
 if(typeof OffscreenCanvas!=='function'){rawTree();c.restore();return;}
 const compact=globalThis.wildboundHandheld?.enabled===true&&!rows?.twilight;
 if(compact&&woodOpacity>=.998&&backOpacity>=.998&&leafOpacity>=.998){
  // At native handheld scale the previous one-pixel needle sway is subpixel
  // for most uninvolved trees. Draw the same complete art once, rather than
  // overdraw its alpha-rich crown. Near obstructing viewers keep independent
  // moving/fading layers below. Elevated views still use true depth bands.
  let track=compactTrees.get(tree);if(!railwayRasterReady(track?.canvas)){const f=treeForm(tree);track=raster(tree,f,24,(pen,t,form,hollow)=>{sequoiaNeedles(pen,t,form,false);sequoiaTrunk(pen,t,form,hollow);sequoiaNeedles(pen,t,form,true);},paintHollow);compactTrees.set(tree,track);}
  if(!railwayRasterReady(track.canvas)){rawTree();c.restore();return;}
  const {canvas,x,y}=track;
  if(!viewTier)drawRedwoodDepthImage(c,canvas,x,y,canvas.width,canvas.height,0);
  else for(let tier=0;tier<=viewTier;tier++){const top=tier===viewTier?y:tree.y-(REDWOOD_HEIGHTS[tier]+REDWOOD_HEIGHTS[tier+1])/2,bottom=tier===0?y+canvas.height:tree.y-(REDWOOD_HEIGHTS[tier-1]+REDWOOD_HEIGHTS[tier])/2;drawRedwoodDepthImage(c,canvas,x,y,canvas.width,canvas.height,viewTier-tier,top,bottom);}
  c.restore();return;
 }
 const treeCache=compact?compactMotion:images;
 let tracks=treeCache.get(tree);
 if(!tracks||![tracks.base,tracks.leaves].every(layer=>railwayRasterReady(layer?.canvas))){
  const form=treeForm(tree);
  const lowestLeaves=Math.ceil(Math.max(...form.branches.map(branch=>branch.rootY),...form.masses.map(m=>m.y+m.ry))+38);
  // Most trees are unobstructed. Bake rear foliage and wood together at
  // native resolution, leaving the moving front needles independent. This
  // replaces two warm draws with one and avoids storing three full rasters.
  tracks={base:raster(tree,form,24,(pen,t,f,hollow)=>{sequoiaNeedles(pen,t,f,false);sequoiaTrunk(pen,t,f,hollow);},paintHollow),seed:form.seed,lowestLeaves,
   leaves:raster(tree,form,lowestLeaves,(pen,t,f)=>sequoiaNeedles(pen,t,f,true))};
  treeCache.set(tree,tracks);
 }
 if(compact){compactMotion.delete(tree);compactMotion.set(tree,tracks);if(compactMotion.size>MAX_FADE_RASTERS)compactMotion.delete(compactMotion.keys().next().value);}
 const {base,leaves,seed}=tracks,split=woodOpacity<.998||backOpacity<.998;
 let layers;
 if(split){layers=fadeRasters.get(tree);if(!layers||![layers.wood,layers.back].every(layer=>railwayRasterReady(layer?.canvas))){
  const form=treeForm(tree);layers={wood:raster(tree,form,24,sequoiaTrunk,paintHollow,form.woodMargin),back:raster(tree,form,tracks.lowestLeaves,(pen,t,f)=>sequoiaNeedles(pen,t,f,false))};}
  fadeRasters.delete(tree);fadeRasters.set(tree,layers);if(fadeRasters.size>MAX_FADE_RASTERS)fadeRasters.delete(fadeRasters.keys().next().value);
 }
 // Restoration may be in progress. Never suppress the actual world tree.
 if(![base,leaves,...(layers?[layers.wood,layers.back]:[])].every(layer=>railwayRasterReady(layer.canvas))){rawTree();c.restore();return;}
 const paint=(track,opacity,dx=0,dy=0)=>{
  const {canvas,x,y}=track,left=x+dx,top=y+dy,bottom=top+canvas.height;
  c.globalAlpha=alpha*opacity;
  if(!viewTier){drawRedwoodDepthImage(c,canvas,left,top,canvas.width,canvas.height,0);return;}
  for(let tier=0;tier<=viewTier;tier++){
   const bandTop=tier===viewTier?top:tree.y-(REDWOOD_HEIGHTS[tier]+REDWOOD_HEIGHTS[tier+1])/2;
   const bandBottom=tier===0?bottom:tree.y-(REDWOOD_HEIGHTS[tier-1]+REDWOOD_HEIGHTS[tier])/2;
   drawRedwoodDepthImage(c,canvas,left,top,canvas.width,canvas.height,viewTier-tier,bandTop,bandBottom);
  }
 };
 const alpha=c.globalAlpha;
 if(layers){paint(layers.back,backOpacity);paint(layers.wood,woodOpacity);}else paint(base,1);
 if(rows?.twilight){
  if(!railwayRasterReady(tracks.shelves?.canvas))tracks.shelves=raster(tree,treeForm(tree),0,drawShelfLayer);
  if(railwayRasterReady(tracks.shelves.canvas))paint(tracks.shelves,woodOpacity);
  else{c.save();c.translate(tree.x,tree.y);c.globalAlpha=alpha*woodOpacity;drawShelfLayer(c,tree,treeForm(tree));c.restore();}
 }
 paint(leaves,leafOpacity,Math.round(Math.sin(time*.88+seed)*1.5),Math.round(Math.sin(time*.98+seed)*.7));
 c.restore();
}
