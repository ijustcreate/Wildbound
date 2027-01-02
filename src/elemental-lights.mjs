import {elementalVariant} from './elemental-spirit-motion.mjs';
const palette=Object.freeze({
 fire_elemental:{color:'#ffae63',radius:168,intensity:.95},
 water_elemental:{color:'#78dcff',radius:152,intensity:.90},
 ice:{color:'#b3e5ff',radius:152,intensity:.90},
 blaise:{color:'#ffce75',radius:168,intensity:.95},
});
export const ELEMENTAL_LIGHT_LIMIT=4;
// Same-tick combat/room changes must invalidate the existing source cache.
export function elementalLightFrameKey(g){
 let key='';for(const e of g.enemies||[])if(palette[e.kind])key+='|'+[e.id,elementalVariant(e,e.kind),e.x,e.y,e.room,e.roomX,e.roomY,e.hp>0,e.faction,e.allyOwner,e.controlledBy,e.ownerKey,e.jumpHeight,e.groundHeight].join(',');
 return key;
}
export function elementalLightSources(g,room=null){
 // Real lights for props, creatures and the night veil; nearest four active
 // emitters across the party. No per-particle sources or distant casters.
 const players=(g.players||[]).filter(p=>p.hp>0&&(p.room||null)===room);
 if(!players.length)return [];
 const nearest=[];
 for(const e of g.enemies||[]){
  const style=palette[elementalVariant(e,e.kind)];
  if(!style||!(e.hp>0)||(e.room||null)!==room||e.faction&&e.faction!=='enemy'||e.allyOwner||e.controlledBy||e.ownerKey)continue;
  const x=room?(e.roomX??e.x):e.x,y=room?(e.roomY??e.y):e.y;
  if(!Number.isFinite(x+y))continue;
  let range=Infinity;
  for(const p of players){
   const px=room?(p.roomX??p.x):p.x,py=room?(p.roomY??p.y):p.y;
   range=Math.min(range,(x-px)**2+(y-py)**2);
  }
  if(range>1200**2)continue;
  const candidate={e,style,x,y,range};let insert=nearest.length;
  while(insert>0&&range<nearest[insert-1].range)insert--;
  if(insert>=ELEMENTAL_LIGHT_LIMIT)continue;
  nearest.splice(insert,0,candidate);
  if(nearest.length>ELEMENTAL_LIGHT_LIMIT)nearest.pop();
 }
 return nearest.map(({e,style,x,y})=>({
  x,y,height:22+(e.jumpHeight||0)+(e.groundHeight||0),
  ...style,owner:'actor:'+e.id,room,
  elementalAura:true,flicker:.94+.06*Math.sin((g.time||0)*4+(Number(e.id)||0)*.71),
 }));
}

