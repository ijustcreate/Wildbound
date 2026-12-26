import {drawFlooHearth} from './floo-art.mjs';

// Local tunnel coordinates (plan x=1468, y=214 at 1.5x).
// The west side of the archive remains clear of its shelves and south entrance.
export const TUNNEL_LIBRARY_HEARTH=Object.freeze({
 id:'hogwarts-tunnel-library',name:'The Hidden Library',room:'hogwarts-tunnel',
 x:1986,y:321,approach:Object.freeze({x:1986,y:332}),landing:Object.freeze({x:1986,y:350}),
});

export function tunnelLibraryHearthSubject(g,bounds){
 const h=TUNNEL_LIBRARY_HEARTH;
 if(bounds&&(h.x+30<bounds.left||h.x-30>bounds.right||h.y+8<bounds.top||h.y-90>bounds.bottom))return [];
 const t=g.trainTest,green=t.flooTransfer?.from.id===h.id||t.flooGlow?.id===h.id&&t.flooGlow.until>t.time;
 const lit=t.hearthLit?.[h.id]!==false;
 // The stock stone arch is used directly; it shares the native Floo flame,
 // threshold proportions and interaction language of the other fireplaces.
 return [{depth:h.y,paint(c){
  c.save();c.translate(h.x,h.y);
  drawFlooHearth(c,t.time,green,true,lit);
  c.restore();
 }}];
}