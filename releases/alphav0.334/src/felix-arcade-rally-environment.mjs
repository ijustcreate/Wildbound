/** Original Wildbound Rally off-road scenery. Deterministic tree identity is
 * independent of paint quality, asset loading and physics RNG. Ground anchors
 * align the collision, falling trunk and native scenery at the cabinet scale.
 */
import {nearestSample,seededRandom,clamp,TAU} from './felix-arcade-rally-geometry.mjs';
import {drawArcadeTile} from './felix-arcade-sprite-art.mjs';
export const RALLY_WORLD=Object.freeze({width:820,height:625,left:17,right:803,top:22,bottom:607});
export const rallyWorld=track=>track?.world||RALLY_WORLD;
const finite=(v)=>Number.isFinite(v);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function guardPoints(track){
 const concerns=[];
 for(let gate=0;gate<4;gate++){
  const d=track.totalLength*gate/4,pt=track.samples.reduce((a,b)=>Math.abs(a.distance-d)<=Math.abs(b.distance-d)?a:b);
  for(const side of [-1,1])concerns.push({x:pt.x+pt.normalX*side*(track.width*.5+20),y:pt.y+pt.normalY*side*(track.width*.5+20),r:21});
  concerns.push({x:pt.x+pt.normalX*(track.width*.5+42),y:pt.y+pt.normalY*(track.width*.5+42),r:29});
 }
 return concerns;
}
export function rallyLandscape(track,seed){
 const random=seededRandom((Number(seed)||42)^0x3a91e5d4),trees=[],plants=[],guards=guardPoints(track),{left,right,top,bottom}=rallyWorld(track),density=track.extended?1.6:1;
 const pond=track.extended?{x:track.bounds.centerX,y:track.bounds.centerY}:{x:397,y:302},pondRadius=clamp(nearestSample(track,pond).distance-track.width*.5-15,12,65);
 const safe=(p,margin)=>nearestSample(track,p).distance>track.width*.5+margin&&dist(p,pond)>pondRadius+9&&guards.every(g=>dist(g,p)>g.r);
 for(let i=0;i<950*density&&trees.length<Math.floor((track.terrain==='sky'?34:track.terrain==='desert'?54:track.terrain==='beach'?60:96)*density);i++){
  const p={x:Math.round(left+13+random()*(right-left-26)),y:Math.round(top+13+random()*(bottom-top-26))};
  if(!safe(p,33)||trees.some(t=>dist(p,t)<26))continue;
  trees.push({...p,id:trees.length,radius:6+Math.floor(random()*4),size:.9+random()*.32,variant:Math.floor(random()*3)});
 }
 // Decorative roots, florals and rocks are never obstacles or lane hazards.
 for(let i=0;i<530*density&&plants.length<180*density;i++){
  const p={x:Math.round(left+6+random()*(right-left-12)),y:Math.round(top+6+random()*(bottom-top-12))};
  if(!safe(p,9)||trees.some(t=>dist(p,t)<14)||plants.some(t=>dist(p,t)<13))continue;
  plants.push({...p,kind:i%7===0?'stone':i%5===0?'flowers':i%3===0?'bush':'grass',variant:i%3,size:.55+random()*.6});
 }
 return {trees,plants};
}
export function rallyChassis(profile,heading=0){
 const n=profile?.native||{w:76,h:104},fx=Math.sin(heading),fy=-Math.cos(heading),rx=Math.cos(heading),ry=Math.sin(heading);
 const scale=profile?.visualScale||1;
 const halfWidth=n.w*.25*.48*scale,halfLength=n.h*.25*.435*scale;
 return {fx,fy,rx,ry,halfWidth,halfLength,extentX:Math.abs(fx)*halfLength+Math.abs(rx)*halfWidth,extentY:Math.abs(fy)*halfLength+Math.abs(ry)*halfWidth};
}
/** Containment planes coincide with the drawn rail bases; chassis rather than
 * roof overhang is the contact geometry. Returns the outward directions. */
export function constrainRallyFence(r,profile,world=RALLY_WORLD){
 const {left,right,top,bottom}=world;
 const q=rallyChassis(profile,r.heading),x=clamp(r.x,left+q.extentX,right-q.extentX),y=clamp(r.y,top+q.extentY,bottom-q.extentY),nx=Math.sign(r.x-x),ny=Math.sign(r.y-y);
 if(!nx&&!ny)return null;
 const speed=Math.hypot(nx&&r.vx*nx>0?r.vx:0,ny&&r.vy*ny>0?r.vy:0);
 r.x=x;r.y=y;
 if(nx&&r.vx*nx>0)r.vx*=-.25;
 if(ny&&r.vy*ny>0)r.vy*=-.25;
 if(nx&&!ny)r.vy*=.80;if(ny&&!nx)r.vx*=.80;
 return {nx,ny,speed};
}
/** Oriented native chassis rectangle vs tree trunk circle. The result normal
 * points from the vehicle towards the obstacle; never includes canopy width. */
export function rallyTreeContact(r,profile,tree){
 if(!finite(tree?.x)||!finite(tree?.y))return null;
 const q=rallyChassis(profile,r.heading),dx=tree.x-r.x,dy=tree.y-r.y;
 if(Math.abs(dx)>q.extentX+tree.radius||Math.abs(dy)>q.extentY+tree.radius)return null;
 const side=dx*q.rx+dy*q.ry,front=dx*q.fx+dy*q.fy,
  cx=clamp(side,-q.halfWidth,q.halfWidth),cy=clamp(front,-q.halfLength,q.halfLength);
 let a=side-cx,b=front-cy,len=Math.hypot(a,b),over=tree.radius-len;
 if(over<=0)return null;
 if(len<.0001){
  const left=q.halfWidth-Math.abs(side),ahead=q.halfLength-Math.abs(front);
  if(left<ahead){a=Math.sign(side)||1;b=0;over=tree.radius+left;}
  else{a=0;b=Math.sign(front)||1;over=tree.radius+ahead;}len=1;
 }
 return {x:(a*q.rx+b*q.fx)/len,y:(a*q.ry+b*q.fy)/len,overlap:over};
}
const palettes={
 beach:{leaves:'#327b70',mid:'#5ca58b',hi:'#b8cf91',dark:'#366e65',wood:'#9a8058',bark:'#d1a96e',light:'#f3d69b',rail:'#b7a078',railHi:'#f4d6a0',post:'#8b785d',shadow:'#9fa58a',flower:'#f3d4b2',grass:'#a5bd83'},
 desert:{leaves:'#577a53',mid:'#8c9c60',hi:'#c7c180',dark:'#4d684d',wood:'#996341',bark:'#bd8a55',light:'#e6c190',rail:'#ad7950',railHi:'#e4b779',post:'#83543d',shadow:'#936245',flower:'#d6a36d',grass:'#ba9561'},
 shadow:{leaves:'#4c3e62',mid:'#836b9e',hi:'#c6abd9',dark:'#302a42',wood:'#493e57',bark:'#857294',light:'#c9b9d4',rail:'#8875aa',railHi:'#b7a4d1',post:'#665685',shadow:'#282437',flower:'#baa0e7',grass:'#9580b6'},
 sky:{leaves:'#5e83af',mid:'#98b8d6',hi:'#dfecf3',dark:'#384d79',wood:'#697bb0',bark:'#96afd1',light:'#dbf0f1',rail:'#93b9db',railHi:'#d5ecf8',post:'#5f83aa',shadow:'#304161',flower:'#d7c6f0',grass:'#b1dddf'},
 forest:{leaves:'#355343',mid:'#51794a',hi:'#88a763',dark:'#243e37',wood:'#634c3c',bark:'#ab8759',light:'#dbc39b',rail:'#94724f',railHi:'#c4a676',post:'#66503b',shadow:'#385140',flower:'#e0c784',grass:'#91a96c'},
 snow:{leaves:'#40606a',mid:'#638589',hi:'#d8e6df',dark:'#304b54',wood:'#685d59',bark:'#ad9b85',light:'#ede9d4',rail:'#84999d',railHi:'#c5d9d4',post:'#59777e',shadow:'#6e9197',flower:'#d0eaff',grass:'#e2efe4'},
 amber:{leaves:'#79543d',mid:'#af7746',hi:'#e5b46b',dark:'#4c4938',wood:'#664838',bark:'#a47a50',light:'#e6bf94',rail:'#936947',railHi:'#d5a96c',post:'#684c38',shadow:'#5e6043',flower:'#dfa765',grass:'#b2a16c'}
};
function rect(c,x,y,w,h,color){if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));}
function line(c,x1,y1,x2,y2,color,width=1){
 x1=Math.round(x1);x2=Math.round(x2);y1=Math.round(y1);y2=Math.round(y2);let dx=Math.abs(x2-x1),dy=-Math.abs(y2-y1),sx=x1<x2?1:-1,sy=y1<y2?1:-1,e=dx+dy;
 for(;;){rect(c,x1-Math.floor(width/2),y1-Math.floor(width/2),width,width,color);if(x1===x2&&y1===y2)break;const e2=2*e;if(e2>=dy){e+=dy;x1+=sx;}if(e2<=dx){e+=dx;y1+=sy;}}
}
function flat(c,x,y,rx,ry,color){
 for(let n=-Math.ceil(ry);n<=Math.ceil(ry);n++){const t=1-(n/Math.max(1,ry))**2;if(t<0)continue;const w=Math.round(Math.sqrt(t)*rx);rect(c,x-w,y+n,w*2+1,1,color);}
}
function crown(c,x,y,r,p,variant,snow){
 // Broad silhouette clusters, layered dark underside then top-left planes.
 flat(c,x,y,r,Math.round(r*.8),p.dark);
 flat(c,x-r*.5,y-r*.20,r*.61,r*.55,p.leaves);flat(c,x+r*.41,y-r*.19,r*.63,r*.58,p.leaves);
 flat(c,x,y-r*.41,r*.71,r*.69,p.leaves);flat(c,x-r*.22,y-r*.45,r*.53,r*.5,p.mid);flat(c,x-r*.46,y-r*.12,r*.50,r*.32,p.mid);
 flat(c,x+r*.41,y-r*.28,r*.35,r*.35,p.mid);
 for(let i=0;i<5;i++){const ox=Math.round(Math.sin(i*2.2+variant)*r*.56),oy=Math.round(-r*.48+Math.cos(i*1.9)*r*.22);rect(c,x+ox-2,y+oy,4,snow?2:1,p.hi);}
 if(snow){flat(c,x-2,y-r*.65,r*.54,r*.23,p.hi);flat(c,x-r*.46,y-r*.16,r*.43,r*.16,p.hi);}
}
function pine(c,x,y,h,w,p,snow,variant){
 // Four stepped skirt tiers leave the trunk visible and preserve a clear tip.
 for(let k=0;k<4;k++){
  const t=k/3,base=y+Math.round(h*(.28+t*.72)),half=Math.round(w*(.25+t*.75)),height=Math.round(h*.37);
  for(let row=0;row<height;row++){const a=Math.max(1,Math.round((row+2)/height*half));rect(c,x-a,base-height+row,a*2+1,1,p.dark);if(row>2)rect(c,x-a+1,base-height+row,Math.max(1,a*2-1),1,p.leaves);if(row>3)rect(c,x-a+2,base-height+row,Math.max(1,a*.9),1,p.mid);}
  rect(c,x-half+2,base-1,Math.max(1,half*.85),1,p.mid);
  if(snow){rect(c,x-half+2,base-3,Math.max(2,half*.65),2,p.hi);rect(c,x+2,base-3,Math.max(2,half*.62),1,p.hi);}
  else if((k+variant)%2===0)rect(c,x-2,base-height*.45,3,2,p.hi);
 }
 rect(c,x-1,y-1,3,2,p.hi);
}
const sprites=new Map();
function treeCanvas(){
 if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=48;c.height=54;return c;}
 if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(48,54);return null;
}
function paintStanding(c,terrain,variant){
 const p=palettes[terrain]||palettes.forest;
 // Palms, saguaro and floating crystal pillars have distinct silhouettes,
 // but use the same rooted contact and falling-body geometry.
 if(terrain==='beach'){line(c,24,50,21,15,p.wood,5);line(c,23,47,20,16,p.bark,2);for(let j=0;j<6;j++){const a=j*Math.PI/3,ex=21+Math.cos(a)*17,ey=15+Math.sin(a)*8;line(c,21,15,ex,ey,p.leaves,6);line(c,21,14,ex,ey-2,p.mid,2);rect(c,ex-2,ey,4,2,p.hi);}return;}
 if(terrain==='desert'){
  // Upright column with rounded crown, tapered curved arm branches, vertical
  // rib highlights and warm occlusion. Keep the exact rooted contact (24,50).
  const dark='#354f3f',shade='#4a6e4e',mid='#708a54',light='#a6ad68',tip='#c1bd7c';
  const top=8+variant*3;
  const branch=(sign,y,reach,height)=>{const x=24+sign*reach,near=24+sign*4,head=y-height;
   for(let row=head;row<=y+4;row++){const half=row===head?1:row===head+1?2:3;const bend=Math.min(4,Math.max(0,row-y+2));const at=x-sign*bend;rect(c,at-half,row,half*2+1,1,dark);if(row>head&&row<y+4){rect(c,at-half+1,row,half*2-1,1,shade);rect(c,at-half+1,row,Math.max(1,half-1),1,mid);}}
   for(let col=Math.min(x,near);col<=Math.max(x,near);col++){const f=Math.abs(col-x)/Math.max(1,Math.abs(near-x));const yy=Math.round(y+f*2);rect(c,col,yy-1,1,5,dark);rect(c,col,yy,1,2,mid);}
   rect(c,x-sign*1,head+2,1,Math.max(2,height-2),light);
  };
  if(variant!==1)branch(-1,29+variant*2,11,11+variant);
  branch(1,36-variant*2,10+variant,14-variant*2);
  for(let yy=top;yy<=50;yy++){const half=yy===top?1:yy===top+1?2:yy===top+2?3:yy>46?3:4;rect(c,24-half,yy,half*2+1,1,dark);if(yy>top){rect(c,24-half+1,yy,half*2-1,1,shade);rect(c,24-half+1,yy,Math.max(2,half),1,mid);if(yy<47)rect(c,22,yy,1,1,light);if(yy<45&&yy%5!==0)rect(c,25,yy,1,1,'#5b7950');}}
  rect(c,23,top+1,2,1,tip);rect(c,22,49,4,1,'#817846');return;
 }
 if(terrain==='sky'){line(c,24,50,24,24,p.dark,9);flat(c,24,24,9,12,p.mid);rect(c,20,17,4,25,p.hi);rect(c,26,24,5,15,p.leaves);rect(c,22,10,5,8,p.hi);return;}
 // Anchor (24,50); tallest pines fit a 48×54 native cell.
 line(c,24,50,24,25,p.dark,7);line(c,24,49,24,26,p.wood,5);line(c,23,49,23,28,p.bark,2);
 line(c,22,48,16,50,p.dark,3);line(c,26,48,31,50,p.wood,3);rect(c,17,49,3,1,p.bark);
 if(terrain==='shadow'||terrain==='amber'||variant===2&&terrain==='forest'){crown(c,24,22,13+variant,p,variant,false);crown(c,24,10,9,p,variant+1,false);}
 else pine(c,24,3+variant,41-variant*2,14-variant,p,terrain==='snow',variant);
}
function standingSprite(terrain,variant){const key=terrain+':'+variant;let sprite=sprites.get(key);if(sprite)return sprite;sprite=treeCanvas();if(!sprite)return null;paintStanding(sprite.getContext('2d'),terrain,variant);sprites.set(key,sprite);return sprite;}
/** Draw rooted and falling trees in the actual depth order, with the same foot
 * origin as chassis contact. Fall orientation comes from physical impact. */
export function drawRallyTree(c,tree,fallen,{terrain,x,y,zoom=1,ys=.76,time=0}={}){
 const p=palettes[terrain]||palettes.forest,k=zoom*tree.size;flat(c,x+3*k,y+1,9*k,3*k,p.shadow);
 if(!fallen){
  const sprite=standingSprite(terrain,tree.variant);
  if(sprite){c.imageSmoothingEnabled=false;c.drawImage(sprite,Math.round(x-24*k),Math.round(y-50*k),Math.round(48*k),Math.round(54*k));}
  else{c.save();c.translate(Math.round(x-24*k),Math.round(y-50*k));c.scale(k,k);paintStanding(c,terrain,tree.variant);c.restore();}
  return;
 }
 const progress=clamp((time-fallen.at)/.50,0,1),t=Math.sin(progress*Math.PI/2),lift=(1-t)*31*k;
 const endX=x+fallen.dx*35*k*t,endY=y+fallen.dy*35*k*t*ys-lift;
 if(terrain==='desert'){
  // The collision record stores the original stable landscape ID. Desert
  // objects are always cacti, so old saved falls also receive this art.
  const dark='#354f3f',shade='#4a6e4e',mid='#708a54',light='#a6ad68',tip='#c1bd7c';
  const dx=fallen.dx,dy=fallen.dy;
  const bx=x+dx*5*k*t,by=y+dy*5*k*t*ys-4*k;
  const tx=dx*(35*k*t),ty=dy*(35*k*t)*ys-lift;
  const sideX=-dy,sideY=dx*ys;
  const row=(along,side)=>({x:bx+tx*along+sideX*side*k*t,y:by+ty*along+sideY*side*k*t});
  const stem=(a,b,w)=>{line(c,a.x,a.y,b.x,b.y,dark,w*k);line(c,a.x,a.y,b.x,b.y,shade,(w-2)*k);line(c,a.x-1,a.y-1,b.x-1,b.y-1,mid,(w-4)*k);};
  flat(c,x,y+1,8*k,3*k,p.shadow);
  rect(c,x-4*k,y-7*k,8*k,6*k,dark);rect(c,x-3*k,y-7*k,6*k,3*k,light);
  rect(c,x-1*k,y-7*k,2*k,2*k,tip);
  flat(c,endX,endY+3*k,9*k,3*k,p.shadow);
  stem(row(0,0),row(1,0),9);
  for(const [along,side,reach] of [[.40,-1,10],[.68,1,8]]){
   const a=row(along,0),b=row(along,side*reach),e=row(along+.32,side*reach);
   // Early fall lifts arm branches with the body; later it lies flat.
   b.x+=side*9*k*(1-t);e.x+=side*9*k*(1-t);e.y-=8*k*(1-t);
   stem(a,b,7);stem(b,e,7);rect(c,e.x-2*k,e.y-2*k,3*k,2*k,light);
  }
  const nose=row(1,0);rect(c,nose.x-2*k,nose.y-2*k,4*k,2*k,light);
  line(c,bx-1,by-1,nose.x-1,nose.y-1,light,1);
  for(const [u,v] of [[.13,4],[.3,-5],[.7,5]]){
   const a=row(u,v);rect(c,a.x,a.y,Math.max(1,2*k),Math.max(1,k),tip);
  }
  return;
 }
 flat(c,x,y+1,7*k,2*k,p.shadow);
 // Broken stump with pale exposed wood and the connected falling trunk.
 line(c,x,y,x,endY>y-5?y-5:y-6*k,p.dark,8*k);rect(c,x-4*k,y-7*k,8*k,6*k,p.wood);rect(c,x-3*k,y-7*k,6*k,2*k,p.light);
 line(c,x+fallen.dx*5*k,y+fallen.dy*5*k*ys-3*k,endX,endY,p.dark,6*k);
 line(c,x+fallen.dx*5*k,y+fallen.dy*5*k*ys-3*k,endX,endY,p.wood,4*k);
 line(c,x+fallen.dx*4*k-1,y+fallen.dy*4*k*ys-4*k,endX-1,endY-1,p.bark,1);
 flat(c,endX+2,endY+(1-t)*4*k+t*4*k,13*k,Math.max(2,5*k*t),p.shadow);
 crown(c,endX,endY-3*(1-t)*k,Math.round(12*k),p,tree.variant,terrain==='snow');
}
/** Rails anchor on the exact four contact planes; posts use integer pixels and
 * alternating highlights rather than a painted stripe at an arbitrary edge. */
export function drawRallyFence(c,terrain,world=RALLY_WORLD){
 const {left,right,top,bottom}=world;
 const p=palettes[terrain]||palettes.forest;
 const post=(x,y)=>{
  flat(c,x+3,y+2,5,2,p.shadow);rect(c,x-3,y-17,6,19,p.dark);rect(c,x-2,y-17,4,18,p.post);rect(c,x-1,y-16,2,16,p.rail);rect(c,x-3,y-18,6,2,p.railHi);
 };
 const edge=(x1,y1,x2,y2)=>{
  const length=Math.hypot(x2-x1,y2-y1),n=Math.ceil(length/24);const pts=Array.from({length:n+1},(_,i)=>[x1+(x2-x1)*i/n,y1+(y2-y1)*i/n]);
  for(let i=0;i<n;i++){
   const [x,y]=pts[i],[u,v]=pts[i+1];for(const z of [6,13]){line(c,x,y-z,u,v-z,p.dark,4);line(c,x,y-z-1,u,v-z-1,p.rail,2);line(c,x,y-z-2,u,v-z-2,p.railHi,1);}
  }
  pts.forEach(([x,y])=>post(x,y));
 };
 edge(left,top,right,top);edge(left,top,left,bottom);edge(right,top,right,bottom);edge(left,bottom,right,bottom);
}
export function drawRallyPlants(pen,layout,terrain,tiles,palette){
 const p=palettes[terrain]||palettes.forest;
 for(const d of layout.plants){
  const x=d.x,y=d.y,k=d.size;flat(pen,x,y,Math.max(2,6*k),Math.max(1,2*k),p.shadow);
  if(d.kind==='stone'){rect(pen,x-4*k,y-4*k,8*k,5*k,p.dark);rect(pen,x-3*k,y-5*k,6*k,5*k,terrain==='snow'?'#a4bec2':'#858b78');rect(pen,x-2*k,y-5*k,4*k,1,'#d8d6b2');}
  else if(d.kind==='flowers'){for(let i=0;i<4;i++){const dx=(i-1.5)*3*k,dy=(i%2)*2;line(pen,x+dx,y,x+dx,y-5*k-dy,p.grass);rect(pen,x+dx-1,y-5*k-dy,2,2,p.flower);}}
  else if(tiles&&!['sky','shadow','beach','desert'].includes(terrain)){const id=d.kind==='bush'?palette.plant:palette.tile2;drawArcadeTile(pen,tiles,{id,x:x-8*k,y:y-13*k,scale:k});}
  else for(let i=0;i<3;i++)line(pen,x+(i-1)*3,y,x+(i-1)*4,y-5*k,p.grass,2);
 }
}

