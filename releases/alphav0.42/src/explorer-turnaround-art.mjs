import {baldSkull,baldEars,baldFeatures} from './explorer-bald-head.mjs';
import {humanoidPolygon} from './pixel-shapes.mjs';
import {skinPalette} from './human-head.mjs';
import {drawFacialHair,drawNativeHair,facialHairStyle,hairPalette} from './hair-design.mjs';
import {mixGearColor} from './gear-art.mjs';
import {humanoidBand as band,humanoidPartAxis as axis} from './default-explorer-art.mjs';
import {clothRamp,paintExplorerPart} from './explorer-pixel-parts.mjs';
import {EXPLORER_BODY_WIDTH} from './explorer-turnaround-rig.mjs';
import {EXPLORER_CROP_TRACE} from './explorer-crop-trace.mjs';

const cut=(c,points,color)=>humanoidPolygon(c,points.map(([x,y])=>({x,y})),color);
const closer=(p,id,side)=>p[id+side].depth>=p[id+(side==='L'?'R':'L')].depth-.25;
const explorerSkin=skin=>skinPalette(skin?.toLowerCase()==='#d9ab76'?'#d1a173':skin);
const headTiles=new Map();
function paintHeadTile(c,h,key,paint,snap=false){
  if(!c.drawImage||typeof document==='undefined')return paint(c,h);
  let tile=headTiles.get(key);
  if(!tile){
    tile=document.createElement('canvas');
    tile.width=tile.height=72;
    const pen=tile.getContext('2d');
    pen.scale(4,4);
    paint(pen,{x:9,y:10});
    if(headTiles.size>=96)headTiles.delete(headTiles.keys().next().value);
    headTiles.set(key,tile);
  }
  // Composite the whole pixel cluster together when the head rotates or scales.
  // Separately transformed scanlines leave thin gaps between otherwise flat colors.
  c.save();
  c.imageSmoothingEnabled=false;
  if(snap&&c.getTransform&&c.setTransform){
    const m=c.getTransform();
    const x=m.a*h.x+m.c*h.y+m.e,y=m.b*h.x+m.d*h.y+m.f;
    // Subpixel walk tilts otherwise move individual details between
    // adjacent texels. Keep the pivot moving and retain larger rotations.
    const level=Math.abs(m.b)<.08*Math.abs(m.a)&&Math.abs(m.c)<.08*Math.abs(m.d);
    const a=level?Math.sign(m.a)*Math.hypot(m.a,m.b):m.a;
    const scaleY=level?Math.sign(m.d)*Math.hypot(m.c,m.d):m.d;
    const b=level?0:m.b,skew=level?0:m.c;
    c.setTransform(a,b,skew,scaleY,Math.round(x)-a*h.x-skew*h.y,Math.round(y)-b*h.x-scaleY*h.y);
  }
  c.drawImage(tile,h.x-9,h.y-10,18,18);
  c.restore();
}
function paintFacialTile(c,p,key,parts,visible,paint,snap=false){
  if(!c.drawImage||typeof document==='undefined')return paint(c,p,visible);
  const local=parts.map(id=>[
    Math.round((p[id].x-p.head.x)*2)/2,
    Math.round((p[id].y-p.head.y)*2)/2,
    visible(id),
  ]);
  paintHeadTile(c,p.head,JSON.stringify([...key,local]),(pen,h)=>{
    const points={head:h};
    parts.forEach((id,i)=>{points[id]={x:h.x+local[i][0],y:h.y+local[i][1]};});
    paint(pen,points,id=>local[parts.indexOf(id)]?.[2]);
  },snap);
}

// Extend a part by a small amount at its attachment so the neighboring
// artwork continues under bent elbows, knees and the waist.
function extend(a,b,before=0,after=0){
  const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
  const x=length?dx/length:0,y=length?dy/length:1;
  return [{x:a.x-x*before,y:a.y-y*before},{x:b.x+x*after,y:b.y+y*after}];
}

export function drawTurnaroundTorso(c,p,d,skin,{coat,torsoDepthScale=1,profileChest=1,minChestSpan=0},visualDirection=d){
  const rear=d>=3&&d<=5,profile=d===2||d===6;
  const yaw=Math.sin(visualDirection*Math.PI/4),frame=axis(p.chest,p.pelvis);
  const shoulderDX=p.shoulderR.x-p.shoulderL.x,shoulderDY=p.shoulderR.y-p.shoulderL.y;
  const shoulderWidth=shoulderDX*frame.uy-shoulderDY*frame.ux;
  const contourWidth=Math.hypot(shoulderWidth,6.4*EXPLORER_BODY_WIDTH*yaw*torsoDepthScale)+.76*EXPLORER_BODY_WIDTH;
  // In a twisting profile, the projected shoulder span already includes depth.
  // When the shoulders turn edge-on the rib cage still has depth.
  const span=profileChest===1?contourWidth:profile?Math.min(contourWidth,11.2):Math.max(minChestSpan,contourWidth);
  const width=span*(profile?13/12*profileChest:18/16)*(torsoDepthScale>1?1.09:1);
  const tones=explorerSkin(skin),neck=axis(p.chest,p.head);
  band(c,neck,-.28,Math.max(2,neck.length-3.9),1.5*EXPLORER_BODY_WIDTH,1.4*EXPLORER_BODY_WIDTH,tones.ink);
  band(c,neck,.3,Math.max(2,neck.length-4.05),1.12*EXPLORER_BODY_WIDTH,1.04*EXPLORER_BODY_WIDTH,rear?tones.shadow:tones.base);
  const palette={
    k:mixGearColor(coat.deep,'#273032',.58),q:mixGearColor(coat.shadow,coat.deep,.76),
    s:mixGearColor(coat.shadow,coat.body,.43),b:coat.body,
    l:mixGearColor(coat.body,coat.light,.43),t:'#b18a61',d:'#513a32',
  };
  if(profileChest!==1){
    for(const side of ['L','R']){
      const seam=axis(p.chest,p['shoulder'+side]);
      band(c,seam,0,seam.length+.3,1.28,1.45,palette.b);
    }
  }
  const jacketSide=profileChest!==1?'fittedJacketProfile':'jacketProfile';
  paintExplorerPart(c,profile?jacketSide:rear?'jacketBack':'jacketFront',palette,
    ...extend(p.chest,p.pelvis,1.02,torsoDepthScale>1?1.65:.19),width,profile&&d===6);
}

export function drawTurnaroundPelvis(c,p,d,{cloth,hipPanel}){
  if(hipPanel){
    const profile=d===2||d===6,turn=d%2===1;
    const layout=profile?'trouserSide':turn?'trouserTurn':d===4?'trouserBack':'trouserFront';
    const back=Math.sin(d*Math.PI/4);
    const x=(p.hipL.x+p.hipR.x)*.5+back*(profile?.55:.42);
    const y=(p.hipL.y+p.hipR.y)*.5;
    const width=profile?8.5:turn?9.2:Math.max(9,Math.abs(p.hipL.x-p.hipR.x)+4.9);
    const ramp=clothRamp(cloth);
    ramp.l=mixGearColor(ramp.b,ramp.l,.28);
    paintExplorerPart(c,layout,ramp,{x,y:p.pelvis.y-.35},{x,y:y+(profile||turn?4.05:3.55)},width,d>4);
    return;
  }
  const width=Math.hypot(Math.abs(p.hipL.x-p.hipR.x)+2.76*EXPLORER_BODY_WIDTH*Math.abs(Math.cos(d*Math.PI/4)),
    4.64*EXPLORER_BODY_WIDTH*Math.sin(d*Math.PI/4))+.48*EXPLORER_BODY_WIDTH;
  const [,base]=extend(p.chest,p.pelvis,0,2.32);
  paintExplorerPart(c,'seat',clothRamp(cloth),p.pelvis,base,width);
}

export function drawTurnaroundArm(c,p,side,skin,part,{sleeves,armWidthScale=1}){
  const shoulder=p['shoulder'+side],elbow=p['elbow'+side],hand=p['hand'+side];
  const near=closer(p,'shoulder',side),width=EXPLORER_BODY_WIDTH*armWidthScale;
  const palette={...clothRamp(sleeves,near),l:near?mixGearColor(sleeves.body,sleeves.light,.43):sleeves.body};
  const inward=(p.chest.x-shoulder.x)*(elbow.y-shoulder.y)-(p.chest.y-shoulder.y)*(elbow.x-shoulder.x);
  if(part!=='lower')paintExplorerPart(c,'sleeve',palette,...extend(shoulder,elbow,.72,.43),2.98*width,inward<0);
  if(part!=='upper'){
    paintExplorerPart(c,'cuff',palette,...extend(elbow,hand,armWidthScale>1?.78:.38,armWidthScale>1?.62:.18),2.8*width,inward<0);
    const t=explorerSkin(skin),palm={
      k:mixGearColor(t.ink,t.shadow,.23),s:t.shadow,
      b:near?mixGearColor(t.base,t.light,.18):mixGearColor(t.shadow,t.base,.64),l:near?t.light:t.base,
    };
    const [,tip]=extend(elbow,hand,0,2.52);
    const wrist=armWidthScale>1?extend(hand,tip,.48,0)[0]:hand;
    paintExplorerPart(c,'palm',palm,wrist,tip,2.86*width,inward<0);
  }
}

export function drawTurnaroundLeg(c,p,side,{cloth,legWidth=1}){
  const hip=p['hip'+side],knee=p['knee'+side],foot=p['foot'+side];
  const near=closer(p,'hip',side),width=EXPLORER_BODY_WIDTH*legWidth;
  const palette={...clothRamp(cloth,near),l:near?mixGearColor(cloth.body,cloth.light,.55):cloth.body};
  const inner=legWidth!==1?hip:{x:hip.x+(p.pelvis.x-hip.x)*.15,y:hip.y};
  paintExplorerPart(c,'thigh',palette,...extend(inner,knee,legWidth!==1?1.18:.51,legWidth!==1?.86:.4),4.2*width);
  paintExplorerPart(c,'calf',palette,...extend(knee,foot,legWidth!==1?.92:.42,.07),3.56*width);
}

export function drawTurnaroundBoot(c,foot,toe,near,{leather,bootAnchorOffset=0}){
  const width=EXPLORER_BODY_WIDTH,reach=toe.x-foot.x;
  const side=Math.abs(reach)>.68,shift=side?reach*.51:0;
  const top={x:foot.x+shift,y:foot.y-.78+bootAnchorOffset},bottom={x:top.x,y:foot.y+3.16+bootAnchorOffset};
  const ramp={k:'#382823',s:leather.shadow,b:near?leather.body:leather.shadow,l:near?leather.light:leather.body};
  const extent=side?(4.08+Math.abs(reach)*1.25)*width*12/11:4.08*width;
  paintExplorerPart(c,side?'bootProfile':'boot',ramp,top,bottom,extent,side&&reach>0);
}

// Half-unit scanlines, from crown to chin. The near jaw turns toward
// the chin while the back of the skull rounds into the nape.
const skullSpans=[
  [[-4,4],[-7,7],[-9,9],[-10,10],[-11,11],[-11,11],[-11,11],[-11,11],[-11,11],[-11,11],
   [-11,11],[-11,11],[-11,11],[-11,11],[-11,11],[-10,10],[-9,9],[-8,8],[-7,7],[-5,5],[-4,4]],
  [[-3,4],[-6,7],[-8,9],[-10,10],[-10,11],[-11,11],[-11,12],[-11,12],[-11,12],[-11,12],
   [-11,12],[-11,12],[-11,12],[-11,12],[-11,11],[-11,10],[-11,9],[-10,8],[-9,6],[-7,4],[-4,2]],
  [[-4,5],[-6,8],[-8,10],[-9,11],[-10,11],[-10,12],[-10,12],[-10,12],[-10,12],[-10,12],
   [-10,12],[-10,12],[-10,12],[-11,12],[-11,12],[-11,11],[-11,10],[-10,9],[-9,7],[-8,5],[-6,3]],
  [[-4,5],[-7,8],[-9,10],[-10,11],[-11,11],[-11,12],[-11,12],[-11,12],[-11,12],[-11,12],
   [-11,12],[-11,12],[-11,12],[-11,12],[-11,11],[-11,10],[-10,9],[-10,7],[-9,4],[-7,0]],
  [[-4,4],[-6,6],[-8,8],[-9,9],[-10,10],[-11,11],[-11,11],[-11,11],[-11,11],[-11,11],
   [-11,11],[-11,11],[-11,11],[-11,11],[-11,11],[-10,10],[-9,9],[-8,8],[-6,6],[-4,4],[-2,2]],
];
const templeEar=[
  '.kkk.',
  'bbbbk',
  'bsbbk',
  'bbsbk',
  'bbbbk',
  'bbbk.',
  '.kk..',
];
const turnEar=[
  '..kkk..',
  '.kbbbk.',
  'bbbbbbk',
  'bssbbbk',
  'bbbbbbk',
  'bbbbbbk',
  '.bbbbk.',
  '..sss..',
];
const napeEar=[
  '.kk.',
  'kbbk',
  'kbsb',
  'kbsb',
  'kbsb',
  'kbbb',
  '.kbk',
  '..k.',
];
const sideEar=[
  '..kkk..',
  '.kbbbk.',
  'kbbbbbk',
  'kbbssbb',
  'kbsbbbb',
  'kbbbbbb',
  '.kbbbb.',
  '..kkk..',
];
const rearEar=[
  '.kk.',
  'sbbk',
  'sbbk',
  'sbbk',
  'sbbk',
  'sbbk',
  '.kk.',
];
function paintHeadRows(c,rows,palette,x,y,left,top,mirrored){
  // The head tile has four pixels per rig unit. Align the whole stamp
  // once so adjacent runs share opaque edges even at fractional ear fits.
  const originX=Math.round((x+(mirrored?-left:left))*4)/4;
  const originY=Math.round((y+top)*4)/4;
  for(const [row,colors] of rows.entries())for(const area of colors.matchAll(/([a-z])\1*/g)){
    const color=palette[area[1]];
    if(!color)continue;
    const run=area[0].length,start=area.index*.5;
    c.fillStyle=color;
    c.fillRect(originX+(mirrored?-start-run*.5:start),originY+row*.5,run*.5,.5);
  }
}
function paintTurnaroundSkull(c,h,d,skin,face){
  const view=d<=4?d:8-d,mirrored=d>4,t=explorerSkin(skin);
  const jaw=face==='brinebell_broad'?1.11:face==='brinebell_high'?.91:face==='brinebell_soft'?.96:1;
  const rows=skullSpans[view];
  if(view>=3){
    // A short neck sits behind the jaw and meets the jacket collar.
    c.fillStyle=t.ink;
    c.fillRect(h.x-2,h.y+2.5,4,2.75);
    c.fillStyle=mixGearColor(t.base,t.shadow,.65);
    c.fillRect(h.x-1.5,h.y+3,3,2);
  }
  // Interpolate the contour on the same quarter-unit grid as the head
  // tile, keeping the outline continuous around the crown and chin.
  const spans=[];
  for(let i=0;i<rows.length*2-1;i++){
    const row=rows[i>>1],next=rows[(i+1)>>1];
    const y=-5.5+i*.25,fit=1+(jaw-1)*Math.max(0,y/4.2);
    const a=Math.round((row[0]+next[0])*fit),b=Math.round((row[1]+next[1])*fit);
    spans.push(mirrored?[-b,-a]:[a,b]);
  }
  for(const [i,[left,right]] of spans.entries()){
    const y=h.y-5.5+i*.25;
    c.fillStyle=t.ink;
    c.fillRect(h.x+left*.25,y,(right-left)*.25,.25);
    if(i<2||i>=spans.length-2)continue;
    const start=Math.max(left+2,spans[i-2][0],spans[i+2][0]);
    const end=Math.min(right-2,spans[i-2][1],spans[i+2][1]);
    c.fillStyle=t.base;
    c.fillRect(h.x+start*.25,y,(end-start)*.25,.25);
  }
}
function paintCropTrace(c,h,d,palette){
  const reflected=d>=6,view=reflected?8-d:d;
  paintHeadRows(c,EXPLORER_CROP_TRACE[view],palette,h.x,h.y,-7.5,-7.5,reflected);
}
export function drawTurnaroundSkull(c,h,d,skin,face,referenceCrop=false,bald=false){
  if(bald)return paintHeadTile(c,h,JSON.stringify(['bald-skull',d,skin]),(pen,origin)=>baldSkull(pen,origin,d,explorerSkin(skin)),true);
  paintHeadTile(c,h,JSON.stringify(['skull',d,skin,face,referenceCrop]),(pen,origin)=>{
    if(referenceCrop){
      const t=explorerSkin(skin);
      paintCropTrace(pen,origin,d,{f:t.base,o:mixGearColor(t.ink,t.base,.17),e:mixGearColor(t.base,'#9d5b43',.39)});
    }else paintTurnaroundSkull(pen,origin,d,skin,face);
  });
}
function paintTurnaroundEars(c,p,d,skin,visible,face){
  const tones=explorerSkin(skin);
  for(const side of ['L','R']){
    const id='ear'+side;
    if(!visible(id))continue;
    const ear=p[id],sign=(side==='L'?-1:1)*(d>=3&&d<=5?-1:1);
    const fromCenter=ear.x-p.head.x,back=d>=3&&d<=5,front=d===0;
    const inset=d===4?-.48:front?-.18:0;
    const x=ear.x+[0,.28,1.7,.42,0,-.42,-1.7,-.28][d]-Math.sign(fromCenter)*inset;
    const profile=d===2||d===6;
    const y=ear.y+(back?-.08:front?.42:profile?.4:-.55);
    const at=(dx,dy)=>[x+dx*sign,y+dy];
    if(face==='elf'){
      cut(c,[at(-.73,-.6),at(.59,-.7),at(2.38,-1.58),at(1.78,.31),at(.83,1.04),at(-.52,1.02)],tones.ink);
      cut(c,[at(-.51,-.29),at(.48,-.32),at(1.83,-1.13),at(1.45,.16),at(.72,.71),at(-.3,.67)],tones.base);
      continue;
    }
    const palette={k:mixGearColor(tones.ink,tones.base,.12),b:tones.base,s:mixGearColor(tones.base,'#89482e',.58)};
    const rows=profile?sideEar:d===4?rearEar:back?napeEar:front?templeEar:turnEar;
    const left=back&&d!==4?-1:front||d===4?-.95:-1.75;
    paintHeadRows(c,rows,palette,x,y,left,profile?-1.43:-1.48,profile?d===2:sign<0);

  }
}
const earIds=['earL','earR'];
export function drawTurnaroundEars(c,p,d,skin,visible,face,bald=false){
  if(bald)return paintFacialTile(c,p,['bald-ears',d,skin],earIds,visible,
    (pen,points,isVisible)=>baldEars(pen,points,d,explorerSkin(skin),isVisible),true);
  paintFacialTile(c,p,['ears',d,skin,face],earIds,visible,
    (pen,points,isVisible)=>paintTurnaroundEars(pen,points,d,skin,isVisible,face));
}

export function drawFittedExplorerHair(c,h,look,d,frame,action,pass){
  return drawNativeHair(c,h,{...look,explorerHairFinish:true},d,frame,action,pass);
}
function paintTurnaroundCrop(c,h,d,color){
  const tones=hairPalette(color);
  const palette=color?.toLowerCase()==='#593923'
    ?{k:'#38251f',s:'#43291f',b:'#603b29',l:'#805139'}
    :{k:mixGearColor(tones.ink,tones.shade,.44),s:tones.shade,b:tones.base,l:mixGearColor(tones.light,'#bf845a',.20)};
  paintCropTrace(c,h,d,palette);
}
export function drawTurnaroundCrop(c,h,d,color){
  paintHeadTile(c,h,JSON.stringify(['crop',d,color]),(pen,origin)=>paintTurnaroundCrop(pen,origin,d,color));
}

export function explorerEyeBounds(p,d,look,id){
  const front=d===0,profile=d===2||d===6;
  const far=id===(d<4?'eyeL':'eyeR'),eye=p[id];
  const high=look.face==='brinebell_high',broad=look.face==='brinebell_broad';
  const traced=look.referenceCrop&&!front,mirror=d<4?1:-1;
  const diagonal=!front&&!profile&&!traced;
  let w=diagonal?(far?1:1.25):profile||(!front&&far)?1.25:1.5;
  if(traced&&far&&!profile)w=1;
  // Pull the profile eye away from the silhouette and foreshorten the far eye.
  const offset=traced?(profile?.65:far?.55:1.5):diagonal?(far?.34:-.25):profile?.38:0;
  const x=eye.x-w/2+offset*mirror;
  const y=eye.y-(diagonal?(far?.64:1.14):front?.47:profile?.38:far?.4:1.42)-(high?.35:0)+(traced?(profile?1.75:far?.5:1):0);
  return {x,y,w:broad?w+.25:w};
}

function paintTurnaroundFace(c,p,d,look,visible,bald){
  const front=d===0,profile=d===2||d===6;
  const stamp=(x,y,w,h,color)=>{
    c.fillStyle=color;
    c.fillRect(Math.round(x*4)/4,Math.round(y*4)/4,Math.round(w*4)/4,Math.round(h*4)/4);
  };
  const tones=explorerSkin(look.skin);
  if(bald){
    baldFeatures(c,p,d,tones,visible,look,mixGearColor(look.hairColor||'#593923',tones.base,.23));
    if(d===3||d===5)return;
  }else{
    paintStandardFeatures(c,p,d,look,visible,tones,stamp,front,profile);
  }
  const turn=d===0?0:d<4?-1:1;
  paintFaceDetails(c,p,d,look,tones,stamp,front,profile,turn);
}

function paintStandardFeatures(c,p,d,look,visible,tones,stamp,front,profile){
  if(d===3||d===5){
    // Only the outermost edge of the brow and nose clears the cheek.
    const edge=p.head.x+(d===3?-5.5:5.5);
    stamp(edge-(d===3?.5:.25),p.head.y-1.25,.75,.5,tones.brow);
    if(visible('nose')){
      stamp(edge-(d===3?.75:.25),p.head.y+.25,1,1.25,tones.ink);
      stamp(edge-(d===3?.5:.25),p.head.y+.5,.75,.75,tones.base);
    }
    return;
  }
  for(const side of ['L','R']){
    const id='eye'+side;
    if(!visible(id))continue;
    const {x,y,w}=explorerEyeBounds(p,d,look,id);
    const lash='#281818',brow=mixGearColor(look.hairColor||'#593923',tones.base,.23);
    stamp(x,y-1.15,w,.5,brow);
    if(look.eyesClosed){stamp(x,y+.5,w,.5,lash);continue;}
    const far=!front&&!profile&&id===(d===1?'eyeL':'eyeR');
    stamp(x,y,w,far&&!look.referenceCrop?1.65:2,lash);
    if(look.referenceCrop)stamp(x+.25,y+2,w-.5,.25,lash);
    if(look.eyeColor)stamp(x+.25,y+.75,w-.5,1,look.eyeColor);
    stamp(x+(profile?.5:.25),y+.5,.5,.5,'#f2eee4');
  }
  const turn=d===0?0:d<4?-1:1;
  if(visible('nose')){
    const x=p.nose.x+(front||profile?0:look.referenceCrop?-turn*.95:turn*.22);
    const y=p.nose.y-(profile?1.35:front?1.3:.92);
    const shade=mixGearColor(tones.base,'#874a35',.48);
    const light=mixGearColor(tones.base,'#ffdfad',.45);
    if(profile){
      const left=turn<0?x-1.25:x-.5;
      stamp(left,y-.5,1.75,2,tones.ink);
      stamp(left+(turn<0?.5:0),y,1.25,1,tones.base);
      stamp(left+.5,y+1,.75,.25,shade);
    }else{
      stamp(x-.5,y-.5,1,1,light);
      stamp(x-.5,y+.5,1,.25,shade);
      stamp(x+(turn<0?-.75:.5),y,.25,.5,shade);
    }
  }
  if(visible('mouth')){
    const x=p.mouth.x-(look.referenceCrop&&!front&&!profile?turn*.85:0);
    const y=Math.min(p.mouth.y-.25,p.head.y+3);
    const smile=mixGearColor(tones.base,'#563023',.46);
    if(profile)stamp(x-.5-turn*.25,y,1,.5,smile);
    else{
      // The concept's raised end pixels sit just outside the flat center.
      const halfBar=front?.75:.5;
      stamp(x-halfBar,y,halfBar*2,.5,smile);
      stamp(x-halfBar-.5,y-(front?.5:.25),.5,.5,smile);
      stamp(x+halfBar,y-(front?.5:.25),.5,.5,smile);
    }
  }
}

function paintFaceDetails(c,p,d,look,tones,stamp,front,profile,turn){
  if(d===3||d===5)return;
  const cheeks=front?[-3.5,2.65]:profile?[turn*3-.35]:[turn*3-.4,-turn*2.8-.4];
  const {x:headX,y:headY}=p.head;
  const marks=look.face;
  for(const x of cheeks){
    if(marks==='rosy_cheeks'){
      const blush=mixGearColor(tones.base,'#cf7f60',.72);
      stamp(headX+x-.25,headY+2,1.5,.75,blush);
      stamp(headX+x,headY+2.75,1,.25,blush);
    }else if(marks==='brinebell_soft')stamp(headX+x,headY+2,1,.75,mixGearColor(tones.base,'#bf6d52',.54));
    if(marks==='freckles'){
      stamp(headX+x-.35,headY+2.06,.5,.5,tones.brow);
      stamp(headX+x+.6,headY+1.8,.5,.5,tones.brow);
    }else if(marks==='warpaint'){
      stamp(headX+x-.2,headY+1.76,1.5,.5,'#416672');
      stamp(headX+x+.13,headY+2.22,1,.5,'#5d8085');
    }
  }
  if(marks==='scar'){
    const x=headX+(profile?turn*3.25:3.18);
    stamp(x,headY+.9,.5,1.3,tones.blush);
    stamp(x-.46,headY+1.94,.5,.75,tones.shadow);
  }
  if(facialHairStyle(look)==='stubble'){
    const side=profile?turn*.8:0,width=profile?2.3:4.2;
    stamp(headX+side-width/2,headY+3.46,width,.5,mixGearColor(tones.shadow,tones.brow,.53));
    stamp(headX+side-width/3,headY+3.85,width*.65,.5,mixGearColor(tones.shadow,tones.brow,.39));
  }
  drawFacialHair(c,p.head,look,d);
}
const faceIds=['eyeL','eyeR','nose','mouth'];
export function drawTurnaroundFace(c,p,d,look,visible,bald=false){
  if(d===4||look.referenceCrop&&(d===3||d===5))return;
  const key=['face',bald,d,look.skin,look.face,look.hairColor,look.eyeColor,look.eyesClosed,look.facialHair,look.facialHairColor,look.referenceCrop];
  paintFacialTile(c,p,key,faceIds,visible,(pen,points,isVisible)=>paintTurnaroundFace(pen,points,d,look,isVisible,bald),bald);
}
