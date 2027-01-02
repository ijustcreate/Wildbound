import {beatFrame,beatTime,beats,plantGroup} from './pixel-beats.mjs';
// Shared tree art has no world/catalog imports, so it can also paint editor sprites.
import {forestSettings} from './forest-settings.mjs';
import {paintOrchardApples} from './orchard-apple-art.mjs';
import {applyTreeFall,treeFractureProfile,clipTreeFracture,paintTreeFracture} from './tree-fall.mjs';
import {vegetationWindStrength,leafClusterMotion} from './vegetation-motion.mjs';
import {MAPLE_BARK,mapleFoliageColors,paintMapleFoliageCluster} from './forest-maple-art.mjs';
import {paintForestCanopy} from './forest-canopy-art.mjs';
import {paintPineTier} from './forest-pine-art.mjs';
import {makeTreeForm,treeStemAt,TALL_TREE_LOWER_CROWNS,TALL_TREE_TRUNK_JUNCTION} from './forest-tree-form.mjs';
import {drawPalmFronds,drawPalmWood,palmStructure,palmTrunkPoint} from './forest-palm-art.mjs';
export {drawPalmFronds,palmStructure} from './forest-palm-art.mjs';
const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
const standardTreeTypes=['oak','birch','pine'];
export const TREE_TYPES=[...standardTreeTypes,'maple'];
const tallCrownTop=162;
export const palmBase=p=>({x:p.x,y:Number.isFinite(p.rootY)?p.rootY:p.y+p.size*.19});
export function drawPalmTrunk(c,p){drawPalmWood(c,p,drawTreeRoots);}
export const treeType=p=>TREE_TYPES.includes(p.treeType)?p.treeType:p.kind==='snow_tree'?'pine':standardTreeTypes[Math.floor(hash(p.artSourceX??p.x,p.artSourceY??p.y)*standardTreeTypes.length)];
export const treeBase=p=>({x:p.x,y:Number.isFinite(p.rootY)?p.rootY:p.y+p.size*.35});
export function treeSeason(p,g={}){if(g.trainTest?.finalGame?.neighborhood&&!g.trainTest.finalGame.opened&&!g.trainTest.design?.activeRoom&&g.trainTest.finalGame.western){return treeType(p)==='pine'?'summer':hash(p.seed??p.x,p.y)<.30?'winter':'autumn';}return p.season|| (forestSettings.season==='auto'?(g.generatedEnvironment==='ice'||p.kind==='snow_tree'?'winter':p.autumnAccent||p.treeType==='maple'?'autumn':'summer'):forestSettings.season);}
export const leafHabit=p=>p.leafHabit||(p.treeType==='maple'?'deciduous':forestSettings[treeType(p)]);
const structureCache=new WeakMap(),formCache=new WeakMap();
export function treeStructure(p){
 const x=p.artSourceX??p.x,y=p.artSourceY??p.y;
 const cached=structureCache.get(p),{trunkHeight,canopyWidth,branchSpread}=forestSettings;
 if(cached&&cached.inputSeed===p.seed&&(p.seed!=null||cached.x===x&&cached.y===y)&&
    cached.trunkHeight===trunkHeight&&cached.canopyWidth===canopyWidth&&cached.spread===branchSpread)return cached.structure;
 const seed=p.seed??hash(p.artSourceX??p.x,p.artSourceY??p.y)*1000;
 const structure={height:(.88+hash(seed,2)*.24)*trunkHeight,width:(.85+hash(seed,3)*.3)*canopyWidth,
  lean:(hash(seed,4)-.5)*.16,branchSpread:(.8+hash(seed,5)*.4)*branchSpread,seed};
 structureCache.set(p,{inputSeed:p.seed,x,y,trunkHeight,canopyWidth,spread:branchSpread,structure});
 return structure;
}
export const isTwoTierForestTree=p=>p.kind==='tree'&&p.procedural&&p.treeVariant==='two-tier'&&treeType(p)==='oak';
export const twoTierForestTreeHeight=p=>tallCrownTop*p.size/64*treeStructure(p).height;

export function forestTreeForm(p,shape=treeStructure(p)){
 const type=isTwoTierForestTree(p)?'tallOak':treeType(p),cached=formCache.get(shape);
 if(cached?.type===type)return cached.form;
 const form=makeTreeForm(type,shape.seed,shape.branchSpread);
 formCache.set(shape,{type,form});
 return form;
}

// Art-space tests use the same authored form and shear as the raster.  The
// old rectangle ended halfway up ancient crowns and missed their side limbs.
export const isNativeForestCanopy=p=>p.procedural&&['tree','snow_tree'].includes(p.kind)&&!p.realm&&!p.graveyard&&!p.coastal&&!p.fallen&&!p.falling&&!p.burning&&!p.depleted;
export function nativeForestCanopyMask(p,player){
 if(!isNativeForestCanopy(p)||player.room||player.hp<=0)return 0;
 const base=treeBase(p);
 if(player.y>=base.y||Math.abs(player.x-base.x)>p.size*2.1+12)return 0;
 const scale=p.size/64,shape=treeStructure(p);
 const foot=(player.y-(player.jumpHeight||0)-(player.groundHeight||0)-base.y)/(scale*shape.height);
 const head=foot-32/(scale*shape.height),half=8/(scale*shape.width),tall=isTwoTierForestTree(p);
 if(foot<-(tall?176:115)||head>8)return 0;
 const xAt=y=>((player.x-base.x)/scale-shape.lean*y)/shape.width;
 const overlaps=([cx,cy,rx,ry])=>{
  const y=Math.max(head,Math.min(foot,cy)),dx=Math.max(0,Math.abs(xAt(y)-cx)-half);
  return (dx/(rx+4))**2+((y-cy)/(ry+4))**2<=1||
    p.hangingMoss&&head<cy+ry+17&&foot>cy+ry*.65&&Math.abs(xAt(cy+ry)-cx)<rx*.75+half;
 };
 // Intersect the vertical avatar capsule with each articulated, tapered limb.
 // Test the overlap interval endpoints (the two sheared centerlines are linear).
 const limb=(ax,ay,bx,by,w)=>{
  const lo=Math.max(head,Math.min(ay,by)-w),hi=Math.min(foot,Math.max(ay,by)+w);
  if(lo>hi)return false;
  if(Math.abs(by-ay)<.001){const x=xAt(Math.max(head,Math.min(foot,ay)));return x>=Math.min(ax,bx)-w-half&&x<=Math.max(ax,bx)+w+half;}
  const delta=y=>xAt(y)-(ax+(bx-ax)*Math.max(0,Math.min(1,(y-ay)/(by-ay))));
  const da=delta(lo),db=delta(hi);
  return da*db<=0||Math.min(Math.abs(da),Math.abs(db))<=w+half;
 };
 const {crowns,trunk,branches}=forestTreeForm(p,shape);let mask=0;
 for(let i=0;i<crowns.length;i++)if(overlaps(crowns[i]))mask|=tall&&i>=TALL_TREE_LOWER_CROWNS?2:1;
 for(const b of branches)if(limb(b.x,b.y,b.elbowX,b.elbowY,b.thickness*.5+2)||limb(b.elbowX,b.elbowY,b.tipX,b.tipY,b.thickness*.3+2))mask|=tall&&b.crown>=TALL_TREE_LOWER_CROWNS?2:1;
 // A tall fork has a stem in each independent depth tier. Roots are never
 // faded. Standard trunks remain solid while their leaves/limbs uncover actors.
 if(tall)for(let i=1;i<trunk.length;i++){const [ax,ay,aw]=trunk[i-1],[bx,by,bw]=trunk[i];if(limb(ax,ay,bx,by,Math.max(aw,bw)/2))mask|=i>TALL_TREE_TRUNK_JUNCTION?2:1;}
 return mask;
}
export function forestTreeTierOcclusion(p,player){
 const mask=isTwoTierForestTree(p)?nativeForestCanopyMask(p,player):0;
 return {lower:Boolean(mask&1),upper:Boolean(mask&2)};
}
// Keep only active transitions per renderer; camera owners are filtered by
// the caller. Dormant trees retain their original streamed/full-raster path.
// Reveal only local, currently engaged walkers and owned companions near a
// living camera-owned explorer. No offscreen/player-two global tree fading.
export function closeCanopySubjects(viewers,actors,limit=4,...others){
 if(!viewers.length)return viewers;
 const chosen=[];
 for(const group of [actors,...others])for(const a of group){
  if(!a||a.hp<=0||a.room||a.hidden||a.controlledBy||a.graveEmergence||a.intangible||a.flying||a.swimming||viewers.includes(a))continue;
  let distance=Infinity;
  for(const p of viewers){
   if(p.hp<=0||p.room)continue;
   const owned=(a.hunterPet||a.pet||a.heroFollower||a.faction==='ally')&&(a.owner===p.id||a.allyOwner===p.id||a.leader===p||a.leader?.id===p.id);
   if(!owned&&a.state!=='hunt'&&a.state!=='attack'&&a.state!=='charge'&&a.state!=='windup')continue;
   const d=(a.x-p.x)**2+(a.y-p.y)**2;if(d<=(owned?136:92)**2)distance=Math.min(distance,d);
  }
  if(!Number.isFinite(distance)||chosen.some(q=>q.a===a))continue;
  let i=chosen.findIndex(q=>distance<q.distance);if(i<0)i=chosen.length;if(i>=limit)continue;
  chosen.splice(i,0,{a,distance});if(chosen.length>limit)chosen.pop();
 }
 return chosen.length?[...viewers,...chosen.map(q=>q.a)]:viewers;
}
export function nativeForestCanopyFade(renderer,tree,viewers,dt){
 if(!isNativeForestCanopy(tree))return null;
 const key=tree.id??tree.kind+':'+tree.x+':'+tree.y;
 let state=renderer.nativeForestFades?.get(key),mask=0;
 const now=performance.now();if(state&&now-state.seen>850){renderer.nativeForestFades.delete(key);state=null;}
 for(const p of viewers)mask|=nativeForestCanopyMask(tree,p);
 if(!mask&&!state)return null;
 const fades=renderer.nativeForestFades??=new Map();
 if(!state)state={lower:1,upper:1};state.seen=now;
 const blend=1-Math.exp(-Math.max(0,Math.min(.12,dt||0))*12);
 state.lower+=((mask&1?.25:1)-state.lower)*blend;
 state.upper+=((mask&2?.25:1)-state.upper)*blend;
 if(!mask&&state.lower>.995&&state.upper>.995){fades.delete(key);return null;}
 fades.delete(key);fades.set(key,state);
 while(fades.size>96)fades.delete(fades.keys().next().value);
 return state;
}
export function drawNativeForestFade(c,p,time,g,fade){
 const alpha=c.globalAlpha;c.save();
 if(isTwoTierForestTree(p)){
  c.globalAlpha=alpha*fade.lower;drawForestTree(c,p,time,g,'lower');
  c.globalAlpha=alpha*fade.upper;drawForestTree(c,p,time,g,'upper');
  c.globalAlpha=alpha;drawForestTree(c,p,time,g,'roots');
 }else{
  c.globalAlpha=alpha;drawForestTree(c,p,time,g,'trunk');
  c.globalAlpha=alpha*fade.lower;drawForestTree(c,p,time,g,'canopy');
 }
 c.restore();
}
export function treeStumpPalette(p){
 if(p.realmPalette==='forbiddenForest')return {shadow:'#26332f',bark:'#51493e',highlight:'#8d866d',rings:'#3e3c32',root:'#595748'};
 if(p.realmPalette==='shadow')return {shadow:'#242137',bark:'#51415f',highlight:'#8c7397',rings:'#352c48',root:'#564961'};
 if(p.kind==='palm')return {shadow:'#403729',bark:'#94734c',highlight:'#c7a171',rings:'#695238',root:'#796043'};
 const type=treeType(p);
 if(type==='maple')return MAPLE_BARK;
 if(type==='birch')return {shadow:'#343b35',bark:'#c9cbb3',highlight:'#ebebcf',rings:'#4f5650',root:'#bfc3af'};
 if(type==='pine')return {shadow:'#39332a',bark:'#6d543d',highlight:'#a38661',rings:'#493d31',root:'#6d5942'};
 return {shadow:'#382f29',bark:'#70553d',highlight:'#b08e60',rings:'#523e2f',root:'#765d43'};
}
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));};
function line(c,x,y,xx,yy,width,color){const n=Math.ceil(Math.hypot(xx-x,yy-y));for(let i=0;i<=n;i++)rect(c,x+(xx-x)*i/(n||1)-width/2,y+(yy-y)*i/(n||1),width,width,color);}
function crown(c,x,y,rx,ry,color,seed){for(let row=-ry;row<=ry;row+=2){const half=Math.sqrt(Math.max(0,1-row*row/(ry*ry)))*rx,jag=hash(Math.floor(row/4),seed)*3;rect(c,x-half+jag-1,y+row,half*2-jag+hash(row,seed)*2,2,color);}}
export const TREE_CUT_Y=-9;
export function treeFallPose(p){
 const progress=Math.max(0,Math.min(1,(p.falling||0)/1.1));
 return {cutY:TREE_CUT_Y,angle:(p.fallDirection||1)*Math.PI/2*(.08*progress+.92*progress**2.2),alpha:Math.max(0,Math.min(1,(1.5-(p.falling||0))/.25))};
}
export function drawTreeRoots(c,p){
 const colors=treeStumpPalette(p),seed=p.seed??hash(p.artSourceX??p.x,p.artSourceY??p.y)*1000;
 // Tapered, branching roots end individually; there is no rectangular ground pad.
 for(let i=0;i<5;i++){
  const sign=i%2?-1:1,end=sign*(7+hash(seed,i)*8),ey=1+hash(i,seed)*4;
  const mx=end*.52,my=-2+hash(seed,i+5)*3;
  line(c,sign*2,-6,mx,my,4,colors.shadow);line(c,mx,my,end,ey,2,colors.shadow);
  line(c,sign*2,-5,mx,my,2,colors.root);
  line(c,mx,my,end,ey-1,1,sign<0?colors.highlight:colors.root);
  if(i%2)line(c,mx,my,end*.8,ey+2,1,colors.root);
 }
}
function paintTaper(c,x,y,width,endX,endY,endWidth,colors,lit){
 const steps=Math.max(1,Math.ceil(Math.hypot(endX-x,endY-y)));
 for(let i=0;i<=steps;i++){
  const t=i/steps,w=Math.max(1,Math.round(width+(endWidth-width)*t));
  // Round each cross section and continue the grain around the elbow.
  const left=Math.round(x+(endX-x)*t-w/2+Math.sin(t*Math.PI)*Math.sign(endX-x)*.7);
  const top=Math.round(y+(endY-y)*t-w*.32);
  if(w<4){rect(c,left,top,w,w,colors.shadow);continue;}
  const cut=Math.max(1,Math.floor(w*.22));
  rect(c,left+cut,top,w-2*cut,w,colors.shadow);
  rect(c,left,top+cut,w,w-2*cut,colors.shadow);
  rect(c,left+1,top+cut,w-2,w-2*cut,colors.bark);
  rect(c,left+cut,top+1,w-2*cut,w-2,colors.bark);
  if(lit&&w>=5){rect(c,left+1,top+cut,1,Math.max(1,w-2*cut),colors.root);if(Math.sin(top*.42+left*.18)>-.42)rect(c,left+1,top+cut,1,2,colors.highlight);if(w>=9&&Math.sin(top*.23+left*.14)>.38)rect(c,left+2,top+cut,1,2,colors.highlight);}
  if(w>=7)rect(c,left+w-3,top+cut,1,2,colors.rings);
 }
}

function paintStem(c,trunk,start,end,colors,birch){
 for(let i=start+1;i<=end;i++){
  paintTaper(c,...trunk[i-1],...trunk[i],colors,true);
 }
 const bottom=trunk[start][1]-4,top=trunk[end][1]+5;
 for(let y=bottom,i=0;y>top;y-=birch?5:9,i++){
  const [x,w]=treeStemAt(trunk,y);
  if(w<4)continue;
  if(birch)rect(c,x+(i%2===0?-w*.40:0),y,Math.max(1,w*.43),1,colors.rings);
  else{
   const offset=Math.round(Math.sin(y*.24)*w*.17);
   line(c,x+offset,y,x+offset+(i%2?1:-1),y-3,1,colors.rings);
   rect(c,x+offset-1,y-2,1,2,colors.root);
  }
 }
}

function paintBranches(c,branches,colors,tier){
 for(const b of branches){
  if(tier&&!inTreeTier(b.crown,tier))continue;
  const taper=Math.max(2,Math.round(b.thickness*.58));
  paintTaper(c,b.x,b.y,b.thickness,b.elbowX,b.elbowY,taper,colors,b.tipX<b.x);
  paintTaper(c,b.elbowX,b.elbowY,taper,b.tipX,b.tipY,1,colors,false);
  if(b.fork){
   const side=Math.sign(b.tipX-b.x),rise=Math.min(10,4+Math.abs(b.tipX-b.x)*.14);
   line(c,b.elbowX,b.elbowY,b.elbowX+side*rise*.48,b.elbowY-rise,1,colors.root);
  }
 }
}

// Project the canopy onto the stem after the cached tree is composited.
// Work in the wood's own grid so moving patches stop at the bark outline.
const leafShadeLayouts=new WeakMap();
function leafShadeLayout(trunk){
 let layout=leafShadeLayouts.get(trunk);if(layout)return layout;
 const rows=[];let left=Infinity,right=-Infinity;
 for(let y=-23;y<=-5;y+=2){
  const [x,w]=treeStemAt(trunk,y),parts=[];
  for(let u=Math.ceil(x-w*.43);u<x+w*.43;u+=2){
   const width=Math.min(2,Math.ceil(x+w*.43-u));
   parts.push([u,width,u*.87+y*.52]);left=Math.min(left,u);right=Math.max(right,u+width);
  }
  if(parts.length)rows.push({y,parts,weight:Math.min(1,-y/12)});
 }
 layout={rows,left,right};leafShadeLayouts.set(trunk,layout);return layout;
}
export function drawLeafShade(c,p,time,elapsed=0,bounds=null){
 if(!['tree','snow_tree'].includes(p.kind)||p.depleted||p.fallen||p.falling||p.burning||p.torchBurn||p.size<38)return;
 const sun=206+elapsed*.75,light=Math.max(0,Math.sin((elapsed+30)*Math.PI/300));
 if(light<.04||treeSeason(p)==='winter'&&treeType(p)!=='pine')return;
 const shape=treeStructure(p),{trunk,crowns}=forestTreeForm(p,shape),base=treeBase(p),scale=p.size/64;
 const layout=leafShadeLayout(trunk),bx=Math.round(base.x),by=Math.round(base.y);
 // A crown may still be visible when this tiny ground-side trunk patch is
 // far outside the camera. Test its exact transformed rectangle, padded
 // generously for raster edges; blurred/special callers omit bounds.
 if(bounds&&layout.rows.length){
  const leanA=-23*shape.lean,leanB=-3*shape.lean,lo=bx+(Math.min(layout.left*shape.width,layout.right*shape.width)+Math.min(leanA,leanB))*scale,
   hi=bx+(Math.max(layout.left*shape.width,layout.right*shape.width)+Math.max(leanA,leanB))*scale,
   a=by-23*shape.height*scale,b=by-3*shape.height*scale;
  if(hi<bounds.left-16||lo>bounds.right+16||Math.max(a,b)<bounds.top-16||Math.min(a,b)>bounds.bottom+16)return;
 }
 const drift=Math.sin(beatTime(time,beats.branch,plantGroup(p.x,p.y))*1.45+shape.seed)*1.2,angle=Math.cos(sun*Math.PI/180);
 const cover=crowns?.length?Math.min(1,crowns.length*.24):.72;
 c.save();c.translate(bx,by);c.scale(scale,scale);
 c.transform(shape.width,0,shape.lean,shape.height,0,0);
 c.fillStyle='#101c28';const alpha=c.globalAlpha*cover*light;
 for(const {y,parts,weight}of layout.rows){
  const row=Math.cos(y*.87+shape.seed+drift*.51);
  for(const [u,width,phase]of parts){
   const leaf=Math.sin(phase+drift+angle*5)+row;
   c.globalAlpha=alpha*(.21+.08*leaf)*weight;
   c.fillRect(u,y,width,2);
  }
 }
 c.restore();
}

export function drawTreeTrunk(c,p,{trunk}=forestTreeForm(p)){
 paintStem(c,trunk,0,trunk.length-1,treeStumpPalette(p),treeType(p)==='birch');
 drawTreeRoots(c,p);
}
export function drawTreeBranches(c,p,{branches}=forestTreeForm(p)){
 paintBranches(c,branches,treeStumpPalette(p));
}
function drawTallOakWood(c,p,tier){
 const {trunk,branches}=forestTreeForm(p),colors=treeStumpPalette(p),upper=tier==='upper';
 paintStem(c,trunk,upper?TALL_TREE_TRUNK_JUNCTION:0,upper?trunk.length-1:TALL_TREE_TRUNK_JUNCTION,colors,false);
 paintBranches(c,branches,colors,tier);
}
const foliageCache=new Map();
const canopyColors={
 forbiddenOak:['#193a30','#284b38','#34583f','#496645','#53734b','#6d8754','#93a467'],
 forbiddenPine:['#18342f','#254638','#335441','#42654b','#547750','#6d8c64','#90a780'],
 oak:['#24382b','#304c34','#406039','#53713d','#698644','#879d50','#a8b45e'],
 birch:['#2d4531','#3e5a36','#526e3d','#648b45','#7c9d4e','#98ad5a','#bbc46d'],
 pine:['#223a2e','#2f4a35','#3c5f3e','#4f7342','#64884c','#849c58','#a5b56b'],
 snowPine:['#1d3437','#29434a','#365255','#475e5e','#566e67','#6b8575','#8f9a85'],
 autumn:['#4c4330','#615033','#796437','#9a813f','#b19848','#ccae54','#e0c66b'],
 shadow:['#29233e','#372c4e','#47385f','#56446e','#695980','#82719b','#a095ba'],
};
const inTreeTier=(i,tier)=>tier==='upper'?i>=TALL_TREE_LOWER_CROWNS:tier==='lower'?i<TALL_TREE_LOWER_CROWNS:true;
function treeRaster(width,height){
 if(typeof document==='undefined')return new OffscreenCanvas(width,height);
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 return canvas;
}
const windPatches=new Map();
function leafTextureFrame(layer,phase){
 if(phase===0)return layer.canvas;
 layer.frames??=[];if(layer.frames[phase])return layer.frames[phase];
 const source=layer.canvas,canvas=treeRaster(source.width,source.height),pen=canvas.getContext('2d');pen.imageSmoothingEnabled=false;
 // Displace short, staggered patches of leaves by a native pixel. Keep the
 // dark mass intact so the wind can turn leaf tips without striping the crown.
 pen.drawImage(source,0,0);
 const key=canvas.width+':'+canvas.height+':'+phase;
 let patches=windPatches.get(key);
 if(!patches){
  patches=[];
  for(let y=3;y<canvas.height-5;y+=7)for(let x=3+(y%2)*3;x<canvas.width-6;x+=8){
   const motion=Math.sin(x*.36+y*.25+phase*Math.PI/2);
   if(Math.abs(motion)<.46)continue;
   const width=3+Math.floor(hash(x,y)*3),height=3+Math.floor(hash(y,x)*2);
   patches.push([x,y,width,height,x+Math.sign(motion)]);
  }
  if(windPatches.size>=32)windPatches.delete(windPatches.keys().next().value);
  windPatches.set(key,patches);
 }
 for(const [x,y,w,h,to] of patches)pen.drawImage(source,x,y,w,h,to,y,w,h);
 pen.globalCompositeOperation='destination-in';pen.drawImage(source,0,0);layer.frames[phase]=canvas;return canvas;
}
export function drawTreeFoliage(c,p,time,g={},tier,orchard=false){
 if(p.kind==='leafless_tree')return;
 const type=treeType(p),season=treeSeason(p,g),habit=leafHabit(p);
 if(season==='winter'&&habit==='deciduous')return;
 if(typeof document==='undefined'&&typeof OffscreenCanvas==='undefined'){paintTreeFoliage(c,p,time,g,null,tier);return;}
 const shape=treeStructure(p),key=[type,p.treeVariant,season,habit,p.artSourceX??p.x,p.artSourceY??p.y,shape.seed,shape.branchSpread,p.realmPalette,p.hangingMoss,orchard].join(':');
 let layers=foliageCache.get(key);
 if(!layers){
  const {crowns}=forestTreeForm(p,shape),style=treeFoliageStyle(p,type,season,habit,shape);
  layers=crowns.map(([cx,cy,rx,ry],i)=>{
   // Include the longest leaf tips, overlaps and seasonal snow in the raster.
   const margin=9+Math.ceil(rx*.18),x=Math.floor(cx-rx-margin),y=Math.floor(cy-ry-10);
   const canvas=treeRaster(Math.ceil(rx*2+margin*2+1),Math.ceil(ry*2+22+(style.hangingMoss?9:0)));
   const ctx=canvas.getContext('2d');ctx.translate(-x,-y);paintTreeCluster(ctx,crowns,i,style);
   // Fruit shares the foliage layer's exact local transform and branch sway.
   const fruit=orchard?treeRaster(canvas.width,canvas.height):null;
   if(fruit){const pen=fruit.getContext('2d');pen.translate(-x,-y);paintOrchardApples(pen,crowns,i,p.seed??shape.seed);}
   return {canvas,x,y,fruit};
  });
  if(foliageCache.size>=128)foliageCache.delete(foliageCache.keys().next().value);
  foliageCache.set(key,layers);
 }
 const strength=vegetationWindStrength(g)*forestSettings.wind;
 c.save();c.imageSmoothingEnabled=false;
 const x=p.artSourceX??p.x,y=p.artSourceY??p.y,group=plantGroup(x,y);
 const branch=beatFrame(time,beats.branch,group);
 const leaf=beatFrame(time*forestSettings.leafFlutter,beats.leaf,group);
 layers.forEach((layer,i)=>{
  if(!inTreeTier(i,tier))return;
  // Both tiers can draw from the same cached artwork. Recompute the
  // two-pixel offsets only when the wind or its sampling beat changes.
  if(layer.branch!==branch||layer.strength!==strength){
   layer.motion=leafClusterMotion(x,y,time,i,strength);
   layer.branch=branch;layer.strength=strength;
  }
  const phase=((leaf+i+Math.floor(shape.seed||0))%4+4)%4;
  layer.drawX=layer.x+Math.round(layer.motion.x*forestSettings.canopySway);
  layer.drawY=layer.y+Math.round(layer.motion.y*forestSettings.canopySway);
  c.drawImage(leafTextureFrame(layer,phase),layer.drawX,layer.drawY);
 });
 if(orchard)layers.forEach((layer,i)=>{if(layer.fruit&&inTreeTier(i,tier))c.drawImage(layer.fruit,layer.drawX,layer.drawY);});
 c.restore();
}
function treeFoliageStyle(p,type,season,habit,shape){
 const autumn=season==='autumn'&&habit==='deciduous',shadow=p.realmPalette==='shadow';
 const palette=p.realmPalette==='forbiddenForest'?(type==='pine'?'forbiddenPine':'forbiddenOak'):shadow?'shadow':type==='pine'&&season==='winter'?'snowPine':autumn?'autumn':type;
 const colors=canopyColors[palette]??canopyColors.oak;
 return {type,season,shadow,colors,tall:isTwoTierForestTree(p),seed:hash(shape.seed,hash(p.artSourceX??p.x,p.artSourceY??p.y)),hangingMoss:p.hangingMoss};
}
function paintHangingMoss(c,x,y,rx,ry,seed){
 const lean=hash(seed,12)>.5?1:-1;
 const clusterX=x+rx*(hash(seed,5)-.5)*.82;
 for(let strand=0;strand<5;strand++){
  const rootX=clusterX+(strand-2)*2;
  const rootY=y+ry*(.65+hash(seed,strand)*.21);
  const endY=rootY+7+Math.floor(hash(strand+2,seed)*10);
  line(c,rootX,rootY,rootX+lean,endY,2,'#314e39');
  line(c,rootX-1,rootY+1,rootX+lean-1,endY-2,1,'#6a8756');
  if(strand%2===0)rect(c,rootX+lean-1,endY-3,2,2,'#879762');
 }
}

function paintTreeCluster(c,crowns,i,{type,season,shadow,colors,tall,seed,hangingMoss}){
 const [x,y,rx,ry]=crowns[i];
 if(type==='pine'){
  paintPineTier(c,x,y,rx,ry,colors,seed*91+i*7.3,{top:i===crowns.length-1,snow:season==='winter'});
  return;
 }
 if(type==='maple'&&!shadow){paintMapleFoliageCluster(c,x,y,rx,ry,seed,i,season);return;}
 const heightIndex=tall?i%TALL_TREE_LOWER_CROWNS:i;
 if(type==='maple')paintMapleFoliageCluster(c,x,y,rx,ry,seed,i,season,colors);
 else paintForestCanopy(c,x,y,rx,ry,colors,seed*91+i*7.3,{
  exposure:Math.min(.34,heightIndex*.15-.24)+(hash(i+11,seed)-.5)*.18,
 });
 if(hangingMoss&&(i===0||i===1||i===3))paintHangingMoss(c,x,y,rx,ry,seed+i*7);
 if(season==='winter'){
  const lobes=Math.max(3,Math.round(rx/5));
  for(let n=0;n<lobes;n++){
   const u=lobes===1?0:n/(lobes-1)*2-1,lx=x+u*rx*.72;
   const ly=y-ry*(.40+.20*(1-u*u))+(hash(seed+i,n)-.5)*5;
   const w=rx/lobes*(.75+hash(i+n,seed)*.45)+1,h=3+hash(seed,n+i*9)*3;
   crown(c,lx,ly+1,w,h,'#8caeb9',seed+i+n);
   crown(c,lx-.5,ly-1,w*.92,h*.80,'#d3e8eb',seed+i+n);
   crown(c,lx-1,ly-2,w*.73,h*.58,'#f0faf5',seed+i+n);
  }
 }
}
export function paintTreeFoliage(c,p,time,g={},onlyCluster=null,tier){
 const type=treeType(p),season=treeSeason(p,g),habit=leafHabit(p);
 if(p.kind==='leafless_tree'||season==='winter'&&habit==='deciduous')return;
 const shape=treeStructure(p),{crowns}=forestTreeForm(p,shape),style=treeFoliageStyle(p,type,season,habit,shape);
 for(let i=0;i<crowns.length;i++){
  if((onlyCluster===null||i===onlyCluster)&&inTreeTier(i,tier))paintTreeCluster(c,crowns,i,style);
 }
}
const woodSprites=new Map();
const WOOD_SPRITE_LIMIT=512;let woodHits=0,woodMisses=0;
export function treeWoodCacheStats(){
 let bytes=0;
 for(const entry of woodSprites.values())for(const part of ['trunk','branches','lower','upper','roots']){
  const sprite=entry[part];if(sprite)bytes+=sprite.width*sprite.height*4;
 }
 return {hits:woodHits,misses:woodMisses,entries:woodSprites.size,limit:WOOD_SPRITE_LIMIT,bytes};
}
function drawTreeWood(c,p,part){
 const tallPart=part==='lower'||part==='upper';
 const paint=tallPart?(pen,prop)=>drawTallOakWood(pen,prop,part):part==='trunk'?drawTreeTrunk:part==='roots'?drawTreeRoots:drawTreeBranches;
 if(typeof document==='undefined'&&typeof OffscreenCanvas==='undefined'){paint(c,p);return;}
 const signature=[p.seed,p.x,p.y,treeType(p),p.treeVariant,p.realmPalette,forestSettings.branchSpread].join(':');
 let entry=woodSprites.get(signature);
 if(!entry){woodMisses++;entry={};if(woodSprites.size>=WOOD_SPRITE_LIMIT)woodSprites.delete(woodSprites.keys().next().value);}
 else {woodHits++;woodSprites.delete(signature);}woodSprites.set(signature,entry);
 if(!entry[part]){
  let x=tallPart?56:part==='branches'?48:22;
  const y=tallPart?146:part==='roots'?8:88;
  if(tallPart||part==='branches')for(const branch of forestTreeForm(p).branches){
   x=Math.max(x,Math.ceil(Math.abs(branch.tipX)+branch.thickness+6));
  }
  const canvas=treeRaster(x*2,y+16),pen=canvas.getContext('2d');
  pen.translate(x,y);paint(pen,p);entry[part]=canvas;
 }
 const sprite=entry[part];c.drawImage(sprite,-sprite.width/2,16-sprite.height);
}
let treeTierSurface;
function drawTallTreeTier(c,p,time,g,tier){
 const paint=pen=>{drawTreeWood(pen,p,tier==='canopy'?'branches':tier);drawTreeFoliage(pen,p,time,g,tier);};
 if(c.globalAlpha===1||typeof document==='undefined'&&typeof OffscreenCanvas==='undefined'){paint(c);return;}
 // Fade the finished tier as one image so overlapping leaf clumps stay even.
 const x=104,y=163;
 treeTierSurface??=treeRaster(x*2,y+16);
 const pen=treeTierSurface.getContext('2d');
 pen.setTransform(1,0,0,1,0,0);pen.imageSmoothingEnabled=false;pen.clearRect(0,0,treeTierSurface.width,treeTierSurface.height);
 pen.translate(x,y);paint(pen);c.drawImage(treeTierSurface,-x,-y);
}

export function drawForestTree(c,p,time,g={},tier,orchard=false){
 // This also runs inside OffscreenCanvas prop rasters. Snap the wood to the
 // same native sampling as the leaves before compositing either layer.
 const b=treeBase(p),s=p.size/64;c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(b.x),Math.round(b.y));c.scale(s,s);
 const shape=treeStructure(p);c.transform(shape.width,0,shape.lean,shape.height,0,0);
 if(isTwoTierForestTree(p)){
  if(p.falling||p.fallen){
   drawSplitTree(c,p,()=>{drawTreeWood(c,p,'lower');drawTreeWood(c,p,'roots');},()=>{
    drawTreeFoliage(c,p,time,g,'lower');drawTallTreeTier(c,p,time,g,'upper');
   });
  }else{
   if(!tier||tier==='lower')drawTallTreeTier(c,p,time,g,'lower');
   if(!tier||tier==='upper')drawTallTreeTier(c,p,time,g,'upper');
   if(!tier||tier==='roots')drawTreeWood(c,p,'roots');
  }
 }else if(!p.falling&&!p.fallen&&tier==='trunk')drawTreeWood(c,p,'trunk');
 else if(!p.falling&&!p.fallen&&tier==='canopy')drawTallTreeTier(c,p,time,g,'canopy');
 else drawSplitTree(c,p,()=>drawTreeWood(c,p,'trunk'),()=>{drawTreeWood(c,p,'branches');drawTreeFoliage(c,p,time,g,undefined,orchard);});
 c.restore();
}

const previewPaths=new WeakMap();
const previewCrownEdge=[[-.99,.25],[-.93,-.23],[-.67,-.4],[-.5,-.74],[-.24,-.65],[-.14,-.96],[.22,-.91],[.33,-.62],[.63,-.66],[.92,-.35],[.83,-.08],[1,.15],[.75,.56],[.38,.56],[.22,.92],[-.17,.77],[-.34,.91],[-.72,.7]];
const maplePreviewCrownEdge=[[-1,.12],[-.79,-.22],[-.89,-.51],[-.52,-.56],[-.48,-.83],[-.14,-.70],[0,-1],[.24,-.76],[.52,-.87],[.61,-.47],[.91,-.55],[.86,-.22],[1,.13],[.69,.29],[.79,.65],[.39,.70],[.26,.94],[-.06,.76],[-.40,.93],[-.53,.61],[-.82,.65],[-.72,.31]];
function previewCrown(path,x,y,rx,ry,edge=previewCrownEdge){
 const [[a,b],...outline]=edge;
 path.moveTo(x+a*rx,y+b*ry);
 for(const [dx,dy]of outline)path.lineTo(x+dx*rx,y+dy*ry);
 path.closePath();
}
export function drawForestTreePreview(c,p,g={}){
 const palm=p.kind==='palm',shape=palm?palmStructure(p):treeStructure(p);
 let paths=previewPaths.get(shape);
 if(!paths){
  const wood=new Path2D(),leaves=new Path2D(),face=new Path2D(),light=new Path2D();
  if(palm){
   wood.moveTo(-shape.trunkWidth/2,3);
   wood.quadraticCurveTo(shape.bend*.6,-shape.height/2,shape.lean-shape.tipWidth/2,-shape.height);
   wood.lineTo(shape.lean+shape.tipWidth/2,-shape.height);
   wood.quadraticCurveTo(shape.bend*.6+shape.trunkWidth/2,-shape.height/2,shape.trunkWidth/2,3);
   wood.closePath();
   for(const frond of shape.fronds){
    const {x,y}=palmTrunkPoint(shape,frond.collar);
    leaves.moveTo(x,y);light.moveTo(x,y-1);
    for(const point of frond.samples){leaves.lineTo(x+point.leftX,y+point.leftY);light.lineTo(x+point.x,y+point.y-1);}
    for(let i=frond.samples.length-1;i>=0;i--){
     const point=frond.samples[i];leaves.lineTo(x+point.rightX,y+point.rightY);light.lineTo(x+point.x,y+point.y+1);
    }
    leaves.closePath();light.closePath();
   }
  }else{
   const {trunk,branches,crowns}=forestTreeForm(p,shape);
   wood.moveTo(-trunk[0][2]/2,3);
   for(const [x,y,w]of trunk)wood.lineTo(x-w/2,y);
   for(let i=trunk.length-1;i>=0;i--){const [x,y,w]=trunk[i];wood.lineTo(x+w/2,y);}
   wood.lineTo(trunk[0][2]/2,3);wood.closePath();
   for(const {x,y,elbowX,elbowY,tipX,tipY,thickness:w}of branches){
    wood.moveTo(x,y+w/2);wood.lineTo(elbowX,elbowY+w/2);wood.lineTo(tipX,tipY);
    wood.lineTo(elbowX,elbowY-w/2);wood.lineTo(x,y-w/2);wood.closePath();
   }
   const pine=treeType(p)==='pine',edge=treeType(p)==='maple'?maplePreviewCrownEdge:previewCrownEdge;
   for(const [x,y,rx,ry]of crowns){
    if(pine){
     for(const side of [-1,1]){
      previewCrown(leaves,x+rx*side*.43,y,rx*.60,ry*.53);
      previewCrown(face,x+rx*side*.39,y-ry*.18,rx*.53,ry*.34);
      previewCrown(light,x+rx*side*.41,y-ry*.34,rx*.37,ry*.16);
     }
     previewCrown(leaves,x,y-ry*.31,rx*.33,ry*.74);
     previewCrown(light,x,y-ry*.46,rx*.16,ry*.48);
    }else{
     previewCrown(leaves,x,y,rx,ry,edge);
     previewCrown(face,x-rx*.16,y-ry*.10,rx*.77,ry*.76,edge);
     previewCrown(light,x-rx*.28,y-ry*.32,rx*.45,ry*.51,edge);
     previewCrown(light,x+rx*.42,y-ry*.16,rx*.31,ry*.36,edge);
    }
   }
  }
  paths={wood,leaves,face,light};previewPaths.set(shape,paths);
 }
 const base=palm?palmBase(p):treeBase(p),scale=p.size/64;
 c.save();c.translate(Math.round(base.x),Math.round(base.y));c.scale(scale,scale);
 if(!palm)c.transform(shape.width,0,shape.lean,shape.height,0,0);
 c.fillStyle=treeStumpPalette(p).bark;c.fill(paths.wood);
 const season=treeSeason(p,g),habit=leafHabit(p),type=treeType(p);
 if(p.kind!=='leafless_tree'&&(season!=='winter'||habit!=='deciduous')){
  const palette=palm?null:type==='maple'&&p.realmPalette!=='shadow'?mapleFoliageColors(season):treeFoliageStyle(p,type,season,habit,shape).colors;
  c.fillStyle=palette?.[1]??'#35623d';c.fill(paths.leaves);
  c.fillStyle=palette?.[3]??'#568449';c.fill(paths.face);
  c.fillStyle=(season==='winter'?'#9eb7ca':palette?.[4])??'#83a85b';c.fill(paths.light);
 }
 c.restore();
}
export function drawPalmTree(c,p,time){
 const b=palmBase(p),s=p.size/64;c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(b.x),Math.round(b.y));c.scale(s,s);
 drawSplitTree(c,p,()=>drawPalmTrunk(c,p),()=>drawPalmFronds(c,p,time));c.restore();
}
function drawSplitTree(c,p,trunk,upper){
 if(!p.fallen&&!p.falling){trunk();upper();return;}
 const pose=treeFallPose(p),[center,width]=p.kind==='palm'?[0,palmStructure(p).trunkWidth]:treeStemAt(forestTreeForm(p).trunk,pose.cutY);
 const cut=treeFractureProfile(p,pose.cutY,width,center),wood=treeStumpPalette(p),colors={light:wood.highlight,mid:wood.bark,dark:wood.rings};
 c.save();clipTreeFracture(c,cut,false);trunk();paintTreeFracture(c,cut,false,colors);c.restore();
 if(p.fallen)return;
 c.save();c.translate(0,pose.cutY);applyTreeFall(c,p,pose.angle);c.translate(0,-pose.cutY);
 c.globalAlpha*=pose.alpha;clipTreeFracture(c,cut,true);trunk();upper();paintTreeFracture(c,cut,true,colors);c.restore();
}
export function drawStump(c,p){
 const colors=treeStumpPalette(p);
 drawTreeRoots(c,p);
 crown(c,0,-4,treeType(p)==='birch'?5:7,5,colors.shadow,3);
 crown(c,-1,-4,treeType(p)==='birch'?4:5,4,colors.bark,3);
 crown(c,0,TREE_CUT_Y+1,treeType(p)==='birch'?5:6,2,colors.highlight,1);
 line(c,-3,TREE_CUT_Y+1,3,TREE_CUT_Y+1,1,colors.rings);
 rect(c,-1,TREE_CUT_Y,2,2,colors.rings);
 line(c,3,-5,3,-1,1,colors.shadow);
 if(treeType(p)==='birch'){
  rect(c,-6,-2,3,1,colors.rings);
  rect(c,2,-1,4,1,colors.rings);
 }
}

export {rect as forestRect,crown as forestCrown};
