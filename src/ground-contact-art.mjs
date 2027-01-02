import {paintAmbientContact} from './ambient-occlusion.mjs';
const groundLights = {
 ghost:'#a8ffda', dementor:'#a8ffda', fire_elemental:'#ffab62', water_elemental:'#73d9ff',
};
export function groundLight(actor){
 // The ritual guardians share the ghost collection but have solid bodies.
 if(actor.wildTiger || actor.rainwright || actor.pet && actor.kind==='skeleton')return undefined;
 if(actor.patronus || actor.spectral || actor.intangible) return '#86caff';
 if(actor.ghost || actor.fate==='ghost' || actor.spiritGhost || actor.isGhostActor) return '#a8ffda';
 return groundLights[actor.kind];
}

export function paintActorContact(ctx,contact,color,opacity=1){
 const {x,y,rx,ry,alpha}=contact;
 if(!color&&alpha>0&&!contact.waterShadow&&(contact.separation??0)<13)paintAmbientContact(ctx,{x,y,rx:rx*1.3,ry:ry*1.55,opacity:opacity*.58*(1-(contact.separation??0)/14),material:contact.material});
 ctx.save();
 ctx.translate(x,y);
 ctx.scale(rx,ry);
 if(color){
  const elemental=color===groundLights.fire_elemental||color===groundLights.water_elemental;
  ctx.scale(elemental?2.5:1.65,elemental?2.15:1.65);
  const halo=ctx.createRadialGradient(0,0,0,0,0,1);
  halo.addColorStop(0,color+(elemental?'d0':'a8'));
  halo.addColorStop(.48,color+(elemental?'88':'66'));
  halo.addColorStop(1,color+'00');
  ctx.globalCompositeOperation='screen';
  ctx.fillStyle=halo;
 }else{
  ctx.fillStyle='#364c42';
  ctx.globalCompositeOperation='darken';
  ctx.globalAlpha*=alpha*.72;
 }
 ctx.globalAlpha*=opacity;
 ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();
 ctx.restore();
}

export function paintRoomContact(ctx,actor,size,x=actor.x,y=actor.y){
 paintActorContact(ctx,{x,y:y+1,rx:size*.25,ry:size*.10,alpha:.36,separation:Math.max(0,actor.roomJumpHeight||actor.jumpHeight||0),material:'interior'},groundLight(actor));
}
export function lootHover(item,time){
 if(item.embedded)return 0;
 const phase=Number.isFinite(item.id)?item.id:item.x*.13+item.y*.17;
 return 1.5+Math.sin(time*2.3+phase)*1.1;
}
