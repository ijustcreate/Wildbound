import {isTwoTierForestTree,twoTierForestTreeHeight} from './forest-tree-art.mjs';

import {hasDistantTreeArt,distantTreeSprite,drawDistantTree} from './distant-tree-art.mjs';

export function renderLOD(zoom) { return zoom < .55 ? 2 : zoom < 1 ? 1 : 0; }
// Bounded RAM cache, not an entire-world bitmap. Interactive state stays live.
export class DecorationCache {
  constructor(limit = 24 * 1024 * 1024) { this.limit=limit;this.bytes=0;this.entries=new Map(); }
  drawOverview(ctx,prop,world){
    const {key,entry}=distantTreeSprite(prop,world,this.entries);
    if(this.entries.delete(key))this.bytes-=entry.bytes;
    while(this.entries.size&&this.bytes+entry.bytes>this.limit){
      const oldest=this.entries.keys().next().value;
      this.bytes-=this.entries.get(oldest).bytes;this.entries.delete(oldest);
    }
    if(entry.bytes<=this.limit){this.entries.set(key,entry);this.bytes+=entry.bytes;}
    drawDistantTree(ctx,prop,entry);return true;
  }
  draw(ctx,prop,tier,paint,world={},zoom=0) {
    const tree=prop.sourceProp||prop;
    if(tier===2&&hasDistantTreeArt(tree)){
      if(zoom>.49){
        const mix=Math.min(1,(.55-zoom)/.06);
        ctx.save();ctx.globalAlpha*=1-mix;
        this.draw(ctx,prop,1,paint,world);ctx.restore();
        ctx.save();ctx.globalAlpha*=mix;this.drawOverview(ctx,tree,world);ctx.restore();
        return true;
      }
      const key=prop.id??`${prop.kind}:${prop.x}:${prop.y}`,near=this.entries.get(key);
      if(near){this.bytes-=near.bytes;this.entries.delete(key);}
      return this.drawOverview(ctx,tree,world);
    }
    if(!tier || prop.falling || prop.burning || Number.isFinite(prop.bushBurnAt) || prop.harvest || !['tree','snow_tree','palm','rock','fern'].includes(prop.kind))return paint(ctx);
    const key=prop.id??`${prop.kind}:${prop.x}:${prop.y}`;
    const tallHeight=isTwoTierForestTree(prop)?twoTierForestTreeHeight(prop):0;
    const signature=[tier,prop.kind,prop.size,prop.x,prop.y,prop.rootY,prop.fallen,prop.seed,prop.variant,prop.treeType,prop.treeVariant,tallHeight,prop.season,prop.leafHabit].join(':');
    let entry=this.entries.get(key);
    if(entry?.signature!==signature){if(entry){this.bytes-=entry.bytes;this.entries.delete(key);}entry=null;}
    if(!entry){
      const radius=Math.max(48,(prop.size||64)*2.5,tallHeight+8),scale=tier===1?.65:.3;
      const pixels=Math.min(512,Math.ceil(radius*2*scale));
      const canvas=document.createElement('canvas');canvas.width=canvas.height=pixels;
      const c=canvas.getContext('2d');c.scale(pixels/(radius*2),pixels/(radius*2));c.translate(radius-prop.x,radius-prop.y);
      paint(c);entry={canvas,radius,signature,bytes:pixels*pixels*4};
      while(this.bytes+entry.bytes>this.limit&&this.entries.size){const oldest=this.entries.keys().next().value;this.bytes-=this.entries.get(oldest).bytes;this.entries.delete(oldest);}
      this.bytes+=entry.bytes;
    }else this.entries.delete(key);
    this.entries.set(key,entry);ctx.drawImage(entry.canvas,prop.x-entry.radius,prop.y-entry.radius,entry.radius*2,entry.radius*2);return true;
  }
}
export class ActorPoseCache {
  constructor(){this.entries=new Map();}
  draw(ctx,actor,tier,time,size,paint,rainHalo=null){
    if(!tier||actor.isPlayer||actor.attack>0||actor.flash>0||actor.jumpHeight>0||actor.sink>0)return paint(ctx,actor,time);
    const key=actor.id??actor,frame=Math.floor(time*(tier===1?12:5)),signature=[frame,tier,size,actor.kind,actor.sprite,actor.faceX,actor.faceY,actor.moving,actor.state].join(':');
    let e=this.entries.get(key);
    if(e?.signature!==signature){const pixels=tier===1?128:64,canvas=e?.canvas||document.createElement('canvas');if(canvas.width!==pixels||canvas.height!==pixels){canvas.width=pixels;canvas.height=pixels;}const c=canvas.getContext('2d'),radius=size*1.6;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,pixels,pixels);c.save();c.scale(pixels/(radius*2),pixels/(radius*2));c.translate(radius,radius);c.__rainHaloExcluded=true;try{paint(c,{...actor,x:0,y:0},frame/(tier===1?12:5));}finally{c.__rainHaloExcluded=false;c.restore();}e={signature,canvas,radius};}
    this.entries.delete(key);if(this.entries.size>=128)this.entries.delete(this.entries.keys().next().value);this.entries.set(key,e);if(rainHalo)rainHalo.paintRainCachedImage(ctx,actor,size,e.canvas,e.signature,e.canvas,actor.x-e.radius,actor.y-e.radius,e.radius*2,e.radius*2);else ctx.drawImage(e.canvas,actor.x-e.radius,actor.y-e.radius,e.radius*2,e.radius*2);
  }
}
