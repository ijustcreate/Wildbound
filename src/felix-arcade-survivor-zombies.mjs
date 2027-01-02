// Special zombies retain the existing native zombie animation atlas, loot rules,
// and stable ID. Variant metadata changes proportion, cadence, and role only.
export const HUNT_BLOAT_FUSE=1.05,HUNT_BLOAT_RADIUS=27,HUNT_POISON_TIME=1.65,HUNT_POISON_TICK=.62,HUNT_POISON_POOL_TIME=4.4,HUNT_SLIME_TRAIL_TIME=1.8;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function huntZombieVariant(seed,uid,enemies,x,y,wave){
 if(wave<2||enemies.filter(e=>!e.dead&&e.zombieVariant).length>=3||enemies.some(e=>!e.dead&&e.zombieVariant&&Math.hypot(e.x-x,e.y-y)<105))return null;
 const n=((Math.imul(uid,0x45d9f3b)^Math.imul(seed,2654435761))>>>0)%100;
 return n<12?'runner':wave>=3&&n<19?'bloated':null;
}
export function huntZombieDef(def,variant){
 if(def.id!=='zombie'||!variant)return def;
 return variant==='runner'?{...def,speed:def.speed*1.92,r:7,damage:6,hp:Math.round(def.hp*.68)}
 :{...def,speed:def.speed*.61,r:10,damage:8,hp:Math.round(def.hp*1.5)};
}
export function huntRunnerSteer(angle,beat){
 const a=angle+Math.sin(beat*9)*.24;
 return {x:Math.cos(a),y:Math.sin(a),surge:.85+Math.abs(Math.sin(beat*8.4))*.44};
}
export function huntPoisonApply(p){
 if(!p||p.hp<=0)return false;
 if(!(p.poison>0))p.poisonClock=HUNT_POISON_TICK;
 p.poison=HUNT_POISON_TIME;return true;
}
export function huntPoisonStep(p,dt,damage){
 if(!(p.poison>0))return false;
 p.poison=Math.max(0,p.poison-dt);p.poisonClock=Math.max(0,(p.poisonClock??HUNT_POISON_TICK)-dt);
 if(p.poisonClock<=0){p.poisonClock=HUNT_POISON_TICK;damage(2);return true;}
 return false;
}
export function huntPoisonHazard(x,y){
 return {kind:'poison',x,y,r:19,damage:2,t:HUNT_POISON_POOL_TIME,max:HUNT_POISON_POOL_TIME,active:true};
}
export function validHuntZombieVariant(e){
 return e.zombieVariant===undefined||e.zombieVariant===null||e.id==='zombie'&&!e.mini&&['runner','bloated'].includes(e.zombieVariant)&&
 (e.zombieVariant!=='bloated'||e.fuse===undefined||Number.isFinite(e.fuse)&&e.fuse>=0&&e.fuse<=HUNT_BLOAT_FUSE+1e-5);
}
export function validHuntPoison(p){
 return (p.poison===undefined||Number.isFinite(p.poison)&&p.poison>=0&&p.poison<=HUNT_POISON_TIME+1e-5)&&
 (p.poisonClock===undefined||Number.isFinite(p.poisonClock)&&p.poisonClock>=0&&p.poisonClock<=HUNT_POISON_TICK+1e-5);
}
export function drawHuntZombieVariant(c,e,x,y,base){
 if(!e.zombieVariant){base();return;}
 c.save();
 const sx=e.zombieVariant==='runner'?.78:1.32+(e.fuse>0?.25*(1-e.fuse/HUNT_BLOAT_FUSE)+Math.sin(e.age*28)*.07:0),sy=e.zombieVariant==='runner'?.93:1.05+(e.fuse>0?.15*(1-e.fuse/HUNT_BLOAT_FUSE):0);
 c.translate(Math.round(x),Math.round(y));c.scale(sx,sy);c.translate(-Math.round(x),-Math.round(y));
 if(!e.hit&&e.zombieVariant==='bloated')c.filter='sepia(.42) hue-rotate(37deg) saturate(1.3)';
 if(!e.hit&&e.zombieVariant==='runner')c.filter='sepia(.2) saturate(.78)';
 base();c.restore();
 if(e.zombieVariant==='bloated'&&e.fuse>0){
   c.save();c.fillStyle='#d9e88d';for(let i=0;i<4;i++){const a=e.age*5+i*1.57;c.fillRect(Math.round(x+Math.cos(a)*8),Math.round(y-12+Math.sin(a)*6),1+(i%2),2);}c.restore();
 }
}
export function drawHuntPoisonActor(c,p,x,y,base){
 if(!(p.poison>0)){base();return;}c.save();
 // Preserve the dark outline: hue/chroma transform, not a solid silhouette.
 c.filter='sepia(.82) hue-rotate(44deg) saturate(1.55)';base();c.restore();
 c.save();c.fillStyle='#a6d96e';const age=HUNT_POISON_TIME-p.poison;
 for(let i=0;i<3;i++){const a=age*2+i*2.1;c.fillRect(Math.round(x+Math.cos(a)*5),Math.round(y-24-i*2+Math.sin(a)*2),2,2);}c.restore();
}
export function drawHuntPoisonPool(c,h,x,y,time){
 const fade=clamp(h.t/.65,0,1),r=h.r;c.save();c.globalAlpha=fade;
 // Stepped, irregular puddle perimeter: stationary footprint, bubbling core.
 for(let yy=-r;yy<=r;yy+=2){const half=Math.round(Math.sqrt(Math.max(0,r*r-yy*yy))*(.91+.08*Math.sin(yy*2.5+h.x)));c.fillStyle='#35532c';c.fillRect(Math.round(x-half),Math.round(y+yy),half*2+1,2);const inner=Math.max(0,half-2);c.fillStyle='#638b40';c.fillRect(Math.round(x-inner),Math.round(y+yy),inner*2+1,2);}
 for(let i=0;i<9;i++){const a=i*2.399,rad=r*(.23+(i%3)*.22),bx=Math.round(x+Math.cos(a)*rad),by=Math.round(y+Math.sin(a)*rad+Math.sin(time*5+i)*2);c.fillStyle=i%3?'#b2d05c':'#d4e18b';c.fillRect(bx,by,2,2);}
 c.restore();
}
