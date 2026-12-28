// Each renderer's actual particle draw positions, in physical canvas pixels.
// No gameplay state is touched and render-frame storage stays weak/bounded.
const records=new WeakMap(),limit=128;
export function resetTwilightFireCoverage(c){if(c?.canvas)records.set(c.canvas,{fire:[],keep:[]});}
export function noteTwilightFireCoverage(c,x,y,rx,ry=rx,keep=false){
 if(!c?.canvas||!c.getTransform||!Number.isFinite(x+y+rx+ry)||rx<=0||ry<=0)return;
 const m=c.getTransform(),sx=m.a*x+m.c*y+m.e,sy=m.b*x+m.d*y+m.f,w=Math.abs(m.a)*rx+Math.abs(m.c)*ry,h=Math.abs(m.b)*rx+Math.abs(m.d)*ry;
 if(sx+w<0||sy+h<0||sx-w>c.canvas.width||sy-h>c.canvas.height)return;
 let list=records.get(c.canvas);if(!list)records.set(c.canvas,list={fire:[],keep:[]});
 const queue=keep?list.keep:list.fire;if(queue.length<limit)queue.push({left:sx-w,top:sy-h,right:sx+w,bottom:sy+h});
}
export function takeTwilightFireCoverage(c){
 const list=records.get(c?.canvas)||{fire:[],keep:[]};if(c?.canvas)records.delete(c.canvas);return list;
}
export function isOrdinaryFireParticle(id,effect){
 const key=typeof id==='string'?id:'';
 return /^(?:torch|fire|campfire-flame|campfire-embers|cinder-trail|game-torch|game-campfire)$/.test(key)||
  typeof effect?.pixelfx==='string'&&(effect.pixelfx.startsWith('fire/')||effect.pixelfx==='status/burning');
}
