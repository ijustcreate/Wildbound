export function setTreeFallDirection(tree,dx=1,dy=0){
 if(Math.hypot(dx,dy)<1e-6){dx=1;dy=0;}const length=Math.hypot(dx,dy);tree.fallX=dx/length;tree.fallY=dy/length;
 if(!Number.isFinite(tree.fallX)||!Number.isFinite(tree.fallY)){tree.fallX=1;tree.fallY=0;}
 tree.fallDirection=tree.fallX<0?-1:1;
}
export function treeFallVector(tree){return Number.isFinite(tree.fallX)&&Number.isFinite(tree.fallY)?{x:tree.fallX,y:tree.fallY}:{x:tree.fallDirection||1,y:0};}
export function applyTreeFall(c,tree,angle){
 if(!Number.isFinite(tree.fallX)||!Number.isFinite(tree.fallY)){c.rotate(angle);return;}
 const v=treeFallVector(tree),s=Math.sin(Math.abs(angle)),cos=Math.cos(Math.abs(angle));
 // Rotate height into the ground plane; preserve the fixed cut/root pivot.
 const yy=cos-v.y*s*.5;
 c.transform(1-Math.abs(v.x)*(1-cos),v.x*s,-v.x*s,Math.abs(yy)<.05?(yy<0?-.05:.05):yy,0,0);
}

/** Stable complementary, stepped splinters: both halves share the same native-pixel cut. */
export function treeFractureProfile(tree,cutY=-9,width=12,center=0){
 const seed=Number(tree.seed??tree.treeVariantSeed??((tree.artSourceX??tree.x??0)*.17+(tree.artSourceY??tree.y??0)))||0;
 const h=Math.max(2,Math.round(width*.32)),left=Math.round(center-width/2),count=Math.max(4,Math.round(width)),flip=Math.sin(seed*31.7)<0?-1:1;
 const shape=[0,-.28,.72,-1,.38,-.62,.45,0];
 return Array.from({length:count},(_,i)=>{const t=i/(count-1),k=Math.min(shape.length-1,Math.floor(t*(shape.length-.01)));return [left+i,Math.round(cutY+flip*h*shape[k])];});
}
export function clipTreeFracture(c,profile,upper,extent=200){
 const start=profile[0],end=profile[profile.length-1],edge=upper?-extent:extent;
 c.beginPath();c.moveTo(-extent,edge);c.lineTo(-extent,start[1]);c.lineTo(start[0],start[1]);
 for(const [x,y] of profile){c.lineTo(x,y);c.lineTo(x+1,y);}
 c.lineTo(extent,end[1]);c.lineTo(extent,edge);c.closePath();c.clip();
}
export function paintTreeFracture(c,profile,upper,colors){
 for(let i=1;i<profile.length-1;i++){const [x,y]=profile[i],dy=upper?-1:0;
  c.fillStyle=i%3===0?colors.dark:colors.light;c.fillRect(x,y+dy,1,1);
  if(i%3===1){c.fillStyle=colors.mid;c.fillRect(x,y+(upper?-3:1),1,2);}
 }
}
