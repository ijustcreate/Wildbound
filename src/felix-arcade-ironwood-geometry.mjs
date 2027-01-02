// The cabinet stays 384x216 native pixels. Widen the actual combat belt by
// six 16px tiles; every stage keeps its original map identity and rewards.
export const IRONWOOD_LEGACY_ARENA_WIDTH=448;
export const IRONWOOD_ARENA_WIDTH=544;
const DELTA=IRONWOOD_ARENA_WIDTH-IRONWOOD_LEGACY_ARENA_WIDTH;
const CAMERA_WIDTH=384;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function ironwoodPropX(stage,slot,width=IRONWOOD_ARENA_WIDTH){
 return stage*width+(slot===0?104:width-163);
}
// A pre-widening checkpoint uses the old route coordinates. Shift the active
// arena as a group, not sprites/velocity/attack reach, preserving actual
// distances in ongoing fights. If the cleared gate was immediately ahead,
// preserve distance from that gate and its completion reward.
export function migrateIronwoodArena(v,stageCount){
 if(v.arenaWidth===IRONWOOD_ARENA_WIDTH)return true;
 if(v.arenaWidth!==undefined&&v.arenaWidth!==IRONWOOD_LEGACY_ARENA_WIDTH)return false;
 if(!Number.isInteger(v.stage)||v.stage<0||v.stage>=stageCount||!Number.isFinite(v.player?.x)||!Number.isFinite(v.camera))return false;
 const stage=v.stage,oldStart=stage*IRONWOOD_LEGACY_ARENA_WIDTH,newStart=stage*IRONWOOD_ARENA_WIDTH;
 if(v.player.x<0||v.player.x>stageCount*IRONWOOD_LEGACY_ARENA_WIDTH+21)return false;
 const oldRight=oldStart+IRONWOOD_LEGACY_ARENA_WIDTH-17,nearExit=!!v.gateOpen&&v.player.x>=oldRight-64;
 const offset=newStart-oldStart+(nearExit?DELTA:0);
 const translate=o=>{
  if(!o||!Number.isFinite(o.x))return;
  o.x+=offset;
  for(const k of ['targetX','startX','originX','anchorX'])if(Number.isFinite(o[k]))o[k]+=offset;
 };
 translate(v.player);
 if(v.player.attack)for(const k of ['targetX','startX','originX','anchorX'])if(Number.isFinite(v.player.attack[k]))v.player.attack[k]+=offset;
 const right=newStart+IRONWOOD_ARENA_WIDTH-17;
 v.player.x=clamp(v.player.x,newStart+15, v.gateOpen&&stage<stageCount-1?right+38:right);
 v.camera=clamp(v.camera+offset,0,Math.max(0,stageCount*IRONWOOD_ARENA_WIDTH-CAMERA_WIDTH));
 for(const pool of ['enemies','drops','bolts','fx','corpses'])if(Array.isArray(v[pool]))for(const e of v[pool]){
  const gateHeal=pool==='drops'&&e?.kind==='heal'&&e.hearts===5&&Math.abs(e.x-(oldRight-20))<2;
  translate(e);if(gateHeal)e.x=right-20;
 }
 if(Array.isArray(v.props))for(const prop of v.props){
  if(!prop||!Number.isFinite(prop.x))continue;
  const index=Math.floor(prop.x/IRONWOOD_LEGACY_ARENA_WIDTH);
  if(index<0||index>=stageCount)continue;
  const local=prop.x-index*IRONWOOD_LEGACY_ARENA_WIDTH;
  // Fixed cache identity and damage state are carried; the later cache moves
  // into the newly added stretch. Other coordinates remain local unchanged.
  if(Math.abs(local-285)<1)prop.x=ironwoodPropX(index,1);
  else prop.x=index*IRONWOOD_ARENA_WIDTH+local;
 }
 v.arenaWidth=IRONWOOD_ARENA_WIDTH;return true;
}
