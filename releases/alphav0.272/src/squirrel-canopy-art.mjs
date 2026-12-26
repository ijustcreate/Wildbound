import {drawTreeFoliage,treeBase,treeStructure,treeSeason,leafHabit} from './forest-tree-art.mjs';
import {squirrelRefugeTree} from './squirrel-canopy.mjs';

/** Repaint only real native leaf pixels over a tiny, stepped lower silhouette
 * of the squirrel. The tree is not duplicated, the branch/trunk is untouched,
 * and open air, head and upward tail remain visible. Uses existing foliage
 * raster cache / wind sampling; no readback, extra surface or full-tree mask. */
export function drawSquirrelCanopyOverlap(c,g,a,size=43,time=g?.time||0){
 if(a?.kind!=='squirrel')return false;
 const tree=squirrelRefugeTree(g,a);
 if(!tree||tree.kind==='leafless_tree'||treeSeason(tree,g)==='winter'&&leafHabit(tree)==='deciduous')return false;
 const foot=a.y-(a.groundHeight||0)-(a.jumpHeight||0);
 const base=treeBase(tree),scale=tree.size/64,shape=treeStructure(tree);
 const u=Math.max(.65,Math.min(1.3,size/43)),x=Math.round(a.x),y=Math.round(foot);
 // Low scalloped leaf edge across paws/belly. The upper cheek and feathered
 // plume sit above it even through the mouse-derived walk/groom cycle.
 const w=15*u,points=[[-w,-2*u],[-w*.66,-4*u],[-w*.38,-4*u],[-w*.38,-7*u],[-w*.12,-7*u],[-w*.12,-6*u],[w*.23,-6*u],[w*.23,-7*u],[w*.46,-7*u],[w*.46,-4*u],[w*.72,-4*u],[w*.72,-2*u],[w,-2*u],[w,4*u],[-w,4*u]];
 c.save();
 try{
  c.beginPath();for(let i=0;i<points.length;i++){const [dx,dy]=points[i];if(i)c.lineTo(x+Math.round(dx),y+Math.round(dy));else c.moveTo(x+Math.round(dx),y+Math.round(dy));}c.closePath();c.clip();
  c.translate(Math.round(base.x),Math.round(base.y));c.scale(scale,scale);c.transform(shape.width,0,shape.lean,shape.height,0,0);
  drawTreeFoliage(c,tree,time,g);
  return true;
 }finally{c.restore();}
}

