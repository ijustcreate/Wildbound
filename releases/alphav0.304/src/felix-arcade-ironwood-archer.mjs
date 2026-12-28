/** Original skeletal bowman. Simulation and sprite share a readable wind-up. */
export const IRONWOOD_ARCHER=Object.freeze({name:'BONE ARCHER',hp:34,speed:28,dmg:8,wind:.66,reach:138,score:145,scale:1.5,style:'ranged'});
export function ironwoodArcherMove(e,p,left,right){
 const dx=p.x-e.x,dy=p.y-e.y,dist=Math.abs(dx),side=Math.sign(dx)||e.dir||1;
 // Backstep only when space exists; if cornered, fire instead of running forever.
 const retreat=dist<57&&Math.abs(dy)<23&&(side>0?e.x>left+8:e.x<right-8);
 const approach=dist>114||Math.abs(dy)>20;
 let x=retreat?-side:dist>114?side:0,y=Math.abs(dy)>8?Math.sign(dy):0;
 if(retreat)y=Math.abs(dy)>9?Math.sign(dy)*.35:0;
 const len=Math.max(1,Math.hypot(x,y));return {x:x/len,y:y/len,fire:!retreat&&!approach&&Math.abs(dy)<=20};
}
export function ironwoodArcherArrow(e){
 const dx=e.targetX-e.x,dy=e.targetY-e.y,len=Math.hypot(dx,dy)||1,dir=Math.sign(dx)||e.dir;
 return {x:e.x+dir*10,y:e.y,vx:dx/len*151,vy:dy/len*151,life:1.25,damage:IRONWOOD_ARCHER.dmg,color:'#e1c18c',style:'enemy-arrow'};
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function drawIronwoodArcher(ctx,{actor,x,y,scale=1.5,flash=false,dead=false}){
 const dir=actor.dir||1,p=actor.phase,wind=p==='windup'?clamp(1-(actor.timer||0)/IRONWOOD_ARCHER.wind,0,1):0,shoot=p==='strike';
 const gait=actor.moving?Math.round(Math.sin(actor.anim*22)*3):0,bob=actor.moving?Math.abs(gait)%2:0;
 const outline='#322c34',bone=flash?'#fff5d8':'#c8c1a8',lit='#eee2b9',cloth='#53685a',shade='#3d5048',wood='#8b6044',gold='#c69a68';
 const rect=(xx,yy,w,h,c)=>{ctx.fillStyle=c;let x1=x+dir*xx*scale,x2=x+dir*(xx+w)*scale,y1=y+yy*scale,y2=y+(yy+h)*scale;ctx.fillRect(Math.round(Math.min(x1,x2)),Math.round(y1),Math.max(1,Math.round(Math.abs(x2-x1))),Math.max(1,Math.round(y2-y1)));};
 const stroke=(a,b,c,d,col,w=1)=>{const n=Math.max(Math.abs(c-a),Math.abs(d-b),1)*2;for(let i=0;i<=n;i++)rect(Math.round(a+(c-a)*i/n),Math.round(b+(d-b)*i/n),w,w,col);};
 if(dead){rect(-11,-3,23,3,outline);rect(-10,-4,7,2,bone);rect(-1,-5,8,3,cloth);rect(8,-6,5,5,bone);stroke(-12,-5,3,-2,wood);return true;}
 // Quiver and cape sit behind spine; the ivory skull and limbs read at native size.
 rect(-8,-19+bob,4,13,outline);rect(-7,-18+bob,3,11,wood);rect(-7,-23+bob,1,5,lit);rect(-5,-22+bob,1,5,lit);
 rect(-6,-17+bob,10,11,outline);rect(-5,-16+bob,8,9,cloth);rect(-4,-15+bob,5,2,'#718875');rect(-5,-9+bob,8,3,shade);
 rect(-4,-25+bob,10,9,outline);rect(-3,-24+bob,8,7,bone);rect(-2,-24+bob,5,2,lit);rect(3,-21+bob,2,2,outline);rect(1,-19+bob,5,1,'#706e63');rect(2,-18+bob,3,1,lit);
 rect(-5,-26+bob,10,2,shade);rect(-4,-27+bob,6,1,cloth);
 // Two jointed ivory legs, stable ground contact.
 stroke(-3,-6, -3-gait,-2,outline,3);stroke(-3,-6,-3-gait,-2,bone,1);rect(-4-gait,-2,5,2,outline);rect(-4-gait,-2,4,1,bone);
 stroke(2,-6,2+gait,-2,outline,3);stroke(2,-6,2+gait,-2,bone,1);rect(1+gait,-2,5,2,outline);rect(1+gait,-2,4,1,bone);
 const hold=p==='windup'||shoot,arm=hold?8:5,armY=hold?-15+bob:-11+bob;
 // Bow hand forward, rear draw hand visibly pulls string near face.
 stroke(1,-15+bob,arm,armY,outline,3);stroke(1,-15+bob,arm,armY,bone,2);
 const pull=hold?Math.round(4+wind*6):1,back=arm-pull;
 stroke(-3,-15+bob,back,armY-1,outline,3);stroke(-3,-15+bob,back,armY-1,bone,2);
 const tip=arm-2, belly=arm+3;
 stroke(tip,armY-8,belly,armY-4,outline,2);stroke(belly,armY-4,belly,armY+4,outline,2);stroke(belly,armY+4,tip,armY+8,outline,2);
 stroke(tip,armY-8,belly,armY-4,gold);stroke(belly,armY-4,belly,armY+4,wood);stroke(belly,armY+4,tip,armY+8,gold);
 const knot=hold&&!shoot?back:tip;
 stroke(tip,armY-8,knot,armY,'#d2d5bd');stroke(knot,armY,tip,armY+8,'#c2cab8');
 if(p==='windup'){stroke(back-2,armY,belly+3,armY,'#d9b983');rect(belly+2,armY-1,2,3,'#fff0c9');}
 return true;
}
