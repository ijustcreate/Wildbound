import {WARDROBE_COATS,wardrobeCoatMask,wardrobeFloorLoot,wardrobeLooted} from './wardrobe-loot.mjs';
import {WARDROBE_ROOM} from './wardrobe-room-layout.mjs';
import {expeditionRoom} from './expedition-player-layers.mjs';

const paths=['coat-back-panel','coat-tan','coat-charcoal','coat-fur','coat-green'];
const cached=new Map();
function image(name){
 if(typeof Image==='undefined')return null;
 if(!cached.has(name)){const i=new Image();i.src=new URL('../assets/wardrobe-room/'+name+'.png',import.meta.url).href;cached.set(name,i);}
 return cached.get(name);
}
if(typeof Image!=='undefined')for(const name of paths)image(name);
export function preloadWardrobeLootAssets(){
 const all=paths.map(image).filter(Boolean);return Promise.all(all.map(i=>i.decode?.()||Promise.resolve())).then(()=>all.length===paths.length);
}
export function wardrobeLootAssetsReady(){return paths.every(name=>!!image(name)?.naturalWidth);}
const sways=new WeakMap();
function swayAngles(g){
 const now=Number(g?.trainTest?.time)||0;
 let s=sways.get(g);if(!s){s={time:now,angles:[0,0,0,0]};sways.set(g,s);}
 // Stable per simulation time: split-screen draws cannot speed up the sway.
 if(now===s.time)return s.angles;
 const dt=Math.max(0,Math.min(.1,now-s.time));s.time=now;
 for(const coat of WARDROBE_COATS){
  let strength=0;
  for(const p of g.players||[]){
   if(expeditionRoom(g,p)!==WARDROBE_ROOM||p.hp<=0||!(p.moving||p.walking))continue;
   strength=Math.max(strength,Math.max(0,1-Math.hypot(p.x-coat.x,p.y-coat.y)/58));
  }
  const target=Math.sin(now*13+coat.index*.83)*strength*.095;
  s.angles[coat.index]+=(target-s.angles[coat.index])*(1-Math.exp(-dt*13));
 }
 return s.angles;
}
export function wardrobeCoatSway(g){return [...swayAngles(g)];}
function paintCoats(c,g,x,y,sx,sy,edge=false){
 const mask=wardrobeCoatMask(g),angles=swayAngles(g);
 // x/y are the panel's 64x46 native origin. In the magic aperture, coats
 // bunch at either side, so the center snow path or return door stays open.
 const centers=edge?[6,12,51,58]:[10,24,40,54];
 const tops=[8,7,6,8];
 for(let i=0;i<4;i++){
  if(mask&(1<<i))continue;
  const art=image(paths[i+1]);
  if(!art?.naturalWidth)continue;
  // Keep the actual hanger suspended on the rod; rotate slightly around hook.
  c.save();c.translate(x+centers[i]*sx,y+tops[i]*sy);c.rotate(angles[i]);
  c.drawImage(art,-art.naturalWidth*.5*sx,0,art.naturalWidth*sx,art.naturalHeight*sy);c.restore();
 }
}
export function drawWardrobeCoatInterior(c,g,origin={x:7720,y:5160},scale=2,{magic=false,layer='both'}={}){
 const x=origin.x+112*scale,y=origin.y+38*scale,back=image('coat-back-panel');
 // No opaque panel is ever painted over the magic-view body.
 if(!magic&&layer!=='coats'&&!back?.naturalWidth)return false;
 c.save();c.imageSmoothingEnabled=false;
 if(!magic&&layer!=='coats')c.drawImage(back,x,y,64*scale,46*scale);
 if(layer!=='back'){
  c.beginPath();c.rect(x,y,64*scale,46*scale);c.clip();
  paintCoats(c,g,x,y,scale,scale,magic);
 }
 c.restore();return true;
}
// The caller supplies the actual portal view rectangle, not the whole cabinet.
// Only edge coats appear here: a walkable center return scene remains visible.
export function drawWardrobeCoatPortalInset(c,g,x,y,w,h){
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return false;
 c.save();c.imageSmoothingEnabled=false;c.beginPath();c.rect(x,y,w,h);c.clip();
 paintCoats(c,g,x,y,w/64,h/46,true);c.restore();return true;
}
export function drawWardrobeFloorLoot(c,g,bounds){
 for(const item of wardrobeFloorLoot(g)){
  if(bounds&&(item.x<bounds.left-10||item.x>bounds.right+10||item.y<bounds.top-10||item.y>bounds.bottom+10))continue;
  const x=Math.round(item.x),y=Math.round(item.y);
  c.fillStyle='#4a3a2b66';c.fillRect(x-4,y+2,9,3);
  c.fillStyle='#a2a18f';c.fillRect(x-3,y-3,7,6);c.fillRect(x-2,y-4,5,8);
  c.fillStyle='#e4e5d1';c.fillRect(x-2,y-3,4,5);c.fillRect(x-3,y-1,5,2);
  c.fillStyle='#f7f5e3';c.fillRect(x-2,y-3,2,2);
  c.fillStyle='#b5b8a1';c.fillRect(x+1,y,3,2);
 }
}
