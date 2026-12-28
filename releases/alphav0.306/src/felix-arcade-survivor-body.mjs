/** Local foot-plane bodies for Midnight Hunt. Wall sweeps still use their
 * narrower navigation footprints. The player has a five-pixel combat radius;
 * enemy radii are the same authored values used by hit checks. */
export const HUNT_PLAYER_BODY_RADIUS=5;
export const huntBodyRadius=e=>Math.max(4,Number(e?.def?.r??e?.r)||5);
export const huntContactRadius=e=>HUNT_PLAYER_BODY_RADIUS+huntBodyRadius(e);
export function clipHuntBodyMotion(x,y,tx,ty,cx,cy,r){
 const dx=tx-x,dy=ty-y,px=x-cx,py=y-cy,start=px*px+py*py,a=dx*dx+dy*dy,rr=r*r;
 if(a<1e-12)return {x,y};
 const dot=px*dx+py*dy;
 // Imported overlaps can always escape or slide away, never deepen or
 // cross the other body's center. A contact-point tangent is not blocked.
 if(start<=rr+1e-6)return dot>=-1e-7?{x:tx,y:ty}:{x,y};
 if(dot>=0)return {x:tx,y:ty};
 if(Math.abs(px)>r+Math.abs(dx)||Math.abs(py)>r+Math.abs(dy))return {x:tx,y:ty};
 const det=dot*dot-a*(start-rr);if(det<=1e-10)return {x:tx,y:ty};
 const t=(-dot-Math.sqrt(det))/a;if(t<0||t>=1)return {x:tx,y:ty};
 const safe=Math.max(0,t-1e-5);return {x:x+dx*safe,y:y+dy*safe};
}
