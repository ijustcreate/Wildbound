/**
 * Wildbound Alpine Spark original micro art. Atlas generated from actual native
 * pose samples by tools/felix-arcade-art (offline authoring only). Runtime has
 * zero DOM globals until the explicit loader is called; no network dependency.
 */
export const ARCADE_SPRITE_IDS=Object.freeze(['hero','skeleton','zombie','slime','bat','ghost','spider','wolf','werewolf','imp','skeleton_wizard','tree_ent','golem','beholder']);
export const ARCADE_SPRITE_ACTIONS=Object.freeze(['idle','walk','attack','death']);
export const ARCADE_SPRITE_DIRECTIONS=Object.freeze(['S','SW','W','NW','N','NE','E','SE']);
export const ARCADE_TILE_IDS=Object.freeze(['grass','grass2','grass3','paving','paving2','path','border_stones','moss_stones','sprigs','flowers','gravestone','tree','bush','lantern','shrine','runes','pine','crystal','grass4','stone_path','water','fern','snow_pine','ice_crystal']);
export const arcadeSpriteAtlasURL=new URL('../assets/felix-arcade/alpine-sprites.png',import.meta.url);
export const arcadeTerrainAtlasURL=new URL('../assets/felix-arcade/alpine-terrain.png',import.meta.url);
const cell=32,frames=4,feetX=16,feetY=27;
export const ARCADE_SPRITE_ATLAS=Object.freeze({width:512,height:3584,cellSize:cell,frames,anchor:Object.freeze([feetX,feetY])});
export const ARCADE_TERRAIN_ATLAS=Object.freeze({width:128,height:48,cellSize:16,columns:8});
function hasAtlas(atlas,width,height){
 return !!atlas && ('complete' in atlas?atlas.complete:true) && (atlas.naturalWidth||atlas.width)>=width && (atlas.naturalHeight||atlas.height)>=height;
}
function loadAtlas(url){
 if(typeof Image==='undefined')return Promise.resolve(null);
 return new Promise((resolve)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=url.href;});
}
export const loadArcadeSpriteAtlas=()=>loadAtlas(arcadeSpriteAtlasURL);
export const loadArcadeTerrainAtlas=()=>loadAtlas(arcadeTerrainAtlasURL);
/** Feet anchor in physical screen coordinates. Nearest pixels, no destructive ctx state. */
export function drawArcadeSprite(ctx,atlas,{id,x,y,direction=0,action='idle',frame=0,scale=1,flash=false}={}){
 const actor=ARCADE_SPRITE_IDS.indexOf(id),clip=ARCADE_SPRITE_ACTIONS.indexOf(action);
 if(actor<0||clip<0||!ctx||!hasAtlas(atlas,512,3584)||![x,y,scale,frame,direction].every(Number.isFinite)||scale<=0)return false;
 const d=((Math.round(direction)%8)+8)%8;
 const f=action==='death'?Math.max(0,Math.min(3,Math.floor(frame))):((Math.floor(frame)%4)+4)%4;
 const srcX=(clip*frames+f)*cell,srcY=(actor*8+d)*cell;
 const size=Math.max(1,Math.round(cell*scale));
 const left=Math.round(x-feetX*scale),top=Math.round(y-feetY*scale);
 ctx.save();
 try{
  ctx.imageSmoothingEnabled=false;
  if(flash&&typeof ctx.filter==='string')ctx.filter='brightness(1.8) saturate(.5)';
  ctx.drawImage(atlas,srcX,srcY,cell,cell,left,top,size,size);
 }finally{ctx.restore();}
 return true;
}
/** Tile x/y denote top left. Ground ids opaque; decoration ids transparent. */
export function drawArcadeTile(ctx,atlas,{id,x,y,scale=1}={}){
 const tile=ARCADE_TILE_IDS.indexOf(id);
 if(tile<0||!ctx||!hasAtlas(atlas,128,(Math.floor(tile/8)+1)*16)||![x,y,scale].every(Number.isFinite)||scale<=0)return false;
 const size=Math.max(1,Math.round(16*scale));
 ctx.save();
 try{ctx.imageSmoothingEnabled=false;ctx.drawImage(atlas,tile%8*16,Math.floor(tile/8)*16,16,16,Math.round(x),Math.round(y),size,size);}
 finally{ctx.restore();}
 return true;
}
