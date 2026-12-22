import {combatPhase,SWING_ACTIONS} from './combat-animation.mjs';
import {pixelLine} from './pixel-shapes.mjs';

export const WHIP_SEGMENTS=36;
const smooth=(a,b,t)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
};
// Wrist-local control drawings. The last two knots lag behind the unfolding
// loop, then overshoot and settle. Both ends of a combo share the same curl.
const curl=[[0,0,0],[4,2,3],[9,4,2],[12,6,-4],[9,8,-10],[4,7,-11],[2,4,-6]];
const poses=[
  [0,curl],
  [.21,[[0,0,0],[3,-4,5],[7,-12,9],[13,-20,6],[16,-23,-1],[13,-16,-6],[8,-8,-5]]],
  [.36,[[0,0,0],[3,4,5],[5,9,12],[9,6,18],[13,-3,19],[15,-11,14],[13,-16,6]]],
  [.5,[[0,0,0],[1,6,1],[2,14,2],[3,22,3],[3,30,2],[2,38,1],[0,46,0]]],
  [.67,[[0,0,0],[3,5,-2],[5,12,-5],[3,19,-7],[-3,25,-6],[-10,28,-2],[-16,27,3]]],
  [.84,[[0,0,0],[4,3,0],[10,6,-3],[13,11,-8],[9,16,-12],[2,18,-12],[-4,15,-9]]],
  [1,curl]
];
// Head-on, the depth projection collapses the loop against the face and legs.
// Stage that view in screen space, keeping the wrist at the origin and the
// free end outside the feet. The tip follows the shoulder arc a beat later.
const hanging=[[0,0],[5,-3],[10,-2],[12,3],[9,9],[10,14],[16,15]];
const frontPoses=[
  [0,hanging],
  [.18,[[0,0],[6,-2],[12,-2],[18,1],[20,7],[17,12],[12,14]]],
  [.32,[[0,0],[5,-4],[12,-9],[20,-10],[26,-5],[26,3],[21,9]]],
  [.42,[[0,0],[6,2],[13,2],[21,-2],[25,-10],[22,-17],[14,-20]]],
  [.51,[[0,0],[5,4],[10,10],[14,17],[17,24],[18,31],[16,38]]],
  [.65,[[0,0],[6,3],[13,6],[18,12],[18,20],[13,27],[5,30]]],
  [.8,[[0,0],[6,0],[14,2],[19,8],[17,15],[10,18],[3,16]]],
  [.91,[[0,0],[5,-2],[11,-1],[14,5],[11,11],[7,15],[9,18]]],
  [1,hanging]
].map(([t,path])=>[t,path.map(([x,y])=>[x,0,-y])]);
const knots=new Float32Array(21);
const spline=(a,b,c,d,u)=>b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)));

export function sampleWhip(action,t,side='R',out=new Float32Array((WHIP_SEGMENTS+1)*3),time=0,front=false){
  const keys=front?frontPoses:poses;
  const active=SWING_ACTIONS.includes(action)||action==='whip';
  const phase=active?combatPhase(action,t):{t:0,reverse:false};
  const sign=side==='L'?-1:1;
  for(let j=0;j<7;j++){
    const u=j/6;
    const local=phase.t-.045*u*Math.sin(phase.t*2*Math.PI);
    let k=1;
    while(k<keys.length-1&&keys[k][0]<local)k++;
    const [a,from]=keys[k-1],[b,to]=keys[k],blend=smooth(a,b,local);
    const reverse=phase.reverse&&!front?1-2*smooth(0,.25,local)*(1-smooth(.7,1,local)):1;
    const drift=Math.sin(time*3-u*2)*u*u*(1-smooth(0,.15,phase.t)+smooth(.85,1,phase.t));
    knots[j*3]=sign*(reverse*(from[j][0]+(to[j][0]-from[j][0])*blend)+drift);
    knots[j*3+1]=from[j][1]+(to[j][1]-from[j][1])*blend;
    knots[j*3+2]=from[j][2]+(to[j][2]-from[j][2])*blend+drift*.6;
  }
  for(let n=0;n<=WHIP_SEGMENTS;n++){
    const p=n*6/WHIP_SEGMENTS,i=Math.min(5,Math.floor(p));
    for(let axis=0;axis<3;axis++){
      const j=i*3+axis;
      out[n*3+axis]=n===0?0:spline(knots[i?j-3:j],knots[j],knots[j+3],knots[i<5?j+6:j+3],p-i);
    }
  }
  return {points:out,extension:smooth(.27,.49,phase.t)*(1-smooth(.56,.93,phase.t)),
    crack:smooth(.445,.49,phase.t)*(1-smooth(.52,.59,phase.t))};
}

const points=new Float32Array((WHIP_SEGMENTS+1)*3);
const curve=Array.from({length:WHIP_SEGMENTS+1},()=>({x:0,y:0}));
export function drawWhip(c,hand,action,t,side,d,project,color,weaponId,time=0){
  const {crack}=sampleWhip(action,t,side,points,time,d===0);
  const rose=weaponId==='succubus_whip',light=rose?'#ffbadb':'#ffba73';
  for(let i=0;i<=WHIP_SEGMENTS;i++){
    const p=project([points[i*3],points[i*3+1],points[i*3+2]],d);
    curve[i].x=hand.x+p.x;curve[i].y=hand.y+p.y;
  }
  // Underpaint the entire silhouette before laying in the tapered braid.
  for(let pass=0;pass<2;pass++)for(let i=1;i<=WHIP_SEGMENTS;i++){
    const u=i/WHIP_SEGMENTS;
    const tone=i<=6?'#885338':rose?'#ce548c':color||'#d54d36';
    pixelLine(c,curve[i-1],curve[i],pass?tone:'#261927',(i<=6?2:1.9-1.22*u)+(pass?0:1.1));
  }
  for(let i=7;i<30;i+=4)pixelLine(c,curve[i-1],curve[i],light,.8);
  pixelLine(c,curve[5],curve[6],'#f1c574',2.6);
  const tip=curve[WHIP_SEGMENTS];
  if(crack>.05){
    c.save();c.globalAlpha*=crack;
    for(const [x,y] of [[0,-5],[0,5],[-4,0],[4,0]])pixelLine(c,tip,{x:tip.x+x,y:tip.y+y},light,1);
    pixelLine(c,{x:tip.x-1,y:tip.y},tip,'#fff6e0',2);c.restore();
  }
}
