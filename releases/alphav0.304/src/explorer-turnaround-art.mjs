import {railwayRaster,railwayRasterReady} from './railway-raster-health.mjs';
import {legDetails,robePanels} from './explorer-kit-art.mjs';
import {legRows,writeLegTile} from './rendering/characters/fitted-leg-tile.mjs';
import {baldSkull,baldEars,baldFeatures,baldEyeBounds} from './rendering/characters/explorer-bald-head.mjs';
import {drawFaceAccessories,isGlassesFace} from './face-accessories.mjs';
import {paintExplorerMarks,paintExplorerStubble} from './explorer-face-detail-art.mjs';
import {paintLongBeard} from './long-beard-art.mjs';
import {paintExplorerEye} from './rendering/characters/explorer-eye.mjs';
import {paintSpeechMouth} from './dialogue-mouth.mjs';
import {humanoidPolygon} from './pixel-shapes.mjs';
import {skinPalette} from './human-head.mjs';
import {drawFacialHair,drawNativeHair,facialHairStyle,hairPalette} from './hair-design.mjs';
import {mixGearColor} from './gear-art.mjs';
import {humanoidBand as band,humanoidPartAxis as axis} from './default-explorer-art.mjs';
import {clothRamp,paintExplorerPart} from './explorer-pixel-parts.mjs';
import {EXPLORER_BODY_WIDTH} from './explorer-turnaround-rig.mjs';
import {EXPLORER_CROP_TRACE} from './rendering/characters/explorer-crop-trace.mjs';

const cut=(c,points,color)=>humanoidPolygon(c,points.map(([x,y])=>({x,y})),color);
const closer=(p,id,side)=>p[id+side].depth>=p[id+(side==='L'?'R':'L')].depth-.25;
const explorerSkin=skin=>skinPalette(skin?.toLowerCase()==='#d9ab76'?'#d1a173':skin);
const headTiles=new Map();
function paintHeadTile(c,h,key,paint,snap=false){
  if(!c.drawImage||typeof document==='undefined')return paint(c,h);
  let tile=headTiles.get(key);
  if(!railwayRasterReady(tile)){
    headTiles.delete(key);
    tile=railwayRaster(72,72,'explorer-head-part').canvas;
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

export function drawTurnaroundTorso(c,p,d,skin,{coat,tailored,shirtWidth=1,sleeping,breath=0,torsoDepthScale=1,profileChest=1,minChestSpan=0},visualDirection=d){
  const rear=d>=3&&d<=5,profile=d===2||d===6;
  robePanels(c,p,d); const yaw=Math.sin(visualDirection*Math.PI/4),frame=axis(p.chest,p.pelvis);
  const shoulderDX=p.shoulderR.x-p.shoulderL.x,shoulderDY=p.shoulderR.y-p.shoulderL.y;
  const shoulderWidth=shoulderDX*frame.uy-shoulderDY*frame.ux;
  const contourWidth=Math.hypot(shoulderWidth,6.4*EXPLORER_BODY_WIDTH*yaw*torsoDepthScale)+.76*EXPLORER_BODY_WIDTH;
  // In a twisting profile, the projected shoulder span already includes depth.
  // When the shoulders turn edge-on the rib cage still has depth.
  const span=profileChest===1?contourWidth:profile?Math.min(contourWidth,11.2):Math.max(minChestSpan,contourWidth);
  const width=span*(profile?13/12*profileChest:18/16)*(torsoDepthScale>1?1.09:1);
  const tones=explorerSkin(skin),neck=axis(p.chest,p.head);
  if(tailored){
    // The collar and jaw occlude the ends. Keep the nape in hair shadow.
    const end=Math.max(1.3,neck.length-2.65);
    band(c,neck,-.55,end,1.95,1.58,c.__unlined?tones.shadow:tones.ink);
    band(c,neck,-.35,end,1.55,1.23,tones.shadow);
    if(!rear)band(c,neck,-.1,end*.72,1.14,.96,tones.base,profile?.2:0);
  }else{
  band(c,neck,-.28,Math.max(2,neck.length-3.9),1.5*EXPLORER_BODY_WIDTH,1.4*EXPLORER_BODY_WIDTH,tones.ink);
  band(c,neck,.3,Math.max(2,neck.length-4.05),1.12*EXPLORER_BODY_WIDTH,1.04*EXPLORER_BODY_WIDTH,rear?tones.shadow:tones.base);
  }
  const palette={
    k:mixGearColor(coat.deep,'#273032',.58),q:mixGearColor(coat.shadow,coat.deep,.76),
    s:mixGearColor(coat.shadow,coat.body,.43),b:coat.body,
    l:mixGearColor(coat.body,coat.light,.43),t:'#b18a61',d:'#513a32',
  };
  if(c.__unlined)palette.k=palette.b;
  if(profileChest!==1){
    for(const side of ['L','R']){
      const seam=axis(p.chest,p['shoulder'+side]);
      if(tailored&&sleeping){
        band(c,seam,0,seam.length+.25,1.45,1.2,palette.b);
      }else if(tailored&&d%4===0){
        // Keep a single cloth surface across the clavicle. Outline only the silhouette.
        band(c,seam,0,seam.length+.96,1.35,.81,palette.k);
        band(c,seam,0,seam.length+.77,1.18,.68,palette.b);
      }else if(tailored){
        // Tuck the bridge under the sleeve cap. A wide band here used
        // to project beyond the upper arm and fill the space under the jaw.
        band(c,seam,0,seam.length+.3,1.42,.96,palette.k);
        band(c,seam,0,seam.length+.22,1.24,.8,palette.b);
      }else band(c,seam,0,seam.length+.3,1.28,1.45,palette.b);
    }
  }
  if(tailored){
    // Narrow the waist relative to the shoulder line and overlap the hip sockets.
    // A separate cloth edge leaves the leather belt and buckle intact.
    // The unlined atlas carries a near-body green for the shader to shade.
    palette.m=c.__unlined?'#66744f':(coat.body.toLowerCase()==='#66744e'?'#354528':mixGearColor(coat.body,'#13200e',.58));
    palette.n=tones.shadow;
    palette.g='#dbaf65';
    palette.h='#ffda8b';
    if(sleeping){
      // Keep the waist fixed and expand only the upper chest.

      const collar={x:p.chest.x,y:p.chest.y+.34*breath};
      c.save();
      c.translate(p.pelvis.x,p.pelvis.y);
      c.scale(1,1+breath*.055);
      c.translate(-p.pelvis.x,-p.pelvis.y);
      paintExplorerPart(c,rear?'fieldBack':'fieldShirt',palette,...extend(collar,p.pelvis,1.12,1.5),12.5,d>4);
      c.restore();
      return;
    }
    const radius=profile?11.2:Math.max(12.2,Math.abs(p.hipR.x-p.hipL.x)+7.5);
    const hem={x:(p.hipL.x+p.hipR.x)/2,y:(p.hipL.y+p.hipR.y)/2+1};
    const layout=profile?'fieldSide':d%2?(rear?'fieldTurnBack':'fieldTurn'):rear?'fieldBack':'fieldShirt';
    paintExplorerPart(c,layout,palette,
      ...extend(p.chest,hem,1.08,.25),Math.min(radius+1.1,Math.max(radius,width*.91))*shirtWidth,d>4);
    return;
  }
  const jacketSide=profileChest!==1?'fittedJacketProfile':'jacketProfile';
  paintExplorerPart(c,profile?jacketSide:rear?'jacketBack':'jacketFront',palette,
    ...extend(p.chest,p.pelvis,1.02,torsoDepthScale>1?1.65:.19),width,profile&&d===6);
}

export function drawTurnaroundPelvis(c,p,d,{cloth,hipPanel,tailored}){
  if(hipPanel){
    const profile=d===2||d===6,turn=d%2===1;
    const layout=profile?'trouserSide':turn?'trouserTurn':d===4?'trouserBack':'trouserFront';
    const back=Math.sin(d*Math.PI/4);
    const x=(p.hipL.x+p.hipR.x)*.5+back*(profile?.55:.42);
    const y=(p.hipL.y+p.hipR.y)*.5;
    const width=profile?8.5:turn?9.2:Math.max(9,Math.abs(p.hipL.x-p.hipR.x)+4.9);
    const ramp=clothRamp(cloth);
    if(c.__unlined)ramp.k=ramp.b;
    ramp.l=mixGearColor(ramp.b,ramp.l,.28);
    if(tailored){
      // Follow the body axis into the seat and shorten it when a knee tucks up.
      const rear=d>=3&&d<=5;
      const thighDrop=Math.min(p.kneeL.y-p.hipL.y,p.kneeR.y-p.hipR.y);
      const tuck=Math.max(0,Math.min(1,(6-thighDrop)/6));
      const depth=(rear?4.5:3.95)-tuck*1.45;
      const seat=profile?'trouserSide':turn?(rear?'seatTurnBack':'trouserTurn'):rear?'trouserBack':'joinedSeat';
      const extent=profile?8.2:Math.max(8.6,Math.abs(p.hipL.x-p.hipR.x)+4.7);
      const [,tip]=extend(p.chest,p.pelvis,0,depth+.7);
      paintExplorerPart(c,seat,ramp,{x:p.pelvis.x,y:p.pelvis.y-.5},
        {x:tip.x+back*.42,y:tip.y},extent,d>4);
      return;
    }
    paintExplorerPart(c,layout,ramp,{x,y:p.pelvis.y-.35},{x,y:y+(profile||turn?4.05:3.55)},width,d>4);
    return;
  }
  const width=Math.hypot(Math.abs(p.hipL.x-p.hipR.x)+2.76*EXPLORER_BODY_WIDTH*Math.abs(Math.cos(d*Math.PI/4)),
    4.64*EXPLORER_BODY_WIDTH*Math.sin(d*Math.PI/4))+.48*EXPLORER_BODY_WIDTH;
  const [,base]=extend(p.chest,p.pelvis,0,2.32);
  paintExplorerPart(c,'seat',clothRamp(cloth),p.pelvis,base,width);
}

export function drawTurnaroundArm(c,p,side,skin,part,{sleeves,tailored,armWidthScale=1}){
  const shoulder=p['shoulder'+side],elbow=p['elbow'+side],hand=p['hand'+side];
  const near=closer(p,'shoulder',side),width=EXPLORER_BODY_WIDTH*armWidthScale;
  const palette={...clothRamp(sleeves,near),l:near?mixGearColor(sleeves.body,sleeves.light,.43):sleeves.body};
  if(c.__unlined)palette.k=palette.b;
  const inward=(p.chest.x-shoulder.x)*(elbow.y-shoulder.y)-(p.chest.y-shoulder.y)*(elbow.x-shoulder.x);
  if(part!=='lower'){
    // A small octagonal fabric insert stays beneath both pieces on tight
    // folds. It belongs to the upper sleeve so the hand can cross the body.
    const x=Math.round(elbow.x*2)/2,y=Math.round(elbow.y*2)/2;
    c.fillStyle=palette.s;
    c.fillRect(x-1.5,y-1,3,2);
    c.fillRect(x-1,y-1.5,2,3);
  }
  if(part!=='lower')paintExplorerPart(c,tailored?'shoulderCap':'sleeve',palette,...extend(shoulder,elbow,tailored?1.05:.72,.88),(tailored?2.42:2.98)*width,inward<0);
  if(part!=='upper'){
    paintExplorerPart(c,'cuff',palette,...extend(elbow,hand,armWidthScale>1?1.12:.85,armWidthScale>1?.62:.18),2.8*width,inward<0);
    const t=explorerSkin(skin),palm={
      k:mixGearColor(t.ink,t.shadow,.23),s:t.shadow,
      b:near?mixGearColor(t.base,t.light,.18):mixGearColor(t.shadow,t.base,.64),l:near?t.light:t.base,
    };
    if(c.__unlined)palm.k=palm.b;
    const [,tip]=extend(elbow,hand,0,2.52);
    const wrist=armWidthScale>1?extend(hand,tip,.48,0)[0]:hand;
    paintExplorerPart(c,'palm',palm,wrist,tip,2.86*width,inward<0);
  }
}

// Both trouser segments share one pixel mask. A round end at the knee
// closes the outside of a bend without drawing a ring across the fabric.
let trouserTile;
function paintFittedLeg(c,hip,knee,foot,width,colors,mirror,facing){
  const rear=facing>=3&&facing<=5;
  const profile=facing===2||facing===6;
  const segment=(a,b)=>{
    const dx=b.x-a.x,dy=b.y-a.y;
    const length=Math.hypot(dx,dy)||.001;
    return {x:dx/length,y:dy/length,length};
  };
  const thigh=segment(hip,knee),shin=segment(knee,foot);
  const turn=thigh.x*shin.y-thigh.y*shin.x;
  const bend=Math.min(1,Math.max(0,1-thigh.x*shin.x-thigh.y*shin.y));
  const radius=(1.79+.10*bend)*width;
  const thighScale=Math.max(1,thigh.length),shinScale=Math.max(1,shin.length);
  const detail=legDetails(c.__pants??c.__kit,!mirror),shoe=legDetails(c.__boots??c.__kit,!mirror);
  // No knee effect extends beyond the fabric disk or the metal cap.
  const kneeReach=Math.max(radius,1.6);
  const pixel=(x,y)=>{
    const dx=x-knee.x,dy=y-knee.y;
    const up=-dx*thigh.x-dy*thigh.y,down=dx*shin.x+dy*shin.y;
    const u=dx*thigh.y-dy*thigh.x,v=dx*shin.y-dy*shin.x;
    const high=Math.min(1,Math.max(0,up/thighScale));
    const low=Math.min(1,Math.max(0,down/shinScale));
    const upper=Math.min(radius+width*.23*high-Math.abs(u),up,thigh.length+1-up);
    const lower=Math.min(radius-width*.13*low-Math.abs(v),down,shin.length-.94-down);
    // Outside both strips, only the knee and ankle disks can cover this
    // texel. Reject by their enclosing boxes before computing distances.
    const ankle=down-shin.length+1.08,cuffRadius=1.46*width;
    if(upper<0&&lower<0&&(Math.abs(dx)>radius||Math.abs(dy)>radius)&&
      (Math.abs(v)>cuffRadius||Math.abs(ankle)>cuffRadius))return null;
    const r=Math.abs(dx)>kneeReach||Math.abs(dy)>kneeReach?Infinity:Math.hypot(dx,dy);
    // Round the ankle inside the shaft so angled soles cannot expose a
    // square trouser corner or a gap when the foot rolls away from the shin.
    const cuff=Math.abs(v)>cuffRadius||Math.abs(ankle)>cuffRadius?-1:cuffRadius-Math.hypot(v,ankle);
    const edge=Math.max(upper,lower,radius-r,cuff);
    if(edge<0)return null;
    const side=(upper>lower?u:v)*(mirror?-1:1);
    if(!c.__unlined&&edge<.68&&high<.85&&low<.97)return colors.k;
    const accent=upper>lower?detail:shoe;
    if(accent){const fill=accent(u,v,high,low,r,rear,profile,upper>lower);if(fill)return fill;}
    if(edge<1.22&&side<0)return colors.s;
    if(high>.85)return high>.96?colors.s:colors.b;
    if(bend>.13&&up>.5&&down>.5&&r>radius*.46)return colors.s;
    // Light follows the knee facing. The far side has a small fabric fold.
    const forward=profile?(facing===2?-dx:dx):dx*turn;
    if(rear){
      if(Math.abs(dy+.25)<.38&&Math.abs(dx)<1.25)return colors.s;
    }else if(r<radius*.74&&dy<.12&&dy>-1.45&&forward>-.4){
      return colors.l;
    }
    if(!rear&&dy>.68&&dy<1.42&&r<radius*.65&&forward>-.7)return colors.s;
    if(upper>lower&&high>.36&&high<.8&&side>-.94&&side<.52)return colors.l;
    return colors.b;
  };
  const margin=2.1*width+.5;
  const left=Math.floor(2*(Math.min(hip.x,knee.x,foot.x)-margin));
  const right=Math.ceil(2*(Math.max(hip.x,knee.x,foot.x)+margin));
  const top=Math.floor(2*(Math.min(hip.y,knee.y,foot.y)-margin));
  const bottom=Math.ceil(2*(Math.max(hip.y,knee.y,foot.y)+margin));
  // Composite integer texels once so fractional gameplay scales never expose
  // seams between adjacent scanlines.
  const tiled=c.drawImage&&typeof document!=='undefined';
  let pen=c,written=false;
  if(tiled){
    if(!railwayRasterReady(trouserTile)){
      trouserTile=railwayRaster(Math.max(32,right-left),Math.max(48,bottom-top),'explorer-trouser-scratch').canvas;
    }
    if(trouserTile.width<right-left)trouserTile.width=right-left;
    if(trouserTile.height<bottom-top)trouserTile.height=bottom-top;
    pen=trouserTile.getContext('2d',{willReadFrequently:true});
    const rows=legRows(knee,thigh,shin,width,radius,left,right-left);
    written=writeLegTile(pen,left,top,right-left,bottom-top,pixel,rows);
    if(!written)pen.clearRect(0,0,right-left,bottom-top);
  }
  let previousInk;
  if(!written)for(let y=top;y<bottom;y++){
    let start=left,ink=null;
    for(let x=left;x<=right;x++){
      const color=pixel(x*.5+.25,y*.5+.25);
      if(color!==ink){
        if(ink){
          if(previousInk!==ink){pen.fillStyle=ink;previousInk=ink;}
          if(tiled)pen.fillRect(start-left,y-top,x-start,1);
          else pen.fillRect(start*.5,y*.5,(x-start)*.5,.5);
        }
        ink=color;start=x;
      }
    }
  }
  if(tiled){
    c.save();c.imageSmoothingEnabled=false;
    c.drawImage(trouserTile,0,0,right-left,bottom-top,left*.5,top*.5,(right-left)*.5,(bottom-top)*.5);
    c.restore();
  }
}

export function drawTurnaroundLeg(c,p,side,{cloth,tailored,legWidth=1,facing=0}){
  const hip=p['hip'+side],knee=p['knee'+side],foot=p['foot'+side];
  const near=closer(p,'hip',side),width=EXPLORER_BODY_WIDTH*legWidth;
  const palette={...clothRamp(cloth,near),l:near?mixGearColor(cloth.body,cloth.light,.55):cloth.body};
  if(c.__unlined)palette.k=palette.b;
  if(tailored)return paintFittedLeg(c,hip,knee,foot,width,palette,hip.x>p.pelvis.x,facing);
  const inner=legWidth!==1?hip:{x:hip.x+(p.pelvis.x-hip.x)*.15,y:hip.y};
  paintExplorerPart(c,'thigh',palette,...extend(inner,knee,legWidth!==1?1.18:.51,legWidth!==1?.86:.4),4.2*width);
  paintExplorerPart(c,'calf',palette,...extend(knee,foot,legWidth!==1?.92:.42,.07),3.56*width);
}

export function drawTurnaroundBoot(c,foot,toe,near,{leather,bootAnchorOffset=0,bootWidth=1,tailored,facing}){
  const width=EXPLORER_BODY_WIDTH*bootWidth,reach=toe.x-foot.x;
  const side=Math.abs(reach)>.68,shift=side?reach*.51:0;
  const top={x:foot.x+shift,y:foot.y-.78+bootAnchorOffset},bottom={x:top.x,y:foot.y+3.16+bootAnchorOffset};
  const ramp={k:'#382823',s:leather.shadow,b:near?leather.body:leather.shadow,l:near?leather.light:leather.body};
  if(c.__unlined)ramp.k=ramp.b;
  if(tailored){
    // Keep a leather heel under the pivot even on the narrow rear diagonal.
    c.fillStyle=ramp.s;
    c.fillRect(foot.x-1.35,foot.y-1.6,2.7,2.76);
  }
  if(tailored&&facing%2){
    const rear=facing===3||facing===5;
    // Extra toe columns extend away from the ankle. Keep the shaft
    // centered at column 10.5 (rear) or 11.5 (front) of the 16-wide tile.
    const pitch=width*(rear?4.9:5.27)/12;
    const x=foot.x+Math.sign(reach)*pitch*(rear?2.5:3.5);
    paintExplorerPart(c,rear?'bootTurnBack':'bootTurn',ramp,
      {x,y:top.y-.22},{x,y:bottom.y},pitch*16,reach>0);
    return;
  }
  if(tailored&&facing===4){
    paintExplorerPart(c,'bootHeel',{...ramp,d:'#312327'},top,bottom,4.08*width);
    return;
  }
  const extent=side?(4.08+Math.abs(reach)*1.25)*width*12/11:4.08*width;
  if(tailored&&side)top.x=bottom.x=foot.x+Math.sign(reach)*extent*2.5/12;
  paintExplorerPart(c,side?'bootProfile':'boot',ramp,top,bottom,extent,side&&reach>0);
}

// Half-unit scanlines, from crown to chin. The near jaw turns toward
// the chin while the back of the skull rounds into the nape.
// A fuller scalp follows the approved crop's rounded head rather than
// terminating just above the temples.  The extra rows are above the old
// -5.5 origin; the lower face, nose, mouth and collar anchors stay seated.
const skullTop=-6.5;
const skullSpans=[
  [[-3,3],[-6,6],[-8,8],[-10,10],[-11,11],[-12,12],[-12,12],[-12,12],
   [-12,12],[-12,12],[-12,12],[-11,11],[-11,11],[-11,11],[-11,11],[-11,11],
   [-11,11],[-10,10],[-9,9],[-8,8],[-7,7],[-5,5],[-4,4]],
  [[-3,4],[-6,7],[-8,9],[-10,11],[-11,12],[-11,13],[-11,13],[-11,13],
   [-11,13],[-11,13],[-11,13],[-11,12],[-11,12],[-11,12],[-11,12],[-11,12],
   [-11,11],[-11,10],[-11,9],[-10,8],[-9,6],[-7,4],[-4,2]],
  // Profile: crown and occiput are fuller and curve down behind the ear.
  [[-2,4],[-5,7],[-8,10],[-10,12],[-11,13],[-11,14],[-11,14],[-11,14],
   [-11,14],[-10,14],[-10,13],[-10,13],[-10,13],[-10,12],[-10,12],[-11,12],
   [-11,12],[-11,11],[-11,10],[-10,9],[-9,7],[-8,5],[-6,3]],
  [[-3,4],[-6,8],[-9,10],[-10,12],[-11,13],[-12,13],[-12,14],[-12,14],
   [-12,14],[-12,14],[-12,13],[-11,13],[-11,13],[-11,12],[-11,12],[-11,12],
   [-11,11],[-11,10],[-10,9],[-10,7],[-9,4],[-7,0]],
  [[-3,3],[-6,6],[-8,8],[-10,10],[-11,11],[-12,12],[-12,12],[-12,12],
   [-12,12],[-12,12],[-12,12],[-11,11],[-11,11],[-11,11],[-11,11],[-11,11],
   [-11,11],[-10,10],[-9,9],[-8,8],[-6,6],[-4,4],[-2,2]],
];
// Root to tip, in half-unit pixels. The near ear sweeps behind the
// cheek even when its joint crosses the head centre in profile.
const elfFront=[
  '......kk',
  '....kkhk',
  '..kkhhbk',
  '.khbrsk.',
  'bbrsbbk.',
  'bbbbbk..',
  'bbbsk...',
  '.skk....',
];
const elfTemple=[
  '........kk',
  '......kkhk',
  '...kkkhhbk',
  'kkkhhbrsk.',
  'bbbrssbbk.',
  'bbsrsbbk..',
  'bbbbbsk...',
  '.sskkk....',
];
const elfProfile=[
  '...........kk',
  '........kkkhk',
  '.....kkkhhbk.',
  '..kkkhhbrrk..',
  '.khbbrrssk...',
  'bbbrsssbk....',
  'bbbsrbbk.....',
  '.bbbbsk......',
  '..sskk.......',
];
const elfRear=[
  '........kk',
  '......kkhk',
  '...kkkhhbk',
  '..bhbbbbk.',
  '.bbbbbssk.',
  '.bbbbskk..',
  '..bbbkk...',
  '...kk.....',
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
  const jaw=face==='brinebell_broad'?1.24:face==='brinebell_high'?.91:face==='brinebell_soft'?.96:1;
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
    const y=skullTop+i*.25,fit=1+(jaw-1)*Math.max(0,y/4.2);
    const a=Math.round((row[0]+next[0])*fit),b=Math.round((row[1]+next[1])*fit);
    spans.push(mirrored?[-b,-a]:[a,b]);
  }
  for(const [i,[left,right]] of spans.entries()){
    const y=h.y+skullTop+i*.25;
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
  paintHeadTile(c,h,JSON.stringify(['skull',d,skin,face,referenceCrop,c.__unlined]),(pen,origin)=>{
    if(referenceCrop){
      const t=explorerSkin(skin);
      paintCropTrace(pen,origin,d,{f:t.base,o:c.__unlined?t.base:mixGearColor(t.ink,t.base,.17),e:mixGearColor(t.base,'#9d5b43',.39)});
    }else paintTurnaroundSkull(pen,origin,d,skin,face);
  });
}
function paintTurnaroundEars(c,p,d,skin,visible,face,unlined){
  const tones=explorerSkin(skin);
  for(const side of ['L','R']){
    const id='ear'+side;
    if(!visible(id))continue;
    const ear=p[id],sign=(side==='L'?-1:1)*(d>=3&&d<=5?-1:1);
    const fromCenter=ear.x-p.head.x,back=d>=3&&d<=5,front=d===0;
    const inset=d===4?.38:front?.63:0;
    const x=ear.x+[0,.28,1.7,.42,0,-.42,-1.7,-.28][d]-Math.sign(fromCenter)*inset;
    const profile=d===2||d===6;
    const y=ear.y+(back?-.16:front?-.14:profile?.4:-.55);
    if(face==='elf'){
      const palette={k:tones.ink,h:tones.light,b:tones.base,
        r:mixGearColor(tones.base,'#de7766',.45),s:mixGearColor(tones.lip,tones.ink,.35)};
      const mirrored=front||back?fromCenter<0:d>4;
      const rows=front?elfFront:back?elfRear:profile?elfProfile:elfTemple;
      // Only the skin bridge overlaps the cheek. Keep the fold outside it.
      const left=front?.5:profile||back?-.5:-.75;
      paintHeadRows(c,rows,palette,x,y,left,profile?-3.25:-2.75,mirrored);
      continue;
    }
    const palette={k:unlined?tones.base:mixGearColor(tones.ink,tones.base,.12),b:tones.base,s:mixGearColor(tones.base,'#89482e',.58)};
    const rows=profile?sideEar:d===4?rearEar:back?napeEar:front?templeEar:turnEar;
    const left=back&&d!==4?-1:front||d===4?-.95:-1.75;
    paintHeadRows(c,rows,palette,x,y,left,profile?-1.43:-1.48,profile?d===2:sign<0);

  }
}
const earIds=['earL','earR'];
export function drawTurnaroundEars(c,p,d,skin,visible,face,bald=false){
  if(bald)return paintFacialTile(c,p,['bald-ears',d,skin],earIds,visible,
    (pen,points,isVisible)=>baldEars(pen,points,d,explorerSkin(skin),isVisible),true);
  paintFacialTile(c,p,['ears',d,skin,face,c.__unlined],earIds,visible,
    (pen,points,isVisible)=>paintTurnaroundEars(pen,points,d,skin,isVisible,face,c.__unlined));
}

export function drawFittedExplorerHair(c,h,look,d,frame,action,pass){
  return drawNativeHair(c,h,{...look,explorerHairFinish:true},d,frame,action,pass);
}
// Split along the swept locks. Keep two rows of rooted overlap, then
// continue the underlying forehead under the free tips as they lift.
function splitCrop(view){
  const span=[19,16,11][view];
  const original=EXPLORER_CROP_TRACE[view];
  const base=[],bangs=[];
  for(const [y,row] of original.entries()){
    let fixed='',free='';
    for(const [x,pixel] of [...row].entries()){
      const loose=x<span&&y>=7&&y<=(view===2?12:13)&&'kbsl'.includes(pixel);
      free+=loose?pixel:'.';
      if(!loose||y<9)fixed+=pixel;
      else if(x<5)fixed+='.';
      else fixed+=y>=(view===2?11:12)?'f':y>=10?'s':'b';
    }
    base.push(fixed);bangs.push(free);
  }
  return {base,bangs};
}
const cropLayers=[0,1,2].map(splitCrop);
function paintTurnaroundCrop(c,h,d,color,unlined,layer,skin){
  const tones=hairPalette(color);
  const palette=color?.toLowerCase()==='#593923'
    ?{k:'#291b21',s:'#49272a',b:'#73402b',l:'#a45f36'}
    :{k:mixGearColor(tones.ink,tones.shade,.44),s:tones.shade,b:tones.base,l:mixGearColor(tones.light,'#bf845a',.20)};
  if(unlined)palette.k=palette.s;
  if(!layer)return paintCropTrace(c,h,d,palette);
  palette.f=explorerSkin(skin).base;
  paintHeadRows(c,cropLayers[Math.min(d,8-d)][layer],palette,h.x,h.y,-7.5,-7.5,d>=6);
}
export function drawTurnaroundCrop(c,h,d,color,skin){
  const state=c.__fringe,view=Math.min(d,8-d);
  const stamp=layer=>paintHeadTile(c,h,JSON.stringify(['crop',d,color,c.__unlined,layer,skin]),
    (pen,origin)=>paintTurnaroundCrop(pen,origin,d,color,c.__unlined,layer,skin));
  if(!state||view>2)return stamp(null);
  stamp('base');
  const pivot=h.x+(d>=6?-1:1)*[.6,-.3,-2.2][view];
  if(state.capture)return state.capture(()=>stamp('bangs'));
  c.save();
  c.translate(pivot,h.y-4);
  c.rotate((d>=6?-1:1)*state.angle);
  c.translate(-pivot,4-h.y);
  stamp('bangs');
  c.restore();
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

export function fittedEyeBounds(p,d,look,id){
  const {x,y,w}=explorerEyeBounds(p,d,look,id);
  const far=d===1&&id==='eyeL'||d===7&&id==='eyeR';
  const width=far?1.5:d===2||d===6?2:2.5;
  return {x:Math.round((x+w/2-width/2)*4)/4,y:Math.round((y-.25)*4)/4,w:width,h:2.5};
}
export function drawTurnaroundGlasses(c,p,d,look,visible,bald){
  if(!isGlassesFace(look.face)||d===4)return;
  const bounds=bald?(points,dir,_,id)=>baldEyeBounds(points,dir,id):fittedEyeBounds;
  paintFacialTile(c,p,['glasses',look.face,d,bald,look.referenceCrop],['eyeL','eyeR'],visible,
    (pen,points,show)=>drawFaceAccessories(pen,points,d,look,show,bounds),bald);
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
  paintFaceDetails(c,p,d,look,tones,stamp,front,profile,turn,bald);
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
    const {x,y,w}=fittedEyeBounds(p,d,look,id);
    const brow=mixGearColor(look.hairColor||'#593923',tones.base,.23);
    const far=!front&&!profile&&id===(d===1?'eyeL':'eyeR');
    const width=w*2;
    const gaze=front?(side==='L'?1:-1):d<4?-1:1;
    const pixel=(u,v,a,b,color)=>stamp(x+u/2,y+v/2,a/2,b/2,color);
    const fit=look.eyeFit;
    // Snap both edges together so adjoining iris pixels stay contiguous.
    const snap=v=>Math.round(v*4)/4;
    const sx=u=>snap(x+w/2+(u-w)*fit.scale/2);
    const sy=v=>snap(y+1.25-fit.lift+(v-2.5)*fit.scale/2);
    const fitted=(u,v,a,b,color)=>stamp(sx(u),sy(v),sx(u+a)-sx(u),sy(v+b)-sy(v),color);
    if(look.sleeping){
      const lid='#432820';
      stamp(x+.25,y+.5,w-.5,.5,lid);
      stamp(x,y+.25,.5,.5,lid);
      stamp(x+w-.5,y+.25,.5,.5,lid);
      stamp(x+.25,y-1.15,w-.5,.25,brow);
    }else paintExplorerEye(fit?fitted:pixel,0,0,width,gaze,look,brow);
    if(!far&&(!look.face||look.face==='classic'||look.face==='plain'||look.face==='none')){
      const blush=mixGearColor(tones.base,'#ff6465',.55);
      if(fit){
        const outer=front?(side==='L'?-1:1):d<4?1:-1;
        stamp(x+w/2+outer*(profile?1.3:1)-.75,y+2.75-fit.lift,1.5,.75,blush);
      }else pixel(gaze<0?width-2:-1,6,3,2,blush);
    }
  }
  const turn=d===0?0:d<4?-1:1;
  if(visible('nose')){
    const x=p.nose.x+(front||profile?0:look.referenceCrop?-turn*.95:turn*.22);
    const y=p.nose.y-(profile?1.35:front?1.3:.92);
    const shade=mixGearColor(tones.base,'#874a35',.48);
    const light=mixGearColor(tones.base,'#ffdfad',.45);
    if(profile){
      const left=turn<0?x-1.25:x-.5;
      stamp(left,y-.5,1.75,2,look.unlined?tones.base:tones.ink);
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
    const smile=mixGearColor(tones.base,'#411c16',.83);
    if(look.sleeping){
      stamp(x-.55,y-.5,1,.75,smile);
      stamp(x-.3,y,.5,.25,tones.shadow);
    }else if(look.squint){
      const width=profile?1.5:front?2.5:2;
      stamp(x-width/2-(profile?turn*.25:0),y,width,.5,tones.ink);
    }else if(look.speechMouth)paintSpeechMouth(stamp,x-(profile?turn*.25:0),y,profile,look.speechMouth);
    else if(profile)stamp(x-.5-turn*.25,y,1,.5,smile);
    else{
      // The concept's raised end pixels sit just outside the flat center.
      const halfBar=front?.75:.5;
      stamp(x-halfBar,y,halfBar*2,.5,smile);
      stamp(x-halfBar-.5,y-(front?.5:.25),.5,.5,smile);
      stamp(x+halfBar,y-(front?.5:.25),.5,.5,smile);
    }
  }
}

function paintFaceDetails(c,p,d,look,tones,stamp,front,profile,turn,bald){
  if(d===3||d===5)return;
  const cheeks=front?[-3.5,2.65]:profile?[turn*2.5-.45]:[-turn*(look.referenceCrop?2.25:1.35)-.45];
  const {x:headX,y:headY}=p.head;
  const marks=look.face;
  for(const x of cheeks){
    if(marks==='rosy_cheeks'){
      const blush=mixGearColor(tones.base,'#cf7f60',.72);
      stamp(headX+x-.25,headY+2,1.5,.75,blush);
      stamp(headX+x,headY+2.75,1,.25,blush);
    }else if(marks==='brinebell_soft')stamp(headX+x,headY+2,1,.75,mixGearColor(tones.base,'#bf6d52',.54));
  }
  paintExplorerMarks(stamp,p.head,d,look,tones,{front,profile,turn});
  if(look.face==='alan'&&!look.facialHair)return drawFacialHair(c,p.head,look,d);
  const style=facialHairStyle(look);
  if(style==='none')return;
  const palette=hairPalette(look.facialHairColor||look.hairColor);
  // Draw the left-facing jaw once. Mirror around the skull, but place the
  // moustache relative to the actual lip so it follows edited mouth joints.
  const flip=turn>0;
  const bar=(x,y,w,h,color)=>stamp(headX+(flip?-x-w:x),headY+y,w,h,color);
  const jaw=profile?-2.25:front?0:-1;
  if(style==='stubble'){paintExplorerStubble(bar,tones,palette,front,profile,jaw);return;}
  if(style==='longbeard')return;
  const beard=style==='fullbeard'||style==='shortbeard';
  if(beard||style==='sideburns'){
    const burn=x=>{
      bar(x,.25,1,2.25,palette.shade);
      bar(x+.25,2.5,.75,.75,palette.ink);
    };
    if(front)burn(-4.75);
    burn(front?3.75:profile?-.75:2.75);
    if(!beard)return;
  }
  const lip=bald?(front?0:profile?-4.45:-3.33):
    (p.mouth.x-headX)*(flip?-1:1)+(profile?.25:look.referenceCrop&&!front?.85:0);
  const y=bald?(profile?2.25:3):Math.min(p.mouth.y-headY-.25,3);
  if(beard||style==='goatee'){
    const narrow=style==='goatee',long=style==='fullbeard';
    const mid=narrow?lip*.7+jaw*.3:jaw;
    const left=narrow?mid-1.25:front?-4.5:profile?-5:-5.25;
    const right=narrow?mid+1.25:front?4.5:profile?.5:3.75;
    const depth=long?7:5;
    for(let row=2.5;row<depth;row+=.5){
      const taper=Math.max(0,(row-3)/(depth-3));
      const a=left+(mid-.5-left)*taper,b=right+(mid+.5-right)*taper;
      const fill=(lo,hi)=>{
        if(hi<=lo)return;
        bar(lo,row,hi-lo,.5,palette.ink);
        if(hi-lo>1&&row<depth-.5)bar(lo+.5,row,hi-lo-1,.5,row>depth-1.5?palette.shade:palette.base);
      };
      if(row<y+.75){fill(a,Math.min(b,lip-1.4));fill(Math.max(a,lip+1.4),b);}
      else fill(a,b);
    }
    if(long)bar(mid-.75,4.25,.75,1,palette.light);
  }
  const half=front?2:profile?.85:1.5;
  bar(lip-half,y-.75,half*2,.5,palette.shade);
  if(!profile)bar(lip-half-.25,y-.5,.75,.5,palette.ink);
  bar(lip+half-.5,y-.5,.75,.5,palette.ink);
}
const faceIds=['eyeL','eyeR','nose','mouth'];
export function drawTurnaroundFace(c,p,d,look,visible,bald=false){
  if(d===4||look.referenceCrop&&(d===3||d===5))return;
  const key=['face',bald,d,look.skin,look.face,look.hairColor,look.eyeColor,look.curseEyeColor,look.eyesClosed,look.squint,look.speechMouth,look.facialHair,look.facialHairColor,look.referenceCrop,look.eyeFit,look.sleeping,look.unlined];
  paintFacialTile(c,p,key,faceIds,visible,(pen,points,isVisible)=>paintTurnaroundFace(pen,points,d,look,isVisible,bald),bald);
  if(facialHairStyle(look)==='longbeard')paintLongBeard(c,p.head,d,hairPalette(look.facialHairColor||look.hairColor));
}
