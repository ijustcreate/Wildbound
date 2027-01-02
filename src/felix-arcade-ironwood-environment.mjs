// Original Ironwood scenery and crate-impact pixels at the 384x216 native grid.
// No imported image/audio or game RNG; logical props remain unchanged.
const rect=(c,x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
const palettes={
 wood:['#523b2b','#94704a','#c69a63','#e3c390'],
 urn:['#534849','#9c7963','#c7a688','#ebc7a0'],
 bud:['#45435c','#89769b','#b8a3c9','#e4cced'],
 rune:['#493a42','#8c736a','#bea58a','#f3d486'],
};
const point=(x,y)=>((Math.imul(x|0,374761393)+Math.imul(y|0,668265263))>>>0)/4294967295;
const lampCache=new WeakMap();
function make(ctx,w,h){
 if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(w,h);const d=ctx?.canvas?.ownerDocument;if(!d)return null;const cv=d.createElement('canvas');cv.width=w;cv.height=h;return cv;
}
// Native resolution radial falloff sprites, composited once per visible light,
// created once per real render context. Circular source, elliptical road pool.
function glowTexture(ctx,w,h,alpha){
 const cv=make(ctx,w,h);if(!cv)return null;const c=cv.getContext('2d');if(!c?.createRadialGradient)return null;
 c.save();c.scale(w/2,h/2);const g=c.createRadialGradient(1,1,0,1,1,1);
 g.addColorStop(0,'rgba(255,222,151,'+alpha+')');g.addColorStop(.28,'rgba(255,194,101,'+(alpha*.72)+')');
 g.addColorStop(.60,'rgba(246,151,73,'+(alpha*.32)+')');g.addColorStop(1,'rgba(246,151,73,0)');c.fillStyle=g;c.fillRect(0,0,2,2);c.restore();return cv;
}
function glow(ctx,x,y,kind){
 let cache=lampCache.get(ctx);if(!cache){cache={halo:glowTexture(ctx,64,66,.36),pool:glowTexture(ctx,83,36,.32)};lampCache.set(ctx,cache);}
 const cv=cache[kind];if(cv&&typeof ctx.drawImage==='function')ctx.drawImage(cv,Math.round(x-cv.width/2),Math.round(y-cv.height/2));
}
export function drawIronwoodWallHalo(ctx,x,y){glow(ctx,x,y,'halo');}
export function drawIronwoodLamp(ctx,x,base=127){
 // Road is lit under the post; body has silhouette, glass housing and foot.
 glow(ctx,x,base+3,'pool');glow(ctx,x,base-27,'halo');
 rect(ctx,x-5,base,10,2,'#4e493b');rect(ctx,x-3,base-3,6,3,'#54463b');
 rect(ctx,x-2,base-24,4,22,'#333b3b');rect(ctx,x-1,base-24,1,20,'#8a7860');
 rect(ctx,x-5,base-34,10,3,'#443c37');rect(ctx,x-4,base-36,8,2,'#655542');
 rect(ctx,x-4,base-31,8,9,'#3e3c38');rect(ctx,x-3,base-30,6,6,'#e9aa60');
 rect(ctx,x-1,base-29,2,4,'#fff0bd');rect(ctx,x-4,base-23,8,2,'#695342');
 rect(ctx,x-1,base-21,2,2,'#bd9460');
}
export function makeIronwoodFragments(prop,dir=1,limit=120){
 const count=Math.max(0,Math.min(prop.type==='wood'?12:9,limit)),out=[];
 for(let i=0;i<count;i++){
  const a=point(prop.id*13+i*173+12,i*91),b=point(prop.id*51+i*37+79,i*83),c=point(prop.id*29+i*223+7,i*19);
  const life=.58+b*.40,angle=(a-.5)*2.2,sz=prop.type==='wood'?(i%3===0?7:4+i%3):3+i%4;
  out.push({kind:'prop-fragment',material:prop.type,x:prop.x+(i%4-1.5)*3,y:prop.y-5-(i%4)*2,vx:Math.sign(dir||1)*(18+48*a)+(c-.5)*58,vy:-34-b*68,life,max:life,c:palettes[prop.type]?.[1]||palettes.wood[1],size:sz,angle,spin:(i%2?1:-1)*(3+c*5),groundY:prop.y-1,bounces:0});
 }
 return out;
}
export function stepIronwoodFragment(f,dt){
 f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=175*dt;f.angle+=f.spin*dt;
 if(f.y>=f.groundY&&f.vy>0){f.y=f.groundY;f.vy=f.bounces<2?-f.vy*.24:0;f.vx*=.52;f.spin*=.45;f.bounces++;if(Math.abs(f.vy)<8){f.vy=0;f.spin=0;f.vx*=.7;}}
}
export function drawIronwoodFragment(ctx,f,cam){
 const p=palettes[f.material]||palettes.wood,sz=Math.max(2,Math.min(9,f.size||3)),angle=f.angle||0;
 // Quantize rotation to 8 directions; use integer pixel segments. Include 2
 // tones and a lengthwise highlight so planks read separately from dust.
 const q=Math.round(angle/(Math.PI/4))*Math.PI/4,dx=Math.cos(q),dy=Math.sin(q),x=Math.round(f.x-cam),y=Math.round(f.y);
 for(let i=-Math.floor(sz/2);i<=Math.floor(sz/2);i++){
  const xx=x+Math.round(i*dx),yy=y+Math.round(i*dy);
  rect(ctx,xx,yy,2,2,p[0]);rect(ctx,xx,yy,1,1,p[i%3===0?3:2]);
 }
}
export function drawIronwoodBrokenProp(ctx,p,cam){
 const x=Math.round(p.x-cam),y=Math.round(p.y),colors=palettes[p.type]||palettes.wood;
 // Five low slivers at the original footprint: intentionally not a pile
 // large enough to read as a fresh collision object or loot.
 for(let k=0;k<5;k++){const xx=x-9+k*4,yy=y-1-(k%2)*3;rect(ctx,xx,yy,3+k%2,2,colors[0]);rect(ctx,xx,yy,3,1,colors[k%2?1:2]);}
}
