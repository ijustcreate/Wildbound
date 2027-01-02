// A shared world-space 2D contour. Four adjacent 32-unit cell centres are
// the topology; the boundary curves between them instead of tracing a grid.
// Stable at stream seams and tile centres, with a tiny mineral-chip offset.
const mix=(a,b,t)=>a+(b-a)*t;
export function hollowdeepContourDistance(x,y,openAt){
 const cx=Math.floor((x-16)/32),cy=Math.floor((y-16)/32),u=(x-cx*32-16)/32,v=(y-cy*32-16)/32;
 const a=!!openAt(cx,cy),b=!!openAt(cx+1,cy),c=!!openAt(cx,cy+1),d=!!openAt(cx+1,cy+1);
 if(a===b&&a===c&&a===d)return a?-16:16;
 const raw=mix(mix(a?-16:16,b?-16:16,u),mix(c?-16:16,d?-16:16,u),v);
 const ripple=2.1*Math.sin(x*.083+y*.047)+1.4*Math.cos(x*.157-y*.102)+.8*Math.sin(x*.241+y*.17);
 // A checkerboard saddle never creates a hair-thin diagonal shortcut.
 const saddle=a===d&&b===c&&a!==b?3:0;
 return raw+(ripple+saddle)*(1-Math.min(1,Math.abs(raw)/16));
}
