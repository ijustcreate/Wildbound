import {connectForestBridgeBanks} from './forest-bridges.mjs';
import {REALMS,realmWorld,realmFootprint,BAYOU_SHRINE_BASE} from './realm-world.mjs';
import {templeLayout} from './temple.mjs';
import {iceWorld} from './ice-world.mjs';
import {beachWorld} from './beach-world.mjs';
import {contains} from './house-design.mjs';
import {makeHouse,insideHouse} from './expansion.mjs';
import {VILLA_OVERLOOK,hasOverlookGarden,inOverlookGround} from './overlook-maze-layout.mjs';
import {BOARD_TABLE} from './board-table-geometry.mjs';
import {createForestLandscape,createForestScenery} from './forest-landscape.mjs';
import {palmBase} from './forest.mjs';
import {graveyardWorld} from './graveyard-world.mjs';
import {createHouseShortGrass} from './tall-grass.mjs';
// Matches the visible board footprint (including the lower carved rim).
export const TABLE = {
  // Keep the physical board aligned with the reduced board art in render.mjs.
  halfWidth: BOARD_TABLE.w/2,
  halfHeight: BOARD_TABLE.h/2,
  footOffset: 0,
  attackRadius: 40,
};
export function crossesTable(a, b) {
  const steps = Math.max(1, Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 12));
  for (let i = 1; i < steps; i++) {
    const t = i / steps,
      x = a.x + (b.x - a.x) * t,
      y = a.y + (b.y - a.y) * t;
    if (
      Math.abs(x - 800) < TABLE.halfWidth + 12 &&
      Math.abs(y + TABLE.footOffset - 800) < TABLE.halfHeight + 12
    )
      return true;
  }
  return false;
}
export const terrainHash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
export function createScenery(seed = 0, environment = "forest") {
  const result = [];
  for (let y = 1; y < 49; y++)
    for (let x = 1; x < 49; x++) {
      const r = terrainHash(x + seed * 0.173, y - seed * 0.117);
      if (Math.hypot(x - 25, y - 25) > 6 && r > 0.91)
        result.push({
          id: `${x}:${y}`,
          x: x * 32 + 16,
          y: y * 32 + 16,
          kind: environment === "desert"
            ? r > 0.975 ? "palm" : r > 0.965 ? "cactus" : r > 0.935 ? "rock" : "dune"
            : r > 0.975 ? "tree" : r > 0.954 ? "rock" : r > 0.942 ? "bush" : r > 0.931 ? "fern" : "flower",
          size:
            r > 0.975
              ? 78 + Math.floor(terrainHash(y, x) * 48)
              : r > 0.954
                ? 32 + Math.floor(terrainHash(y, x) * 32)
                : 28 + Math.floor(terrainHash(y, x) * 16),
          procedural: true,
          ...(environment === "desert" && r > 0.975 ? { coconuts: Math.floor(terrainHash(x + seed, y) * 4) } : {}),
        });
    }
  return result;
}
export function generateWorld(seed, environment = "forest",options={}) {
  return {playground:null,realmState:null,forestLandscape:null,forestLandscapeVersion:0,graveyard:null,ravenFlocks:[],...generateWorldData(seed,environment,options)};
}
function generateWorldData(seed, environment,{authored=true,featuredTrees=true}={}) {
  const terrain = Array(2500).fill("grass");
  if(REALMS.includes(environment))return realmWorld(seed,environment);
  if(environment==='ice')return iceWorld(seed);
  if(environment==='beach')return beachWorld(seed);
  if(environment==='graveyard')return graveyardWorld(seed);
  if(environment==='temple'){
    const house=templeLayout({authored});for(let y=0;y<50;y++)for(let x=0;x<50;x++)if(house.floors.some(r=>x*32>=r.x&&x*32<r.x+r.w&&y*32>=r.y&&y*32<r.y+r.h))terrain[y*50+x]='temple_stone';
    const custom=Array.isArray(house.scenery),scenery=custom?[...structuredClone(house.scenery),...structuredClone(house.trees||[])]:createScenery(seed).filter(p=>!(p.x>425&&p.x<1175&&p.y>395&&p.y<1175));
    if(!custom)for(let y=96;y<1530;y+=96)for(let x=96;x<1530;x+=96){if(x>400&&x<1200&&y>370&&y<1190||Math.abs(x-800)<75)continue;scenery.push({id:'jungle:'+x+':'+y,x,y,kind:'tree',size:95+terrainHash(x+seed,y)*35,procedural:true});}
    return {terrain,scenery,house,webs:[],templeChest:null,ghosts:[]};
  }
  if(environment==='house'){
    const house=makeHouse();
    for(let y=0;y<50;y++)for(let x=0;x<50;x++){
      const px=x*32+16,py=y*32+16;
      if(insideHouse(px,py,house))terrain[y*50+x]='wood';
      if(house.paths.some(r=>contains(r,px,py)))terrain[y*50+x]='path';
      if(house.pools.some(r=>contains(r,px,py)))terrain[y*50+x]='water';
    }
    const garden=hasOverlookGarden(house);
    const scenery=createScenery(seed).filter(p=>!(p.x>288&&p.x<1312&&p.y>112&&p.y<1520)&&!(garden&&inOverlookGround(VILLA_OVERLOOK,p.x,p.y,28)));
    scenery.push(...createHouseShortGrass(seed,terrain,house));
    scenery.push(...house.trees.map((t,i)=>({...t,id:'yard:'+(t.overlookOriginalTreeIndex??i),kind:'tree',procedural:true})));
    return {terrain,house,webs:[],scenery};
  }
  if (environment === "desert") {
    terrain.fill("sand");
    const patches=[[9,31],[29,10],[39,22],[29,41]].map(([x,y],i)=>({x:x+(terrainHash(seed,i)-.5)*4,y:y+(terrainHash(i,seed)-.5)*4,rx:3.3+terrainHash(seed+i,4)*1.6,ry:2.8+terrainHash(8,seed+i)*1.5,phase:terrainHash(seed,i+19)*6.28}));
    for (let y = 0; y < 50; y++) for (let x = 0; x < 50; x++) {
      if(Math.hypot(x-25,y-25)>7&&patches.some(p=>{const dx=(x-p.x)/p.rx,dy=(y-p.y)/p.ry,a=Math.atan2(dy,dx);return Math.hypot(dx,dy)<1+.12*Math.sin(a*3+p.phase)+.06*Math.cos(a*5-p.phase);}))terrain[y*50+x]='quicksand';
      if (Math.hypot(x - 13, y - 14) < 3.2 || Math.hypot(x - 37, y - 34) < 2.6) terrain[y * 50 + x] = "shallow";
    }
    // Remove one-cell spurs so the sinking area and its rim agree.
    for(let i=51;i<2449;i++)if(terrain[i]==='quicksand'&&[-50,-1,1,50].filter(d=>terrain[i+d]==='quicksand').length===1)terrain[i]='sand';
    return { terrain, house:null, webs:[], scenery: createScenery(seed, environment).filter((p) => terrain[Math.floor(p.y / 32) * 50 + Math.floor(p.x / 32)] === "sand") };
  }
  for (let y = 0; y < 50; y++)
    for (const side of [0, 1]) {
      const x = Math.round(
        (side ? 38 : 11) + Math.sin(y * 0.19 + seed * 0.013 + side) * 2,
      );
      const bridges = [8, 24, 40].some((b) => Math.abs(y - b) <= 1);
      for (let dx = -1; dx <= 1; dx++)
        terrain[y * 50 + x + dx] = bridges ? "bridge" : "water";
    }
  // A crossing spans the union of all three river rows.
  if(environment==='forest')for(const cy of [8,24,40])for(const center of [11,38]){
    for(let x=center-4;x<=center+4;x++){
      if([-1,0,1].some(dy=>terrain[(cy+dy)*50+x]==='bridge'))
        for(const dy of [-1,0,1])terrain[(cy+dy)*50+x]='bridge';
    }
  }
  // One wadeable bank tile on each side, with the existing deep river channel retained.
  const banks = terrain.slice();
  for (let y = 0; y < 50; y++)
    for (let x = 0; x < 50; x++)
      if (terrain[y * 50 + x] === "water") {
        for (const dx of [-1, 1])
          if (
            x + dx >= 0 &&
            x + dx < 50 &&
            terrain[y * 50 + x + dx] === "grass"
          )
            banks[y * 50 + x + dx] = "shallow";
      }
  terrain.splice(0, terrain.length, ...banks);
  if(environment==='forest')connectForestBridgeBanks(terrain);
  const scenery = createScenery(seed, environment).filter((p) => {
    const x = Math.floor(p.x / 32),
      y = Math.floor(p.y / 32);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        if (terrain[(y + dy) * 50 + x + dx] !== "grass") return false;
    return true;
  });
  if (environment === 'forest') {
    const forestLandscape = createForestLandscape(seed, terrain);
    return {terrain, scenery: createForestScenery(seed, terrain, forestLandscape, {featuredTrees}), forestLandscape, forestLandscapeVersion:3, house:null, webs:[]};
  }
  return { terrain, scenery, forestLandscape:null, house:null, webs:[] };
}
export function defaultFootprint(name, width, height) {
  const mask = Array(width * height).fill(0);
  if (!["tree", "rock", "table", "cactus", "palm"].includes(name)) return mask;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width,
        v = (y + 0.5) / height;
      if (
        name === "tree"
          ? ((u - 0.5) / 0.14) ** 2 + ((v - 0.85) / 0.09) ** 2 <= 1
          : name === "rock"
            ? ((u - 0.5) / 0.34) ** 2 + ((v - 0.69) / 0.2) ** 2 <= 1
            : ["cactus", "palm"].includes(name)
              ? ((u - 0.5) / 0.2) ** 2 + ((v - 0.86) / 0.12) ** 2 <= 1
              : u > 0.08 && u < 0.92 && v > 0.25 && v < 0.9
      )
        mask[y * width + x] = 1;
    }
  return mask;
}
export function ensureFootprint(sprite, name) {
  sprite.footprint ??= defaultFootprint(name, sprite.width, sprite.height);
  sprite.occludes ??= name === "tree";
  return sprite;
}
export function propDepth(prop, sprite) {
  if(prop.realm)return prop.rootY??prop.y;
  if(prop.graveyard)return prop.rootY??prop.y;
  if(prop.coastal)return prop.rootY??prop.y;
  if(prop.kind==='forest_ruin')return prop.y;
  if(prop.procedural&&['tree','snow_tree'].includes(prop.kind))return prop.rootY??prop.y+prop.size*.35;
  if(prop.procedural&&prop.kind==='palm')return palmBase(prop).y;
  const mask = sprite?.footprint;
  if (!mask?.some(Boolean)) return prop.y + prop.size * 0.4;
  let bottom = 0;
  for (let i = 0; i < mask.length; i++)
    if (mask[i]) bottom = Math.max(bottom, Math.floor(i / sprite.width));
  return prop.y - prop.size / 2 + ((bottom + 0.5) * prop.size) / sprite.height;
}
// Reuse the same dimensions across movement, projectiles and line of sight.
// Only a chipped rock changes width at runtime.
const proceduralFootprints={
  tree:[12,8,.35],leafless_tree:[12,8,.35],snow_tree:[8,6,.35],rock:[12.5,8,.19],
  ice_rock:[25,10,.19],ice_spire:[25,10,.19],frozen_log:[28,7,.19],
  winter_cache:[20,12,.19],winter_lodge:[36,11,.19],winter_lantern:[4,4,.19]
};
function touchesRect(x,y,r,left,right,top,bottom){
  const dx=x-Math.max(left,Math.min(x,right));
  if(!(Math.abs(dx)<r))return false;
  const dy=y-Math.max(top,Math.min(y,bottom));
  // At faces the distance is already known. Preserve hypot's exact rounding
  // at corners, so a tangent collision never changes sides.
  return Math.abs(dy)<r&&(dx===0||dy===0||Math.hypot(dx,dy)<r);
}
export function footprintHit(prop, sprite, x, y, radius = 8, from = null, footOffset = 0) {
  if(prop.forestRemains)return false;
  if(prop.eastwoodPart)return false; // exact authored support/collision is checked once in the Wilds path
  if(prop.realm){const b=realmFootprint(prop);if(b){
      if(prop.kind==='bayou_shrine'&&from&&!Number.isFinite(prop.collisionWidth)){
        // A player saved inside the old decorative shrine can step out.
        const clearance=(px,py)=>{
          const dx=Math.max(b.x-px,px-b.x-b.w),dy=Math.max(b.y-py,py-b.y-b.h);
          return dx>0||dy>0?Math.hypot(Math.max(0,dx),Math.max(0,dy)):Math.max(dx,dy);
        };
        const next=clearance(x,y),previous=clearance(from.x,from.y+footOffset);
        return next<radius&&next<=previous;
      }
      return touchesRect(x,y,radius,b.x,b.x+b.w,b.y,b.y+b.h);
    }
    if(prop.kind==='root_arch'&&!prop.depleted)return [-.35,.35].some(dx=>Math.hypot(x-(prop.x+dx*prop.size),y-prop.rootY)<radius+prop.size*.065);return false;}
  // Cemetery obstacles are tested once by graveyardBlocked, not by the generic
  // square sprite fallback (which would block paths and the mausoleum doorstep).
  if(prop.graveyard)return false;
  if(prop.coastal){
    if(prop.falling||prop.depleted||!prop.beachFootprint)return false;
    let [w,d]=prop.beachFootprint;let base=prop.rootY??prop.y;if(prop.kind==='rock'){w=Math.max(w,prop.size/3);d=Math.max(d,prop.size*(prop.beachCliff?.27:.22));}else if(prop.kind==='beach_foundation'){/* Match the drawn front stone ledges without closing the opening. */ const scale=prop.size/28;w=Math.max(w,35*scale);d=Math.max(d,30*scale);base+=12*scale;}
    return touchesRect(x,y,radius,prop.x-w,prop.x+w,base-d,base);
  }
  if(prop.kind==='forest_ruin')return touchesRect(x,y,radius,prop.x-prop.width/2,prop.x+prop.width/2,prop.y-prop.depth,prop.y);
  if(prop.procedural&&!prop.falling&&!prop.depleted){
    const shape=proceduralFootprints[prop.kind];
    if(shape){
      const scale=prop.size/64,baseY=prop.artSourceX!=null&&Number.isFinite(prop.rootY)?prop.rootY:prop.y+prop.size*shape[2];
      const halfW=(prop.kind==='rock'?Math.max(10,25-(prop.chipped||0)*3)/2:shape[0])*scale;
      return touchesRect(x,y,radius,prop.x-halfW,prop.x+halfW,baseY-shape[1]*scale,baseY);
    }
  }
  if (prop.falling || prop.depleted) return false;
  if (!sprite?.footprint) {
    if (!prop.procedural || !["tree", "rock", "cactus", "palm"].includes(prop.kind)) return false;
    const by = prop.y + prop.size * (prop.kind === "tree" ? 0.35 : 0.19);
    return (
      Math.hypot(
        (x - prop.x) / (prop.kind === "tree" ? 0.12 : 0.3),
        (y - by) / 0.12,
      ) <
      prop.size + radius * 5
    );
  }
  const unitX = prop.size / sprite.width,
    unitY = prop.size / sprite.height,
    left = prop.x - prop.size / 2,
    top = prop.y - prop.size / 2;
  if (
    x + radius < left ||
    x - radius > left + prop.size ||
    y + radius < top ||
    y - radius > top + prop.size
  )
    return false;
  const minX = Math.max(0, Math.floor((x - radius - left) / unitX)),
    maxX = Math.min(sprite.width - 1, Math.floor((x + radius - left) / unitX)),
    minY = Math.max(0, Math.floor((y - radius - top) / unitY)),
    maxY = Math.min(sprite.height - 1, Math.floor((y + radius - top) / unitY));
  for (let py = minY; py <= maxY; py++)
    for (let px = minX; px <= maxX; px++) {
      if (!sprite.footprint[py * sprite.width + px]) continue;
      const cx = Math.max(
          left + px * unitX,
          Math.min(x, left + (px + 1) * unitX),
        ),
        cy = Math.max(top + py * unitY, Math.min(y, top + (py + 1) * unitY));
      if ((cx - x) ** 2 + (cy - y) ** 2 <= radius ** 2) return true;
    }
  return false;
}
export function isOccluded(prop, sprite, player) {
  if(prop.kind==='bayou_shrine'&&(!sprite||sprite.nativeBayouLandmark)){
    const scale=prop.size/128,base=prop.rootY??prop.y+prop.size*.19;
    return !prop.fallen&&player.y+8<base&&player.y>base-100*scale&&Math.abs(player.x-prop.x)<(BAYOU_SHRINE_BASE.width/2+8)*scale;
  }
  if(prop.realm)return !prop.fallen&&player.y+8<prop.rootY&&player.y>prop.rootY-prop.size*.92&&Math.abs(player.x-prop.x)<prop.size*.45;
  if(prop.graveyard&&prop.kind==='grave_forest_tree') {
    const base=prop.rootY??prop.y;
    return player.y+10<base&&player.y>base-prop.size*1.15&&Math.abs(player.x-prop.x)<prop.size*.5;
  }
  if(prop.coastal&&['tree','palm','beach_arch'].includes(prop.kind)){const base=prop.rootY;return player.y+8<base&&player.y>base-prop.size*.86&&Math.abs(player.x-prop.x)<prop.size*.46;}
  if(prop.kind==='forest_ruin')return player.y<prop.y&&player.y>prop.y-prop.depth-prop.height&&Math.abs(player.x-prop.x)<prop.width/2+8;
  if(prop.procedural&&['tree','snow_tree'].includes(prop.kind)) {
    const base=prop.rootY??prop.y+prop.size*.35;
    return player.y+8<base&&player.y>base-prop.size*1.35&&Math.abs(player.x-prop.x)<prop.size*.53;
  }
  if(prop.procedural&&prop.kind==='palm') {
    const base=palmBase(prop),scale=prop.size/64,shape={height:55*scale,spread:44*scale};
    return player.y+14<base.y+prop.size*.22&&player.y>base.y-shape.height-prop.size*.35&&Math.abs(player.x-base.x)<shape.spread;
  }
  if (!sprite?.occludes || player.y + 14 >= propDepth(prop, sprite))
    return false;
  const left = prop.x - prop.size / 2,
    top = prop.y - prop.size / 2;
  for (const [dx, dy] of [
    [0, -10],
    [-8, -5],
    [8, -5],
    [0, 5],
  ]) {
    const x = Math.floor(((player.x + dx - left) / prop.size) * sprite.width),
      y = Math.floor(((player.y + dy - top) / prop.size) * sprite.height);
    if (
      x >= 0 &&
      y >= 0 &&
      x < sprite.width &&
      y < sprite.height &&
      sprite.pixels[y * sprite.width + x]
    )
      return true;
  }
  return false;
}
