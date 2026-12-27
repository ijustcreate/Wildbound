/** Original side-profile Ironwood werewolf. Reuses the native Alpine coat ramp,
 * with a hunched top line, narrow waist, digitigrade legs and distinct muzzle. */
const O='#342a3d',S='#47516c',M='#7986a0',H='#b3b8b1',F='#e6dfba',E='#f8c267';
function box(c,x,y,w,h,col){if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))}}
function poly(c,p,col){for(let y=Math.floor(Math.min(...p.map(q=>q[1])));y<Math.ceil(Math.max(...p.map(q=>q[1])));y++){const xx=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if((a[1]<=y+.5&&b[1]>y+.5)||(b[1]<=y+.5&&a[1]>y+.5))xx.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]))}xx.sort((a,b)=>a-b);for(let i=0;i+1<xx.length;i+=2){const x=Math.ceil(xx[i]-.5);box(c,x,y,Math.ceil(xx[i+1]-.5)-x,1,col)}}}
function line(c,a,b,col,w=1){let [x,y]=a.map(Math.round),[x2,y2]=b.map(Math.round);const dx=Math.abs(x2-x),dy=-Math.abs(y2-y),sx=x<x2?1:-1,sy=y<y2?1:-1;let e=dx+dy;for(;;){box(c,x-Math.floor(w/2),y-Math.floor(w/2),w,w,col);if(x===x2&&y===y2)break;const z=2*e;if(z>=dy){e+=dy;x+=sx}if(z<=dx){e+=dx;y+=sy}}}
function limb(c,a,b,d,far){line(c,a,b,O,4);line(c,b,d,O,3);line(c,a,b,far?S:M,2);line(c,b,d,far?S:H,1)}
export function drawIronwoodWerewolf(c,x,y,dir,scale,pose,flash=false){
 const phase=pose.phase,frame=Math.floor(pose.frame||0)%4,walking=pose.action==='walk',wind=phase==='windup',strike=phase==='strike',rest=phase==='recover';
 const gait=walking?[[-3,3],[0,4],[3,-3],[4,0]][frame]:[-2,3];
 const crouch=wind?2+Math.round((pose.t||0)*2):rest?2:0,lean=strike?2:wind?-1:0,bob=walking?[0,1,0,1][frame]:0;
 const bx=lean,by=crouch+bob,hip=[bx-2,-8+by],shoulder=[bx+1,-17+by],neck=[bx+5,-18+by];
 c.save();c.translate(Math.round(x),Math.round(y));c.scale((dir<0?-1:1)*scale*(strike?.86:.74),scale);if(flash&&typeof c.filter==='string')c.filter='brightness(1.55) saturate(.75)';
 // Back tail and far digitigrade leg, then the far clawed arm.
 poly(c,[[bx-3,-10+by],[bx-8,-12+by],[bx-11,-14+by],[bx-10,-10+by],[bx-6,-8+by],[bx-3,-7+by]],O);
 line(c,[bx-4,-9+by],[bx-9,-11+by],S,2);
 limb(c,hip,[gait[0]-1,-5],[gait[0]-3,-2],true);box(c,gait[0]-4,-2,5,2,O);box(c,gait[0]-3,-2,3,1,S);
 const farClaw=strike?[bx+12,-13+by]:wind?[bx+5,-11+by]:[bx-2-(walking?gait[0]:0),-10+by];
 limb(c,[shoulder[0]-2,shoulder[1]],[bx-3,-13+by],farClaw,true);box(c,farClaw[0],farClaw[1],2,2,H);
 // Sloping scruff to chest, tapered waist to low haunch (no rectangular trunk).
 poly(c,[[bx-5,-18+by],[bx-2,-20+by],[bx+3,-19+by],[bx+7,-15+by],[bx+5,-11+by],[bx+1,-9+by],[bx+2,-7+by],[bx-3,-6+by],[bx-5,-10+by],[bx-6,-14+by]],O);
 poly(c,[[bx-4,-17+by],[bx-2,-19+by],[bx+2,-18+by],[bx+5,-15+by],[bx+4,-11+by],[bx,-10+by],[bx+1,-8+by],[bx-2,-7+by],[bx-4,-11+by]],M);
 poly(c,[[bx+1,-17+by],[bx+4,-15+by],[bx+3,-12+by],[bx,-10+by],[bx-1,-12+by]],H);
 line(c,[bx-4,-17+by],[bx-3,-13+by],S,1);box(c,bx-3,-19+by,2,1,H);
 // Strong hock bends back, then articulated foot comes forward to the ground.
 limb(c,[hip[0]+2,hip[1]],[gait[1]+1,-5+(strike?-2:0)],[gait[1]-1,-2],false);box(c,gait[1]-2,-2,5,2,O);box(c,gait[1]-1,-2,3,1,M);box(c,gait[1]+2,-1,1,1,F);
 // Elongated wolf muzzle, upright tipped ear and a small amber eye.
 const hx=neck[0],hy=neck[1];poly(c,[[hx-3,hy-3],[hx-2,hy-7],[hx,hy-4],[hx+2,hy-6],[hx+3,hy-3],[hx+5,hy-1],[hx+8,hy],[hx+8,hy+2],[hx+4,hy+3],[hx+2,hy+2],[hx-2,hy+1]],O);
 poly(c,[[hx-2,hy-3],[hx-2,hy-5],[hx,hy-3],[hx+2,hy-4],[hx+3,hy-2],[hx+5,hy],[hx+7,hy+1],[hx+4,hy+2],[hx+1,hy+1],[hx-1,hy]],M);
 box(c,hx-2,hy-4,1,2,H);box(c,hx+1,hy-2,2,1,S);box(c,hx+2,hy-1,1,1,E);box(c,hx+6,hy,2,1,O);box(c,hx+3,hy+1,3,1,H);box(c,hx+5,hy+2,1,1,F);
 // Near shoulder and tapered long forearm overlap the chest, claw tips curve down.
 const elbow=strike?[bx+6,-15+by]:wind?[bx-1,-13+by]:[bx+2,-12+by];const hand=strike?[bx+12,-12+by]:wind?[bx+4,-10+by]:[bx+4+(walking?gait[0]:0),-8+by];
 limb(c,shoulder,elbow,hand,false);box(c,hand[0]-1,hand[1]-1,3,3,O);box(c,hand[0],hand[1]-1,2,2,H);box(c,hand[0]+1,hand[1]+1,1,1,F);
 c.restore();return true;
}
