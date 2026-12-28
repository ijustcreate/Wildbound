import {paintConiferBough,paintPineTier} from './forest-pine-art.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {REDWOOD_HEIGHTS,redwoodDeckAt} from './redwood-layout.mjs';
import {drawRedwoodDepthImage} from './redwood-depth-art.mjs';
import {railwayRasterReady,watchRailwayRaster} from './railway-raster-health.mjs';
import {drawTwilightShelves} from './twilight-environment-art.mjs';

const images=new WeakMap(),forms=new WeakMap();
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
 const crownLevels=oldGrowth?[.43,.55,.62,.68,.76,.81,.87,.919,.964,.99]:
  [.49,.58,.67,.735,.8,.874,.924,.969,.993];
 const sidePreference=sample(seed,103)<.55?-1:1;
 const branches=crownLevels.flatMap((level,i)=>{
  const right=(i%4===1||i%4===2?1:-1)*sidePreference;
  const sides=i>=5&&(i%2===1||i===crownLevels.length-1)?[right,-right]:[right];
  return sides.map((side,j)=>{
   const slot=i*3+j,rootY=-height*(level+(sample(seed,slot+59)-.5)*.05);
   const stem=stemSlice(spine,rootY),front=sample(seed,slot+311)>.41;
   const startX=stem.x+side*(front?.17:.49)*(side<0?stem.left:stem.right);
   const span=rx*(.9+sample(seed,slot+81)*1.02+Number(oldGrowth)*.33)*(1.22-level*.62)*(j?.8:1);
   const dip=2+sample(seed,slot+91)*14,rise=3+sample(seed,slot+102)*16;
   // Prune boughs beside built routes where their tips would pass through the deck or its approach.
   const occupied=REDWOOD_HEIGHTS.some((lift,tier)=>tier&&Math.abs(rootY+lift)<37&&
    redwoodDeckAt(tier,x+startX+side*span*.85,y+rootY+lift+dip*.4,7));
   const inward=tree.portalDoor&&side*tree.portalDoor.faceX>.26;
   const reach=Math.max(i>=crownLevels.length-2?15:22,span)*(occupied?.38:inward?.73:1);
   const bendX=startX+side*reach*.48,bendY=rootY+dip;
   const tipX=startX+side*reach,tipY=rootY+dip*.42-rise;
   return {startX,rootY,bendX,bendY,tipX,tipY,side,front,reach,slot,
    stock:Math.max(2,(side<0?stem.left:stem.right)*(.31+sample(seed,slot+730)*.3)),
    dead:occupied||i===0&&sample(seed,slot+406)>.48||sample(seed,slot+14)>.89};
  });
 }).sort((a,b)=>a.rootY-b.rootY);
 return {seed,spine,branches,oldGrowth,palette:needles[oldGrowth?0:1+Number(sample(seed,3)>.66)]};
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

function sequoiaNeedles(c,tree,form,front){
 const {spine,branches,palette,seed}=form;
 for(const branch of branches){
  if(branch.front!==front)continue;
  const {startX,rootY,bendX,bendY,tipX,tipY,side,reach,slot,dead}=branch;
  if(!front)woodyBough(c,branch);
  if(dead)continue;
  const thick=Math.min(15,Math.max(6,reach*.31));
  const forks=reach>38?6:4;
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
  const spread=Math.min(38,tree.rx*1.13);
  paintPineTier(c,top.x,top.y+14,spread,21,palette,seed);
  paintPineTier(c,top.x,top.y-2,spread*.65,18,palette,seed+4,{top:true});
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

function raster(tree,form,bottom,content,paintHollow){
 const margin=Math.ceil(tree.rx*3.05+22),top=Math.ceil(tree.height+44);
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
 const {spine,branches}=treeForm(tree);
 for(const {x,foot,depth:actorDepth} of actors){
  const behind=reveal(depth-actorDepth+1,13);
  if(!behind||Math.abs(x-tree.x)>tree.rx*3.2+14||foot<tree.y-tree.height-11||foot-40>tree.y+22)continue;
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
  const margin=Math.ceil(tree.rx*3.05+24);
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
 let tracks=images.get(tree);
 if(!tracks||![tracks.wood,tracks.back,tracks.leaves].every(layer=>railwayRasterReady(layer?.canvas))){
  const form=treeForm(tree);
  const lowestLeaves=Math.ceil(Math.max(...form.branches.map(branch=>branch.rootY))+44);
  tracks={wood:raster(tree,form,24,sequoiaTrunk,paintHollow),seed:form.seed,
   back:raster(tree,form,lowestLeaves,(pen,tree,form)=>sequoiaNeedles(pen,tree,form,false)),
   leaves:raster(tree,form,lowestLeaves,(pen,tree,form)=>sequoiaNeedles(pen,tree,form,true))};
  images.set(tree,tracks);
 }
 const {wood,back,leaves,seed}=tracks;
 // Restoration may be in progress. Never suppress the actual world tree
 // just because its cache cannot be rebuilt on this frame.
 if(![wood,back,leaves].every(layer=>railwayRasterReady(layer.canvas))){rawTree();c.restore();return;}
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
 paint(back,backOpacity);
 paint(wood,woodOpacity);
 if(rows?.twilight){
  if(!railwayRasterReady(tracks.shelves?.canvas))tracks.shelves=raster(tree,treeForm(tree),0,drawShelfLayer);
  if(railwayRasterReady(tracks.shelves.canvas))paint(tracks.shelves,woodOpacity);
  else{c.save();c.translate(tree.x,tree.y);c.globalAlpha=alpha*woodOpacity;drawShelfLayer(c,tree,treeForm(tree));c.restore();}
 }
 paint(leaves,leafOpacity,Math.round(Math.sin(time*.88+seed)*1.5),Math.round(Math.sin(time*.98+seed)*.7));
 c.restore();
}
