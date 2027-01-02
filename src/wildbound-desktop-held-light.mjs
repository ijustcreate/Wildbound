import {lanternGrowthScale} from './lantern-growth.mjs';
import {itemKind,ITEMS} from './items.mjs';
import {drawHeldTorchFlame} from './torch-flame.mjs';

// Lanterns do not have the torch wick collector; keep a small light
// anchored to the worn lantern side rather than the parked surface hero.
export function desktopLanternEffect(actor,size,torchCount=0){
  if(torchCount)return null;
  const hands=['hand1','hand2'];
  const slot=hands.find(key=>itemKind(actor.equipment?.[key])==='lantern');
  const packed=!slot&&actor.inventory?.find(item=>['torch','lantern','dreamember_lantern'].includes(item?.type));
  if(!slot&&!packed)return null;
  const id=slot?actor.equipment[slot]:packed.type,color=ITEMS[id]?.lightSource?.color||'#ffbd70';
  size*=lanternGrowthScale(actor,id);
  return {kind:'lantern',x:(slot==='hand1'?-.18:slot=== 'hand2'?.18:0)*size,y:-size*.38,scale:size/48,color,behind:false,packed:!!packed};
}

// Light intensity follows the visibility of its emitter, not the clipping
// rectangle of a character sprite. Sample around the wick to feather the
// transition at a window or the Nothing's rim.
export function desktopEmitterVisibility(x,y,scale,layerAt){
  if(!layerAt)return 1;
  const reach=Math.max(3,8*scale);
  let visible=0;
  for(const [dx,dy] of [[0,0],[-1,0],[1,0],[0,-1],[0,1],[-.7,-.7],[.7,.7],[-.7,.7],[.7,-.7]]){
    const layer=layerAt(x+dx*reach,y+dy*reach);
    visible+=layer==='below'?.04:layer==='opening'?.84:1;
  }
  return visible/9;
}

export function desktopLightPose(actor,light,x,y){
  const size=actor.sizeFactor??1;
  return {x:x+light.x*size,y:y-(actor.dragging?0:Math.max(0,actor.lift||0))+light.y*size,
    scale:light.scale*size};
}

export function paintDesktopHeldLights(c,actor,x,y,phase,layerAt){
  const time=actor.lightTime||0;
  for(const light of actor.heldLights||[]){
    const point=desktopLightPose(actor,light,x,y),{x:cx,y:cy,scale}=point;
    if(!(scale>0)||!Number.isFinite(cx+cy+scale))continue;
    const visible=actor.dragging?1:desktopEmitterVisibility(cx,cy,scale,layerAt);
    if(phase==='glow'){
      // The full 2D radial halo is separate from the tiny native body atlas.
      // Zero-alpha outside the final stop means no rectangular cut edge.
      const pulse=1+.025*Math.sin(time*9+(light.seed||0)),radius=54*scale*pulse;
      const color=/^#[0-9a-f]{6}$/i.test(light.color||'')?light.color:'#ffbd70';
      c.save();c.globalAlpha*=visible*(light.packed?.45:1);
      const g=c.createRadialGradient(cx,cy,0,cx,cy,radius);
      g.addColorStop(0,color+'38');g.addColorStop(.35,color+'24');g.addColorStop(.72,color+'0c');g.addColorStop(1,color+'00');
      c.fillStyle=g;c.fillRect(cx-radius,cy-radius,radius*2,radius*2);c.restore();
      continue;
    }
    if(light.kind!=='torch'||(phase==='behind')!==!!light.behind||visible<.09)continue;
    c.save();c.globalAlpha*=visible;
    drawHeldTorchFlame(c,cx,cy,time,light.seed,scale,light.motion);
    c.restore();
  }
}
