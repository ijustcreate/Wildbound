import {drawCastleStack,castleStackBounds} from './wild-castle-stack.mjs';
import {houseFurnitureKinds,houseFurnitureModel} from './house-furniture-model.mjs';

const directions=['south','west','north','east'];
const models=new Map(),plantWiggles=new WeakMap();
function wiggledPlantLayers(layers,amount){
 let variants=plantWiggles.get(layers);if(!variants){variants=new Map();plantWiggles.set(layers,variants);}
 if(!variants.has(amount)){
  // Native 14px soil/leaf root stays anchored; only taller green slices flex.
  variants.set(amount,layers.map((row,z)=>z<14?row:row.map(([x,y,w,d,color])=>[x+Math.round(amount*Math.min(1,(z-14)/20)),y,w,d,color])));
 }
 return variants.get(amount);
}
const surfaceHeights={table:16,desk:16,counter:19,dresser:24,bookcase:33,stove:18};

export function houseFurnitureTurn(f){
  if(Number.isInteger(f.artTurn))return ((f.artTurn%4)+4)%4;
  const facing=directions.indexOf(f.chairFacing||f.facing);
  if(facing>=0)return facing;
  if(f.kind==='chair'){
    if(Math.abs(f.faceX||0)>Math.abs(f.faceY||0))return f.faceX>0?3:1;
    return f.faceY<0?2:0;
  }
  if(f.h>f.w&&f.kind==='sofa')return 3;
  if(f.h>f.w&&['bookcase','piano'].includes(f.kind))return 1;
  return 0;
}

export function rotateHouseFurniture(f){
  if(!houseFurnitureKinds.has(f.kind))return;
  f.artTurn=(houseFurnitureTurn(f)+1)%4;
  if(f.kind==='chair'){
    f.chairFacing=directions[f.artTurn];
    f.faceX=[0,-1,0,1][f.artTurn];
    f.faceY=[1,0,-1,0][f.artTurn];
  }
}

export const houseSurfaceLift=f=>surfaceHeights[f.kind]||8;

export function houseFurnitureProjection(f){
  const turn=houseFurnitureTurn(f), sideways=turn%2;
  const w=Math.max(8,Math.min(1024,Math.round(sideways?f.h:f.w)));
  const d=Math.max(8,Math.min(1024,Math.round(sideways?f.w:f.h)));
  return {turn,w,d,scaleX:f.w/(sideways?d:w),scaleY:f.h/(sideways?w:d)};
}

export function furnitureArtSupportedAt(f,x,y){
  return !f.intactFurnitureSections||f.intactFurnitureSections.some(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h);
}

function furnitureLayersInsideSections(layers,f,{turn,scaleX,scaleY}){
  const centerX=f.x+f.w/2,centerY=f.y+f.h/2;
  function localPoint(x,y){
    const u=(x-centerX)/scaleX,v=(y-centerY)/scaleY;
    switch(turn){
      case 1:return [v,-u];
      case 2:return [-u,-v];
      case 3:return [-v,u];
      default:return [u,v];
    }
  }
  const bounds=f.intactFurnitureSections.map(r=>{
    const [a,b]=localPoint(r.x,r.y),[c,d]=localPoint(r.x+r.w,r.y+r.h);
    return [Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d)];
  });
  return layers.map(layer=>{
    const pieces=[];
    for(const [x,y,w,d,color] of layer)for(const [left,top,right,bottom] of bounds){
      const a=Math.max(x,left),b=Math.max(y,top),w2=Math.min(x+w,right)-a,d2=Math.min(y+d,bottom)-b;
      if(w2>0&&d2>0)pieces.push([a,b,w2,d2,color]);
    }
    return pieces;
  });
}

function furnitureModel(f,{w,d}){
  const opened=(f.kind==='chest'||f.kind==='wrapped_gift')&&!!f.opened;
  const key=[f.kind,w,d,opened,f.rugPattern,!!f.picnicTable].join('/');
  if(!models.has(key)){
    if(models.size>=96)models.delete(models.keys().next().value);
    models.set(key,houseFurnitureModel(f.kind,w,d,opened,f.rugPattern,!!f.picnicTable));
  }
  return models.get(key);
}

export function furnitureSelectionBounds(f){
  if(!houseFurnitureKinds.has(f.kind))return null;
  const projection=houseFurnitureProjection(f),{turn,scaleX,scaleY}=projection;
  const bounds=castleStackBounds(furnitureModel(f,projection),{angle:turn*Math.PI/2});
  return {x:f.x+f.w/2+bounds.left*scaleX,y:f.y+f.h/2+bounds.top*scaleY,
    w:bounds.width*scaleX,h:bounds.height*scaleY};
}

export function drawRefinedFurniture(c,f){
  if(!houseFurnitureKinds.has(f.kind))return false;
  const projection=houseFurnitureProjection(f),{turn,scaleX,scaleY}=projection;
  const model=furnitureModel(f,projection);
  const wiggle=f.kind==='plant'?Math.max(-3,Math.min(3,Math.round(f.plantWiggle||0))):0;
  const source=wiggle?wiggledPlantLayers(model,wiggle):model;
  const layers=f.intactFurnitureSections?furnitureLayersInsideSections(source,f,projection):source;
  c.save();
  c.translate(f.x+f.w/2,f.y+f.h/2);
  c.scale(scaleX,scaleY);
  drawCastleStack(c,0,0,layers,{angle:turn*Math.PI/2});
  c.restore();
  return true;
}

export function drawFurnitureContact(c,f){
  if(f.destroyed||['rug','ceiling_light'].includes(f.kind))return;
  if(f.kind==='plant'){
    const r=Math.min(f.w,f.h)*.34;
    c.save();c.translate(f.x+f.w/2,f.y+f.h/2);
    c.fillStyle='#14252a55';c.beginPath();
    for(const [x,y,w,h] of [[0,1,.86,.56],[.68,.32,.72,.35],[1.25,.48,.46,.34],[1.58,.15,.36,.23],[1.76,.55,.53,.3],[1.37,.88,.42,.22]]){
      c.moveTo((x+w)*r,y*r);c.ellipse(x*r,y*r,w*r,h*r,0,0,Math.PI*2);
    }
    c.fill();c.restore();return;
  }
  c.save();
  if(f.intactFurnitureSections){
    c.beginPath();
    for(const r of f.intactFurnitureSections)c.rect(r.x,r.y,r.w,r.h+(r.y+r.h===f.y+f.h?3:0));
    c.clip();
  }
  c.fillStyle='#152c2a45';
  for(const x of [f.x+2,f.x+f.w-7])c.fillRect(x,f.y+f.h-1,7,3);
  c.fillStyle='#152c2a20';
  c.fillRect(f.x+5,f.y+f.h-2,Math.max(2,f.w-10),4);
  c.restore();
}
