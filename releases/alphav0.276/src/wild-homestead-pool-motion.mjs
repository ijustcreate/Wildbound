import {wildHomesteadPoolAt} from './wild-homestead-layout.mjs';
import {emitGameplayFx} from './gameplay-fx.mjs';
import {wildHomesteadDivingBoard} from './wild-homestead-pool-board.mjs';

const dives=new WeakMap();
const withinPool=(pool,p)=>p.x>=pool.x&&p.x<pool.x+pool.w&&p.y>=pool.y&&p.y<pool.y+pool.h;

export function homesteadSpringboardAt(design,x,y){
 const board=wildHomesteadDivingBoard(design);
 return board&&x>=board.baseX-2&&x<=board.tipX+4&&Math.abs(y-board.y)<=board.halfWidth+5?board:null;
}

export function homesteadSpringboardSupport(design,p){
 if(!p.divingBoardSupport||p.room||p.swimming||p.vehicleId||p.trainRide||p.pirateRide||p.wingHover||p.broomMount)return null;
 const board=homesteadSpringboardAt(design,p.x,p.y);
 return board?.id===p.divingBoardSupport?board:null;
}

export function syncHomesteadSpringboard(design,p,previous){
 if(p.divingBoardSupport&&homesteadSpringboardSupport(design,p))return;
 delete p.divingBoardSupport;
 if(p.room||p.swimming||p.vehicleId||p.trainRide||p.pirateRide||p.wingHover||p.broomMount)return;
 const board=homesteadSpringboardAt(design,p.x,p.y);
 if(!board)return;
 const fromBank=previous.x<=board.pool.x&&Math.abs(previous.y-board.y)<=board.halfWidth+5;
 if(p.jumpHeight>=board.height||(!p.jumpHeight&&fromBank)){
  p.divingBoardSupport=board.id;
  if(!p.jumpHeight)p.groundHeight=board.height;
 }
}

export function springboardForTakeoff(design,p){
 const board=homesteadSpringboardSupport(design,p);
 return board&&!p.jumpHeight&&p.x>=board.tipX-23?board:null;
}

export function launchHomesteadDive(g,p,board,mx,my){
 const t=g.trainTest,strength=.75+.25*Math.min(1,Math.max(0,(p.x-board.tipX+23)/23));
 const speed=p.jumpVelocity+23+14*strength;
 p.jumpVelocity=speed;p.jumpLaunchVelocity=speed;
 p.jumpAirVX=Math.max(162,mx*164);p.jumpAirVY=my*95;p.jumpMoveInitialized=true;
 dives.set(p,{board,strength,startedAt:t.time});
 t.divingBoardBounce={id:board.id,startedAt:t.time,strength};
 g.onSound?.('poolBoardBoing',p);
}

export function finishHomesteadDive(g,p,previous){
 const dive=dives.get(p);
 if(!dive){
  if(previous?.jumpHeight>0&&!p.jumpHeight&&p.swimming&&wildHomesteadPoolAt(g.trainTest.design,p.x,p.y)){
   emitGameplayFx(g,'splash',p,{particle:'jump-splash',life:1,waterEntry:true,scale:.73,waterImpact:.68});
   g.onSound?.('splash',p);return true;
  }
  return false;
 }
 const t=g.trainTest;
 if(t.time-dive.startedAt<3&&p.jumpHeight>0&&!p.vehicleId&&!t.design.activeRoom)return;
 dives.delete(p);
 if(p.jumpHeight>0||!p.swimming||!withinPool(dive.board.pool,p))return;
 emitGameplayFx(g,'splash',p,{particle:'jump-splash',life:1,waterEntry:true,scale:.9*(1.53+dive.strength*.28),waterImpact:.9*(1.34+dive.strength*.33)});
 g.onSound?.('poolDiveSplash',p);return true;
}
