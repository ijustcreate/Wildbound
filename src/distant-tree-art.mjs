import {treeBase,treeType,treeSeason,leafHabit,treeStructure,treeStumpPalette} from './forest-tree-art.mjs';
import {mapleFoliageColors} from './forest-maple-art.mjs';

export function hasDistantTreeArt(p){
 return p.procedural&&(p.kind==='tree'||p.kind==='snow_tree')&&p.treeVariant!=='two-tier'&&
  !p.coastal&&!p.realmPalette&&!p.graveyard&&!p.realm&&!p.fallen&&!p.falling&&!p.burning&&!p.harvest&&
  !p.charred&&!p.depleted&&!p.hangingMoss&&!Number.isFinite(p.bushBurnAt);
}

// Native four-world-pixel grid. Each crown has a shaded skirt and one lit plane.
const crowns={
 oak:[[-5,-10,6,5],[5,-12,6,5],[-1,-17,7,5]],
 birch:[[-2,-10,3,5],[2,-14,3,5],[-1,-18,3,5]],
 maple:[[-5,-10,5,4],[4,-12,6,5],[-2,-17,5,5]],
 pine:[[0,-7,7,4],[0,-12,5,4],[0,-17,3,4]],
};
const summer={oak:['#304e36','#506c3e','#839750'],birch:['#3f5a39','#608049','#96ab5a'],pine:['#304935','#486442','#748652']};
function paintStamp(c,p,type,season,bare,variant){
 const wood=treeStumpPalette(p),maple=mapleFoliageColors(season);
 const colors=type==='pine'&&season==='winter'?['#29434a','#566e67','#b3c8d2']:
  type==='maple'?[maple[1],maple[3],maple[5]]:season==='autumn'&&leafHabit(p)==='deciduous'?['#615033','#9a813f','#ccae54']:summer[type];
 c.translate(15,25);c.fillStyle=wood.bark;c.fillRect(-1,-18,2,18);
 c.fillStyle=wood.highlight;c.fillRect(-1,-9,1,8);
 for(const [index,[cx,cy,rx,ry]] of crowns[type].entries()){
  const x=cx+(index===2?variant-1:0);
  if(bare){
   c.fillStyle=wood.bark;
   for(let i=0;i<=Math.abs(x);i++)c.fillRect(i*Math.sign(x),cy+Math.abs(x)-i,1,2);
   continue;
  }
  for(let y=-ry;y<=ry;y++){
   const span=type==='pine'?Math.floor(rx*(y+ry+1)/(2*ry+1)):Math.round(rx*Math.sqrt(Math.max(.04,1-(y/(ry+.3))**2)));
   c.fillStyle=colors[0];c.fillRect(x-span,cy+y,2*span+1,1);
   if(y<ry-1&&span){
    c.fillStyle=colors[1];c.fillRect(x-span,cy+y,Math.max(1,2*span-1),1);
    if(y<0){c.fillStyle=colors[2];c.fillRect(x-span+1,cy+y,Math.max(1,span-Math.abs(y+2)),1);}
   }
  }
 }
}
export function distantTreeSprite(p,world,entries){
 const type=treeType(p),season=treeSeason(p,world),habit=leafHabit(p);
 const variant=Math.abs(Math.floor(p.seed??p.x+p.y))%3;
 const key='tree-stamp:'+ [type,season,habit,variant].join(':');
 let entry=entries.get(key);
 if(!entry){
  const canvas=document.createElement('canvas');canvas.width=30;canvas.height=27;
  paintStamp(canvas.getContext('2d'),p,type,season,season==='winter'&&habit==='deciduous',variant);
  entry={canvas,bytes:canvas.width*canvas.height*4};
 }
 return {key,entry};
}
export function drawDistantTree(c,p,entry){
 const base=treeBase(p),shape=treeStructure(p),scale=p.size/16;
 c.save();c.imageSmoothingEnabled=false;c.translate(base.x,base.y);
 c.transform(scale*shape.width,0,scale*shape.lean,scale*shape.height,0,0);
 c.drawImage(entry.canvas,-15,-25);c.restore();
}