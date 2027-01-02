import {TUNNEL_ARCHIVE_HEARTH_PLAN as placement} from './tunnel-library-layout.mjs';
import {flooFireTint} from './digital-floo.mjs';
import {drawFlooHearth} from './floo-art.mjs';

// Same permanent Floo destination, now seated against the central back wall.
// Approach and arrival are both on the open floor in front of the flame.
export const TUNNEL_LIBRARY_HEARTH=Object.freeze({
 id:'hogwarts-tunnel-library',name:'The Hidden Library',room:'hogwarts-tunnel',
 x:(placement.x-144)*1.5,y:placement.y*1.5,approach:Object.freeze({x:(placement.x-144)*1.5,y:placement.y*1.5+15}),landing:Object.freeze({x:(placement.x-144)*1.5,y:placement.y*1.5+31}),
});

export function tunnelLibraryHearthSubject(g,bounds){
 const h=TUNNEL_LIBRARY_HEARTH;
 if(bounds&&(h.x+30<bounds.left||h.x-30>bounds.right||h.y+8<bounds.top||h.y-90>bounds.bottom))return [];
 const t=g.trainTest,green=flooFireTint(g,h.id);
 const lit=t.hearthLit?.[h.id]!==false;
 // The stock stone arch is used directly; it shares the native Floo flame,
 // threshold proportions and interaction language of the other fireplaces.
 return [{depth:h.y,paint(c){
  c.save();c.translate(h.x,h.y);
  drawFlooHearth(c,t.time,green,true,lit);
  c.restore();
 }}];
}