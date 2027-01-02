import {drawTreeFoliage,treeBase,treeStructure,treeSeason,leafHabit,isTwoTierForestTree} from './forest-tree-art.mjs';
import {squirrelRefugeTree} from './squirrel-canopy.mjs';
import {TALL_TREE_TRUNK_JUNCTION} from './forest-tree-form.mjs';
import {forestTreeForm} from './forest-tree-art.mjs';
/** Both the squirrel and the exact foreground foliage overlap inherit their
 * host's current renderer opacity. Ground running and midair hops stay opaque. */
export function squirrelHostOpacity(g,a,resolve){
 const tree=squirrelRefugeTree(g,a);if(!tree)return 1;
 const tier=isTwoTierForestTree(tree)?((a.groundHeight||0)>-forestTreeForm(tree).trunk[TALL_TREE_TRUNK_JUNCTION][1]*tree.size/64*treeStructure(tree).height?'upper':'lower'):null;
 const alpha=resolve(tree,tier);
 return Number.isFinite(alpha)?Math.max(0,Math.min(1,alpha)):1;
}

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
 const u=Math.max(.65,Math.min(1.3,size/43)),x=Math.round(a.x),y=Math.round(foot)+(a.squirrelTree?.phase==='sleep'?Math.round(4*u):0);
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


// Fade the completed native sprite + leaf cutout as ONE draw. Applying alpha
// per pixel to overlapping rig parts would make the faded squirrel opaque.
let hostFadeSurface;
export function paintSquirrelHostGroup(c,g,a,resolve,paint,size=43){
 const alpha=squirrelHostOpacity(g,a,resolve);
 if(alpha>=.995)return paint(c);
 if(typeof document==='undefined'&&typeof OffscreenCanvas==='undefined'){
  c.save();c.globalAlpha*=alpha;try{return paint(c);}finally{c.restore();}
 }
 const margin=Math.max(48,Math.ceil(size*1.4)),left=Math.floor(a.x-margin),top=Math.floor(a.y-(a.groundHeight||0)-(a.jumpHeight||0)-margin),span=margin*2;
 hostFadeSurface??=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(span,span):document.createElement('canvas');
 if(hostFadeSurface.width!==span||hostFadeSurface.height!==span){hostFadeSurface.width=span;hostFadeSurface.height=span;}
 const pen=hostFadeSurface.getContext('2d');pen.setTransform(1,0,0,1,0,0);pen.globalAlpha=1;pen.globalCompositeOperation='source-over';pen.filter='none';pen.clearRect(0,0,span,span);pen.imageSmoothingEnabled=false;pen.save();pen.translate(-left,-top);
 try{paint(pen);}finally{pen.restore();}
 c.save();c.globalAlpha*=alpha;c.imageSmoothingEnabled=false;c.drawImage(hostFadeSurface,left,top);c.restore();
}
