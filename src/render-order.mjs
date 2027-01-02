import {withHeadwearFit} from './live-edit-headwear.mjs';
import {drawDetailedWearable} from './humanoid-hd.mjs';

const layers = new WeakMap();
const captures = new WeakMap(), editing = new WeakSet();
export const capturingLayers=model=>editing.has(model);
export function captureLayers(model) { editing.add(model); }
export function releaseLayers(model) { editing.delete(model); }
export function capturedLayers(model,direction) { return captures.get(model)?.[direction] || []; }
export function boneSprites(model, direction, bone) { return (captures.get(model)?.[direction] || []).filter(p=>p.bones?.includes(bone)); }
export function renderLayers(model, direction) {
  return layers.get(model)?.[direction] || [];
}
function inferredBones(id, joints) {
  const name = String(id || "").toLowerCase();
  const has = (...names) => names.filter((n) => joints?.[n]);
  const left = /\b(?:l|left)\b/.test(name), right = /\b(?:r|right)\b/.test(name);
  if (name.includes("tail")) return has("tailTip", "tailMid", "tailBase", "pelvis");
  if (name.includes("wing")) return has("wingTipL", "wingTipR", "wingRootL", "wingRootR", "chest");
  if (name.includes("front") || name.includes("shoulder")) {
    return left && !right ? has("frontPawL", "elbowL", "shoulderL") : has("frontPawR", "elbowR", "shoulderR");
  }
  if (name.includes("rear") || name.includes("hip") || name.includes("foot")) {
    return left && !right ? has("rearPawL", "hockL", "kneeL", "hipL") : has("rearPawR", "hockR", "kneeR", "hipR");
  }
  if (name.includes("hand") || name.includes("arm") || name.includes("bow")) return has("handL", "handR", "wristL", "wristR", "chest");
  if (name.includes("head") || name.includes("face") || name.includes("mane")) return has("head", "neck");
  if (name.includes("body") || name.includes("pelvis") || name.includes("chest")) return has("pelvis", "chest", "neck");
  return Object.keys(joints || {}).slice(0, 1);
}
export function paintLayers(queue, model, direction, context, joints, posedDepth=false, itemSprites=null, humanoidBaseFit=false, onOrder) {
  // Static studio ordering cannot describe crossed arms moving around a bow.
  const order = posedDepth?[]:model.renderOrder?.[direction] || [];
  const sorted = queue.map((part,i)=>({...part,id:part.id || `Layer ${i+1}`})).sort((a,b)=>a.depth-b.depth);
  const defaultOrder = sorted.map(p=>p.id);
  const all = [...new Set([...order.filter(id=>defaultOrder.includes(id)), ...defaultOrder])];
  if (order.length) sorted.sort((a,b)=>all.indexOf(a.id)-all.indexOf(b.id));
  // Place attachments after their anchors in dependency order. A held item
  // can anchor to a forearm, while that forearm can itself anchor to the
  // torso; processing the item from the raw depth sort first leaves it loose
  // at the end of the queue in crossed poses.
  const pending=sorted.filter(p=>p.attachmentOrder).slice();
  while(pending.length){
    const part=pending.find(candidate=>{
      const anchors=candidate.attachmentOrder?.anchors||[];
      return !pending.some(other=>other!==candidate&&anchors.includes(other.id));
    })||pending[0];
    pending.splice(pending.indexOf(part),1);
    const {anchors,behind}=part.attachmentOrder;
    sorted.splice(sorted.indexOf(part),1);
    const indices=sorted.flatMap((p,i)=>anchors.includes(p.id)?[i]:[]);
    const index=indices.length?(behind?Math.min(...indices):Math.max(...indices)+1):sorted.length;
    sorted.splice(index,0,part);
  }
  // The fitted robe is drawn with the coat. Keep its continuous back
  // panel above the seat and both thighs even when a raised knee
  // wins the depth sort or a studio order places a leg last.
  const panel=sorted.find(part=>part.robePanel);
  if(panel&&direction>=3&&direction<=5){
    for(const leg of sorted.filter(part=>/^(Leg [LR]|Trouser seat)$/.test(part.id))){
      if(sorted.indexOf(leg)>sorted.indexOf(panel)){
        sorted.splice(sorted.indexOf(leg),1);
        sorted.splice(sorted.indexOf(panel),0,leg);
      }
    }
  }
  // A cloak wraps the legs from behind. The rear view exposes the
  // outside fabric, with the yoke and nape resting on top of it.
  const cape=sorted.find(p=>p.id==='Cape'&&p.fittedCape);
  if(cape){
    const back=direction>=3&&direction<=5;
    const move=(part,index)=>{
      const from=sorted.indexOf(part);
      sorted.splice(from,1);sorted.splice(index-(from<index?1:0),0,part);
    };
    const base=sorted.flatMap((p,i)=>/^(Leg [LR]|Trouser seat|Body and pelvis)$/.test(p.id)?[i]:[]);
    // A cape hangs outside the sleeves. A swinging wrist must not
    // pull a whole sleeve through the back panel. Keep the camera-side
    // arm free in oblique views, using its shoulder as the depth anchor.
    const nearSleeve=[];
    sorted.forEach((part,i)=>{
      const side=/^(?:Upper arm|Arm|Forearm) ([LR])$/.exec(part.id)?.[1];
      if(!side)return;
      // The arm on its backswing can sort before both legs. The
      // hanging panel must stay behind it, even at full extension.
      if(!back){base.push(i);return;}
      const shoulder=joints?.['shoulder'+side];
      const other=joints?.['shoulder'+(side==='L'?'R':'L')];
      if(direction===4||shoulder?.depth<=other?.depth)base.push(i);
      else if(shoulder&&other)nearSleeve.push(part);
    });
    if(base.length)move(cape,back?Math.max(...base)+1:Math.min(...base));
    const yoke=sorted.find(p=>p.id==='Cape yoke');
    if(back&&yoke)move(yoke,sorted.indexOf(cape)+1);
    // Moving the cloth past a late far wrist can also bury the near
    // sleeve. Restore its segments in their original relative order.
    const anchor=yoke||cape;
    for(const part of nearSleeve.reverse()){
      if(sorted.indexOf(part)<sorted.indexOf(anchor))move(part,sorted.indexOf(anchor)+1);
    }
    if(!cape.highCollar&&(back||direction===2||direction===6)){
      for(const id of ['Hair / nape and accessory','Head shape','Head and headwear']){
        const part=sorted.find(p=>p.id===id);
        if(part)move(part,sorted.length);
      }
    }
  }
  const scarf=sorted.find(part=>part.id==='Fitted scarf');
  if(scarf){
    sorted.splice(sorted.indexOf(scarf),1);
    const top=Math.max(...sorted.map((part,i)=>['Cape','Cape yoke','Body and pelvis'].includes(part.id)?i:-1));
    sorted.splice(top+1,0,scarf);
    // Place the head over the knot. Keep the raised collar outside the
    // nape when seen from behind.
    const above=['Head shape','Head and headwear'];
    if(direction>=3&&direction<=5)above.push('Raised collar');
    for(const id of above){
      const i=sorted.findIndex(p=>p.id===id);
      if(i>=0)sorted.push(...sorted.splice(i,1));
    }
  }
  // Explicit local occlusion contracts are resolved after cape/scarf ordering,
  // so a downstream cloak correction cannot put the held board over its back.
  // Keep the complete board sprite: exposed pixels outside the silhouette remain.
  for(const part of sorted.filter(p=>p.finalOccluders?.length)){
    const from=sorted.indexOf(part),to=sorted.findIndex(p=>part.finalOccluders.includes(p.id));
    if(to>=0&&from>to){sorted.splice(from,1);sorted.splice(to,0,part);}
  }
  // A near-side carried staff must be on top of the face after the
  // cape pass has restored head and headwear. Only named local overlays
  // opt in; no change to ordinary held props or global depth sorting.
  for(const part of sorted.filter(p=>p.finalOverlays?.length)){
    const from=sorted.indexOf(part),to=sorted.reduce((n,p,i)=>part.finalOverlays.includes(p.id)?Math.max(n,i):n,-1);
    if(to>=0&&from<to){sorted.splice(from,1);sorted.splice(to,0,part);}
  }
  const finalOrder=sorted.map(p=>p.id);
  const views=layers.get(model)||{}; views[direction]=finalOrder; layers.set(model,views);
  onOrder?.(finalOrder);
  const captured=[];
  sorted.forEach(part=>{
    const bones = part.bones?.length ? part.bones : inferredBones(part.id, joints);
    const bone = part.bone || bones[0];
    const anchor=joints?.[bone];
    const sprite=part.sprite||itemSprites?.[part.id]||model.boneSprites?.[part.id]?.[direction];
    const paint=()=>{
      if(sprite && context && anchor) {
        withHeadwearFit(context,anchor,part.headwearFit,()=>{
          const x=Math.round(anchor.x)+sprite.x,y=Math.round(anchor.y)+sprite.y;
          const paintPixels=(pen,left,top)=>sprite.pixels.forEach((index,i)=>{
            const color=sprite.palette[index];
            if(!index||color==='transparent')return;
            pen.fillStyle=color;
            pen.fillRect(left+i%sprite.width,top+Math.floor(i/sprite.width),1,1);
          });
          const itemSprite=part.sprite||itemSprites?.[part.id];
          if(!itemSprite||!drawDetailedWearable(context,sprite,sprite.width,sprite.height,x,y,pen=>paintPixels(pen,0,0)))paintPixels(context,x,y);
        });
      } else (part.fn || part.draw)();
    };
    if(editing.has(model) && context && anchor) {
      const pixels=new Map(), fill=context.fillRect;
      // Generated part images must remain visible to the existing sprite editor.
      // Capture in rig coordinates, independent of editor zoom and translation.
      const draw=context.drawImage;
      const surface=context.getTransform&&typeof document!=='undefined'?document.createElement('canvas'):null;
      let pen,inverse;
      if(surface){surface.width=surface.height=256;pen=surface.getContext('2d');pen.imageSmoothingEnabled=false;inverse=context.getTransform().inverse();}
      const transform=()=>{const m=inverse.multiply(context.getTransform());pen.setTransform(m.a,m.b,m.c,m.d,m.e+128,m.f+128);pen.globalAlpha=context.globalAlpha;};
      context.fillRect=function(x,y,w,h){
        if(pen){transform();pen.fillStyle=this.fillStyle;pen.fillRect(x,y,w,h);}
        else for(let yy=Math.floor(y);yy<y+h;yy++)for(let xx=Math.floor(x);xx<x+w;xx++)pixels.set(xx+','+yy,this.fillStyle);
        return fill.call(this,x,y,w,h);
      };
      if(pen&&draw)context.drawImage=function(...args){transform();pen.drawImage(...args);return draw.apply(this,args);};
      try {paint();} finally {context.fillRect=fill;if(draw)context.drawImage=draw;}
      if(pen){const image=pen.getImageData(0,0,256,256);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4;if(image.data[i+3]<128)continue;const color='#'+[image.data[i],image.data[i+1],image.data[i+2]].map(n=>n.toString(16).padStart(2,'0')).join('');pixels.set((x-128)+','+(y-128),color);}}
      const points=[...pixels.keys()].map(k=>k.split(',').map(Number));
      const x=points.length?Math.min(...points.map(p=>p[0])):Math.round(anchor.x)-8, y=points.length?Math.min(...points.map(p=>p[1])):Math.round(anchor.y)-8;
      const width=points.length?Math.max(...points.map(p=>p[0]))-x+1:16,height=points.length?Math.max(...points.map(p=>p[1]))-y+1:16;
      const palette=['transparent',...new Set(pixels.values())];
      const sprite={width,height,x:x-Math.round(anchor.x),y:y-Math.round(anchor.y),palette,pixels:Array.from({length:width*height},(_,i)=>Math.max(0,palette.indexOf(pixels.get((x+i%width)+','+(y+Math.floor(i/width))))))};
      if(humanoidBaseFit)sprite.humanoidBaseFit=true;
      captured.push({id:part.id,bone,bones,sprite});
    } else paint();
    context?.__assembledLayer?.(part.id,joints);
  });
  if(captured.length){const views=captures.get(model)||{};views[direction]=captured;captures.set(model,views);}
}
