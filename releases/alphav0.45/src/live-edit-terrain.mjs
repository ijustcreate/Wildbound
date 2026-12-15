import {drawBiomeTile} from './biome-art.mjs';
import {wildLandsBridgeDeck} from './wild-lands-geography.mjs';
import {inWildLandmark} from './wild-landmark-buildings.mjs';
import {wildHash,wildLandsGround,wildLandsSurface,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {wildSandTone} from './wild-sand-art.mjs';
import {hogwartsCampusWalkAt,hogwartsExteriorBlocked,wildLandsTop} from './wild-north-geography.mjs';

import {worldGrid,terrainSize as cellSize,collisionSize,gridId} from './live-world-grid.mjs';
const chunkSize=512;
const brushOptions=[
 {id:'grass',label:'Grass'},{id:'earth',label:'Packed earth'},{id:'sand',label:'Sand'},
 {id:'shore',label:'Shore · raise sand'},{id:'shallow',label:'Shallow water'},{id:'water',label:'Deep water'},
 {id:'stone',label:'Stone tiles'},{id:'snow',label:'Snow'},
];
const brushIds=new Set(brushOptions.map(option=>option.id));

const groundColors={
 grass:['#516a41','#819460','#384e32'],
 earth:['#8d775b','#ab9170','#6b5947'],
 sand:['#c1aa7d','#e2cc9c','#947e5c'],
};

function wildSurface(game){
 const train=game?.trainTest;
 return train?.design?.wildLands&&!train.design.activeRoom?train:null;
}

function chunkKey(x,y){
 return Math.floor(x/chunkSize)+','+Math.floor(y/chunkSize);
}

function readCell(train,id,size=cellSize){
 if(typeof id!=='string'||!/^\d+,-?\d+$/.test(id))return null;
 const [col,row]=id.split(',').map(Number);
 const x=col*size,y=row*size,d=train.design;
 if(y<wildLandsTop(d)||x+size>d.width||y+size>d.height)return null;
 return {id:col+','+row,x,y,size};
}

function dryCell(design,cell,coast=false){
 const {x,y}=cell,center=cellSize/2;
 if(wildLandsGround(design,x+center,y+center)==='mountain'||inWildLandmark(design,x+center,y+center,center))return false;
 if(hogwartsCampusWalkAt(x+center,y+center,center)||hogwartsExteriorBlocked(x+center,y+center,center,design))return false;
 // Respect the fine shoreline geometry along with the simulation's tile.
 for(const dx of [1,center,cellSize-1])for(const dy of [1,center,cellSize-1]){
  if(!coast&&(wildLandsSurface(design,x+dx,y+dy)!=='grass'||wildLandsSurfaceAt(design,x+dx,y+dy)!=='grass')||
   wildLandsBridgeDeck(design,x+dx,y+dy))return false;
 }
 return true;
}

export function terrainBrushes(game){
 const train=wildSurface(game);
 return train&&!train.wildLandsOverview?brushOptions:[];
}

const coastal=brush=>['shore','shallow','water','original'].includes(brush);
export function applyCollisionCell(game,id,value){
 const train=wildSurface(game),cell=train&&readCell(train,id,collisionSize);
 if(!cell||!['block','pass',null].includes(value))return false;
 const cells=worldGrid(train.design,true).collision;
 if(value===null)cells.delete(cell.id);
 else cells.set(cell.id,value);
 return true;
}

export function terrainCellAt(game,point,brushId,collision=false){
 const train=wildSurface(game);
 if(!train||train.wildLandsOverview||!Number.isFinite(point?.x)||!Number.isFinite(point?.y))return null;
 const size=collision?collisionSize:cellSize;
 const cell=readCell(train,gridId(point.x,point.y,size),size);
 if(!cell)return null;
 const grid=worldGrid(train.design);
 if(collision)return {...cell,brush:grid?.collision.get(cell.id)??null};
 const brush=grid?.chunks.get(chunkKey(cell.x,cell.y))?.get(cell.id)?.brush??null;
 if(!dryCell(train.design,cell,coastal(brushId??brush)))return null;
 return {...cell,brush};
}

export function applyTerrainCell(game,id,brush){
 const train=wildSurface(game),cell=train&&readCell(train,id);
 if(!cell||brush!==null&&(!brushIds.has(brush)||!dryCell(train.design,cell,coastal(brush))))return false;
 const {chunks,surfaces}=worldGrid(train.design,true);
 if(coastal(brush))surfaces.set(cell.id,brush==='shore'?'grass':brush);
 else surfaces.delete(cell.id);
 const key=chunkKey(cell.x,cell.y);
 if(brush===null){
  const chunk=chunks?.get(key);
  chunk?.delete(cell.id);
  if(!chunk?.size)chunks?.delete(key);
  return true;
 }

 let chunk=chunks.get(key);
 if(!chunk){chunk=new Map();chunks.set(key,chunk);}
 chunk.set(cell.id,{...cell,brush});
 return true;
}

function paintCell(ctx,cell,seed,design){
 const {x,y}=cell,brush=cell.brush==='shore'?'sand':cell.brush;
 if(brush==='water'||brush==='shallow'){
  const deep=brush==='water';
  ctx.fillStyle=deep?'#245b76':'#428e93';
  ctx.fillRect(x,y,cellSize,cellSize);
  ctx.fillStyle=deep?'#387693':'#72b4ab';
  for(let i=0;i<6;i++)ctx.fillRect(x+Math.floor(wildHash(x+i,y)*24),y+3+i*5,3+i%4,1);
  // Only draw foam on a land edge, including unedited native land.
  for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){
   const a=x+16+dx*32,b=y+16+dy*32;
   const surface=worldGrid(design).surfaces.get(gridId(a,b,cellSize))??wildLandsSurfaceAt(design,a,b);
   if(surface!=='grass')continue;
   for(let i=0;i<32;i+=4){
    const depth=2+Math.floor(wildHash(x+i,y+dy)*3);
    const left=dx>0?32-depth:dx?0:i,top=dy>0?32-depth:dy?0:i;
    ctx.fillStyle='#79bcb2';
    ctx.fillRect(x+left,y+top,dx?depth:4,dy?depth:4);
    ctx.fillStyle='#ceead4';
    ctx.fillRect(x+left+(dx<0?depth-1:0),y+top+(dy<0?depth-1:0),dx?1:4,dy?1:4);
   }
  }
  return;
 }
 if(brush==='stone'){
  drawBiomeTile(ctx,{generatedEnvironment:'temple',seed},'temple_stone',x,y);
  return;
 }
 if(brush==='snow'){
  ctx.save();
  ctx.beginPath();ctx.rect(x,y,cellSize,cellSize);ctx.clip();
  drawBiomeTile(ctx,{generatedEnvironment:'ice',seed},'snow',x,y);
  ctx.restore();
  return;
 }
 const [base,light,shade]=groundColors[brush];
 ctx.fillStyle=brush==='sand'?wildSandTone(x+16,y+16):base;
 ctx.fillRect(x,y,cellSize,cellSize);
 for(let i=0;i<12;i++){
  const dx=1+Math.floor(wildHash(x+i*31+seed,y)*28);
  const dy=1+Math.floor(wildHash(x,y+i*47-seed)*29);
  ctx.fillStyle=i%3===0?shade:light;
  ctx.fillRect(x+dx,y+dy,brush==='grass'?1:2,brush==='grass'?2:1);
 }
}

// Paint atop the streamed ground and grass. The brushes change material only.
// Travel queries use the same shoreline cells through railwaySurface.
export function drawLiveTerrain(ctx,game,bounds){
 const train=wildSurface(game),chunks=worldGrid(train?.design)?.chunks;
 if(!chunks?.size||train.wildLandsOverview)return;
 const firstX=Math.floor(bounds.left/chunkSize),lastX=Math.floor(bounds.right/chunkSize);
 const firstY=Math.floor(bounds.top/chunkSize),lastY=Math.floor(bounds.bottom/chunkSize);
 const seed=game.seed||42;
 ctx.save();
 for(let cy=firstY;cy<=lastY;cy++)for(let cx=firstX;cx<=lastX;cx++){
  const chunk=chunks.get(cx+','+cy);
  if(!chunk)continue;
  for(const cell of chunk.values())if(cell.x+cellSize>bounds.left&&cell.x<bounds.right&&
    cell.y+cellSize>bounds.top&&cell.y<bounds.bottom)paintCell(ctx,cell,seed,train.design);
 }
 ctx.restore();
}
