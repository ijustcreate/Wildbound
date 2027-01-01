import {goldGroundRadius} from './ground-gold-art.mjs';
import {canReachRailwayLoot} from './railway-loot.mjs';
// Renderer-only state, keyed to the existing loot entity (GC on pickup).
// A moving explorer brushing an uncollected pile gets one brief local pose.
const brushed=new WeakMap();
export function goldBrushPose(game,item,x=item?.x,y=item?.y){
 if(!item||item.type!=='gold'||!Number.isFinite(x+y))return null;
 const time=game.time||0;
 let state=brushed.get(item);
 if(state?.sampleTime===time)return state.pose;
 const r=Math.min(18,goldGroundRadius(item.qty)+6);
 const contact=(game.players||[]).find(p=>p.hp>0&&!p.room&&!p.ui&&p.moving&&!p.swimming&&!p.broomMount&&!p.wingHover&&
  (p.jumpHeight||0)<=8&&(p.redwoodTier||0)===0&&canReachRailwayLoot(p,item)&&
  Math.abs(p.x-x)<=r&&Math.abs(p.y-y)<=r&&Math.hypot(p.x-x,p.y-y)<=r);
 if(!state){if(!contact)return null;state={sampleTime:-Infinity,inside:false,at:-Infinity,next:-Infinity,dir:1,pose:null};brushed.set(item,state);}
 if(time<state.sampleTime){state.inside=false;state.at=state.next=-Infinity;}
 if(contact&&!state.inside&&time>=state.next){
  state.at=time;state.next=time+.65;
  state.dir=contact.faceX?(contact.faceX>0?1:-1):((item.id||0)%2?1:-1);
 }
 state.inside=!!contact;state.sampleTime=time;
 const age=time-state.at;
 return state.pose=age>=0&&age<.26?{age,dir:state.dir}:null;
}
