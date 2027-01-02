/* Native Hive acid: short-lived room-local blood residue. The WeakMap belongs
 * to the current expedition object, never to save data or suspended layer
 * actors. An empty scene is purged immediately; absolute time also expires it
 * while another scene is active. No poison status is applied to travellers. */
import {expeditionPlayers,expeditionSceneFor,currentExpeditionRoom} from './expedition-player-layers.mjs';
import {stat} from './items.mjs';
export const HIVE_ACID_LIFETIME=5,HIVE_ACID_MAX_PUDDLES=24;
const ROOM='moonblossom-sanctum',DEATH_KINDS=Object.freeze({xeno_stalker:{radius:10,damage:3},xeno_queen:{radius:14,damage:4},hive_skitterling:{radius:7,damage:2}});
const states=new WeakMap(),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const hiveAcidKind=kind=>Object.hasOwn(DEATH_KINDS,kind);
const clock=g=>Number.isFinite(g.trainTest?.time)?g.trainTest.time:0;
const active=g=>g.trainTest&&currentExpeditionRoom(g)===ROOM?expeditionSceneFor(g):null;
function sceneState(g,create=false){
 const t=g.trainTest,key=active(g);if(!t||!key)return null;
 let state=states.get(t);if(!state&&create){state=new Map();states.set(t,state);}
 if(!state)return null;let item=state.get(key);if(!item&&create){item={puddles:[],nextContact:new Map()};state.set(key,item);}return item||null;
}
const age=(g,p)=>Math.max(0,clock(g)-p.born),live=(g,p)=>age(g,p)<HIVE_ACID_LIFETIME-1e-8;
const shrink=a=>1-.62*clamp((a-3.65)/1.35);
const rxAt=(p,a)=>p.radius*shrink(a),ryAt=(p,a)=>p.radius*.65*shrink(a);
export function spawnHiveAcid(g,e){
 const def=DEATH_KINDS[e?.kind];if(!def||!(e.hp<=0)||e.wasSnared||e.state==='snared'||e.hiveAcidSpawned||!Number.isFinite(e.x)||!Number.isFinite(e.y))return false;
 const s=sceneState(g,true);if(!s)return false;
 e.hiveAcidSpawned=true;
 s.puddles=s.puddles.filter(p=>live(g,p));
 if(s.puddles.length>=HIVE_ACID_MAX_PUDDLES)s.puddles.shift();
 s.puddles.push({x:e.x,y:e.y,radius:def.radius,damage:def.damage,born:clock(g),seed:(Number(e.id)||Math.round(e.x*7+e.y*13))>>>0});return true;
}
export function hiveAcidPuddles(g){return (sceneState(g)?.puddles||[]).filter(p=>live(g,p)).map(p=>({...p,age:age(g,p),remaining:Math.max(0,HIVE_ACID_LIFETIME-age(g,p))}));}
export function pruneHiveAcid(g){
 const t=g.trainTest,s=t&&states.get(t);if(!s)return;
 const party=expeditionPlayers(g)||[],liveScenes=new Set(party.filter(p=>p.hp>0&&!p.room).map(p=>expeditionSceneFor(g,p)));
 for(const [key,item] of s){
  if(!liveScenes.has(key)){s.delete(key);continue;}
  item.puddles=item.puddles.filter(p=>live(g,p));
  const ids=new Set(party.filter(p=>p.hp>0&&!p.room&&expeditionSceneFor(g,p)===key).map(p=>p.id??p));
  for(const id of item.nextContact.keys())if(!ids.has(id))item.nextContact.delete(id);
  if(!item.puddles.length)s.delete(key);
 }
 if(!s.size)states.delete(t);
}
export function tickHiveAcid(g){
 const s=sceneState(g);if(!s)return;const now=clock(g),key=active(g);
 s.puddles=s.puddles.filter(p=>live(g,p));
 if(!s.puddles.length)return;
 for(const p of g.players||[]){
  if(p.hp<=0||p.room||p.swimming||p.broomMount||p.vehicleId||p.trainRide||p.pirateRide||p.controlledFollowerId||p.jumpHeight>3||p.groundHeight>3||expeditionSceneFor(g,p)!==key)continue;
  const id=p.id??p;if((s.nextContact.get(id)??-Infinity)>now)continue;
  let damage=0;
  for(const f of s.puddles){const a=age(g,f);if(a<.12)continue;const rx=rxAt(f,a),ry=ryAt(f,a);if(((p.x-f.x)/(rx+1.5))**2+((p.y-f.y)/(ry+1.5))**2<=1)damage=Math.max(damage,f.damage);}
  if(!damage)continue;
  const resistance=clamp(Number(stat(p,'poisonResist'))||0),amount=damage*(1-resistance);
  if(amount<=0){s.nextContact.set(id,now+.85);continue;}
  // Use the same mitigated environmental/status hit as poison ticks, but no
  // lingering poison field (and no shield-facing interaction). A player can
  // only receive one contact hit per interval, even in overlapping puddles.
  const hp=p.hp;g.hurt(p,amount,undefined,{damageOrigin:key});
  s.nextContact.set(id,now+(p.hp<hp ? .85 : .22));
 }
}
// Native pixel puddles: bounded horizontal row spans, not per-pixel particles.
function puddle(c,p,a){
 const rx=rxAt(p,a),ry=ryAt(p,a),x=Math.round(p.x),y=Math.round(p.y),dry=clamp((a-3.7)/1.3),alpha=1-dry*.92,seed=p.seed;
 c.save();c.globalAlpha*=alpha;
 for(let row=-Math.ceil(ry);row<=Math.ceil(ry);row++){
  const f=1-(row/(ry+.4))**2;if(f<0)continue;const jitter=((seed+row*31)>>>0)%3-1,w=Math.max(1,Math.round(rx*Math.sqrt(f)+jitter*.65));
  c.fillStyle='#224523';c.fillRect(x-w-1,y+row,w*2+3,1);
  c.fillStyle=row>ry*.25?'#478c30':'#68b635';c.fillRect(x-w,y+row,w*2+1,1);
  if(row> -ry*.65&&row<ry*.35){const offset=Math.max(1,Math.round(w*.22));c.fillStyle='#8dd94a';c.fillRect(x-w+offset,y+row,Math.max(1,w*2-offset*2),1);}
 }
 // Flat bright acid gleam and a few bubbling pixels; drawn at native density.
 c.fillStyle='#c6ef73';c.fillRect(x-Math.round(rx*.42),y-Math.max(1,Math.round(ry*.35)),Math.max(2,Math.round(rx*.57)),1);
 const bubbles=rx>5?5:3;for(let i=0;i<bubbles;i++){
  const n=(seed*17+i*43)>>>0,angle=(n%628)*.01,at=clamp((a*.88+i*.21)%1),dx=Math.round(Math.cos(angle)*rx*.66),dy=Math.round(Math.sin(angle)*ry*.55);
  if(at<.66){c.fillStyle=at<.34?'#dbff9d':'#356e2a';c.fillRect(x+dx,y+dy,at<.34?2:1,1);}
 }
 c.restore();
}
// A separate short foreground pass keeps the green spray readable while the
// dying body still covers its ground pool. Only the pool carries damage.
function splash(c,p,a){
 if(a>=.4)return;const q=a/.4,x=Math.round(p.x),y=Math.round(p.y),seed=p.seed,burst=9+Math.round(p.radius*.25);
 c.save();c.globalAlpha*=1-q;
 for(let i=0;i<burst;i++){
  const angle=i*2.399963+(seed%31)*.071,reach=p.radius*(.62+q*.85),height=Math.sin(Math.PI*q)*(5+(i%3)*2);
  const px=x+Math.round(Math.cos(angle)*reach),py=y+Math.round(Math.sin(angle)*reach*.65-height);
  c.fillStyle=i%3===0?'#e4ffa1':i%3===1?'#a4f34d':'#62bf32';c.fillRect(px,py,i%3===0?3:2,i%4===0?2:1);
 }
 if(q<.45){c.fillStyle='#c6f477';c.fillRect(x-2,y-4,5,2);c.fillStyle='#71bf36';c.fillRect(x-3,y-2,7,2);}
 c.restore();
}
export function drawHiveAcid(c,g){const s=sceneState(g);if(!s)return;for(const p of s.puddles)if(live(g,p))puddle(c,p,age(g,p));}

export function drawHiveAcidSplash(c,g){const s=sceneState(g);if(!s)return;for(const p of s.puddles)if(live(g,p))splash(c,p,age(g,p));}
