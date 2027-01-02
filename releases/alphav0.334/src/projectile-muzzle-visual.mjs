// A visual launch anchor for ground-plane simulated projectiles. The
// authoritative x/y/z, velocity, collision, damage and lifetime remain intact.
export function attachProjectileMuzzle(shot,tip,span=48){
 if(!tip||!Number.isFinite(tip.x+tip.y+shot.x+shot.y))return shot;
 const dx=tip.x-shot.x,dy=tip.y-(shot.y-(shot.z||0));if(Math.hypot(dx,dy)>120)return shot;
 shot.visualMuzzle={x:shot.x,y:shot.y,dx,dy,span};return shot;
}
export function projectileMuzzleVisualPoint(shot){
 const p=shot.visualMuzzle,base={x:shot.x,y:shot.y-(shot.z||0)};if(!p||shot.stuck||shot.embedded)return base;
 const t=Math.max(0,Math.min(1,Math.hypot(shot.x-p.x,shot.y-p.y)/Math.max(1,p.span||48))),fade=1-t*t*(3-2*t);
 return {x:base.x+p.dx*fade,y:base.y+p.dy*fade};
}
