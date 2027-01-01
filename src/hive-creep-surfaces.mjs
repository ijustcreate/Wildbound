// The room's native fixtures are the only vertical creep targets. Contact
// candidates are indexed against the existing legal ground mask once. All
// vertical growth is visual, derived from the saved living ground cells.
import {SANCTUM_FIXTURES,MOONBLOSSOM_BOUNDS} from './moonblossom-sanctum-layout.mjs';
import {pixelLine} from './pixel-shapes.mjs';

const forms=Object.freeze({
 tree:{height:25,spread:8,root:5},column:{height:65,spread:13,root:8},
 statue:{height:84,spread:32,root:11},banner:{height:43,spread:7,root:5},
 offering:{height:17,spread:18,root:7},'low-wall':{height:17,spread:22,root:8},
 lantern:{height:12,spread:5,root:4},'hive-rock':{height:23,spread:17,root:7},
});
// Actual authored retaining-wall face. Stop below its cap and do not coat
// unbuilt floor perimeter or the southern Floo approach.
const wallAnchors=[{x:150,y:104},{x:184,y:103},{x:220,y:103},{x:255,y:103},{x:290,y:103},{x:325,y:103},{x:360,y:103},{x:402,y:104}]
 .map((p,i)=>Object.freeze({...p,kind:'retaining-wall',rx:12,ry:3,seed:160+i}));
const rand=(a,b)=>{let n=Math.imul(a+9473,b+71);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;};
const C={dark:'#40283f',rim:'#633d59',flesh:'#784660',light:'#a36a82',vein:'#899658',tip:'#b2b976'};
const point=(x,y)=>({x,y});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function canvas(w,h){const image=document.createElement('canvas');image.width=w;image.height=h;const c=image.getContext('2d');c.imageSmoothingEnabled=false;return {image,c};}
function oval(c,x,y,rx,ry,color){
 c.fillStyle=color;
 for(let j=-Math.ceil(ry);j<=ry;j++){
  const w=Math.floor(rx*Math.sqrt(Math.max(0,1-(j/ry)**2)));
  if(w)c.fillRect(Math.round(x)-w,Math.round(y)+j,w*2+1,1);
 }
}
function rib(c,points,width,seed,root=false){
 // Fleshy overlapping rib pads, tapering to a small living vein; not a
 // radial translucent web. All positions are on the native pixel grid.
 for(let k=1;k<points.length;k++){
  const a=points[k-1],b=points[k],w=Math.max(2,Math.round(width*(1-(k-1)/points.length*.74)));
  pixelLine(c,a,b,C.dark,w+1);pixelLine(c,a,b,C.rim,w);
  if(w>3){const middle=point((a.x+b.x)/2,(a.y+b.y)/2);oval(c,middle.x,middle.y,w*.72,w*.39,C.flesh);}
  pixelLine(c,a,b,root?C.flesh:C.light,Math.max(1,w*.39));
  if(k===points.length-1||rand(seed,k)>.45)pixelLine(c,a,b,C.vein,1);
 }
}
// A world-aligned, irregular pixel membrane surrounds the actual footprint.
// Sparse tiny lobes, broad organic tissue and branching roots replace the
// former detached straight strips. No canvas filters or per-frame raster.
function skirt(c,o,tier,vertical=false){
 const seed=o.seed||1,rx=o.rx+(vertical?3:7+tier*3),ry=vertical?Math.max(5,o.ry+3):o.ry+7+tier*3;
 const cy=o.y+(vertical?-2:2),step=vertical?1:2;
 for(let y=Math.floor(cy-ry-5);y<=cy+ry+5;y+=step)for(let x=Math.floor(o.x-rx-7);x<=o.x+rx+7;x+=step){
  const dx=(x-o.x)/rx,dy=(y-cy)/ry,d=Math.hypot(dx,dy),theta=Math.atan2(dy,dx);
  const edge=1+.15*Math.sin(theta*5+seed)+.11*Math.cos(theta*7-seed*.4)+.08*Math.sin(x*.34+y*.21+seed);
  const coverage=edge-d;if(coverage<-.09||coverage<.05&&rand(x+seed,y)<.45)continue;
  const a=coverage<.02?.35:coverage<.18?.64:coverage<.34?.85:.95;
  const tissue=Math.sin(x*.22+y*.18+seed)+Math.cos(y*.31-x*.14+seed*.7);c.globalAlpha=a;c.fillStyle=coverage<.17?C.rim:tissue>1.25?C.light:tissue>-.2?C.flesh:C.rim;c.fillRect(x,y,step,step);
 }
 c.globalAlpha=1;
}
function growth(c,o,tier,form){
 const f=[0,.29,.54,.84][tier],scale=o.kind==='tree'?(o.scale||1):1,h=form.height*f*scale,spread=form.spread*scale,seed=o.seed||1;
 const stems=o.kind==='statue'||o.kind==='low-wall'||o.kind==='offering'||o.kind==='retaining-wall'?3:2;if(o.kind!=='retaining-wall')skirt(c,o,tier,true);
 for(let k=0;k<stems;k++){
  const side=k%2?1:-1,start=o.x+(k===2?0:side*form.root*.56),len=h*(.54+rand(seed,k+3)*.46);
  const width=Math.max(3,Math.round(form.root*(k===2?.7:1)));
  const path=[point(start,o.y+1),point(start+side*spread*(.13+rand(seed,k+11)*.18),o.y-len*.25),point(start-side*spread*(.12+rand(seed,k+12)*.16),o.y-len*.49),
   point(start+side*spread*.18,o.y-len*.76),point(start+side*spread*(.22+rand(seed,k+23)*.13),o.y-len)];
  rib(c,path,width,seed+k);
  for(let j=1;j<=tier;j++){
   const p=path[Math.min(3,j)],dir=(j+k)%2?1:-1;
   const extent=spread*(.31+rand(seed,k*7+j)*.36);
   const end=point(clamp(p.x+dir*extent,o.x-spread,o.x+spread),p.y-len*(.12+rand(seed,j+9)*.12));
   rib(c,[p,point(p.x+dir*extent*.54,p.y-len*.06),end],Math.max(2,width*.52),seed+j*3+k);
   if(j===tier&&tier>1){oval(c,end.x,end.y,2.4,1.6,C.light);const tip=point(end.x+dir*3,end.y-2-rand(seed,j+k)*3);rib(c,[end,tip],2,seed+j+k);}
  }
 }
}
export function createHiveSurfaceIndex(cell,width,height,legal){
 const entries=[];
 for(const fixture of [...SANCTUM_FIXTURES,...wallAnchors]){
  if(fixture.kind!=='retaining-wall'&&!forms[fixture.kind])continue;
  const {x,y,rx,ry}=fixture,pad=22,near=[];
  for(let j=Math.max(0,Math.floor((y-ry-pad)/cell));j<=Math.min(height-1,Math.floor((y+ry+pad)/cell));j++)
   for(let i=Math.max(0,Math.floor((x-rx-pad)/cell));i<=Math.min(width-1,Math.floor((x+rx+pad)/cell));i++){
    const key=j*width+i;if(!legal.has(key))continue;
    const px=(i+.5)*cell,py=(j+.5)*cell;
    const d=Math.hypot(Math.max(0,Math.abs(px-x)-rx),Math.max(0,Math.abs(py-y)-ry));
    if(d<=pad&&(fixture.kind!=='retaining-wall'||py>=y-4))near.push({key,x:px,y:py,d});
   }
  near.sort((a,b)=>a.d-b.d||a.key-b.key);
  entries.push({fixture,near});
 }
 return entries;
}
export function hiveSurfaceContacts(index,cells){
 const contacts=[];
 for(const entry of index){
  const active=entry.near.filter(p=>cells.has(p.key));
  if(!active.length)continue;
  // A single occupied tile sprouts a foothold; neighbouring ground allows
  // the organism to climb further. This survives reload exactly, and dries
  // away with its actual connected source instead of leaving phantom creep.
  const tier=active.length>=7?3:active.length>=3?2:1;
  contacts.push({fixture:entry.fixture,tier,active:active.slice(0,6)});
 }
 return contacts;
}
function attachmentStamp(old,contact){
 const {fixture:o,tier,active}=contact;
 const signature=tier+':'+active.map(p=>p.key).join(',');
 if(old?.signature===signature)return old;
 // One small, fixed surface raster per authored fixture, never one for
 // every floor tile or every frame. Repaint only changed contacts.
 const left=Math.floor((o.x-o.rx-28)/2)*2,top=Math.floor((o.y-Math.max(o.ry+28,36))/2)*2;
 const right=Math.ceil((o.x+o.rx+28)/2)*2,bottom=Math.ceil((o.y+o.ry+28)/2)*2;
 const stamp=old||{...canvas((right-left)/2,(bottom-top)/2),left,top};
 const {c}=stamp;c.clearRect(0,0,stamp.image.width,stamp.image.height);
 c.save();c.setTransform(.5,0,0,.5,-left/2,-top/2);
 // Bridge only from a real occupied, legal adjacent tile into the physical
 // base. The thin tendril is scenery, not a new walk-blocking tile.
 skirt(c,o,tier);
 for(const [i,p] of active.entries()){
  const foot=point(clamp(p.x,o.x-o.rx*.72,o.x+o.rx*.72),clamp(p.y,o.y-o.ry*.52,o.y+o.ry*.52));
  const mid=point((p.x+foot.x)/2+Math.sin(o.seed+i)*3,(p.y+foot.y)/2+Math.cos(o.seed+i)*2);
  rib(c,[foot,mid,point(p.x,p.y)],i===0?8:i<3?5:3,o.seed+i,true);
  const side=i%2?1:-1,branch=point(mid.x+side*(3+tier*2),mid.y+3);rib(c,[mid,branch,point(branch.x+side*3,branch.y+2)],3,o.seed+i+83,true);
 }
 if(o.kind==='retaining-wall'){
  // Exact visible retaining wall face; stop on its masonry cap.
  c.save();c.beginPath();c.moveTo(112,99);for(const [x,y] of [[183,72],[377,72],[448,100],[430,116],[374,105],[186,105],[132,119]])c.lineTo(x,y);c.closePath();c.clip();
  growth(c,o,tier,{height:28,spread:12,root:5});c.restore();
 }
 c.restore();stamp.signature=signature;return stamp;
}
export function prepareHiveSurfaces(previous,index,cells,groundRaster){
 const contacts=hiveSurfaceContacts(index,cells);
 if(!contacts.length)return {fixtures:new Map(),layer:null,contacts};
 const signature=contacts.map(e=>[e.fixture.kind,e.fixture.x,e.fixture.y,e.tier,...e.active.map(p=>p.key)].join(',')).join(';');
 const fixtures=new Map(contacts.filter(e=>e.fixture.kind!=='retaining-wall').map(e=>[e.fixture,e.tier]));
 const roots=previous?.roots||canvas(groundRaster.width,groundRaster.height),stamps=previous?.stamps||new Map();
 if(previous?.signature!==signature){
  const {c}=roots;c.clearRect(0,0,roots.image.width,roots.image.height);
  for(const contact of contacts){
   const o=contact.fixture,stamp=attachmentStamp(stamps.get(o),contact);stamps.set(o,stamp);
   c.drawImage(stamp.image,stamp.left/2,stamp.top/2);
  }
 }
 // Bake roots into the original half-resolution mat only when the ground
 // mask changes. Runtime keeps the original one draw and no new allocation.
 const layer=previous?.layer||canvas(groundRaster.width,groundRaster.height),{c}=layer;
 c.clearRect(0,0,layer.image.width,layer.image.height);c.drawImage(groundRaster,0,0);c.drawImage(roots.image,0,0);
 return {fixtures,layer,roots,stamps,contacts,signature};
}
const fixtureImages=new WeakMap();
// Compose once per native fixture and growth tier. The original silhouette
// masks the parasite, so it cannot paint on empty sky or across another actor.
// Draw the single composite with the fixture's existing depth order/fade.
export function hiveCreepFixtureImage(s,o,art){
 const tier=s?.fixtures.get(o);if(!tier)return art.image;
 let tiers=fixtureImages.get(art.image);if(!tiers){tiers=new Map();fixtureImages.set(art.image,tiers);}
 const old=tiers.get(tier);if(old)return old;
 const overlay=canvas(art.image.width,art.image.height),{c}=overlay;
 c.save();c.translate(-art.x,-art.y);growth(c,o,tier,forms[o.kind]);c.restore();
 c.globalCompositeOperation='destination-in';c.drawImage(art.image,0,0);c.globalCompositeOperation='source-over';
 const baked=canvas(art.image.width,art.image.height);baked.c.drawImage(art.image,0,0);baked.c.drawImage(overlay.image,0,0);
 tiers.set(tier,baked.image);return baked.image;
}
