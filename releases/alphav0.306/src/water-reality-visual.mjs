// The raw scene is captured before the Twilight grade. Paint ordinary water in the
// Dreamember windows *before* that capture; the existing restore mask supplies the
// soft perimeter. Clip in world coordinates, not by the caster's realm or position.
import {dreamRealmSources} from './iri-dream.mjs';
export const waterVoid=(g,e)=>g?.trainTest?.activeTwilightReality===true||e?.twilightReality===true;
export function waterDreamSources(g,owners){
 if(!g?.trainTest?.design?.wildLands||!g.trainTest.activeTwilightReality)return [];
 return dreamRealmSources(g,(g.players||[]).filter(p=>!owners?.length||owners.includes(p.id)));
}
function intersect(poly,axis,edge,sign){
 const result=[];for(let i=0;i<poly.length;i++){
  const a=poly[(i+poly.length-1)%poly.length],b=poly[i],inside=p=>(p[axis]-edge)*sign>=0;
  if(inside(a)!==inside(b)){const t=(edge-a[axis])/(b[axis]-a[axis]);result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
  if(inside(b))result.push(b);
 }return result;
}
function outline(c,s){
 if(!s.clip){c.moveTo(s.x+s.radius,s.y);c.arc(s.x,s.y,s.radius,0,Math.PI*2);c.closePath();return;}
 let points=Array.from({length:80},(_,i)=>[s.x+s.radius*Math.cos(i*Math.PI/40),s.y+s.radius*Math.sin(i*Math.PI/40)]);
 const b=s.clip;for(const [axis,edge,sign] of [[0,b.x,1],[0,b.x+b.w,-1],[1,b.y,1],[1,b.y+b.h,-1]])points=intersect(points,axis,edge,sign);
 if(points.length){points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
}
export function waterSourceContains(s,x,y){
 return (!s.clip||x>=s.clip.x&&x<=s.clip.x+s.clip.w&&y>=s.clip.y&&y<=s.clip.y+s.clip.h)&&Math.hypot(x-s.x,y-s.y)<=s.radius;
}
export function paintWaterRealities(c,voidRealm,sources,bounds,paint){
 if(!voidRealm)return paint(false);
 const [x,y,w,h]=bounds;
 const lights=(sources||[]).filter(s=>s.x+s.radius>=x&&s.x-s.radius<=x+w&&s.y+s.radius>=y&&s.y-s.radius<=y+h);
 if(!lights.length)return paint(true);
 function exclude(s){c.beginPath();c.rect(x-2,y-2,w+4,h+4);outline(c,s);c.clip('evenodd');}
 c.save();for(const s of lights)exclude(s);paint(true);c.restore();
 // Non-overlapping source clips preserve opacity even with several lanterns.
 for(let i=0;i<lights.length;i++){c.save();for(let j=0;j<i;j++)exclude(lights[j]);c.beginPath();outline(c,lights[i]);c.clip();paint(false);c.restore();}
}
