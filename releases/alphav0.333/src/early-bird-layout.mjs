// Native geometry of revised Early Bird. Keep row-0 seat IDs and safely
// migrate removed row-1 identities from the earlier source-only candidate.
export function earlyBirdLayout(X,Y){
 const x=X(29),y=Y(304),tables=[],seats=[],legacySeats=[];
 for(const [row,dy] of [[0,35],[1,88]])for(const side of [-1,1])for(const s of [-1,1])
  legacySeats.push({id:'early-bird:'+row+':'+side+':'+s,x:x+side*84+s*31,y:y+dy+3,approach:{x:x+side*84+s*31,y:y+dy+23}});
 for(const side of [-1,1]){
  const id='early-bird:0:'+side,cx=x+side*105,cy=y+55;
  const t={id,x:cx,y:cy,umbrella:true,service:{x:cx,y:cy+21}};tables.push(t);
  for(const s of [-1,1]){
   const sx=cx+s*34;
   seats.push({id:id+':'+s,cafe:true,table:id,side:s,x:sx,y:cy+3,base:cy+3,approach:{x:sx,y:cy+24},faceX:-s,faceY:0});
  }
 }
 const planters=[[-174,105],[-149,114],[149,114],[174,105],[279,106]].map(([dx,dy])=>({x:x+dx,y:y+dy,w:15,h:18}));
 const lamps=[-179,179].map(dx=>({x:x+dx,y:y+2}));
 const stage={x:x+238,y:y+23,w:94,h:98,z:8,front:y+72,top:y-26,steps:18,entryHalf:25};
 return {x,y,door:{x,y:y+15},building:{x,y:y-104,w:308,h:208},tables,seats,legacySeats,planters,lamps,stage};
}
const near=(x,y,o,rx,ry,r)=>((x-o.x)/(rx+r))**2+((y-o.y)/(ry+r))**2<1;
export function earlyBirdStageHeight(layout,x,y){
 const s=layout.stage,dx=Math.abs(x-s.x);
 if(dx<=s.w/2&&y>=s.top&&y<=s.front)return s.z;
 if(dx<=s.entryHalf&&y>s.front&&y<=s.front+s.steps)return s.z*(1-(y-s.front)/s.steps);
 return 0;
}
export function earlyBirdBlocked(layout,x,y,r=0,actor,height=0){
 const b=layout.building;
 if(Math.abs(x-b.x)<b.w/2+r&&Math.abs(y-b.y)<b.h/2+r)return true;
 if(layout.tables.some(t=>near(x,y,t,17,10,r)))return true;
 if(layout.seats.some(s=>s.id!==actor?.courtSeat&&near(x,y,s,6,6,r)))return true;
 if(layout.planters.some(p=>Math.abs(x-p.x)<p.w/2+r&&Math.abs(y-p.y)<p.h/2+r)||layout.lamps.some(p=>near(x,y,p,5,5,r)))return true;
 const s=layout.stage,dx=Math.abs(x-s.x),half=s.w/2;
 // Low raised stage: walk up the broad front steps, or jump over side/back lip.
 if(height<10&&dx<half+r&&y>s.top-r&&y<s.front+r){
  if(y<s.top+3+r||dx>half-3-r||y>s.front-3-r&&dx>s.entryHalf-r)return true;
 }
 return false;
}
export function earlyBirdSeatAt(layout,g,p){
 let best=34,seat;
 for(const s of layout.seats){
  if(g.players.some(q=>q.courtSeat===s.id&&q!==p))continue;
  const d=Math.hypot(p.x-s.approach.x,p.y-s.approach.y);
  if(d<best){best=d;seat=s;}
 }
 return seat;
}
// One-time migration for explorers saved on grass that the widened building
// now occupies. No arbitrary pose change, and no vehicle/profile traversal.
export function recoverEarlyBirdFooting(layout,g,p,blocked){
 if(!p||p.room||p.mapleWest||p.vehicleId||p.trainRide||p.disconnected||p.courtSeat||p.hp<=0)return false;
 if(Math.abs(p.x-layout.x)>340||Math.abs(p.y-layout.y)>260||!earlyBirdBlocked(layout,p.x,p.y,8,p))return false;
 const b=layout.building,oldBuilding=Math.abs(p.x-layout.x)<106&&p.y>layout.y-148&&p.y<layout.y+8;
 if(oldBuilding)return false;
 const options=[{x:b.x-b.w/2-14,y:p.y},{x:b.x+b.w/2+14,y:p.y},{x:p.x,y:b.y-b.h/2-14},{x:p.x,y:b.y+b.h/2+14}];
 for(const r of [14,26,40,60])for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]])options.push({x:p.x+dx*r,y:p.y+dy*r});
 options.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
 const dest=options.find(o=>!blocked(o.x,o.y)&&!g.players.some(q=>q!==p&&Math.hypot(q.x-o.x,q.y-o.y)<16));
 if(!dest)return false;Object.assign(p,{...dest,trainGround:0,groundHeight:0});return true;
}
export function reconcileEarlyBirdSeat(layout,g,p,blocked){
 const id=p.courtSeat;if(typeof id!=='string'||!id.startsWith('early-bird:'))return;
 const current=layout.seats.find(s=>s.id===id),legacy=layout.legacySeats.find(s=>s.id===id);
 if(current&&Math.hypot(p.x-current.x,p.y-current.y)<=6)return;
 // Only a real older seat location is migrated. Stale unrelated positions
 // are never teleported. A moved retained seat is reused if unoccupied.
 if(!legacy||Math.hypot(p.x-legacy.x,p.y-legacy.y)>7){delete p.courtSeat;return;}
 if(current&&!g.players.some(q=>q!==p&&q.courtSeat===id&&Math.hypot(q.x-current.x,q.y-current.y)<7)){
  Object.assign(p,{x:current.x,y:current.y,faceX:current.faceX,faceY:0});return;
 }
 const options=[legacy.approach,{x:layout.x,y:layout.y+110},{x:layout.x+40,y:layout.y+115},{x:layout.x-40,y:layout.y+115},layout.door];
 const good=options.find(o=>!blocked(o.x,o.y)&&!g.players.some(q=>q!==p&&Math.hypot(q.x-o.x,q.y-o.y)<16));
 if(good)Object.assign(p,good);
 delete p.courtSeat;
}
