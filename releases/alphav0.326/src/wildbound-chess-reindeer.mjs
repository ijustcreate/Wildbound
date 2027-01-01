import {projectPoint} from './actor-projection.mjs';
import {pixelLine, pixelVolume} from './pixel-shapes.mjs';
import {ellipse} from './player-motion.mjs';
import {pintoHorseMotion, pintoHorsePose} from './pinto-horse-rig.mjs';

const ink='#2e1b29', shade='#713143', fur='#cb713f', sun='#f9b86c';
const cream='#ffedc4', wool='#dba879', gold='#ffbe39';
const coat={outline:ink,shade,body:fur,light:sun};
const markings={
  key:'chess-reindeer',
  material:(x,y,z)=>y<-.77+.16*z || z<-.58 ?
    {shade:'#966158',body:wool,light:cream} : null
};
const offset=(p,x,y)=>({x:p.x+x,y:p.y+y});

// Branches open around the rider from the front and sweep back in profile.
function antlers(c,head,d,fall) {
  const profile=d===2||d===6, diagonal=d%2;
  const facing=d<4?-1:1;
  const rack=profile ? [
    [[-1,-3],[-4,-9],[-4,-14],[-2,-17]],
    [[-4,-10],[1,-12],[1,-15]],
    [[-4,-12],[-8,-14],[-8,-17]],
    [[-2,-6],[4,-7],[5,-10]]
  ] : [
    [[2,-3],[5,-8],[11,-10],[13,-15]],
    [[7,-9],[7,-14]], [[11,-10],[16,-10],[17,-13]]
  ];
  for(const sign of profile?[facing]:[-1,1]){
    const far=diagonal&&sign!==facing;
    const point=([x,y])=>offset(head,x*sign*(far?.63:1),y*(1-fall*.6)+(far?-2:0));
    for(const [width,color] of [[4,ink],[2,far?'#bd8454':'#f4be73']]){
      for(const branch of rack){
        for(let i=1;i<branch.length;i++)pixelLine(c,point(branch[i-1]),point(branch[i]),color,width);
      }
    }
    for(const branch of rack){
      const tip=point(branch.at(-1));
      pixelLine(c,tip,offset(tip,0,1),cream,2);
    }
  }
}

// Compose the entire mount and rider on an integer pixel grid first.
 // The previous fractional scale transformed individual fillRects, turning
 // them into blurred coverage. Resize the completed native sprite once
 // with nearest-neighbour sampling, preserving the exact shared foot pivot.
 let reindeerLayer;
 export function drawChessReindeer(target,unit,colors,paintRider) {
  if(!reindeerLayer){
    reindeerLayer=document.createElement('canvas');
    reindeerLayer.width=160;reindeerLayer.height=160;
  }
  const c=reindeerLayer.getContext('2d');
  c.setTransform(1,0,0,1,0,0);
  c.clearRect(0,0,160,160);
  c.imageSmoothingEnabled=false;
  c.save();
  c.translate(80,104);
  const d=unit.direction??(unit.piece==='N'?6:2);
  const gait=unit.clip==='run'?'gallop':unit.clip==='walk'?'walk':'idle';
  const phase=gait==='idle'?unit.idle??0:unit.phase??0;
  const pose=pintoHorsePose({animationAction:gait,playerFrame:phase*pintoHorseMotion.clips[gait].length},0);
  const [dark,dye,light]=colors;
  const fall=unit.fall??0;
  const p={};
  for(const [joint,point] of Object.entries(pose)){
    point[2]*=1-fall*.73;
    p[joint]=projectPoint(point,d);
  }
  const side=d===0||d===4?0:d<4?-1:1;
  const front=p.head.depth>3, rear=p.head.depth< -3;
  const dot=(q,rx,ry,color)=>ellipse(c,Math.round(q.x),Math.round(q.y),rx,ry,color);
  const stroke=(a,b,w,color)=>pixelLine(c,a,b,color,w);
  const head={x:Math.round(p.head.x),y:Math.round(p.head.y)};
  const leg=(key,frontLeg,near)=>{
    const chain=(frontLeg?['shoulder','elbow','frontFetlock','frontHoof']:
      ['hip','stifle','hock','rearFetlock','rearHoof']).map(id=>p[id+key]);
    const widths=frontLeg?[4,2,2]:[6,4,2,2];
    for(const border of [true,false]){
      for(let i=0;i<widths.length;i++)
        stroke(chain[i],chain[i+1],widths[i]+(border?2:0),border?ink:near?fur:shade);
    }
    const hoof=chain.at(-1),ankle=chain.at(-2);
    stroke(ankle,hoof,2,near?cream:wool);
    dot(hoof,2.7,1.7,ink);
    if(near)stroke(offset(chain[0],-1,0),offset(chain[1],-1,-2),2,sun);
  };
  const tail=()=>{
    const tip=offset(p.tailBase,(p.tailMid.x-p.tailBase.x)*.8,4);
    stroke(p.tailBase,tip,6,ink);
    stroke(p.tailBase,tip,4,cream);
    dot(tip,2,1.5,wool);
  };
  const saddle=()=>{
    const saddle=offset(p.seat,0,5);
    dot(saddle,10,7,ink);
    dot(saddle,9,6,gold);
    dot(offset(saddle,0,-1),9,5.5,dark);
    dot(offset(saddle,-1,-2),8,4,dye);
    stroke(offset(saddle,-7,1),offset(saddle,6,1),3,'#f4dfb6');
    stroke(offset(saddle,-6,2),offset(saddle,5,2),1,gold);
    stroke(offset(saddle,-7,-2),offset(saddle,5,-2),2,light);
  };
  const neck=()=>{
    stroke(p.chest,p.neck,12,ink);
    stroke(p.neck,head,9,ink);
    stroke(p.chest,p.neck,10,rear?fur:wool);
    stroke(p.neck,head,7,fur);
    if(rear)return;
    const bib=offset(p.chest,side*3,1);
    stroke(offset(p.neck,side*2,0),bib,7,cream);
    dot(bib,4,5,cream);
    const clasp=offset(p.neck,side*4,4);
    const strap=offset(p.neck,-side*5,-2);
    stroke(strap,clasp,5,dark);
    stroke(strap,clasp,3,dye);
    dot(clasp,3.25,3.25,ink);
    dot(clasp,2.3,2.3,gold);
    dot(offset(clasp,-1,-1),1,1,cream);
  };
  const face=()=>{
    for(const sign of [-1,1]){
      if(sign===side)continue;
      const ear=offset(head,sign*8,-3);
      stroke(head,ear,5,ink);
      stroke(head,ear,3,sun);
      stroke(offset(head,sign*5,-1),ear,1,shade);
    }
    dot(head,6.6,6.6,ink);
    dot(head,5.6,5.6,fur);
    dot(offset(head,-1,-2),4,3,sun);
    if(!side&&rear)return;
    const snout=offset(head,side*(rear?5:d%2?4:7),rear?1:d%2?5:4);
    dot(snout,5.2,4,ink);
    dot(snout,4.2,3,cream);
    for(const sign of side?[side]:[-1,1]){
      const eye=offset(head,sign*(side?1:3),0);
      dot(eye,1.9,2.2,ink);
      dot(offset(eye,0,-1),.6,.6,cream);
    }
    const nose=offset(snout,side*3,-1);
    dot(nose,3.5,3,ink);
    dot(nose,2.6,2.3,'#fb2036');
    dot(offset(nose,-1,-1),1,1,'#ffb284');
  };
  // Paint the far leg pair first. At the two end views the far pair
  // belongs to one end of the spine, not one flank.
  const near=p.hipL.depth>p.hipR.depth?'L':'R';
  const legs=close=>{
    for(const key of ['L','R'])for(const fore of [false,true])
      if((side?key===near:fore===front)===close)leg(key,fore,close);
  };
  legs(false);
  if(!rear)tail();
  if(rear){antlers(c,head,d,fall);face();neck();}
  const trunk=pose.pelvis.map((v,i)=>(v+pose.chest[i])/2);
  trunk[2]-=1;
  pixelVolume(c,trunk,7.6,17.5,7.3,d,coat,markings);
  legs(true);
  saddle();
  if(!rear)antlers(c,head,d,fall);
  if(!front&&!rear)neck();
  paintRider(p.seat,c);
  if(front)neck();
  if(!rear)face();
  if(rear)tail();
  c.restore();
  target.save();
  target.imageSmoothingEnabled=false;
  // Round scaled dimensions and anchor as a pair; the world pivot remains 0,0.
  target.drawImage(reindeerLayer,-75,-90,150,138);
  target.restore();
}
