import {WARDROBE_ROOM_ORIGIN as ORIGIN,WARDROBE_ROOM_SCALE as SCALE,WARDROBE_ROOM_BOUNDS as ROOM} from './wardrobe-room-layout.mjs';
import {drawWardrobeCoatInterior,preloadWardrobeLootAssets,wardrobeLootAssetsReady} from './wardrobe-loot-art.mjs';
import {wardrobeMagicActive} from './wardrobe-room-runtime.mjs';
import {drawWardrobeWallWindows,drawWardrobeSunlightFloor,drawWardrobeSunlightDoor} from './wardrobe-sunlight.mjs';

// Native 1x PNGs: cached Image objects; no canvas/raster allocation in the frame
// loop. The wardrobe body and door sweep contacts are separate layers.
const PATH='../assets/wardrobe-room/';
const artNames=['attic-base','wardrobe-closed','wardrobe-coats-body','wardrobe-winter-body',
 'wardrobe-leaf-shadow','wardrobe-switch-off','wardrobe-switch-on',
 'wardrobe-leaves-1','wardrobe-leaves-2','wardrobe-leaves-3','wardrobe-leaves-4',
 'wardrobe-leaves-5','wardrobe-leaves-6','wardrobe-leaves-7','wardrobe-leaves-8'];
const cache=new Map();
const emptyState=Object.freeze({});
function image(name){
 if(typeof Image==='undefined')return null;
 if(!cache.has(name)){const source=new Image();source.src=new URL(PATH+name+'.png',import.meta.url).href;cache.set(name,source);}
 return cache.get(name);
}
if(typeof Image!=='undefined')for(const name of artNames)image(name);
export function preloadWardrobeRoomAssets(){
 const pending=artNames.map(image).filter(Boolean);
 return Promise.all([...pending.map(source=>typeof source.decode==='function'?source.decode():Promise.resolve()),preloadWardrobeLootAssets()]).then(()=>pending.length===artNames.length);
}
export function wardrobeRoomAssetsReady(){return artNames.every(name=>!!image(name)?.naturalWidth)&&wardrobeLootAssetsReady();}
function roomState(g){return g?.trainTest?.wardrobeRoom||emptyState;}
const clamp01=n=>Math.max(0,Math.min(1,n));
export function wardrobeDoorProgress(g){
 const state=roomState(g),motion=state.doorMotion;
 if(!motion||!Number.isFinite(motion.startedAt))return state.doorsOpen?1:0;
 const now=Number(g?.trainTest?.time??g?.time);
 const elapsed=Number.isFinite(now)?now-motion.startedAt:Number(motion.duration)||.25;
 const span=Math.max(.01,Number(motion.duration)||.25);
 const t=clamp01(elapsed/span),ease=t*t*(3-2*t);
 const from=Number.isFinite(motion.from)?clamp01(motion.from):(state.doorsOpen?0:1);
 const to=Number.isFinite(motion.to)?clamp01(motion.to):(state.doorsOpen?1:0);
 return clamp01(from+(to-from)*ease);
}
export function wardrobeDoorFrame(g){return Math.round(8*wardrobeDoorProgress(g));}

function visible(bounds){
 return !bounds||!(bounds.right<ROOM.left||bounds.left>ROOM.right||bounds.bottom<ROOM.top||bounds.top>ROOM.bottom);
}
function paint(ctx,name,x,y){
 const source=image(name);
 if(!source?.naturalWidth||!source.naturalHeight)return false;
 ctx.drawImage(source,ORIGIN.x+x*SCALE,ORIGIN.y+y*SCALE,source.naturalWidth*SCALE,source.naturalHeight*SCALE);
 return true;
}
function drawFallbackRoom(ctx){
 ctx.fillStyle='#181a1d';ctx.fillRect(ORIGIN.x,ORIGIN.y,ROOM.w,ROOM.h);
 ctx.fillStyle='#513728';ctx.fillRect(ORIGIN.x+23*SCALE,ORIGIN.y+17*SCALE,242*SCALE,195*SCALE);
 ctx.fillStyle='#a89770';ctx.fillRect(ORIGIN.x+32*SCALE,ORIGIN.y+49*SCALE,224*SCALE,155*SCALE);
 ctx.fillStyle='#806b4d';
 for(let y=56;y<204;y+=8)ctx.fillRect(ORIGIN.x+32*SCALE,ORIGIN.y+y*SCALE,224*SCALE,SCALE);
}
function fallbackCabinet(ctx,frame,magic){
 ctx.fillStyle='#6f3925';ctx.fillRect(ORIGIN.x+108*SCALE,ORIGIN.y+35*SCALE,71*SCALE,54*SCALE);
 if(frame){ctx.fillStyle=magic?'#638996':'#38251e';ctx.fillRect(ORIGIN.x+114*SCALE,ORIGIN.y+40*SCALE,60*SCALE,40*SCALE);}
 else {ctx.fillStyle='#b06c3d';ctx.fillRect(ORIGIN.x+143*SCALE,ORIGIN.y+38*SCALE,SCALE,46*SCALE);}
}

// Called in the room's world-space pass before actors. Native cabinet
// aperture remains behind actors that cross it, including at the return point.
export function drawWardrobeRoomGround(ctx,g,bounds){
 if(!visible(bounds))return false;
 const frame=wardrobeDoorFrame(g),magic=!!wardrobeMagicActive(g);
 ctx.save();ctx.imageSmoothingEnabled=false;
 if(!paint(ctx,'attic-base',0,0))drawFallbackRoom(ctx);
 drawWardrobeWallWindows(ctx,g,ORIGIN,SCALE);
 drawWardrobeSunlightFloor(ctx,g,ORIGIN,SCALE);
 if(frame){ctx.save();ctx.globalAlpha*=Math.min(1,frame/8);paint(ctx,'wardrobe-leaf-shadow',76,19);ctx.restore();}
 const body=frame?(magic?'wardrobe-winter-body':'wardrobe-coats-body'):'wardrobe-closed';
 if(frame){if(!paint(ctx,body,76,19))fallbackCabinet(ctx,frame,magic);drawWardrobeCoatInterior(ctx,g,ORIGIN,SCALE,{magic,layer:'back'});}
 ctx.restore();
 return true;
}

// Sort at WARDROBE_DOOR_DEPTH with party/cast feet. Only leaves occlude actors;
// the portal opening itself is not repainted above an actor standing at it.
export function drawWardrobeRoomForeground(ctx,g,bounds){
 if(!visible(bounds))return false;
 const frame=wardrobeDoorFrame(g);
 ctx.save();ctx.imageSmoothingEnabled=false;
 if(!frame){if(!paint(ctx,'wardrobe-closed',76,19))fallbackCabinet(ctx,0,false);drawWardrobeSunlightDoor(ctx,g,ORIGIN,SCALE);ctx.restore();return true;}
 drawWardrobeCoatInterior(ctx,g,ORIGIN,SCALE,{magic:wardrobeMagicActive(g),layer:'coats'});
 const drawn=paint(ctx,'wardrobe-leaves-'+frame,76,19);
 ctx.restore();return drawn;
}

// Physical waist-height test switch, sorted independently with its contact point.
export function drawWardrobeRoomSwitch(ctx,g,bounds){
 if(!visible(bounds))return false;
 const on=!!wardrobeMagicActive(g);
 ctx.save();ctx.imageSmoothingEnabled=false;
 const drawn=paint(ctx,on?'wardrobe-switch-on':'wardrobe-switch-off',39,167);
 if(!drawn){ctx.fillStyle='#6d4127';ctx.fillRect(ORIGIN.x+42*SCALE,ORIGIN.y+178*SCALE,8*SCALE,7*SCALE);
 ctx.fillStyle=on?'#a8e9bb':'#b9a368';ctx.fillRect(ORIGIN.x+44*SCALE,ORIGIN.y+175*SCALE,4*SCALE,3*SCALE);}
 ctx.restore();return drawn;
}

// South wall is viewed from above; hinge/jamb stay fixed while its wooden
// leaf rattles in place. It is scenery, never an exit.
export function drawWardrobeSouthDoor(ctx,g,bounds){
 if(!visible(bounds))return false;
 const elapsed=Number(g.trainTest?.time)-Number(roomState(g).southRattleAt);
 const shake=elapsed>=0&&elapsed<.48?Math.round(Math.sin(elapsed*68)*(1-elapsed/.48)*2):0;
 ctx.save();ctx.translate(ORIGIN.x,ORIGIN.y);ctx.scale(SCALE,SCALE);ctx.imageSmoothingEnabled=false;
 const r=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h);};
 r(121,194,46,19,'#38271e');r(123,195,42,17,'#75482d');
 r(125+shake,196,38,14,'#9c6c40');r(126+shake,197,36,11,'#67422b');
 for(let x=128;x<162;x+=7)r(x+shake,198,5,9,'#ae7947');
 r(125+shake,197,38,1,'#c09258');r(125+shake,208,38,2,'#4c3226');
 r(155+shake,202,3,3,'#dfbd75');r(155+shake,203,2,1,'#fff0ac');
 r(121,193,3,19,'#513729');r(164,193,3,19,'#513729');
 if(elapsed>=0&&elapsed<1.45){ctx.font='bold 8px system-ui';ctx.textAlign='center';ctx.strokeStyle='#39291e';ctx.lineWidth=2;ctx.strokeText('Locked',144,190);ctx.fillStyle='#fff0bd';ctx.fillText('Locked',144,190);}
 ctx.restore();return true;
}
