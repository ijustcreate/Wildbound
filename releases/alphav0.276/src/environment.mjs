import {drawCarTireTracks} from './car-tire-tracks.mjs';
import {damageDebug,traceSector,traceContact} from './damage-range-debug.mjs';
import {onCourt,courtWater} from './maple-court.mjs';
import {ambientDelta} from './simulation-cadence.mjs';
import {wildHomesteadPoolAt} from './wild-homestead-layout.mjs';
import {palmFruitCount,palmStructure} from './forest-palm-art.mjs';
import {wildLandsGround,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {wildLandsPathAt} from './wild-lands-geography.mjs';
import {isIceSkates} from "./ice-skating.mjs";
import {drawGroundFootfall,groundFootfallMaterial,GROUND_FOOTFALL_LIFE} from './ground-footfalls.mjs';
import {stationHardscapeHeightAt} from './railway-station.mjs';
import {railwayTravelSurface} from './railway-water.mjs';
import {wildIceMeltDepthAt} from './wild-ice-heat.mjs';
import {nativeWarmIceWaterAt} from './wild-native-biomes.mjs';
import {wildIceSurfaceProtectedAt} from './wild-ice-rail-cover.mjs';
import {classicIceMeltDepthAt} from './ice-thermal.mjs';
import {overlookNorth} from './overlook-maze-layout.mjs';
import {vegetationBlocked} from './house-surfaces.mjs';
import {setTreeFallDirection,treeFallVector,applyTreeFall} from './tree-fall.mjs';
import {startSquirrelTreeHitEscape} from './squirrel-canopy.mjs';
import {vegetationWindStrength} from './vegetation-motion.mjs';
import {drawBushFire} from './bush-fire.mjs';
import {drawJungleFern} from './fern-art.mjs';
import {drawForestAsset} from './forest-props.mjs';
import {drawCampsite} from './wild-campsite.mjs';
import {drawRockGrass} from './forest-grounding-art.mjs';
import {drawSnowMelt,snowGroundAt} from './snow-surface.mjs';
import {drawSnowPrint} from './snow-print-art.mjs';
import {meadowAllowed} from './pixel-meadow.mjs';
import {realmTree,realmHarvestable,realmAsset,tickRealmHazards,realmTerrainAt} from './realm-world.mjs';
import {swampSurface} from './swamp-terrain.mjs';
import {drawRealmProp,drawRealmSprite} from './realm-art.mjs';
import {tickRealmLife,tickRealmEvent} from './realm-life.mjs';
import {drawBiomeProp} from './biome-art.mjs';
import {drawIceProp,iceBase,ICE_PROPS} from './ice-world.mjs';
import {drawForestTree,drawPalmTree,drawBush,treeBase,palmBase,tickForest} from './forest.mjs';
import { emitNoise } from './night-cycle.mjs';
import {drawForestRuin} from './forest-art.mjs';
import { terrainHash } from "./world.mjs";
import {hunterPets} from './hunter-pets.mjs';
import {releasedCritters} from './living-ecosystem.mjs';
import {boundlessTerrainAt} from './boundless-world.mjs';
import {houseKeepsWorld} from './house-victory.mjs';
import {slashableWildPlant,mushroomYield,drawWildPlantScars,drawMushroomPickPrompt} from './wild-plant-harvest.mjs';
import {drawGraveyardProp} from './graveyard-art.mjs';
import {tickFlamingTrees} from './crypt-gear.mjs';
import {flies} from './navigation.mjs';
import {drawGrassProp,tickTallGrass} from './tall-grass.mjs';
import {drawMossbellCheckpoint} from './wild-slime-hollow-site.mjs';
import {voidPyramidQuicksandAt} from './twilight-pyramid-layout.mjs';
import {wildDesertQuicksandAt} from './wild-desert-quicksand.mjs';
import {ALIEN_CAVE_ROOM,alienCaveSurface} from './frozen-alien-cave.mjs';
export const propBase = (p) => ['tree','snow_tree'].includes(p.kind)||p.kind==='leafless_tree'&&!p.graveyard?treeBase(p):p.kind==='palm'?palmBase(p):Number.isFinite(p.rootY)?{x:p.x,y:p.rootY}:ICE_PROPS.includes(p.kind)?iceBase(p):({
  x: p.x,
  y: p.y + p.size * (p.kind === "tree" ? 0.35 : 0.19),
});
export function waterAt(g, x, y) {
  if(g.trainTest){
    const {design,activeTwilightReality}=g.trainTest;
    if(design.activeRoom==='wardrobe-room')return 'grass';
    if(design.activeRoom===ALIEN_CAVE_ROOM)return alienCaveSurface(x,y);
    if(onCourt(g.trainTest))return wildHomesteadPoolAt(design,x,y)?'water':courtWater(x,y);
    if(activeTwilightReality&&design.wildLands&&!design.activeRoom&&voidPyramidQuicksandAt(x,y))return 'quicksand';
    if(!activeTwilightReality&&design.wildLands&&!design.activeRoom&&wildDesertQuicksandAt(x,y)&&railwayTravelSurface(design,x,y)==='grass')return 'quicksand';
    const iceDepth=wildIceMeltDepthAt(g.trainTest,x,y)??nativeWarmIceWaterAt(g.trainTest,x,y);if(iceDepth&&!wildIceSurfaceProtectedAt(g.trainTest,x,y))return iceDepth;
    return railwayTravelSurface(design,x,y);
  }
  if (g.phase === "won"&&!houseKeepsWorld(g)) return "grass";
  const tx = Math.floor(x / 32),
    ty = Math.floor(y / 32);
  const outside=tx<0||ty<0||tx>=50||ty>=50;
  if(outside&&tx>=0&&tx<50&&ty<0&&ty*32>=overlookNorth(g))return 'grass';
  if(outside&&g.mapMode!=='boundless')return 'water';
  if(g.generatedEnvironment==='swamp')return swampSurface((tx,ty)=>realmTerrainAt(g,tx,ty),x,y).kind;
  if(!outside&&g.generatedEnvironment==='ice'){const melt=classicIceMeltDepthAt(g,x,y);if(melt)return melt;}
  let base=outside?boundlessTerrainAt(g,tx,ty):g.terrain?.[ty*50+tx]||'grass';
  // Beach pier boards are bridge tiles: water routes remain traversable
  // underneath instead of becoming a solid dry collision strip.
  if (g.generatedEnvironment === 'beach' && base === 'wood') return 'bridge';
  if(g.house?.pools){if(g.house.pools.some(p=>x>=p.x&&y>=p.y&&x<p.x+p.w&&y<p.y+p.h))return 'water';if(base==='water')base='grass';}
  // Derived from terrain so existing saves gain natural muddy shorelines too.
  if(base==='sand'&&g.generatedEnvironment!=='beach'&&!g.house?.pools&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>tx+dx>=0&&tx+dx<50&&ty+dy>=0&&ty+dy<50&&['water','shallow'].includes(g.terrain?.[(ty+dy)*50+tx+dx])))return 'mud';
  if (g.weather?.type !== "monsoon") return base;
  if (base === "bridge") return "floodbridge";
  if (base === "grass")
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = tx + dx,
        ny = ty + dy;
      if ((nx < 0 || ny < 0 || nx >= 50 || ny >= 50)&&g.mapMode!=='boundless') continue;
      const neighbor=g.mapMode==='boundless'?boundlessTerrainAt(g,nx,ny):g.terrain?.[ny*50+nx];
      // A raised crossing is not a flood source. Flooding from bridge tiles
      // erased both dry landings during rain, making the deck stop in water.
      if (["water", "shallow"].includes(neighbor))
        return "shallow";
    }
  return base;
}
export const isShallow = (type) => type === "shallow" || type === "floodbridge" || type === 'mud';
export const isQuicksand = (type) => type === "quicksand";
export function harvest(g, p, damage, range, onHit,{animate=true,clear=false}={}) {
  if(damageDebug.player)traceSector(g,'player',p.x,p.y+14,range,p.faceX,p.faceY,90,'Harvest • prop base test (+14 y)',p);
  const candidates = (g.scenery||[])
    .filter(
      (s) => s.destructible!==false && !s.falling && !s.depleted && (realmHarvestable(s)||["tree", "leafless_tree", "grave_forest_tree", "palm", "rock", "snow_tree", "ice_rock", "ice_spire", "frozen_log"].includes(s.kind)),
    )
    .map((s) => ({ s, b: propBase(s) }))
    .filter(({ b }) => {
      const dx = b.x - p.x,
        dy = b.y - (p.y + 14),
        d = Math.hypot(dx, dy);
      return (
        d < range &&
        d > 0 &&
        (dx * p.faceX + dy * p.faceY) /
          (d * (Math.hypot(p.faceX, p.faceY) || 1)) >=
          Math.cos(Math.PI / 4)
      );
    })
    .sort(
      (a, b) =>
        Math.hypot(a.b.x - p.x, a.b.y - p.y) -
        Math.hypot(b.b.x - p.x, b.b.y - p.y),
    );
  // Stop a saber at intervening scenery. Leave the target's own solid
  // ground footprint out of the line check.
  const hit = clear?candidates.find(({s,b})=>{
    const dx=b.x-p.x,dy=b.y-(p.y+14),distance=Math.hypot(dx,dy),end=Math.max(0,distance-Math.min(24,(s.size||48)*.38));
    for(let at=5;at<end;at+=5)if(g.projectileBlocked?.(p.x+dx*at/distance,p.y+14+dy*at/distance,.5))return false;
    return true;
  }):candidates[0];
  if (!hit) return false;
  const { s, b } = hit;
  if(clear&&damageDebug.player)traceContact(g,'player',b,'Saber physical scenery contact');
  if(animate){
    p.gatherAction = realmTree(s)||realmAsset(s.kind)?.type==='log'||["tree", "leafless_tree", "grave_forest_tree", "palm", "snow_tree", "frozen_log"].includes(s.kind) ? "woodcut" : "mine";
    p.gatherTime = 0.55;
  }
  emitNoise(g, p, 'break', 300);
  g.onSound(["rock","ice_rock","ice_spire"].includes(s.kind)?"mine":"harvest",p);
  s.hitAt = g.time;
  s.harvest = (s.harvest || 0) + Math.max(12, damage);
  startSquirrelTreeHitEscape(g,s,p);
  const drop = (type, qty) => {
    g.dropLoot(p.x + p.faceX * 12, p.y + p.faceY * 12, type, qty, "Harvested");
    g.loot.at(-1).manualPickup = true;
  };
  if (realmTree(s)||realmAsset(s.kind)?.type==='log'||["tree","leafless_tree","grave_forest_tree","palm","snow_tree","frozen_log"].includes(s.kind)) {
    if(s.kind==='palm'&&palmFruitCount(s)>0){
      const count=palmFruitCount(s),form=palmStructure(s);
      s.coconuts=0;
      const fruit=g.dropLoot(b.x+Math.sign(p.x-b.x||1)*18,b.y+7,'coconut',count,'Palm tree',true);
      if(fruit)fruit.palmFall={x:b.x+form.lean*s.size/64,y:b.y-(form.height-5)*s.size/64,start:g.time};
    }
    drop("stick", 1);
    s.maxHarvest ||= Math.round(s.size * 0.85);
    if (s.harvest >= s.maxHarvest) {
      s.falling = 0.001;
      setTreeFallDirection(s,b.x-p.x,b.y-p.y);
      s.logCount = Math.max(2, Math.round(s.size / 32));
      g.onSound?.('treeBreak',s);
      if (s.kind === "palm") s.coconuts ??= 0;
    }
  } else {
    s.maxHarvest = 36;
    s.chunks ??= Math.max(2, Math.round(s.size / 16));
    s.maxChunks ??= s.chunks;
    if (s.harvest >= 36) {
      const pieces=Math.min(s.chunks,Math.floor(s.harvest/36));
      s.harvest-=pieces*36;
      s.chunks-=pieces;
      s.chipped=(s.chipped||0)+pieces;
      drop(s.kind==='shadow_obsidian'?'veil_shard':realmAsset(s.kind)?.type==='crystal'?'cave_crystal_shard':["ice_rock","ice_spire"].includes(s.kind)?"raw_ice":"stone",pieces);
      if (s.chunks <= 0) {
        s.depleted = true;
        s.harvest=0;
      }
    }
  }
  (g.environmentParticles ||= []).push({
    x: b.x,
    y: b.y - 12,
    life: 0.5,
    kind: s.kind,
  });
  onHit?.(s);
  g.persist();
  return true;
}
export function tickEnvironment(g, dt) {
  tickRealmHazards(g,dt);
  tickRealmLife(g,dt);
  tickRealmEvent(g,dt);
  tickTallGrass(g,dt);
  tickFlamingTrees(g,dt);
  const ambient=ambientDelta(g,'forest',dt);
  if(ambient)tickForest(g,ambient);
  g.environmentParticles ||= [];
  g.environmentParticles = g.environmentParticles.filter(
    (f) => (f.life -= dt) > 0,
  );
  tickSceneryFalls(g,dt);
  tickTracks(g);
}
// Leave room for the stamp's outer pixels at a cutaway floor edge.
const snowPrintGroundAt=(g,mark)=>snowGroundAt(g,Math.round(mark.x),Math.round(mark.y),4);

export function tickTracks(g) {
  const wildSnow=!!g.trainTest?.design.wildLands;
  if(wildSnow&&g.trainTest.design.activeRoom)return;
  const snowOnly=wildSnow||g.generatedEnvironment==='ice';
  const world=wildSnow?g.trainTest:g;
  const footprints=world.footprints=(world.footprints||[]).filter(f=>g.time-f.time<(f.foley?GROUND_FOOTFALL_LIFE:18));
  const dry=!['monsoon','thunderstorm'].includes(g.weather?.type);
  const footfall=(a,snow,sand,d,x,y)=>{
    if(a.kind||snow)return null;
    if(wildSnow&&stationHardscapeHeightAt(d,x,y))return null;
    if(g.house?.floors?.some(f=>x>=f.x&&x<f.x+f.w&&y>=f.y&&y<f.y+f.h))return null;
    const surface=wildSnow?wildLandsSurfaceAt(d,x,y):waterAt(g,x,y);
    return groundFootfallMaterial(surface,{sand,trail:wildSnow&&surface==='grass'&&wildLandsPathAt(x,y)});
  };
  const addTrack=mark=>{
    if(!mark.snow||snowPrintGroundAt(g,mark))footprints.push(mark);
  };
  for (const a of [...g.players, ...g.enemies,...hunterPets(g),...releasedCritters(g)]) {
    // A coasting player does not stamp walking prints; skates use the separate continuous blade tracks.
    if(a.iceSurface&&(a.iceGlide||isIceSkates(a.equipment?.feet))){delete a.trackImpulse;a.trackPosition={x:a.x,y:a.y,wildSnow};continue;}
    if(a.kind==='slime'||flies(a)){delete a.trackImpulse;a.trackPosition={x:a.x,y:a.y};continue;}
    if (
      a.room ||
      a.hp <= 0 ||
      a.spiritGhost || a.ghost ||
      ["bat", "wasp", "snake", "vine", "dragonfly", "fairy", "bird", "tsetse"].includes(a.kind)
    )
      continue;
    const feetOffset=a.kind?14:0;
    const snow=snowOnly&&snowGroundAt(g,a.x,a.y+feetOffset);
    const d=g.trainTest?.design,fy=a.y+feetOffset;
    const sand=wildSnow&&!snow&&['beach','desert'].includes(wildLandsGround(d,a.x,fy))&&
      wildLandsSurfaceAt(d,a.x,fy)==='grass'&&!stationHardscapeHeightAt(d,a.x,fy);
    const softWildTrail=wildSnow&&!a.kind;
    if(snowOnly&&!snow&&!sand&&!softWildTrail||!snowOnly&&['water','shallow','floodbridge'].includes(waterAt(g,a.x,a.y+feetOffset))){delete a.trackImpulse;a.trackPosition={x:a.x,y:a.y};continue;}
    if(a.trainRide||a.pirateRide||a.vehicleId||a.broomMount||a.wingHover||a.swimming||
      a.flyingMounted||wildSnow&&a.trainGround>0){delete a.trackImpulse;a.trackPosition={x:a.x,y:a.y};continue;}
    if(a.trackPosition&&!!a.trackPosition.wildSnow!==wildSnow)a.trackPosition=null;
    const position=wildSnow?{x:a.x,y:a.y,wildSnow}:{x:a.x,y:a.y};
    if(a.trackImpulse){
      const point=a.trackImpulse;
      delete a.trackImpulse;
      const angle=Math.atan2(a.faceY||0,a.faceX||1);
      const foley=footfall(a,snow,sand,d,point.x,point.y);
      if(!softWildTrail||snow||sand||foley)for(const side of [-1,1])addTrack({
        x:point.x+Math.sin(angle)*side*3,y:point.y-Math.cos(angle)*side*3,angle,time:g.time,
        water:!snow&&isShallow(waterAt(g,point.x,point.y)),scale:1.45,impact:point.kind,...(snow?{snow:true}:sand?{sand:true}:{}),
        ...(foley?{foley,side,running:true,dust:dry&&side===1}:{}),
      });
      a.trackPosition=position;
    }
    if(a.jumpHeight>0||a.groundHeight>0||a.swimming||a.flyingMounted){a.trackPosition=position;continue;}
    const last = a.trackPosition;
    const travel=last?Math.hypot(a.x-last.x,a.y-last.y):0;
    const stride=!softWildTrail||snow||sand?15:a.walking?17:22;
    if (
      last &&
      travel >= stride &&
      travel < 100
    ) {
      a.trackSide = -(a.trackSide || 1);
      const angle = Math.atan2(a.y - last.y, a.x - last.x),
        water = !snow&&isShallow(waterAt(g, a.x, a.y + feetOffset));
      const foley=footfall(a,snow,sand,d,a.x,fy);
      if(!softWildTrail||snow||sand||foley)addTrack({
        x: a.x + Math.sin(angle) * a.trackSide * 3,
        y: a.y + feetOffset - Math.cos(angle) * a.trackSide * 3,
        angle,
        time: g.time,
        water,
        ...(snow?{snow:true}:sand?{sand:true}:{}),
        animal: !!a.kind,
        purple: a.kind === 'necromancer' || !!a.summonFootprint,
        ...(foley?{foley,side:a.trackSide,running:!a.walking,dust:dry&&(foley!=='grass'||!a.walking)}:{}),
      });
      a.trackPosition = position;
    } else if (!last || travel >= 100)
      a.trackPosition = position;
  }
  if (footprints.length > 600)
    footprints.splice(0, footprints.length - 600);
}
export function drawTracks(c, g, visible=()=>true) {
  if(!onCourt(g.trainTest))drawCarTireTracks(c,g,visible);
  const wildSnow=!!g.trainTest?.design.wildLands;
  if(wildSnow&&g.trainTest.design.activeRoom)return;
  // An active Banshee Queen owns the ground-trail layer while she is alive.
  const banshee=(g.enemies||[]).some(e=>e.kind==='banshee_queen'&&e.hp>0&&!e.room);
  for (const f of (wildSnow?g.trainTest:g).footprints || []) {
    if(!visible(f)||banshee&&!f.snow&&!f.sand)continue;
    const t = g.time - f.time;
    if(f.snow){
      if(t<0||t>=18||!snowPrintGroundAt(g,f))continue;
      c.save();
      c.globalAlpha*=(1-t/18)*.78;
      drawSnowPrint(c,f);
      c.restore();
      continue;
    }
    if(f.foley){drawGroundFootfall(c,f,t);continue;}
    if(!f.sand&&['water','shallow','floodbridge'].includes(waterAt(g,f.x,f.y)))continue;
    c.save();
    c.translate(f.x, f.y);
    if (f.water) {
      if (t > 1) {
        c.restore();
        continue;
      }
      c.globalAlpha = (1 - t) * 0.6;
      c.strokeStyle = "#b1d3bc";
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(0, 0, 3 + t * 13, 1 + t * 5, 0, 0, Math.PI * 2);
      c.stroke();
      if (t < 0.3) {
        c.fillStyle = "#c8e6d4";
        c.fillRect(-5, -4 - t * 12, 2, 2);
        c.fillRect(4, -2 - t * 8, 2, 2);
      }
    } else {
      c.globalAlpha = Math.max(0, 1 - t / 18) * 0.36;
      c.rotate(f.angle);
      if(f.scale)c.scale(f.scale,f.scale);
      c.fillStyle = f.sand ? "#765735" : f.purple ? "#bf68e8" : "#15281f";
      if(f.sand){c.fillStyle="#f4ddb1";c.fillRect(-2,0,f.animal?3:5,2);c.fillStyle="#745536";}
      c.fillRect(-2, -1, f.animal ? 3 : 5, 2);
      if (f.animal) {
        c.fillRect(2, -2, 1, 1);
        c.fillRect(2, 1, 1, 1);
      }
    }
    c.restore();
  }
  drawSnowMelt(c,g,visible);
  if(wildSnow||banshee)return;
  for (const f of g.environmentParticles || []) {
    c.fillStyle = f.kind === "tree" ? "#c29a57" : "#a5aaa2";
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4;
      c.fillRect(
        f.x + Math.cos(a) * (1 - f.life) * 25,
        f.y + Math.sin(a) * 14 * (1 - f.life) + 8 * (1 - f.life),
        2,
        2,
      );
    }
  }
}
export function drawTreeHarvestProgress(c,p,time){
  if(!p.harvest||p.falling||time-(p.hitAt||0)>=4)return;
  const b=p.kind==='palm'?palmBase(p):treeBase(p);
  c.fillStyle='#152c25';c.fillRect(b.x-17,b.y+8,34,5);
  c.fillStyle='#cba568';c.fillRect(b.x-16,b.y+9,32*Math.min(1,p.harvest/(p.maxHarvest||90)),3);
}

export function drawProp(c, p, time,game={},renderOptions={}) {
  if(p.depleted&&(slashableWildPlant(p)||mushroomYield(p)))return true;
  if(p.kind==='wild_campsite'){drawCampsite(c,p,game?.time??time,game);return true;}
  if(p.kind==='mossbell_checkpoint'){drawMossbellCheckpoint(c,p,time);return true;}
  // Boundless entrances and player-built floors can replace terrain after the
  // decoration was generated. Reuse the live grass mask instead of painting
  // mushrooms/reeds over the newly carved paving.
  if(p.kind==='forest_understory'&&(vegetationBlocked(game,p.x,p.rootY??p.y,8)||game.forestLandscape&&!meadowAllowed(game,p.x,p.rootY??p.y,8)))return true;
  // Forest resources use the existing faceted realm rock sprites; the old
  // woodland limestone silhouettes looked pale and marker-like at play scale.
  if(drawBushFire(c,p,game.time??time,()=>drawForestAsset(c,{...p,procedural:true},time,game)))return true;
  if(p.kind!=='rock'&&(game.generatedEnvironment||game.environment)==='forest'&&!p.depleted&&!p.destroyed&&drawForestAsset(c,p,time,game)){drawWildPlantScars(c,p);drawMushroomPickPrompt(c,game,p);return true;}
  if(['short_grass','tall_grass','grass'].includes(p.kind)&&vegetationBlocked(game,p.x,p.rootY??p.y+p.size*.4,Math.max(6,(p.size||20)*.35)))return true;
  if(drawRealmProp(c,p,time,game,renderOptions)){drawMushroomPickPrompt(c,game,p);return true;}
  if(p.kind==='rock'&&p.procedural&&!p.depleted&&!p.destroyed&&(game.generatedEnvironment||game.environment)==='forest'){
    const rockKind=terrainHash(p.x,p.y)>.55?'peat_boulder':'limestone_shelf';
    if(drawRealmProp(c,{...p,kind:rockKind,realm:true},time,game,renderOptions)){
      const root=p.rootY??p.y+p.size*.19;
      // Streamed native props already passed the surface mask at their scene
      // anchor before this paint job was translated to an offscreen origin.
      const grass=p.nativeSource==='forest'||((game.trainTest||game.terrain&&game.forestLandscape)&&meadowAllowed(game,p.x,root,4));
      if(grass&&!vegetationBlocked(game,p.x,root,4))drawRockGrass(c,p,root);
      return true;
    }
  }
  if(renderOptions.shaderGrass&&p.kind==='tall_grass'&&!p.charred)return true;
  if(drawGrassProp(c,p,time,game.generatedEnvironment||game.environment,game))return true;
  if(drawGraveyardProp(c,p,time,game))return true;
  if(drawBiomeProp(c,p,time,game,renderOptions)){drawWildPlantScars(c,p);return true;}
  if(p.kind==='forest_ruin'){drawForestRuin(c,p);return true;}
  if(p.procedural&&['tree','snow_tree','palm','leafless_tree'].includes(p.kind)){
    const tier=renderOptions.treeTier;
    if(p.kind==='palm')drawPalmTree(c,p,time);else drawForestTree(c,p,time,game,tier);
    if(!tier||tier==='roots')drawTreeHarvestProgress(c,p,time);
    return true;
  }
  if(p.kind==='bush'){
    if(!drawForestAsset(c,p,time,game,true))drawBush(c,p,time,{...renderOptions,windStrength:vegetationWindStrength(game)});drawWildPlantScars(c,p);
    return true;
  }
  if(p.procedural&&p.kind==='fern'&&(game.generatedEnvironment||game.environment)==='forest'){
    c.save();const base=propBase(p);c.translate(base.x,base.y);c.scale(p.size/48,p.size/48);drawJungleFern(c,{...p,x:0,y:0},time,vegetationWindStrength(game));c.restore();return true;
  }
  if(p.kind==='winter_lantern'){
    const library=renderOptions.spriteLibrary||game.spriteLibrary;
    if(library?.[p.kind]){
      const anchor=iceBase(p);
      return drawRealmSprite(c,p.kind,anchor.x,anchor.y,p.size,library);
    }
    // The small flame stays animated when the scenery tier freezes other details.
    return drawIceProp(c,p,game.time??time);
  }
  if(drawIceProp(c,p,time))return true;
  if (!p.procedural) return false;
  const base = propBase(p),
    seed = terrainHash(p.x, p.y),
    scale = p.size / 64;
  c.save();
  c.translate(Math.round(base.x), Math.round(base.y));
  c.scale(scale, scale);
  if (p.fallen && ["tree", "snow_tree", "palm"].includes(p.kind)) {
    if(!renderOptions.dynamicShadows){c.fillStyle = "#15251d";c.beginPath();c.ellipse(0, 3, 15, 5, 0, 0, Math.PI * 2);c.fill();}
    c.fillStyle = p.kind === "palm" ? "#5a402b" : "#493d2c";
    c.fillRect(-7, -4, 14, 7);
    c.fillStyle = p.kind === "palm" ? "#a47644" : "#98704a";
    c.fillRect(-4, -4, 8, 3);
    c.restore();
    return true;
  }
  if (p.falling) {
    applyTreeFall(c,p,Math.min(1,p.falling/1.1)*Math.PI/2);
    c.globalAlpha *= Math.max(0, 1 - Math.max(0, p.falling - 1) * 2);
  }
  const r = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  if (p.kind === "tree") {
    r(-13, -2, 26, 4, "#192d22");
    r(-6, -39, 12, 39, "#493d2c");
    r(-4, -39, 5, 38, "#98704a");
    r(1, -35, 3, 33, "#bd945b");
    r(-10, -4, 6, 5, "#6d5036");
    r(5, -6, 6, 6, "#795a39");
    const sway = Math.sin(time * 1.5 + seed * 8) * 1.1;
    for (let i = 0; i < 7; i++) {
      const h = terrainHash(i, seed * 100),
        x = Math.cos(i * 2.4) * 15 + sway,
        y = -36 - Math.sin(i * 1.8) * 9;
      const crown = (cx, cy, rx, ry, color) => {
        for (let row = -ry; row <= ry; row += 2) {
          const half =
            Math.floor(
              (Math.sqrt(Math.max(0, 1 - (row * row) / (ry * ry))) * rx) / 2,
            ) * 2;
          r(cx - half, cy + row, half * 2, 2, color);
        }
      };
      crown(x, y, 14, 12, "#203d2d");
      crown(x - 1, y - 2, 12, 10, "#31573b");
      crown(x - 3, y - 6, 9, 5, "#60804a");
      crown(x - 5, y - 8, 5, 2, "#8c9b5c");
      for (let n = 0; n < 6; n++) {
        const lx = x - 8 + terrainHash(n, i + seed) * 17,
          ly = y - 7 + terrainHash(i, n + seed) * 13;
        r(lx, ly, 2, 1, n % 2 ? "#436943" : "#789154");
      }
    }
  } else if (p.kind === "cactus") {
    r(-4, -31, 8, 31, "#4f7049");
    r(-12, -21, 8, 5, "#5f8251");
    r(-12, -27, 5, 11, "#5f8251");
    r(4, -15, 8, 5, "#5f8251");
    r(7, -22, 5, 12, "#5f8251");
    r(-2, -29, 2, 4, "#a8aa61");
  } else if (p.kind === "dune") {
    r(-22, -3, 44, 5, "#8f693f");
    r(-17, -9, 34, 7, "#d5ad71");
    r(-9, -14, 18, 6, "#e0bb7c");
  } else if (p.kind === "rock") {
    const maxChunks=p.maxChunks??Math.max(2,Math.round(p.size/16)),
      remaining=Math.max(.2,Math.min(1,((p.chunks??maxChunks)-(p.harvest||0)/36)/maxChunks)),
      w=Math.max(6,25*remaining);
    c.scale(remaining,remaining);
    r(-w / 2 - 3, -4, w + 6, 7, "#24372d");
    r(-w / 2, -18, w, 19, "#545f59");
    r(-w / 2 + 3, -24, w - 5, 21, "#899087");
    r(-w / 2 + 3, -24, w - 8, 5, "#bbc0a1");
    r(1, -18, w / 2 - 1, 18, "#6b766d");
    r(-3, -21, 2, 11, "#424f4a");
    r(-3, -11, 7, 2, "#424f4a");
  } else {
    const sway = Math.sin(time * 2 + seed * 7) * 2;
    r(-2, -1, 4, 3, "#233c2b");
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 5 + sway;
      r(x, -5 - Math.abs(i - 2) * 2, 4, 8, "#426b43");
      r(x + 1, -8 - Math.abs(i - 2) * 2, 2, 7, "#779250");
    }
    if (p.kind === "flower") {
      r(-1 + sway, -14, 3, 12, "#557445");
      r(-5 + sway, -15, 10, 4, "#d7976b");
      r(-2 + sway, -18, 4, 10, "#e8b57e");
      r(-1 + sway, -15, 2, 3, "#e9d391");
    }
  }
  c.restore();
  if (p.harvest && !p.falling && time - (p.hitAt || 0) < 4) {
    c.fillStyle = "#152c25";
    c.fillRect(base.x - 17, base.y + 8, 34, 5);
    c.fillStyle = p.kind === "tree" ? "#cba568" : "#a0c6c2";
    c.fillRect(
      base.x - 16,
      base.y + 9,
      32 * Math.min(1, p.harvest / (p.maxHarvest || 36)),
      3,
    );
  }
  return true;
}

export function tickSceneryFalls(g,dt){
  for (const s of g.scenery)
    if (s.falling) {
      s.falling += dt;
      if (s.falling >= 1.2 && !s.depleted) {
        s.depleted = true;
        const b = propBase(s);
        g.dropLoot(
          b.x + treeFallVector(s).x * s.size * 0.35,
          b.y + treeFallVector(s).y * s.size * 0.35,
          "log",
          s.logCount || 2,
          "Felled tree",
        );
        g.loot.at(-1).manualPickup = true;
        if (s.kind === "palm" && s.coconuts > 0) {
          g.dropLoot(b.x + s.fallDirection * 12, b.y - 8, "coconut", s.coconuts, "Felled palm", true);
        }
        g.persist();
      }
    }
  for (const s of g.scenery) {
    if (s.falling >= 1.5 && (realmTree(s)||["tree", "leafless_tree", "grave_forest_tree", "snow_tree", "palm"].includes(s.kind))) {
      // Keep the root/stump as a grounded prop. Only the trunk and canopy fall.
      s.fallen = true;
      s.falling = 0;
      s.rootY = propBase(s).y;
      s.harvest = 0;
    }
  }
  if(g.scenery.some(s=>s.falling>=1.5))g.scenery = g.scenery.filter((s) => !(s.falling >= 1.5));
}
