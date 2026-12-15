import {holidayWorldPoint} from './holiday-size.mjs';

const room='holiday-thanksgiving';
const routes={
 rosemary:[[7846,5075,'greet'],[7820,5091,'look'],[7743,5091,'inspect'],[7716,5105,'scratch'],[7828,5120,'preen']],
 tailor:[[8078,5100,'greet'],[8131,5099,'inspect'],[8145,5135,'scratch'],[8066,5139,'preen']],
 scout:[[7792,4986,'look'],[7820,4925,'look'],[7780,4890,'inspect'],[7760,4963,'scratch']],
};

export function tickThanksgivingTurkey(g,actor,dt,blocked){
 if(!actor.holidayTurkeyResident||actor.carriedBy||actor.hp<=0)return;
 const route=routes[actor.holidayTurkeyResident];
 if(!route)return;
 const talking=g.players.some(p=>p.ui?.holidayNpc===actor.holidayTurkeyResident&&Math.hypot(p.x-actor.x,p.y-actor.y)<95);
 const state=actor.turkeyRoutine??={index:0,wait:3};
 actor.moving=false;
 if(talking)return;
 const [anchorX,anchorY,activity]=route[state.index];
 const {x,y}=holidayWorldPoint(room,{x:anchorX,y:anchorY});
 const dx=x-actor.x,dy=y-actor.y,distance=Math.hypot(dx,dy);
 if(distance>4){
  delete actor.holidayActivity;
  const motion=Math.min(distance,32*dt),ux=dx/distance,uy=dy/distance;
  const paths=[[ux,uy],[Math.sign(ux),0],[0,Math.sign(uy)]];
  const direction=paths.find(([a,b])=>(a||b)&&!blocked(actor.x+a*motion,actor.y+b*motion,5));
  if(direction){
   actor.x+=direction[0]*motion;actor.y+=direction[1]*motion;
   actor.faceX=direction[0];actor.faceY=direction[1];actor.moving=true;actor.step=(actor.step||0)+motion*.21;
  }else{
   state.index=(state.index+1)%route.length;state.wait=3;
  }
  return;
 }
 actor.holidayActivity=activity;
 state.wait-=dt;
 if(state.wait<=0){state.index=(state.index+1)%route.length;state.wait=4+state.index*1.3;}
}

export function thanksgivingTurkeyPose(actor,time){
 const phase=time*3.4+(actor.x%13)*.23;
 if(actor.holidayActivity==='scratch')return {...actor,animationAction:'eat',poseTime:.32+Math.sin(phase)*.18};
 if(actor.holidayActivity==='preen')return {...actor,animationAction:'idle',faceX:Math.sin(phase*.34)*.7};
 if(actor.holidayActivity==='inspect')return {...actor,animationAction:'idle',faceX:Math.sin(phase*.28)};
 return actor;
}

