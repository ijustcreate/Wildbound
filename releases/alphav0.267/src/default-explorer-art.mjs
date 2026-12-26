import {humanoidPolygon} from './pixel-shapes.mjs';
import {skinPalette} from './human-head.mjs';
import {mixGearColor} from './gear-art.mjs';

const ink='#30262a';
const coat={body:'#3e7168',light:'#659385',shadow:'#31534f',deep:'#29413e'};
const cloth={body:'#52545d',light:'#6b7076',shadow:'#41414c',deep:'#36363f'};
const leather={body:'#79513b',light:'#a47751',shadow:'#583d34'};
const gold='#cb9656';
const brass='#e6bc78';
const explorerMaterials={coat,sleeves:coat,cloth,leather};
const baseMaterialCache=new Map();
const materialColor=color=>/^#[0-9a-f]{6}$/i.test(color||'')?color.toLowerCase():null;

function materialRamp(color,fallback){
  if(!color)return fallback;
  return {
    body:color,
    light:mixGearColor(color,'#f0d8ae',.22),
    shadow:mixGearColor(color,'#191321',.27),
    deep:mixGearColor(color,'#17141d',.48),
  };
}

export function humanoidBaseMaterials({body,arms,legs}={},shoes){
  const shirt=materialColor(body),sleeve=materialColor(arms)||shirt;
  const pants=materialColor(legs),boots=materialColor(shoes);
  if(!shirt&&!sleeve&&!pants&&!boots)return explorerMaterials;
  const key=[shirt,sleeve,pants,boots].join(':');
  let materials=baseMaterialCache.get(key);
  if(!materials){
    const jacket=materialRamp(shirt,coat);
    materials={coat:jacket,sleeves:sleeve===shirt?jacket:materialRamp(sleeve,coat),
      cloth:materialRamp(pants,cloth),leather:materialRamp(boots,leather)};
    if(baseMaterialCache.size>=128)baseMaterialCache.delete(baseMaterialCache.keys().next().value);
    baseMaterialCache.set(key,materials);
  }
  return materials;
}

const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const xy=({x,y})=>[x,y];
const poly=(c,points,color)=>humanoidPolygon(c,points.map(([x,y])=>({x,y})),color);

// Pose-local coordinates keep the art on the same joints through the whole gait.
function axis(a,b){
  const dx=b.x-a.x,dy=b.y-a.y,raw=Math.hypot(dx,dy),length=Math.max(1,raw);
  const ux=raw?dx/raw:0,uy=raw?dy/raw:1;
  return {length,ux,uy,point:(along,cross)=>[a.x+along*ux+cross*uy,a.y+along*uy-cross*ux]};
}
export {axis as humanoidPartAxis};

export function humanoidChestFrame(p,d){
  const frame=axis(p.chest,p.pelvis),{ux,uy}=frame;
  const left=p.shoulderL,right=p.shoulderR;
  const across=((right.x-left.x)*uy-(right.y-left.y)*ux)/2;
  const profile=Math.sin(d*Math.PI/4);
  const width=Math.hypot(across,4.15*profile);
  return {...frame,width:Math.max(3.8,width+.35)};
}

// Both sleeve pieces end on the same line through the elbow. This preserves
// the outside contour when a bent arm needs two different depth layers.
export function humanoidArmFrames(shoulder,elbow,hand){
  const upper=axis(shoulder,elbow),lower=axis(elbow,hand);
  const dot=upper.ux*lower.ux+upper.uy*lower.uy;
  const miter=Math.max(1.35,1+dot);
  const mx=dot<-.45?upper.uy:(upper.uy+lower.uy)/miter;
  const my=dot<-.45?-upper.ux:-(upper.ux+lower.ux)/miter;
  const atElbow=cross=>[elbow.x+cross*mx,elbow.y+cross*my];
  return {
    upper:{...upper,point:(along,cross)=>along===upper.length?atElbow(cross):upper.point(along,cross)},
    lower:{...lower,point:(along,cross)=>along===0?atElbow(cross):lower.point(along,cross)},
  };
}

function band(c,frame,from,to,halfStart,halfEnd,color,offset=0){
  if(to<=from)return;
  const p=frame.point;
  poly(c,[p(from,offset-halfStart),p(from,offset+halfStart),p(to,offset+halfEnd),p(to,offset-halfEnd)],color);
}
export {band as humanoidBand};

function nearer(points,joint,side){
  const other=side==='L'?'R':'L';
  return points[joint+side].depth>=points[joint+other].depth-.6;
}

export function drawDefaultExplorerTorso(c,p,d,skin,materials=explorerMaterials,stripe,visualDirection=d){
  const {coat}=materials;
  const side=d===2||d===6,back=d>=3&&d<=5;
  const frame=humanoidChestFrame(p,visualDirection),{width,point:at}=frame;
  const waist=width*.72;
  const end=Math.max(5,frame.length),shift=side?0:d===1||d===3?-.7:d===5||d===7?.7:0;
  const skinTones=skinPalette(skin);
  const neck=axis(p.chest,p.head),neckTop=Math.max(2,neck.length-3.3);
  band(c,neck,-.3,neckTop,2.1,1.85,ink);
  band(c,neck,.2,neckTop,1.55,1.35,back?skinTones.shadow:skinTones.base);
  poly(c,[at(-2,-width+1),at(-2,width-1),at(-.8,width+.2),at(1.9,width),at(end-1,waist),at(end+1.8,waist+.9),at(end+2,0),at(end+1.8,-waist-.9),at(end-1,-waist),at(1.9,-width),at(-.8,-width-.2)],ink);
  poly(c,[at(-1.2,-width+1.1),at(-1.2,width-1.1),at(.4,width-.6),at(2.3,width-.8),at(end-1,waist-.6),at(end+1,waist+.1),at(end+1.2,-waist-.1),at(end-1,-waist+.6),at(1.8,-width+.8)],coat.body);
  poly(c,[at(0,-width+.9),at(.7,-.3+shift),at(end-2.2,-1.3+shift),at(end-.8,-waist+.7),at(2,-width+.7)],coat.light);
  poly(c,[at(.6,width-.65),at(end-1,waist-.45),at(end+1.2,waist),at(end+1.2,-waist+.2),at(end-.4,.35+shift),at(2,width*.48)],coat.shadow);

  const stripeColor=materialColor(stripe);
  if(stripeColor){
    for(const t of [.31,.68]){
      const y=end*t,half=width*(.77-t*.16);
      band(c,frame,y-1,y+1,half,half-.16,stripeColor);
    }
  }

  if(back){
    poly(c,[at(-1.4,-width+.8),at(-1.4,width-.8),at(.15,width*.54),at(.85,0),at(.15,-width*.54)],coat.shadow);
  }else{
    const center=side?(d===2?-1.8:1.8):shift;
    poly(c,[at(-1.7,center-2.15),at(-1.7,center+2.15),at(.6,center+1.4),at(2.4,center),at(.1,center-1.5)],coat.deep);
    poly(c,[at(-1.1,center-1.55),at(-1.1,center+1.55),at(1.55,center)],skinTones.base);
    band(c,frame,2,end-.65,.65,.55,coat.deep,center);
    band(c,frame,2.25,end-1.15,.28,.26,coat.light,center-.72);
  }

  // A wide, warm belt separates the teal jacket from the dark trousers.
  band(c,frame,end-1,end+1,waist,waist+.2,leather.shadow);
  band(c,frame,end-1,end,waist-.5,waist-.3,gold);
  if(!back){
    const buckle=side?(d===2?-1.6:1.6):shift;
    band(c,frame,end-1.2,end+.95,1.05,1.05,leather.body,buckle);
    band(c,frame,end-1.1,end+.1,.65,.65,brass,buckle);
    band(c,frame,end-.65,end-.05,.31,.31,leather.shadow,buckle);
  }
}

export function drawDefaultExplorerPelvis(c,p,d,materials=explorerMaterials,widthScale=1){
  const {cloth}=materials;
  const breadth=(d===2||d===6?2.35:d===0||d===4?4.2:3.2)*widthScale;
  const frame=axis(p.chest,p.pelvis),at=frame.point,end=frame.length;
  poly(c,[at(end,-breadth),at(end,breadth),at(end+3,breadth-.5),at(end+3.8,0),at(end+3,-breadth+.5)],ink);
  poly(c,[at(end,-breadth+.65),at(end,breadth-.65),at(end+2.6,breadth-1),at(end+3,0),at(end+2.6,-breadth+1)],cloth.shadow);
}

export function drawDefaultExplorerArm(c,p,side,skin,part,materials=explorerMaterials){
  const {sleeves}=materials;
  const shoulder=p['shoulder'+side],elbow=p['elbow'+side],hand=p['hand'+side];
  const {upper,lower}=humanoidArmFrames(shoulder,elbow,hand);
  const near=nearer(p,'shoulder',side),tones=skinPalette(skin);
  const cuff=lower.length*.76;
  if(part!=='lower'){
    const at=upper.point;
    poly(c,[at(-1.15,-1.25),at(-1.15,1.25),at(-.45,2.15),at(.7,2.28),at(upper.length,1.85),at(upper.length,-1.85),at(.7,-2.28),at(-.45,-2.15)],ink);
    band(c,upper,-.65,upper.length,1.55,1.32,near?sleeves.body:sleeves.shadow);
    band(c,upper,-.55,upper.length*.55,.9,.65,near?sleeves.light:sleeves.body,-.48);
  }
  if(part!=='upper'){
    band(c,lower,0,cuff+.28,1.85,1.43,ink);
    band(c,lower,0,cuff,1.32,1.02,near?sleeves.body:sleeves.shadow);
    band(c,lower,cuff-.45,cuff+.25,1.12,1.1,near?sleeves.deep:sleeves.shadow);
    const at=lower.point,tip=lower.length+1.15;
    poly(c,[at(cuff,-1.12),at(cuff,1.13),at(tip-.55,1.33),at(tip,.8),at(tip,-.78),at(tip-.42,-1.3)],ink);
    band(c,lower,cuff+.24,tip-.42,.8,.82,near?tones.base:tones.shadow);
    band(c,lower,lower.length-.35,tip-.48,.45,.32,near?tones.light:tones.base,-.34);
  }
}

export function drawDefaultExplorerLeg(c,p,side,materials=explorerMaterials){
  const {cloth}=materials;
  const hip=p['hip'+side],knee=p['knee'+side],foot=p['foot'+side];
  const thigh=axis(hip,knee),shin=axis(knee,foot),near=nearer(p,'hip',side);
  const hem=Math.max(.9,shin.length-1.45);
  band(c,thigh,-1.2,thigh.length+.7,2.28,1.96,ink);
  band(c,shin,-.9,hem,1.97,1.8,ink);
  band(c,thigh,-.75,thigh.length+.55,1.77,1.36,near?cloth.body:cloth.shadow);
  band(c,shin,-.72,hem-.25,1.38,1.25,near?cloth.body:cloth.shadow);
  band(c,thigh,0,thigh.length*.8,1.12,.81,near?cloth.light:cloth.body,-.48);
  band(c,shin,.25,hem-.8,.67,.5,near?cloth.light:cloth.deep,-.42);
}

export function drawDefaultExplorerBoot(c,foot,toe,near,materials=explorerMaterials){
  const {leather}=materials;
  // This part is painted in the existing ankle/boot transform.
  const x=Math.round(foot.x),y=Math.round(foot.y),tx=Math.round(toe.x);
  const left=toe.x<foot.x-.6,right=toe.x>foot.x+.6;
  const heelWidth=1.95,toeWidth=1.8;
  const heelLeft=x-heelWidth,heelRight=x+heelWidth;
  const frontLeft=left?tx-toeWidth:heelLeft,frontRight=right?tx+toeWidth:heelRight;
  const heel=[x,y-2.1],front=[(frontLeft+frontRight)*.5,y+.6];
  poly(c,[[heelLeft+.48,y-2.55],[heelRight-.48,y-2.55],[heelRight,y-1.45],[frontRight,y-.25],[frontRight,y+1.26],[frontRight-.52,y+1.95],[frontLeft+.52,y+1.95],[frontLeft,y+1.26],[frontLeft,y-.25],[heelLeft,y-1.45]],ink);
  poly(c,[[heelLeft+.69,y-2.12],[heelRight-.69,y-2.12],[heelRight-.5,y-.9],[frontRight-.55,y+.12],[frontRight-.55,y+1],[frontLeft+.55,y+1],[frontLeft+.55,y+.12],[heelLeft+.5,y-1]],near?leather.body:leather.shadow);
  poly(c,[mix(heel,front,.5),[frontRight-.65,y-.4],[frontRight-.55,y+.62],[frontLeft+.73,y+.62],[frontLeft+.65,y-.16]],near?leather.light:leather.body);
  poly(c,[[frontLeft+.35,y+1.05],[frontRight-.35,y+1.05],[frontRight-.55,y+1.55],[frontLeft+.55,y+1.55]],leather.shadow);
}
