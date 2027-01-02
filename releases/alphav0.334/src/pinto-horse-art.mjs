import {eagleNeck,eagleHead,eagleTalons} from './hippogriff-parts.mjs';
import {facingIndex,projectPoint} from './actor-projection.mjs';
import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';
import {pintoHorseMotion,pintoHorsePose} from './pinto-horse-rig.mjs';

const withOffset=(point,x,y,z)=>[point[0]+x,point[1]+y,point[2]+z];
const interpolate=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const poly=(c,color,points)=>pixelPolygon(c,points,color);
const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const line=(c,color,a,b,width=1)=>pixelLine(c,a,b,color,width);
const align=(p,x=0,y=0)=>({x:p.x+x,y:p.y+y});
const coats={
 grey:{body:'#a8a599',shade:'#736f71',light:'#d5cabb',mane:'#54515b',maneLight:'#878283',muzzle:'#776d74',
  hoof:'#45434c',cloth:'#8a514b',clothLight:'#b77b61'},
 pony:{body:'#a37b54',shade:'#75573e',light:'#c7a072',mane:'#593e36',maneLight:'#8e6347',muzzle:'#ab8a67',
  outline:'#382d28',hoof:'#473928'},
 pack:{body:'#9b7452',shade:'#694d3e',light:'#c9a170',mane:'#4d3a32',maneLight:'#805f44',muzzle:'#c3a180',
  hoof:'#413634'},
};

function footprint(points,radii){
  const offsets=points.map((point,i)=>{
    const prev=points[Math.max(0,i-1)],next=points[Math.min(i+1,points.length-1)];
    const dx=next.x-prev.x,dy=next.y-prev.y,length=Math.hypot(dx,dy)||1;
    return {x:dy/length*radii[i],y:-dx/length*radii[i]};
  });
  return [
    ...points.map((point,i)=>align(point,offsets[i].x,offsets[i].y)),
    ...points.map((point,i)=>align(point,-offsets[i].x,-offsets[i].y)).reverse(),
  ];
}

function stretch(c,color,points,radii){
  poly(c,color,footprint(points,radii));
}

function bodyPaint(c,pose,d,material,shape,pal,coat){
  const trunk=interpolate(pose.pelvis,pose.chest,.48);
  trunk[2]-=1.4;
  const markings=coat==='astral'?{
    key:`astral:${pal.flightBody}:${pal.flightShade}:${pal.flightLight}:${pal.featherTip}`,
    material:(across,along,height)=>height>.61&&Math.abs(along+.2+across*.13)>.41?
      {body:pal.flightLight,shade:pal.flightBody,light:pal.featherTip}:null,
  }:coat==='pinto'?{
    key:`pinto:${pal.white}:${pal.whiteShade}:${pal.whiteLight}`,
    material:(across,along,height)=>{
      const patch=along+.24*across+.16*height;
      const shoulder=patch>.37+.16*Math.abs(height-.27)-.085*Math.cos(height*12+across*3);
      const flank=patch<-.32-.14*Math.abs(height+.19)+.08*Math.sin(height*13+across*4)&&height<.68;
      return shoulder||flank?{body:pal.white,shade:pal.whiteShade,light:pal.whiteLight}:null;
    },
  }:coat==='grey'?{
    key:'grey-dapple',
    material:(across,along,height)=>{
      const dapple=Math.sin(across*8-along*17+height*5)*Math.cos(along*10+height*8);
      return height>-.51&&height<.62&&dapple>.39?{body:'#bdb5a8',shade:'#908b87',light:'#dad1bb'}:null;
    },
  }:undefined;
  pixelVolume(c,trunk,shape.bodyWidth,17.7,shape.bodyHeight,d,material,markings);
}

// A projected hock can fold back over the hip or fetlock in rear-diagonal
// views. A single offset strip self-intersects there. Union short tapered
// segments and rounded joints, painting every outline before any fill.
function limbShape(c,color,points,radii){
  for(let i=0;i<points.length;i++){
    const p=points[i],r=radii[i],q=r*.64;
    poly(c,color,[align(p,-q,-r),align(p,q,-r),align(p,r,-q),align(p,r,q),
      align(p,q,r),align(p,-q,r),align(p,-r,q),align(p,-r,-q)]);
    if(i+1>=points.length)continue;
    const end=points[i+1],n=radii[i+1],dx=end.x-p.x,dy=end.y-p.y,len=Math.hypot(dx,dy);
    if(len<.1)continue;
    const x=dy/len,y=-dx/len;
    poly(c,color,[align(p,x*r,y*r),align(end,x*n,y*n),align(end,-x*n,-y*n),align(p,-x*r,-y*r)]);
  }
}

function hoofPaint(c,end,d,pal,near){
  // Project the toe and sole with the actual heading; a west-facing hoof
  // no longer has the same rightward toe as an east-facing one.
  const at=(x,y,z)=>{const q=projectPoint([x,y,z],d);return align(end,q.x,q.y);};
  const top=[at(-1.15,-.85,.5),at(1.15,-.85,.5),at(1.35,1.40,.2),at(-1.35,1.40,.2)];
  const bottom=[at(-1.48,-1.05,-.85),at(1.48,-1.05,-.85),at(1.58,1.75,-.85),at(-1.58,1.75,-.85)];
  const pts=[...top,...bottom].sort((a,b)=>a.x-b.x||a.y-b.y);
  const cross=(a,b,q)=>(b.x-a.x)*(q.y-a.y)-(b.y-a.y)*(q.x-a.x);
  const half=points=>{const out=[];for(const point of points){
    while(out.length>1&&cross(out.at(-2),out.at(-1),point)<=0)out.pop();out.push(point);
  }return out.slice(0,-1);};
  const hull=[...half(pts),...half(pts.slice().reverse())];
  poly(c,pal.outline,hull.map(q=>align(q,(q.x-end.x)*.20,(q.y-end.y)*.16)));
  poly(c,near?pal.hoof:pal.outline,hull);
  // Keep a one-pixel sole, not a separate outlined block at the fetlock.
  poly(c,pal.hoof,top);
  if(near)line(c,pal.hoof,at(-.75,1.2,-.05),at(.75,1.2,-.05),1);
}

function legPaint(c,p,names,shape,pal,material,near,stocking,front,d,coat,frontTalonPose=null){
  const chain=names.map(id=>p[id]);
  // Move only the hidden meat of the attachment inward. Art pivots and
  // actual IK lengths are unchanged. The trunk overpaints the root so the
  // legs flow out of the body rather than sitting on top as outlined caps.
  const socket=p[front?'chest':'pelvis'];
  chain[0]=interpolatePoint(chain[0],socket,.28);
  const widths=front?[2.55,2.15,1.40,1.35]:[2.95,3.5,2.05,1.45,1.35];
  const scale=shape.legWidth/2.2;
  const base=coat==='buckbeak'&&front?(near?'#aaa69b':'#757c7c'):near?material.body:material.shade;
  limbShape(c,pal.outline,chain,widths.map(n=>n*scale+.62));
  limbShape(c,base,chain,widths.map(n=>n*scale));
  // The pinto shoulder blaze crosses onto the proximal foreleg. It ends
  // above the carpus; the white socks remain distinct below.
  if(coat==='pinto'&&front){
    const end=interpolatePoint(chain[0],chain[1],.58);
    limbShape(c,near?pal.white:pal.whiteShade,[chain[0],end],[2.13*scale,1.28*scale]);
  }
  const upper=chain.slice(0,front?2:3);
  const lit=front&&coat==='pinto'?(near?pal.whiteLight:pal.whiteShade):(near?material.light:material.body);
  limbShape(c,lit,upper.map((point,i)=>i===0?align(point,-.56,-.18):align(point,-.48,-.1)),
    upper.map((_,i)=>[1.58,1.08,.68][i]*scale));
  if(stocking){
    const joint=chain.at(-3),hoof=chain.at(-1),ankle=chain.at(-2);
    const edge=interpolatePoint(joint,ankle,stocking);
    limbShape(c,near?pal.white:pal.whiteShade,[edge,ankle,hoof],[1.20*scale,1.20*scale,1.14*scale]);
  }
  if(coat==='buckbeak'&&front){
    // Talons use the exact native hoof contact pivot, not a second gait.
    eagleTalons(c,frontTalonPose,d);
  }else hoofPaint(c,chain.at(-1),d,pal,near);
}
function proximalMuscle(c,p,side,front,d,shape,pal,material,coat){
  const socket=p[front?'chest':'pelvis'];
  const root=interpolatePoint(p[(front?'shoulder':'hip')+side],socket,.28);
  const joint=p[(front?'elbow':'stifle')+side];
  const end=interpolatePoint(root,joint,front?.80:.92),scale=shape.legWidth/2.2;
  const width=front?1.95:2.65;
  // A small solid plane joins the camera-side shoulder/thigh to its socket.
  // There is no separate perimeter stroke. The dark edge remains only on
  // the continuous silhouette under the belly.
  const high=interpolatePoint(root,joint,.50);
  const rootColor=coat==='pinto'?pal.white:material.body;
  limbShape(c,material.body,[root,high,end],[width*scale,width*.86*scale,width*.61*scale]);
  if(coat==='pinto'){
    const blend=interpolatePoint(root,high,front?.89:.70);
    limbShape(c,rootColor,[root,blend],[width*.86*scale,width*.61*scale]);
  }
  limbShape(c,coat==='pinto'?pal.whiteShade:material.light,
    [align(root,-.55,-.4),align(interpolatePoint(root,high,.66),-.33,-.18)],[.94*scale,.65*scale]);
}
function tailPaint(c,p,near,pal){
  const tail=[p.tailBase,p.tailMid,p.tailTip];
  stretch(c,pal.outline,tail,[1.8,3.25,2.2]);
  stretch(c,pal.mane,tail,[1.45,2.8,1.7]);
  const edge=tail.map((point,i)=>align(point,near?-.7:.8,-i*.18));
  stretch(c,pal.maneLight,edge,[.7,1.19,.46]);
  poly(c,pal.mane,[align(p.tailTip,-2.15,-3.1),align(p.tailTip,2.5,-2.1),align(p.tailTip,.6,3.6),align(p.tailTip,-1.15,1.6)]);
}

function neckPaint(c,pose,d,p,pal,material,shape){
  const spine=[p.chest,p.neck,p.head];
  const widths=[6.1,4.15,3.3],depthScale=.75+.25*Math.abs(Math.sin(d*Math.PI/4));
  stretch(c,pal.outline,spine,widths.map(n=>n*depthScale+.78));
  stretch(c,material.body,spine,widths.map(n=>n*depthScale));
  const crease=[align(p.chest,2,.2),align(p.neck,1.4,.3),align(p.head,.9,.14)];
  stretch(c,material.shade,crease,[3.8*depthScale,2.25,1.52]);
  const crest=[p.mane,projectPoint(withOffset(pose.neck,0,-3.2,.4),d),projectPoint(withOffset(pose.chest,0,-2.7,1.0),d)];
  stretch(c,pal.outline,crest,[1.9,shape.maneWidth+1.1,1.3]);
  stretch(c,pal.mane,crest,[1.65,shape.maneWidth,.95]);
  line(c,pal.maneLight,align(crest[0],-.7,-.3),align(crest[1],-1,-.8),1);
}

function facePaint(c,pose,d,p,pal,material,shape,coat){
  const astral=coat==='astral';
  const W=shape.headWidth;
  const head=(x,y,z)=>projectPoint(withOffset(pose.head,x,y,z),d);
  const nose=(x,y,z)=>projectPoint(withOffset(pose.muzzle,x,y,z),d);
  const jaw=(x,y,z)=>projectPoint(withOffset(pose.jaw,x,y,z),d);
  const visibleSide=Math.sin(d*Math.PI/4)>=0?1:-1;
  const visibleFront=Math.cos(d*Math.PI/4)>-.32;
  const cheek=[[head(-W*.91,-2.2,-.8),head(-W*.8,2.6,.9),nose(-W*.67,1.9,1.6),nose(-W*.55,2.1,-2.2),jaw(-W*.78,-1,-1.02)],
    [head(W*.91,-2.2,-.8),head(W*.8,2.6,.9),nose(W*.67,1.9,1.6),nose(W*.55,2.1,-2.2),jaw(W*.78,-1,-1.02)]];
  const crown=[head(-W*.82,-2.5,1.36),head(0,-2.7,2.45),head(W*.8,-2.5,1.4),
    head(W*.72,2.7,.8),nose(W*.64,2.1,1.55),nose(-W*.64,2.1,1.55),head(-W*.74,2.6,.7)];
  const fringe=[head(-W*.6,-2.4,1.64),head(W*.33,-2.5,2.1),head(W*.74,-.83,1.37),
    head(W*.25,2.5,.3),head(W*.04,1.8,.54),head(-W*.20,2.76,.41)];
  const barrel=cheek[visibleSide<0?1:0],face=cheek[visibleSide<0?0:1];
  stretch(c,pal.outline,[p.head,p.muzzle],[W+1.25,W*.78+1.1]);
  poly(c,material.shade,barrel);
  poly(c,material.body,face);
  poly(c,material.light,crown);
  const muzzleFace=[nose(-W*.73,1.2,1.52),nose(W*.72,1.21,1.52),
    nose(W*.66,2.4,-.5),nose(W*.56,2.12,-2.06),nose(-W*.51,2.23,-2.09),nose(-W*.64,1.9,-.66)];
  if(visibleFront){
    if(coat==='pinto')poly(c,pal.white,[head(-W*.29,.44,1.43),head(W*.31,1.14,1.71),
      head(W*.22,2.7,.92),nose(W*.22,-.45,2.16),nose(W*.32,1.3,1.57),
      nose(-W*.31,1.52,1.58),nose(-W*.27,-.7,2.04),head(-W*.17,3.2,1.07)]);
    poly(c,astral?pal.flightShade:pal.muzzle,muzzleFace);
    const nostril=nose(visibleSide*W*.49,2.02,.31);
    rect(c,pal.outline,nostril.x-.6,nostril.y-.03,1.6,1.25);
  }
  poly(c,pal.mane,fringe);
  line(c,pal.maneLight,fringe[0],fringe[2],1);
}

function earsPaint(c,p,side,pal,material,d){
  const pivot=p['ear'+side],tip=p['earTip'+side],tilt=side==='L'?-1:1;
  const ear=[align(pivot,-1.64,.56),align(tip,-.72,0),align(tip,1,-.1),
    align(pivot,1.48,-.9),align(pivot,.7,1.05)];
  poly(c,pal.outline,ear);
  poly(c,material.body,[align(pivot,-.82,.1),align(tip,.1,.66),align(tip,.65,.63),align(pivot,.8,-.5)]);
  if(d!==4)line(c,pal.maneLight,align(pivot,tilt*.25,-1.25),align(tip,.07,1),1);
}

function tack(c,pose,d,p,pal,{reins,astral}){
  const onBack=(x,y,z)=>projectPoint(withOffset(pose.seat,x,y,z),d);
  const cloth=[onBack(-6.7,-5,-4.6),onBack(-5.9,2.8,-5.6),onBack(-4.7,5,-2.7),onBack(-3.3,4.6,0),
    onBack(3.65,4.52,.16),onBack(5.28,4.15,-2.9),onBack(6.4,3.15,-5),onBack(6.69,-4.55,-5),
    onBack(4.76,-6.5,-1.96),onBack(-4.7,-6.5,-1.96)];
  poly(c,pal.outline,cloth);
  poly(c,pal.cloth,[cloth[0],cloth[2],cloth[3],cloth[4],cloth[5],cloth[7],cloth[8],cloth[9]]);
  line(c,pal.clothLight,onBack(-5.8,-4.95,-3.9),onBack(-5.6,2.51,-4),1);
  line(c,pal.clothLight,onBack(5.8,-4.42,-3.88),onBack(5.8,2.52,-4.1),1);
  poly(c,pal.outline,[onBack(-4.8,-4.8,-1),onBack(-4.6,3.2,-1),onBack(-2.2,3.85,1.54),
    onBack(2.4,3.8,1.66),onBack(4.6,2.84,-.6),onBack(4.8,-4.59,-.62),onBack(2.7,-5.25,.83),onBack(-2.7,-5.25,.83)]);
  poly(c,pal.leather,[onBack(-3.65,-3.55,.07),onBack(-3.75,2.3,-.2),onBack(-1.6,3.35,1.29),
    onBack(1.65,3.35,1.3),onBack(3.73,2.3,-.17),onBack(3.65,-3.55,.15)]);
  const toNose=(x,y,z)=>projectPoint(withOffset(pose.muzzle,x,y,z),d);
  const onHead=(x,y,z)=>projectPoint(withOffset(pose.head,x,y,z),d);
  for(const side of [-1,1]){
    const strap=[onBack(side*5.4,-1,-1.3),onBack(side*6.5,-1,-7.5)];
    line(c,pal.leather,...strap,2);
    rect(c,pal.brass,strap[1].x-1,strap[1].y,3,1.2);
    if(astral)rect(c,pal.featherLight,strap[1].x,strap[1].y,1,1);
    const brow=onHead(side*2.66,-.45,1.5),cheek=toNose(side*2.7,-.31,.82);
    line(c,pal.leather,brow,cheek,1);
    rect(c,pal.brass,cheek.x,cheek.y,1,1);
    if(reins){
      const slack=align(interpolatePoint(cheek,p.seat,.55),0,4);
      line(c,pal.leather,cheek,slack);line(c,pal.leather,slack,align(p.seat,side*1.7,-1.1));
    }
  }
  if(d!==4)line(c,pal.leather,toNose(-2.7,-.33,.95),toNose(2.7,-.33,.95),1.75);
}

function saddleBags(c,pose,d,side){
  const sign=side==='L'?-1:1;
  const at=(x,y,z)=>projectPoint(withOffset(pose.seat,x*sign,y,z),d);
  const edge=[at(4.7,-5,1),at(7.7,-6,-1.9),at(8.1,2,-2.7),at(5.2,3.8,1),
    at(6.3,4.7,-4.7),at(8.6,3.3,-8.7),at(9.1,-5,-8.3),at(7.8,-6,-6.7)];
  poly(c,'#3f3930',edge);
  poly(c,'#94805b',[at(5.6,-5,-.8),at(7.7,-5.8,-2.1),at(7.9,2.8,-2.8),
    at(6.4,4.1,-4.2),at(8.05,3.15,-7.8),at(8.65,-4.56,-7.3),at(7.84,-5.4,-6.25)]);
  poly(c,'#bdab79',[at(5.8,-5,-.7),at(7.8,-5.4,-2),at(8.2,2.6,-2.2),
    at(6.7,3.48,-3.65),at(8,2.47,-4.6),at(8.2,-4.8,-4.15)]);
  line(c,'#664f39',at(8,-1.2,-2.8),at(8.7,-1.15,-6.4),2);
  const clasp=at(8.5,-1.15,-5.6);
  rect(c,'#e0bf7b',clasp.x-.65,clasp.y-.5,1.3,1.3);
}

function interpolatePoint(a,b,t){
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
}

function feather(c,point,end,spread,colors,width,accent){
  const normal=Math.hypot(end.x-point.x,end.y-point.y)||1;
  const x=(point.y-end.y)/normal,y=(end.x-point.x)/normal;
  const between=(length,halfWidth)=>align(interpolatePoint(point,end,length),x*halfWidth,y*halfWidth);
  poly(c,colors[0],[between(0,-width*.61),between(.34,-width*.8),between(.71,-width*.59),
    end,between(.81,width*.44),between(.65,width*.67),between(.28,width*.52),between(0,width*.33)]);
  poly(c,colors[1],[between(.04,-width*.38),between(.34,-width*.59),between(.67,-width*.40),
    between(.94,0),between(.68,width*.32),between(.34,width*.24)]);
  if(accent)line(c,colors[2],between(.16,-width*.19*spread),between(.58,-width*.23*spread));
}

function wingPaint(c,pose,d,p,pal,shape,side,near){
  const root=pose['wingRoot'+side],elbow=pose['wingElbow'+side],wrist=pose['wingWrist'+side],tip=pose['wingTip'+side];
  const sign=side==='L'?-1:1,at=point=>projectPoint(point,d);
  const leading=[p['wingRoot'+side],p['wingElbow'+side],p['wingWrist'+side],p['wingTip'+side]];
  const flightReach=Math.abs(tip[0]-root[0]),extension=Math.max(.24,Math.min(1,flightReach/33));
  const pair=near?[pal.featherTip,pal.feather,pal.featherLight]:[pal.flightShade,pal.featherShade,pal.feather];
  const width=shape.wingCoverts/10;
  const mark=near?pal.featherLight:pal.feather;
  const wingTip=at(withOffset(tip,sign*extension*1.35,-extension*6,-extension*1.2));
  const trailing=[at(withOffset(wrist,-sign*4.15,-extension*15,-extension*3)),
    at(withOffset(elbow,-sign*1.75,-extension*12.5,-extension*4.4)),at(withOffset(root,0,-extension*6,-extension*1.5))];
  poly(c,pair[0],[...leading,wingTip,...trailing]);
  const primaries=Array.from({length:7},(_,i)=>{
    const t=.12+i*.132,attach=i>4?interpolate(wrist,tip,(i-4)*.22):interpolate(elbow,wrist,t*.91);
    const delta=extension*(i>3?1:.82);
    const end=withOffset(attach,sign*(4.3+i*.75)*delta,-(15.1+i*1.53)*delta,
      delta*(Math.abs(tip[2]-wrist[2])>.7?-2.9:-2.1)-i*.27);
    return {attach,end,i};
  });
  poly(c,pair[0],[leading[1],leading[2],leading[3],wingTip,
    ...primaries.slice().reverse().map(({attach,end})=>at(interpolate(attach,end,.78))),trailing[1]]);
  for(const {attach,end,i} of primaries.slice().reverse()){
    feather(c,at(attach),at(end),sign,pair,(3.27-i*.137)*width,i%2===0&&near);
  }
  for(let i=4;i>=0;i--){
    const t=.18+i*.15,attach=interpolate(root,elbow,t);
    const end=withOffset(attach,sign*(3.6+i*.67)*extension,-(7.8+i*1.18)*extension,(-2.2-i*.32)*extension);
    feather(c,at(attach),at(end),sign,pair,2.9*width,near&&i%2===1);
  }
  poly(c,near?pal.featherShade:pal.featherTip,[leading[0],leading[1],leading[2],
    at(withOffset(wrist,-sign*3.6,-extension*5.7,-1.8)),at(withOffset(elbow,-sign*1.05,-extension*5,-1.7)),
    at(withOffset(root,0,-extension*2.9,-.8))]);
  stretch(c,near?pal.feather:pal.featherShade,leading,[1.6*width,2.45*width,1.82*width,.48]);
  if(near){
    line(c,mark,align(leading[1],-.6,-.7),align(leading[2],-.42,-.65),1);
    line(c,mark,align(leading[2],-.38,-.62),align(leading[3],0,-.2),1);
  }
}

export function drawPintoHorse(c,horse,time,model=pintoHorseMotion,suppliedPose=null,paintRider=null){
  const pose=suppliedPose||pintoHorsePose(horse,time,model),d=facingIndex(horse.faceX,horse.faceY);
  const p=Object.fromEntries(Object.entries(pose).map(([id,point])=>[id,projectPoint(point,d)]));
  const coat=horse.coat||'pinto',astral=coat==='astral';
  const {palette,shape}=model;
  const pal=astral?{...palette,mane:palette.flightMane,maneLight:palette.flightManeLight}:
    coats[coat]?{...palette,...coats[coat]}:palette;
  const material=astral?{outline:pal.outline,body:pal.flightBody,shade:pal.flightShade,light:pal.flightLight}:
    {outline:pal.outline,body:pal.body,shade:pal.shade,light:pal.light};
  const winged=!!horse.winged||['fly','glide','takeoff','land'].includes(horse.animationAction);
  const hoofJump=winged?0:horse.jumpHeight||0,lift=Math.max(0,horse.flightHeight||hoofJump);
  const scale=coat==='pony'?.81:1;
  const x=horse.x||0,y=horse.y||0;
  const queue=[];
  const draw=(id,bone,bones,depth,fn)=>{
    if(model.visibility?.[bone]?.[d]!==false)queue.push({id,bone,bones,depth,fn});
  };
  const bodyDepth=(p.pelvis.depth+p.chest.depth)/2;
  const frontFacing=Math.cos(d*Math.PI/4);
  if((horse.x!==undefined||horse.y!==undefined)&&!horse.noHorseShadow){
    c.save();c.translate(Math.round(x),Math.round(y));
    c.globalAlpha*=.39/(1+lift*.019);c.fillStyle='#242927';
    c.beginPath();c.ellipse(1,3,(10+Math.abs(Math.sin(d*Math.PI/4))*12+(lift*.023))*scale,(4+lift*.023)*scale,0,0,Math.PI*2);c.fill();c.restore();
  }
  c.save();c.translate(Math.round(x),Math.round(y-lift));
  if(scale!==1)c.scale(scale,scale);
  for(const side of ['L','R']){
    const fore=['shoulder','elbow','frontFetlock','frontHoof'].map(id=>id+side);
    const rear=['hip','stifle','hock','rearFetlock','rearHoof'].map(id=>id+side);
    const near=(p[fore[0]].depth-p['shoulder'+(side==='L'?'R':'L')].depth)>0;
    // Sort the four limb silhouettes by camera depth below the trunk. The torso masks all four roots; only the moving lower limbs and the flesh below the belly remain visible.
    const legDepth=raw=>bodyDepth-1.3+.9*Math.tanh((raw-bodyDepth)/6);
    const depth=legDepth(p[fore[0]].depth+(near?.36:-.36));
    const rearNear=p[rear[0]].depth>p['hip'+(side==='L'?'R':'L')].depth;
    const rearDepth=legDepth(p[rear[0]].depth+(rearNear?.36:-.36));
    draw('Foreleg '+side,fore[0],fore,depth,()=>legPaint(c,p,fore,shape,pal,material,near,coat==='pinto'?(side==='L'?.46:.18):0,true,d,coat,pose[fore.at(-1)]));
    draw('Hind leg '+side,rear[0],rear,rearDepth,
      ()=>legPaint(c,p,rear,shape,pal,material,rearNear,coat==='pinto'?(side==='L'?.2:.64):0,false,d,coat));
    if(coat==='pack')draw('Canvas saddlebag '+side,'seat',['seat','chest','pelvis'],bodyDepth+(near?1.55:-1.55),()=>saddleBags(c,pose,d,side));
    const wingBones=['wingRoot','wingElbow','wingWrist','wingTip'].map(id=>id+side);
    if(winged){
      const wingDepth=near?Math.max(bodyDepth+1,p[wingBones[0]].depth+.1):Math.min(bodyDepth-1.3,p[wingBones[0]].depth-.5);
      draw('Wing '+side,wingBones[0],wingBones,wingDepth,()=>wingPaint(c,pose,d,p,pal,shape,side,near||frontFacing>.96));
    }
    const ear='ear'+side,tip='earTip'+side,eye='eye'+side;
    if(coat!=='buckbeak')draw('Ear '+side,ear,[ear,tip],Math.max(p[ear].depth,p.head.depth)+.42,()=>earsPaint(c,p,side,pal,material,d));
    if(coat!=='buckbeak'&&(frontFacing>-.2||Math.abs(frontFacing)<.71&&near)){
      draw('Eye '+side,eye,[eye],Math.max(p[eye].depth,p.head.depth)+.57,()=>{
        rect(c,pal.eye,p[eye].x-.55,p[eye].y,1.52,1.48);
        rect(c,pal.whiteLight,p[eye].x-.1,p[eye].y-.25,1,1);
      });
    }
  }
  draw('Tail','tailBase',['tailBase','tailMid','tailTip'],p.tailBase.depth-.5,()=>tailPaint(c,p,frontFacing>0,pal));
  draw('Coat','chest',['chest','pelvis'],bodyDepth,()=>{
    bodyPaint(c,pose,d,material,shape,pal,coat);
    // The camera-facing upper muscles cover the coat without cutout-like
    // shoulder outlines. Front/rear views only expose the actual near pair.
    for(const side of ['L','R'])for(const front of [true,false]){
      const bone=(front?'shoulder':'hip')+side;
      const other=(front?'shoulder':'hip')+(side==='L'?'R':'L');
      const name=(front?'Foreleg ':'Hind leg ')+side;
      const near=p[bone].depth>=p[other].depth-.01;
      const angle=Math.abs(frontFacing);
      const visible=angle<.9?near:front?frontFacing>0:frontFacing<0;
      if(visible&&model.visibility?.[bone]?.[d]!==false&&!model.boneSprites?.[name]?.[d])
        proximalMuscle(c,p,side,front,d,shape,pal,material,coat);
    }
  });
  draw('Neck and mane','neck',['chest','neck','head','mane'],(p.neck.depth+p.chest.depth)/2,()=>coat==='buckbeak'?eagleNeck(c,pose,d):neckPaint(c,pose,d,p,pal,material,shape));
  draw('Head and blaze','head',['head','jaw','muzzle'],p.head.depth+.3,()=>coat==='buckbeak'?eagleHead(c,pose,d):facePaint(c,pose,d,p,pal,material,shape,coat));
  if(horse.tacked!==false&&coat!=='pony'&&coat!=='pack')draw('Saddle and bridle','seat',['seat','chest','head','muzzle'],
    Math.max(bodyDepth+2.1,p.seat.depth+.55),()=>tack(c,pose,d,p,pal,{reins:!!paintRider,astral}));
  if(paintRider)draw('Rider','seat',['seat'],Math.max(bodyDepth+3.8,p.seat.depth+.85),()=>paintRider(p.seat));
  paintLayers(queue,model,d,c,p);
  c.restore();
}
