// Midnight Hunt individual horde tactics, original deterministic geometry.
// One stable hash per actor object (and seed); no stochastic per-tick picks
// or global list scans. UID/seed reconstruct the same profile on Continue.
const profiles=new WeakMap();
function hash(seed,uid,salt){let n=(Math.imul((uid>>>0)^salt,0x9e3779b1)^(seed>>>0))>>>0;n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97);return (n^(n>>>15))>>>0;}
const unit=(seed,uid,salt)=>hash(seed,uid,salt)/4294967296;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function huntEnemyTactics(e,seed){let v=profiles.get(e);if(v?.seed===seed)return v;
 const uid=e.uid||0,id=e.id,mini=e.mini||id==='beholder',side=hash(seed,uid,0x404841)&1?1:-1,role=mini?'boss':id==='ghost'?['direct','lead','flank'][hash(seed,uid,0xaed134)%3]:id==='spider'?'intercept':id==='skeleton'?'flank':id==='skeleton_archer'?'kite':id==='bat'?'direct':'native';
 v=Object.freeze({seed,role,side,speed:mini?1:.94+unit(seed,uid,0x0f3451)*.12,range:66+unit(seed,uid,0x8d5d1b)*14,lead:.40+unit(seed,uid,0x893f13)*.17});profiles.set(e,v);return v;
}
function normalized(x,y,dx,dy){const d=Math.hypot(x,y);if(d>.001)return {x:x/d,y:y/d};const old=Math.hypot(dx,dy)||1;return {x:dx/old,y:dy/old};}
/** A target offset uses actual previous integration movement, not raw input
 *  or guessed future button state. At contact all melee roles converge. */
export function huntPursuit(tactic,dx,dy,vx,vy,kind){
 const d=Math.hypot(dx,dy)||1,u=dx/d,v=dy/d,close=clamp((d-20)/36,0,1),moving=Math.hypot(vx,vy),role=tactic.role;
 if(role==='direct'||role==='native'||role==='boss'||role==='kite'||close===0)return {x:u,y:v};
 let ax=dx,ay=dy;
 if(role==='lead'||role==='intercept'){
  const cap=kind==='spider'?22:31,horizon=kind==='spider'?Math.min(.35,d/100):Math.min(tactic.lead,d/80),m=Math.min(horizon,cap/Math.max(1,moving))*close;
  ax+=vx*m;ay+=vy*m;
 }else if(role==='flank'){
  const px=moving>5?-vy/moving:-v,py=moving>5?vx/moving:u,offset=(kind==='skeleton'?15:27)*close*tactic.side;
  ax+=px*offset;ay+=py*offset;
 }
 return normalized(ax,ay,dx,dy);
}
export function huntArcherSteer(tactic,dx,dy){const d=Math.hypot(dx,dy)||1,u=dx/d,v=dy/d,r=tactic.range;
 if(d<r-13)return {x:-u,y:-v,speed:.83};
 if(d<r+11)return {x:-v*tactic.side,y:u*tactic.side,speed:.44};
 return {x:u,y:v,speed:1};
}
export function huntSkeletonGear(id,wave,uid,seed,mini=false){if(id!=='skeleton'||mini||wave<3)return undefined;
 const r=unit(seed,uid,0xf514d1),helmet=wave>=5?Math.min(.18,.07+(wave-5)*.015):0,sword=Math.min(.24,.12+(wave-3)*.012);
 return r<helmet?'helmet':r<helmet+sword?'sword':undefined;
}
export function huntSkeletonHp(base,gear){return gear==='helmet'?Math.round(base*1.30):base;}
export function huntMeleeDamage(base,e){return e.huntGear==='sword'?Math.max(base+1,Math.round(base*1.25)):base;}
export function validHuntSkeletonGear(e){return e.huntGear==null||e.id==='skeleton'&&!e.mini&&['sword','helmet'].includes(e.huntGear);}
