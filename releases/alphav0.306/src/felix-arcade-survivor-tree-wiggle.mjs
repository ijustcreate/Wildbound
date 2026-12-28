// Visual-only, transient native canopy flex. The terrain coordinates and its
// collision index remain untouched; a wave's leading edge starts the flex.
const MAX_ACTIVE=64, APPROACH=13, EXIT=18, TICK=.075;
export function createHuntTreeWiggle(query,eligible){
 const active=new Map(),contact=new Set();let next=0;
 function expire(now){for(const [v,s] of active)if(now>=s.end)active.delete(v);}
 function trigger(v,start,duration,amplitude,sign){
  const old=active.get(v);if(old&&old.end>start&&old.amplitude>amplitude)return;
  if(!old&&active.size>=MAX_ACTIVE)return;
  active.set(v,{start,end:start+duration,duration,amplitude,sign});
 }
 const near=(x,y,r)=>query(x-r,y-r,x+r,y+r).filter(eligible);
 return Object.freeze({
  approach(x,y,dx,dy,now){
   if(now<next)return;next=now+TICK;expire(now);
   for(const v of contact)if(Math.hypot(x-v.x,y-v.y)>EXIT)contact.delete(v);
   if(Math.hypot(dx,dy)<.01)return;
   for(const v of near(x,y,APPROACH))if(Math.hypot(x-v.x,y-v.y)<=APPROACH&&!contact.has(v)){
    contact.add(v);trigger(v,now,.50,2,Math.sign(v.x-x)||Math.sign(dx)||1);
   }
  },
  shock(x,y,r,duration,now){
   if(!Number.isFinite(r)||r<=0)return;expire(now);
   for(const v of near(x,y,r)){
    const d=Math.hypot(v.x-x,v.y-y);if(d>r)continue;
    const arrival=Math.max(0,(d/r-.34)/.66)*duration;
    const strength=2.0+2.0*(1-d/r);trigger(v,now+arrival,.52,strength,Math.sign(v.x-x)||1);
   }
  },
  offset(v,now){const s=active.get(v);if(!s||now<s.start||now>=s.end)return 0;
   const t=(now-s.start)/s.duration, envelope=(1-t)**1.5;
   return Math.round(s.sign*s.amplitude*Math.sin(t*Math.PI*4.5)*envelope);
  },
  draw(c,v,x,y,height,now,paint){const n=this.offset(v,now);
   if(!n||!c.save||!c.transform){paint();return;}
   const shear=-n/Math.max(1,height);c.save();try{
    // Shear around the fixed trunk anchor; crown moves, root base does not.
    c.transform(1,0,shear,1,-shear*y,0);paint();
   }finally{c.restore();}
  },
  inspect(now){expire(now);return [...active].map(([v,s])=>({x:v.x,y:v.y,start:s.start,end:s.end,offset:this.offset(v,now)}));},
  reset(){active.clear();contact.clear();next=0;}
 });
}
