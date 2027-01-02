import {openWorldChest} from './world-chest.mjs';
import {damageDebug,traceCone,traceCircle,traceRect} from './damage-range-debug.mjs';
import {give, ITEMS} from './items.mjs';
import {emitGameplayFx} from './gameplay-fx.mjs';
import {OVERLOOK_AXE, OVERLOOK_BUCKET, VILLA_OVERLOOK, WILDS_OVERLOOK, overlookNorth} from './overlook-maze-layout.mjs';

const HEDGE_HEALTH = 50, HEDGE_HEIGHT = 72, CHEST_REACH = 64;
const views = new WeakMap();

export function overlookMazeFor(game) {
  const train = game.trainTest;
  const world = train?.design.wildLands && !train.design.activeRoom ? WILDS_OVERLOOK : !train && overlookNorth(game) ? VILLA_OVERLOOK : null;
  if (!world) return null;
  const owner = train || game.house;
  if (owner.overlookMaze?.version !== 2) owner.overlookMaze = {version: 2, opened: !!owner.overlookMaze?.opened, damage: {}};
  const state = owner.overlookMaze;
  const cached = views.get(owner);
  if (cached?.state === state) return cached;
  const view = {...world, state};
  views.set(owner, view);
  return view;
}

export function* nearbyOverlookParts(maze, x, y, r) {
  const left = Math.floor((x - r - maze.x) / OVERLOOK_BUCKET), right = Math.floor((x + r - maze.x) / OVERLOOK_BUCKET);
  const top = Math.floor((y - r - maze.y) / OVERLOOK_BUCKET), bottom = Math.floor((y + r - maze.y) / OVERLOOK_BUCKET);
  if (left === right && top === bottom) { yield* maze.buckets.get(left + ':' + top) || []; return; }
  const seen = new Set();
  for (let by = top; by <= bottom; by++) for (let bx = left; bx <= right; bx++) {
    for (const part of maze.buckets.get(bx + ':' + by) || []) if (!seen.has(part)) { seen.add(part); yield part; }
  }
}

export function overlookPartBroken(maze, part) {
  return (maze.state.damage[part.id] || 0) >= HEDGE_HEALTH;
}

export function overlookPartArt(maze, part) {
  const damage = (maze.state.damage[part.id] || 0) / HEDGE_HEALTH;
  let mask = 0;
  for (const [direction, ids] of part.neighbors.entries()) {
    if (ids.some(id => !overlookPartBroken(maze, maze.parts[id]))) mask |= 1 << direction;
  }
  return {...part, entryEnd:part.entryEnd||part.southEntryEnd, mask, damage, torchBurn:maze.state.burning?.[part.id], broken: damage >= 1};
}

const clamp = (value, a, b) => Math.max(a, Math.min(b, value));
function pointOnPart(part, x, y) {
  return {x: clamp(x, part.x, part.x + part.w), y: clamp(y, part.y, part.y + part.h)};
}

export function overlookBlocked(game, x, y, r, elevation, projectile) {
  const maze = overlookMazeFor(game);
  if (!maze || y < maze.y - r || y > maze.y + maze.h + r || x < maze.x - r || x > maze.x + maze.w + r) return false;
  if (projectile || elevation < HEDGE_HEIGHT) for (const part of nearbyOverlookParts(maze, x, y, r)) {
    if (overlookPartBroken(maze, part)) continue;
    const q = pointOnPart(part, x, y);
    if ((x - q.x) ** 2 + (y - q.y) ** 2 < r * r) return true;
  }
  const chest = maze.chest;
  return elevation < 24 && Math.abs(x - chest.x) < 21 + r && Math.abs(y - chest.y + 4) < 12 + r;
}

function cutHedge(game, maze, part, amount, source) {
  const damage = Math.min(HEDGE_HEALTH, (maze.state.damage[part.id] || 0) + amount);
  maze.state.damage[part.id] = damage;
  const contact = {x: part.x + part.w / 2, y: part.y + part.h / 2};
  const broken=damage===HEDGE_HEALTH,life=broken?.56:.24;
  game.onSound?.(broken?'woodBreak':'hit',contact);
  const fx=(game.effects??=[]),dx=contact.x-(source?.x??contact.x),dy=contact.y-(source?.y??contact.y),length=Math.hypot(dx,dy)||1;
  if(fx.filter(f=>f.overlookClippings).length<18)fx.push({
    ...contact,partId:part.id,overlookClippings:true,partial:!broken,dx:dx/length,dy:dy/length,
    seed:part.seed,life,maxLife:life,
  });
  return true;
}

function igniteHedge(maze,part){
 (maze.state.burning??={})[part.id]??=1.8;
 return true;
}
export function tickHedgeFire(game,dt){
 const state=(game.trainTest||game.house)?.overlookMaze;
 if(!state?.burning)return;
 const maze=overlookMazeFor(game);if(!maze)return;
 for(const key of Object.keys(state.burning)){
  const part=maze.parts[key];
  if(!part||overlookPartBroken(maze,part)){delete state.burning[key];continue;}
  if((state.burning[key]-=dt)>0)continue;
  delete state.burning[key];cutHedge(game,maze,part,HEDGE_HEALTH,part);game.persist?.();
 }
 if(!Object.keys(state.burning).length)delete state.burning;
}
export function damageOverlookMelee(game, player, damage, range, spin = false, fire=false, energyCut=false) {
  const maze = overlookMazeFor(game);
  if (!maze || !(damage > 0) || player.room || player.trainRide) return false;
  if(player.x+range<maze.x||player.x-range>maze.x+maze.w||player.y+range<maze.y||player.y-range>maze.y+maze.h)return false;
  if(damageDebug.player){if(spin)traceCircle(game,'player',player.x,player.y,range,'Hedge melee - part surface',player);else traceCone(game,'player',player.x,player.y,range,player.faceX||0,player.faceY||0,.4,'Hedge melee - part surface',player);}
  let best;
  for (const part of nearbyOverlookParts(maze, player.x, player.y, range)) {
    if (overlookPartBroken(maze, part)) continue;
    const q = pointOnPart(part, player.x, player.y), dx = q.x - player.x, dy = q.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance > range || !spin && distance > 1 && (dx * (player.faceX || 0) + dy * (player.faceY || 0)) < distance * .4) continue;
    const edge = Math.hypot(player.x - part.x - part.w / 2, player.y - part.y - part.h / 2);
    if (best && (distance > best.distance || distance === best.distance && edge >= best.edge)) continue;
    let clear = true;
    for (let d = 5; d < distance - 1; d += 5) if (game.projectileBlocked?.(player.x + dx * d / distance, player.y + dy * d / distance, .5)) { clear = false; break; }
    if (clear) best = {part, distance, edge};
  }
  if(!best)return false;
  if(damageDebug.player)traceRect(game,'player',best.part.x,best.part.y,best.part.w,best.part.h,'Selected hedge part',player);
  // Sabers cut immediately; fire can finish the damaged remainder later.
  if(energyCut){
    cutHedge(game,maze,best.part,Math.max(14,damage),player);
    if(fire&&!overlookPartBroken(maze,best.part))igniteHedge(maze,best.part);
    return true;
  }
  return fire?igniteHedge(maze,best.part):cutHedge(game, maze, best.part, Math.max(14, damage),player);
}

export function damageOverlookProjectile(game, bolt, radius) {
  const maze = overlookMazeFor(game);
  if (!maze || !(bolt.damage > 0)) return false;
  for (const part of nearbyOverlookParts(maze, bolt.x, bolt.y, radius)) {
    if (overlookPartBroken(maze, part)) continue;
    const q = pointOnPart(part, bolt.x, bolt.y);
    if (Math.hypot(bolt.x - q.x, bolt.y - q.y) <= radius) return bolt.fire?igniteHedge(maze,part):cutHedge(game, maze, part, bolt.damage,bolt);
  }
  return false;
}

export function damageOverlookVehicle(game,bumper,damage,halfWidth){
  const maze=overlookMazeFor(game),radius=halfWidth+18;
  if(!maze||bumper.x+radius<maze.x||bumper.x-radius>maze.x+maze.w||bumper.y+radius<maze.y||bumper.y-radius>maze.y+maze.h)return false;
  const candidates=[...nearbyOverlookParts(maze,bumper.x,bumper.y,radius)].filter(part=>!overlookPartBroken(maze,part));
  const hit=new Set(),sideX=-bumper.faceY,sideY=bumper.faceX;
  for(let offset=-halfWidth;offset<=halfWidth;offset+=Math.max(8,halfWidth/3)){
    const x=bumper.x+sideX*offset,y=bumper.y+sideY*offset;
    let nearest=null,best=18;
    for(const part of candidates){
      const p=pointOnPart(part,x,y),distance=Math.hypot(p.x-x,p.y-y);
      if(distance<best){nearest=part;best=distance;}
    }
    if(nearest)hit.add(nearest);
  }
  for(const part of hit)cutHedge(game,maze,part,damage,bumper);
  if(hit.size)game.persist?.();
  return hit.size>0;
}

// Vehicle collision uses the same circle/rectangle predicate as overlookBlocked.
export function damageOverlookVehicleContact(game,contacts,bumper,damage){
 const maze=overlookMazeFor(game);if(!maze)return false;
 const hit=new Set();
 for(const probe of contacts){
  if(!probe)continue;const {x,y}=probe,r=Math.max(probe.r,34);
  if(x+r<maze.x||x-r>maze.x+maze.w||y+r<maze.y||y-r>maze.y+maze.h)continue;
  for(const part of nearbyOverlookParts(maze,x,y,r)){
   if(overlookPartBroken(maze,part))continue;
   const q=pointOnPart(part,x,y);
   if(Math.hypot(x-q.x,y-q.y)<r)hit.add(part);
  }
 }
 for(const part of hit)cutHedge(game,maze,part,damage,bumper);
 if(hit.size)game.persist?.();
 return hit.size>0;
}
export function nearOverlookChest(game, player) {
  const maze = overlookMazeFor(game);
  if (!maze || player.hp <= 0 || player.room || player.trainRide || player.vehicleId ||
    Math.hypot(player.x - maze.chest.x, player.y - maze.chest.y) > CHEST_REACH) return null;
  return maze;
}

export function interactOverlookChest(game, player) {
  const maze = nearOverlookChest(game, player);
  if (!maze || !ITEMS[OVERLOOK_AXE]) return false;
  const message=text=>{
    if(game.trainTest)Object.assign(game.trainTest,{notice:text,noticeUntil:game.trainTest.time+3});
    else game.message?.(text);
  };
  maze.state.loot??=maze.state.opened?[]:[{type:OVERLOOK_AXE,qty:1}];
  // A one-time addition for existing worlds, including chests whose axe was already claimed.
  if(!maze.state.figureSkatesAdded){if(!maze.state.loot.some(item=>item?.type==='white_figure_skates'))maze.state.loot.push({type:'white_figure_skates',qty:1});maze.state.figureSkatesAdded=true;}
  openWorldChest(game,player,{kind:'maze'},'Overlook chest');
  maze.state.opened = true;
  game.onSound?.('chestOpen', maze.chest);
  emitGameplayFx(game, 'chest', maze.chest);
  message('Overlook chest opened.');
  game.persist?.();
  return true;
}
