import {fourIslandAt} from './wild-four-islands-layout.mjs';
import {eastwoodClearsProp,eastwoodBlocked} from './eastwood-lookout-layout.mjs';
import {forestIntersects,forestAuthoredProps,forestClearsNative} from './hogwarts-forest-layout.mjs';
import {northernCoastMargin,hogwartsExteriorBlocked} from './wild-north-geography.mjs';
import {olthoiIslandAt,olthoiIslandIntersects,OLTHOI_PROPS} from './olthoi-island-layout.mjs';
import {syncHockeyChestProp} from './hockey-rink.mjs';
import {fernGladeClearsScenery,sunstoneBlocked} from './fern-glade.mjs';
import {syncRoseGrowth} from './rose-growth.mjs';
import {tentBlocked,moveHomesteadWheatCamp,moveNorthwindRailCamp} from './wild-campsite.mjs';
import {brinebellClearing,outlyingPierAt} from './brinebell-layout.mjs';
import {reedwatchClearsScenery} from './reedwatch-layout.mjs';
import {railwayStream,streamRegion} from './railway-stream.mjs';
import {inWildLandmark} from './wild-landmark-buildings.mjs';
import {rainwheelSite} from './rainwheel-site.mjs';
import {generateWorld,footprintHit} from './world.mjs';
import {forestNoise,forestHash} from './forest-landscape.mjs';
import {iceSurfaceMotion} from './ice-skating.mjs';
import {drawWinterTile,interactIce,iceBase} from './ice-world.mjs';
import {drawNativeSnow,drawNativeIce,nativeIceSpans} from './native-ice-art.mjs';
import {ICE_CELL} from './ice-thermal.mjs';
import {wildIceIndoorFloorAt,wildIceSurfaceProtectedAt} from './wild-ice-rail-cover.mjs';
import {wildIceMeltDepthAt,wildIcePropMelted,tickWildIceHeat,hitWildIce,hitWildIceCeiling} from './wild-ice-heat.mjs';
import {winterLakeBasinMetric} from './ice-world.mjs';
import {thinTinyFrostmerePatches} from './frostmere-tiny-ice.mjs';
import {FROSTMERE_FROZEN_LAKE_BOUNDS,frostmereFrozenLakeDepthAt} from './frostmere-lake-layout.mjs';
import {stationHardscapeHeightAt} from './railway-station.mjs';
import {drawRealmGround} from './realm-art.mjs';
import {hollowdeepGalleryAt,hollowdeepDryCoreAt,hollowdeepClearedLaneAt,HOLLOWDEEP_DRESSING,hollowdeepInBounds,HOLLOWDEEP_BOUNDS} from './hollowdeep-gallery.mjs';
import {paintHollowdeepCell} from './hollowdeep-contour-art.mjs';
import {HOLLOWDEEP_PROP_SITES,HOLLOWDEEP_PROPS,hollowdeepAuthoredProps} from './hollowdeep-props.mjs';
import {realmProp} from './realm-layout.mjs';
import {caveFloorEdges,drawCaveFloorCell,drawCavePoolCell} from './cave-floor-art.mjs';
import {drawGraveyardGround} from './graveyard-art.mjs';
import {chipGravestone,nearestGravestone,nativeGraveUnrest} from './graveyard-world.mjs';
import {wildLandsGround,overlookEastSnowAt,wildLandsSurface,wildLandsSurfaceAt,WILD_LANDS_GATES} from './wild-lands-world.mjs';
import {coastalSiteGround} from './wild-coastal-sites.mjs';
import {WILD_BRIDGES,jungleApproachDistance,wildLandsPaintedBiome,wildLandsPathAt,mossbellPathAt,moonveilPathAt,wildLandsTrailDistance} from './wild-lands-geography.mjs';
import {HOLLOW_ROOM,mountainLand,mountainTrail} from './wild-mountain-layout.mjs';
import {nearestTrainTrack} from './train-track.mjs';
import {isRailwayTree,railwayTreeClear} from './railway-tree-clearance.mjs';
import {PIRATE_SHIP_BERTH,PIRATE_SHIP_LAYOUT,pirateShipLocal} from './pirate-ship.mjs';
import {wildHomestead,wildHomesteadYardAt} from './wild-homestead-layout.mjs';
import {WILD_HOMESTEAD,WILDS_OVERLOOK,inOverlookNorthApron,inOverlookWestVerge} from './overlook-maze-layout.mjs';
import {tideglassGround} from './tideglass-layout.mjs';
import {wildTallCropFieldAt,wildWheatProps} from './wild-wheat-fields.mjs';
import {WILD_SLIME_HOLLOW,mossbellScenery,mossbellClearsScenery,mossbellCheckpointBlocked} from './wild-slime-hollow-site.mjs';
import {hollowClearing} from './fossil-hollow-art.mjs';
import {moonveilClearsScenery} from './wild-runic-sanctuary-site.mjs';
import {redwoodClearsScenery} from './redwood-layout.mjs';
import {hogwartsExteriorClearsScenery,northernRoad,wildLandsTop} from './wild-north-geography.mjs';
import {nothingLakeClearsProp} from './wildbound-nothing-layout.mjs';
import {northDesertBiome} from './wildbound-north-desert.mjs';
import {northDesertIntersects,northDesertProps} from './wildbound-north-desert-art.mjs';
import {stationVegetationBlocked} from './wild-station-grounds.mjs';
import {wildSurfaceRelics} from './wild-surface-relics.mjs';
import {voidPyramidClearsScenery} from './twilight-pyramid-layout.mjs';
import {cemeteryDoors} from './cemetery-vaults.mjs';
import {applyWildPlantProgress} from './wild-plant-harvest.mjs';
import {isCemeteryIron,cemeteryIronBlocked,prepareCemeteryIron} from './cemetery-fence-geometry.mjs';
import {CEMETERY_GROVE_PROPOSALS,inCemeteryAnnotation,cemeteryMainDistance,cemeterySideDistance} from './cemetery-world-layout.mjs';
import {WILD_CEMETERY_SITE,wildCemeteryClearingAt,wildCemeteryProps,wildCemeteryPathDistance} from './wild-cemetery-site.mjs';

const cemeteryScale=.8,graveSite=WILD_CEMETERY_SITE;
const cemeteryBrushes=new Set(['gravestone','mausoleum','grave_candles','cemetery_fence']);
const cemeteryTrees=new Set(['leafless_tree','grave_forest_tree']);
function railSafeIron(t,p,at=p){
 if(!['cemetery_fence','cemetery_gate'].includes(p.kind))return true;
 const clearance=p.kind==='cemetery_gate'&&!p.small?200:120;
 return [t.route,...(t.otherRoutes||[])].every(r=>!r||nearestTrainTrack(r,at.x,at.y).distance>clearance);
}
function fitNativeCemeteryProp(p){
 if(isCemeteryIron(p))prepareCemeteryIron(p);
 if(p.kind==='mausoleum')p.doorOpen=true;
 if(p.kind==='gravestone'){
  p.flowers=p.plotId?Number(p.plotId.split(':')[1])%10===3:p.id.endsWith(':2');
 }
 if(!p.graveyard||!cemeteryBrushes.has(p.kind)&&!cemeteryTrees.has(p.kind))return p;
 const size=Math.round(p.size*cemeteryScale),root=p.rootY??p.y,foot=p.graveyardFootprint;
 const fit=(center,value)=>Math.round(center+(value-center)*cemeteryScale);
 const graveyardFootprint=foot?{x:fit(p.x,foot.x),y:fit(root,foot.y),w:Math.round(foot.w*cemeteryScale),h:Math.round(foot.h*cemeteryScale)}:undefined;
 return {...p,size,graveyardFootprint,...(cemeteryBrushes.has(p.kind)?{wildCemeteryScale:cemeteryScale}:{})};
}

function cemeterySiteProps(t){
 if(t.cemeterySiteProps)return t.cemeterySiteProps;
 const authored=wildCemeteryProps(),tracks=[t.route,...(t.otherRoutes||[])].filter(Boolean);
 function graveClear(p){
  // Repeated native grave plots and iron panels have stable authored
  // footprints. Keep new trunks out of burial mounds, doors and ironwork.
  const x=((p.x%1600)+1600)%1600,y=((p.y%1600)+1600)%1600;
  if([448,552,656,944,1048,1152].some(v=>Math.abs(x-v)<43)&&[448,568,688,936,1056].some(v=>y>v-28&&y<v+98))return false;
  if(y>=270&&y<=1235&&[352,1248].some(v=>Math.abs(x-v)<28)||x>=330&&x<=1270&&[288,1216].some(v=>Math.abs(y-v)<28))return false;
  return !cemeteryDoors.some(v=>Math.abs(p.x-v.x)<95&&p.y>v.y-100&&p.y<v.y+65)&&!authored.some(v=>{
   const f=v.graveyardFootprint;return f&&p.x>f.x-28&&p.x<f.x+f.w+28&&p.y>f.y-28&&p.y<f.y+f.h+28;
  });
 }
 const groves=CEMETERY_GROVE_PROPOSALS.filter(p=>graveClear(p)&&wildLandsSurfaceAt(t.design,p.x,p.y)==='grass'&&
  !wildLandsPathAt(p.x,p.y)&&cemeteryMainDistance(p.x,p.y)>=95&&cemeterySideDistance(p.x,p.y)>=65&&
  !stationVegetationBlocked(t.design,p.x,p.y,36)&&railwayTreeClear(t,p)&&tracks.every(r=>nearestTrainTrack(r,p.x,p.y).distance>80));
 return t.cemeterySiteProps=[...authored,...groves].filter(p=>railSafeIron(t,p)&&
  (p.kind!=='pumpkin_crop'||wildLandsSurfaceAt(t.design,p.x,p.rootY)==='grass'&&!wildLandsPathAt(p.x,p.rootY)&&
   tracks.every(r=>nearestTrainTrack(r,p.x,p.rootY).distance>90))).map(fitNativeCemeteryProp);
}
// Terrain, lighting and reflections all ask for the same cell centres.
// One byte per visited cell, allocated in 32x32 pages. No scene references
// or saved state. Bypass the editable yard and its 256-unit blend.
const biomePages=new Array(28*24),biomeNames=[null];
export function nativeWildBiome(d,x,y){
 if(!d.wildLands||d.activeRoom||x< -4096||x>=24576||y< -12288||y>=12288||
    Math.abs(x%32)!==16||Math.abs(y%32)!==16||
    (Math.abs(x-WILD_HOMESTEAD.x)<=1056&&Math.abs(y-WILD_HOMESTEAD.y)<=1056))
  return resolveNativeBiome(d,x,y);
 const page=biomePages[((y>>10)+12)*28+(x>>10)+4]??=new Uint8Array(1024);
 const slot=(y&992)+((x>>5)&31);
 if(page[slot])return biomeNames[page[slot]];
 const kind=resolveNativeBiome(d,x,y);
 let id=biomeNames.indexOf(kind);
 if(id<0&&biomeNames.length<256)id=biomeNames.push(kind)-1;
 if(id>0)page[slot]=id;
 return kind;
}
function resolveNativeBiome(d,x,y){
 if(d.wildLands&&!d.activeRoom&&inOverlookNorthApron(WILDS_OVERLOOK,x,y))return 'ice';
 if(d.wildLands&&!d.activeRoom&&frostmereFrozenLakeDepthAt(x,y)>=0)return 'ice';
 const center=wildLandsGround(d,x,y,false);
 // Nearby reserved house/maze samples must not regrow the removed dirt
 // strip. Existing irregular terrain transition/thaw passes blend the edge.
 if(d.wildLands&&!d.activeRoom&&inOverlookWestVerge(WILDS_OVERLOOK,x,y))return center;
 if(!d.activeRoom&&(olthoiIslandAt(x,y,120)||fourIslandAt(x,y,24)))return center;
 // Avoid isolated snow tiles at the west rail bend and behind Frostmere.
 if(d.wildLands&&!d.activeRoom&&x>6900&&x<8550&&y>3700&&y<(x<8020?4460:4100)&&
    (center==='forest'||center==='ice'))return center;
 // Frostmere's blended borders can soften the edge from the outside, while
 // the terrain, props, snow overlays and movement agree inside the estate.
 if(d.activeRoom||center==='mountain'||center==='house'||center==='desert'||northDesertBiome(x,y)===center||coastalSiteGround(x,y)||tideglassGround(x,y)||wildLandsPaintedBiome(x,y)===center)return center;
 const weights=new Map([[center,2]]);for(const r of [48,112,192,256])for(const [dx,dy]of [[r,0],[-r,0],[0,r],[0,-r]]){const kind=wildLandsGround(d,x+dx,y+dy,false);if(!['mountain','tideglass'].includes(kind))weights.set(kind,(weights.get(kind)||0)+Math.exp(-r/200));}let value=(forestNoise(x/76,y/76,731)*.8+forestHash(Math.floor(x/12),Math.floor(y/12))*.2)*[...weights.values()].reduce((a,b)=>a+b,0);for(const [kind,w]of weights){value-=w;if(value<=0)return kind;}return center;
}

// Join the two generated chambers across the rock left at the region seam.
const grottoPassage=[[8800,4640,53],[8809,4701,48],[8776,4756,56],
 [8755,4813,51],[8775,4878,48],[8812,4942,57],[8830,5010,55]];
function hollowdeepPassageAt(x,y){
 if(x<8688||x>8896||y<4640||y>5010)return false;
 for(let i=1;i<grottoPassage.length;i++){
  const [ax,ay,aw]=grottoPassage[i-1], [bx,by,bw]=grottoPassage[i];
  if(y>by)continue;
  const t=(y-ay)/(by-ay);
  return Math.abs(x-(ax+(bx-ax)*t))<aw+(bw-aw)*t;
 }
 return false;
}

export function nativeWildWorld(t,x,y,biome=nativeWildBiome(t.design,x,y)){
 if(t.design.activeRoom===HOLLOW_ROOM||biome==='mountain'||biome==='tideglass'||biome==='desert')return null;
 const cx=Math.floor(x/1600),cy=Math.floor(y/1600),env=biome==='jungle'?'temple':biome==='house'?'forest':biome,key=[t.design.activeRoom||'surface',biome,env,cx,cy].join(':');t.wildNativeWorlds??=new Map();let record=t.wildNativeWorlds.get(key);if(record)return record;
 // Four immutable Hollowdeep regions supply authoritative collision and walls
 // immediately. The worker still rasterizes detailed imagery independently.
 if(t.design.activeRoom!=='caverns'&&railwayStream(t)){streamRegion(t,x,y);return null;}
 const seed=42+cx*71+cy*179,world=generateWorld(seed,env,{authored:false,featuredTrees:false});Object.assign(world,{seed,environment:env,generatedEnvironment:env,mapMode:'classic',phase:'play',bloom:3,time:0,players:[],enemies:[],spriteLibrary:{}});
 moveHomesteadWheatCamp(world.scenery,{surface:t.design.wildLands&&!t.design.activeRoom,biome,env,cx,cy});
 moveNorthwindRailCamp(world.scenery,{surface:t.design.wildLands&&!t.design.activeRoom,biome,env,cx,cy});
 // The large world's river/coast stays authoritative; native dry ground fills its land.
 if(env==='beach')world.terrain=world.terrain.map(k=>['water','shallow','wood','bridge'].includes(k)?'sand':k);
 if(env==='swamp')world.terrain=world.terrain.map(k=>['water','shallow','bridge'].includes(k)?'mud':k);
 // Worker and synchronous native worlds share one authored snow/ice shoreline.
 // The western Frostmere lodge is scenery only; retire this one native source
 // actor before region, collision, shadow/light, and worker indexing. The
 // classic ice-world lodge and every other Wilds region remain unchanged.
 if(key==='surface:ice:ice:4:2'&&t.design.wildLands&&!t.design.activeRoom)
  world.scenery=world.scenery.filter(o=>!(o.id==='winter:lodge'&&o.kind==='winter_lodge'));
 // The broad land mask stays solid; only the native ice texture/physics change.
 const lakeBounds=FROSTMERE_FROZEN_LAKE_BOUNDS;
 if(env==='ice'&&t.design.wildLands&&!t.design.activeRoom&&cx*1600<lakeBounds.right+96&&(cx+1)*1600>lakeBounds.left-96&&cy*1600<lakeBounds.bottom+96&&(cy+1)*1600>lakeBounds.top-96){
  world.terrain=world.terrain.map((kind,i)=>{
   const x=cx*1600+i%50*32+16,y=cy*1600+Math.floor(i/50)*32+16,depth=frostmereFrozenLakeDepthAt(x,y);
   return depth>=0?'ice':depth> -64?'snow':kind;
  });
  // Reposition the two existing ice spires beside the secret lake approach.
  // Use source IDs before native indexing so the worker and main thread share
  // the same props, including collision and restoration, with no duplicate.
  if(cx===5&&cy===1){
   const shoreMarkers={'winter:22:12':[8704,2044],'winter:24:11':[8848,1988]};
   for(const o of world.scenery){const marker=shoreMarkers[o.id];if(!marker||o.kind!=='ice_spire')continue;
    const offset=(o.rootY??o.y+o.size*.19)-o.y;
    o.x=marker[0]-cx*1600;o.y=marker[1]-cy*1600-offset;o.rootY=marker[1]-cy*1600;
   }
  }
  world.scenery=world.scenery.filter(o=>frostmereFrozenLakeDepthAt(o.x+cx*1600,(o.rootY??o.y+o.size*(o.kind==='snow_tree'?.35:.19))+cy*1600)<-(Math.min(56,(o.size||32)*.32)+8));
 }
 // Two surveyed lodge approaches: the western foothill basin is a dry
 // snow/woodland transition; the eastern pond keeps a snowy lip between
 // the actual frozen water and the road. Edit immutable terrain here, not
 // a decorative overlay, so main-thread and worker physics/art agree.
 if(env==='ice'&&t.design.wildLands&&!t.design.activeRoom&&cy===2&&(cx===4||cx===5)){
  world.terrain=world.terrain.map((kind,i)=>{
   if(kind!=='ice')return kind;
   const x=cx*1600+i%50*32+16,y=cy*1600+Math.floor(i/50)*32+16;
   if(cx===4&&((x-6832)/270)**2+((y-3648)/210)**2<1)return 'snow';
   if(cx===5&&((x-8432)/250)**2+((y-3648)/210)**2<1&&
      wildLandsTrailDistance(x,y)<118+5*Math.sin(x*.035+y*.047))return 'snow';
   return kind;
  });
 }
 if(env==='ice'&&t.design.wildLands&&!t.design.activeRoom)world.terrain=thinTinyFrostmerePatches(world.terrain,cx,cy);
 if(t.design.activeRoom)world.terrain=world.terrain.map((kind,i)=>{
  const x=cx*1600+i%50*32+16,y=cy*1600+Math.floor(i/50)*32+16;
  if(t.design.activeRoom==='caverns'&&!hollowdeepInBounds(x,y))return 'cave_void';
  if(env==='shadow'){
   const dx=(x-8000)/272,dy=(y-5510)/216;
   const bank=1+.07*Math.sin(dx*5+dy*3)+.05*Math.sin(dy*8-dx*2);
   if(dx*dx+dy*dy<bank)return 'shadow_soil';
  }else if(Math.abs(x-8000)<250&&y>5320&&y<5700)return 'cave_floor';
  if(env==='caverns'&&kind==='cave_void'&&hollowdeepPassageAt(x,y))return 'cave_floor';
  if(t.design.activeRoom==='caverns'&&(kind==='cave_void'&&hollowdeepGalleryAt(x,y)||hollowdeepDryCoreAt(x,y)||HOLLOWDEEP_DRESSING.some(([,k,px,py])=>Math.abs(x-px)<32&&Math.abs(y-py)<32)||HOLLOWDEEP_PROP_SITES.some(([k,px,py])=>Math.abs(x-px)<Math.max(18,HOLLOWDEEP_PROPS[k].collisionWidth/2+22)&&Math.abs(y-py)<Math.max(18,HOLLOWDEEP_PROPS[k].collisionDepth/2+22))))return 'cave_floor';
  return kind;
 });
 const site=biome==='graveyard'&&t.design.wildLands&&!t.design.activeRoom;
 // Classic cemetery generation supplies beds for its own standalone level. Do not clone those
 // beds in every Wilds region; the clearing's curated world-space beds are the single source.
 const scenery=site?world.scenery.filter(o=>o.kind!=='pumpkin_crop'&&!wildCemeteryClearingAt(o.x+cx*1600,(o.rootY??o.y+o.size*(o.kind==='snow_tree'||o.kind==='tree'?.35:.19))+cy*1600)):world.scenery;
 record={world,cx,cy,biome,props:scenery.map(o=>fitNativeCemeteryProp({...o,id:'wild-native:'+key+':'+o.id,x:o.x+cx*1600,y:o.y+cy*1600,rootY:(o.rootY??o.y+o.size*(o.kind==='snow_tree'||o.kind==='tree'?.35:.19))+cy*1600,_biome:biome,nativeSource:env,...(o.graveyardFootprint?{graveyardFootprint:{...o.graveyardFootprint,x:o.graveyardFootprint.x+cx*1600,y:o.graveyardFootprint.y+cy*1600}}:{})}))};
 // Keep the joined passages clear of generated resource collision.
 if(t.design.activeRoom==='caverns'){
  record.props=record.props.filter(p=>p.kind==='ceiling_stalactite'||
   key==='caverns:caverns:caverns:4:2'&&[15,67,19,47,46,86].some(i=>p.id.endsWith(':realm:'+i))||
   !hollowdeepClearedLaneAt(p.x,p.rootY));
  // Group mineral growths at exposed northern walls. Their existing sprites
  // also supply the colored light in the cavern renderer.
  for(const [n,localX,localY] of [[0,320,500],[1,1050,650],[2,650,1150]]){
   let site=null;
   for(let step=0;step<12&&!site;step++)for(const sign of [1,-1]){
    const tx=Math.floor(localX/32)+sign*step,ty=Math.floor(localY/32);
    for(let row=ty-4;row<=ty+4;row++){
     if(tx<2||tx>47||row<2||row>47)continue;
     const at=(a,b)=>world.terrain[b*50+a];
     const x=cx*1600+tx*32+16,y=cy*1600+row*32+12;
     if(at(tx,row)!=='cave_floor'||at(tx,row-1)!=='cave_void'||
        hollowdeepGalleryAt(x,y)||record.props.some(p=>Math.hypot(p.x-x,p.rootY-y)<65))continue;
     site={x,y};break;
    }
    if(site)break;
   }
   if(!site)continue;
   const kind=n===1?'amber_crystal':'cave_crystal';
   const p=realmProp(kind,site.x,site.y,n);
   record.props.push({...p,id:'wild-native:'+key+':mineral-garden:'+n,_biome:'caverns',nativeSource:'caverns'});
  }
 }
 // Set the rib arch on the north bank above the curved track.
 if(key==='shadow:shadow:shadow:4:2'){
  const arch=record.props.find(p=>p.kind==='underworld_ribs'&&p.id.endsWith(':realm:105'));
  if(arch){arch.y+=4300-arch.rootY;arch.x=7696;arch.rootY=4300;}
 }
 // Hollowdeep: keep a walkable lane down to the amber seam, and seat the
 // blue cluster on stone. Move roots before live edits and collision indexing.
 if(key==='caverns:caverns:caverns:4:2'){
  const sites=[
   [15,'amber_crystal',7144,4658],
   [67,'limestone_shelf',7084,4512],
   [19,'limestone_shelf',7216,4542],
   [47,'limestone_shelf',7225,4612],
   [46,'limestone_shelf',7530,4310],
   [86,'cave_crystal',7578,4240],
  ];
  for(const [index,kind,x,y] of sites){
   const p=record.props.find(o=>o.kind===kind&&o.id.endsWith(':realm:'+index));
   if(!p)continue;
   p.y+=y-p.rootY;p.x=x;p.rootY=y;
  }
 }
 if(t.design.activeRoom==='caverns'){
  // Keep the six explicitly placed existing mineral assets. Clear anonymous
  // generated roots around the new artwork before indexing actual collision.
  const fixed=p=>key==='caverns:caverns:caverns:4:2'&&[15,67,19,47,46,86].some(i=>p.id.endsWith(':realm:'+i));
  record.props=record.props.filter(p=>p.kind==='ceiling_stalactite'||fixed(p)||!HOLLOWDEEP_PROP_SITES.some(([kind,x,y])=>{
   const def=HOLLOWDEEP_PROPS[kind];return Math.abs(p.x-x)<Math.max(25,def.collisionWidth/2+Math.min(p.size*.45,44))&&Math.abs(p.rootY-y)<Math.max(25,def.collisionDepth/2+Math.min(p.size*.3,35));
  }));
    // The surrounding native crystals and stone shelves frame, rather than
  // block, the deliberately authored chamber paths and the boss core.
  const dressing=HOLLOWDEEP_DRESSING.filter(([,kind,x,y])=>Math.floor(x/1600)===cx&&Math.floor(y/1600)===cy);
  record.props=record.props.filter(p=>p.kind==='ceiling_stalactite'||fixed(p)||!dressing.some(([,kind,x,y])=>Math.hypot(p.x-x,p.rootY-y)<50));
  for(const [id,kind,x,y,size]of dressing){const p=realmProp(kind,x,y,id,{size});record.props.push({...p,y:y-size*.19,id:'wild-native:caverns:hollowdeep-dressing:'+id,_biome:'caverns',nativeSource:'caverns',hollowdeepDressing:true});}
  record.props.push(...hollowdeepAuthoredProps(cx,cy));
 }
 // Break up the west stand's 96-unit planting grid before clearance and
 // collision indexing. Keep the original species seed and editable IDs.
 if(key==='surface:jungle:temple:1:0'){
  // World-space roots and sizes, in the generator's original row order.
  const stand=[
   [[1683,1005,92],[1788,974,115],[1871,1008,109],[2016,1004,96]],
   [[1660,1086,87],[1754,1055,128],[1840,1118,96],[1985,1086,118]],
   [[1732,1206,90],[1803,1190,103],[1924,1166,121],[2012,1204,105]],
   [[1656,1312,108],[1753,1326,125],[1846,1304,92],[1984,1280,103],[2088,1266,105],[2193,1303,96]],
   [[1645,1405,121],[1814,1377,80],[1920,1343,97],[2028,1340,93],[2108,1398,114],[2206,1371,89]],
   [[1708,1455,88],[1772,1528,108],[1901,1473,122],[1974,1514,91],[2091,1471,118],[2180,1467,99]],
  ];
  for(const p of record.props){
   if(p.kind!=='tree'||!p.id.startsWith('wild-native:'+key+':jungle:'))continue;
   const root=stand[(p.y-960)/96]?.[(p.x-1696)/96];
   if(!root)continue;
   p.artSourceX=p.x;p.artSourceY=p.y;
   [p.x,p.rootY,p.size]=root;
   p.y=p.rootY-p.size*.35;
  }
 }
 // Leave clear sand between the portal palm and the sea stack.
 if(key==='surface:beach:beach:4:-5'){
  const rock=record.props.find(p=>p.id.endsWith(':coast:27')&&p.beachCliff);
  if(rock){
   rock.artSourceX=rock.x;rock.artSourceY=rock.y;
   rock.x+=45;rock.y-=44;rock.rootY-=44;
  }
 }
 // Move the tidal arch and its two collision feet as one before indexing.
 if(key==='surface:beach:beach:7:0'){
  for(const p of record.props)if(p.kind==='beach_arch'||p.kind==='beach_foundation'){
   p.rootY-=43;p.y-=43;
  }
 }
 // Shift the lighthouse sea stack before building spatial and collision indexes.
 // Preserve its art seed, resource ID and any later Live Edit placement.
 if(key==='surface:beach:beach:5:-5'){
  const rock=record.props.find(p=>p.id.endsWith(':coast:13')&&p.beachCliff);
  if(rock){rock.artSourceX=rock.x;rock.x-=66;}
 }
 if(site){
  // In the annotated region replace repeated perimeter rows with coherent
  // authored scary-tree pockets; other graveyards and all grave IDs remain.
  record.props=record.props.filter(p=>!cemeteryTrees.has(p.kind)||!inCemeteryAnnotation(p.x,p.rootY??p.y));
  const extra=[];
  for(const p of record.props){
   const n=forestHash(p.x,p.y);
   if(cemeteryTrees.has(p.kind)){
    const dx=Math.round((n-.5)*54),dy=Math.round((forestHash(p.y,p.x)-.5)*40);
    p.x+=dx;p.rootY=p.y+=dy;
    p.graveyardFootprint.x+=dx;p.graveyardFootprint.y+=dy;
    p.size=Math.round(p.size*(.72+.67*forestHash(p.x,p.y)));
   }
   if((p.kind==='gravestone'&&n<.31)||cemeteryTrees.has(p.kind)&&n<.48){
    const x=p.x+(n<.2?-33:34),y=p.y+14;
    extra.push({id:p.id+':thorn',x,y,rootY:y,kind:'grave_briar',size:34,variant:Math.floor(n*17),graveyard:true,_biome:'graveyard'});
   }
  }
  record.props.push(...extra);
 }
 t.wildNativeWorlds.set(key,record);
 t.worldUpdates?.created(key,record);
 return record;
}
function nativeWildBaseTile(t,x,y){
 if(t.design.activeRoom==='caverns'&&!hollowdeepInBounds(x,y))return 'cave_void';
 if(t.design.wildLands&&!t.design.activeRoom&&(inOverlookNorthApron(WILDS_OVERLOOK,x,y)||overlookEastSnowAt(t.design,x,y)))return 'snow';
 // This reserved walkway is physically dry. Do not let a generated region's
 // random lake/ice tiles become a new slippery or underwater patch here.
 if(t.design.wildLands&&!t.design.activeRoom&&inOverlookWestVerge(WILDS_OVERLOOK,x,y)&&wildLandsSurface(t.design,x,y)==='grass')
  return nativeWildBiome(t.design,x,y)==='ice'?'snow':'grass';
 if(t.design.wildLands&&!t.design.activeRoom){
  const depth=frostmereFrozenLakeDepthAt(Math.floor(x/32)*32+16,Math.floor(y/32)*32+16);
  if(depth>=0)return 'ice';if(depth> -64)return 'snow';
 }
 const r=nativeWildWorld(t,x,y);if(!r)return 'snow';const tx=Math.max(0,Math.min(49,Math.floor(x/32)-r.cx*50)),ty=Math.max(0,Math.min(49,Math.floor(y/32)-r.cy*50));return r.world.terrain[ty*50+tx];}
export function nativeWildTile(t,x,y){return wildIceMeltDepthAt(t,x,y)??nativeWarmIceWaterAt(t,x,y)??nativeWildBaseTile(t,x,y);}
// Immutable water volume is separate from the solid cover above it. A rail
// or raised station does not remove the lake; Hogsmeade's actual wooden
// buildings (on the same world layer) are not ice in the first place.
const iceDepthCache=new WeakMap();
export function nativeWildIceSubstrateDepthAt(t,x,y){
 const d=t?.design;if(!d?.wildLands||d.activeRoom||t.activeTwilightReality||wildIceIndoorFloorAt(t,x,y))return null;
 const cx=Math.floor(x/32)*32+16,cy=Math.floor(y/32)*32+16,k=cx+':'+cy;
 let c=iceDepthCache.get(t);
 if(!c||c.design!==d){c={design:d,depth:new Map()};iceDepthCache.set(t,c);}
 if(c.depth.has(k))return c.depth.get(k);
 if(nativeWildBiome(d,cx,cy)!=='ice'||wildLandsSurface(d,cx,cy)!=='grass'||nativeWildBaseTile(t,cx,cy)!=='ice')return null;
 const lake=frostmereFrozenLakeDepthAt(cx,cy);
 if(lake<0&&wildLandsPathAt(cx,cy))return null;
 const px=(cx%1600+1600)%1600,py=(cy%1600+1600)%1600;
 const depth=lake>=0?(lake>64?'water':'shallow'):(winterLakeBasinMetric(px,py)<.72?'water':'shallow');
 // Do not cache invalid/stream-pending cells. The bounded immutable-depth
 // cache is independent of route and station editing.
 if(c.depth.size>=4096)c.depth.delete(c.depth.keys().next().value);
 c.depth.set(k,depth);return depth;
}
// A lake crossing into warm woodland has a permanent feet-deep shoreline:
// only the outer fine cell touching real warm grass loses its winter cover.
// This is derived from immutable terrain, never saved or reheated by tools.
const warmBankCache=new WeakMap(),warmNeighbors=[[0,-32],[32,0],[0,32],[-32,0]];
export function nativeWarmIceBankMask(t,x,y){
 const d=t?.design;if(!d?.wildLands||d.activeRoom||t.activeTwilightReality)return 0;
 const cx=Math.floor(x/32)*32+16,cy=Math.floor(y/32)*32+16;
 if(nativeWildBiome(d,cx,cy)!=='ice')return 0;
 let c=warmBankCache.get(t);
 if(!c||c.design!==d){c={design:d,tiles:new Map()};warmBankCache.set(t,c);}
 const id=cx+':'+cy;if(c.tiles.has(id))return c.tiles.get(id);
 if(!nativeWildIceSubstrateDepthAt(t,cx,cy)){if(nativeWildWorld(t,cx,cy,'ice')){if(c.tiles.size>=2048)c.tiles.delete(c.tiles.keys().next().value);c.tiles.set(id,0);}return 0;}
 let mask=0;
 for(let i=0;i<4;i++){
  const [dx,dy]=warmNeighbors[i],nx=cx+dx,ny=cy+dy;
  if(wildLandsSurface(d,nx,ny)==='grass'&&['forest','jungle','house'].includes(nativeWildBiome(d,nx,ny)))mask|=1<<i;
 }
 if(c.tiles.size>=2048)c.tiles.delete(c.tiles.keys().next().value);
 c.tiles.set(id,mask);return mask;
}
export function nativeWarmIceWaterMask(t,x,y){
 const mask=nativeWarmIceBankMask(t,x,y);if(!mask||wildIceSurfaceProtectedAt(t,x,y))return 0;
 const bx=Math.floor(x/ICE_CELL)*ICE_CELL+ICE_CELL/2,by=Math.floor(y/ICE_CELL)*ICE_CELL+ICE_CELL/2;
 const px=((bx%32)+32)%32,py=((by%32)+32)%32;
 return mask&((py<16?1:4)|(px<16?8:2));
}
export function nativeWarmIceWaterAt(t,x,y){return nativeWarmIceWaterMask(t,x,y)?'shallow':null;}
export function nativeWildGroundMaterialAt(t,x,y){
 if(overlookEastSnowAt(t.design,x,y))return 'ice';
 const biome=nativeWildBiome(t.design,x,y);
 return biome==='ice'&&nativeWildBaseTile(t,x,y)==='ice'?'frozen-water':biome;
}

export function nativeWildIceCoverAt(t,x,y){
 return !!nativeWildIceSubstrateDepthAt(t,x,y)&&!wildIceSurfaceProtectedAt(t,x,y);
}
// Heat and fatigue cells may be finer than the immutable 32px terrain. Use
// the exact overhead point AND the cell centre so a strike at the deck's
// edge cannot open a cell centred under the deck. Preserve snow banks using
// the same native mask as the static art.
const iceRimCache=new WeakMap();
function nativeIceVisibleAt(t,x,y){
 const left=Math.floor(x/32)*32,top=Math.floor(y/32)*32;
 let c=iceRimCache.get(t);
 if(!c||c.design!==t.design){c={design:t.design,tiles:new Map()};iceRimCache.set(t,c);}
 const k=left+':'+top;
 let mask=c.tiles.get(k);
 if(mask===undefined){
  const r=nativeWildWorld(t,left+16,top+16,'ice');
  if(!r)return false;
  const edges=nativeIceSnowEdges(t,left,top,r);
  if(!edges.some(Boolean))mask=true;
  else{
   mask=new Uint8Array(16*16);
   nativeIceSpans(left,top,edges,(lx,ly,width,level)=>{
    if(level>=2)mask.fill(1,ly/2*16+lx/2,ly/2*16+(lx+width)/2);
   });
  }
  if(c.tiles.size>=512)c.tiles.delete(c.tiles.keys().next().value);
  c.tiles.set(k,mask);
 }
 if(mask===true)return true;
 // A fine cell may straddle an irregular snowy lip. Keep a tiny frozen pond
 // breakable if at least four native hard-ice samples lie inside the cell;
 // the visible stencil still preserves all the surrounding snow.
 const x0=Math.max(0,Math.floor((x-ICE_CELL/2-left)/2)),y0=Math.max(0,Math.floor((y-ICE_CELL/2-top)/2));
 const x1=Math.min(16,x0+Math.ceil(ICE_CELL/2)),y1=Math.min(16,y0+Math.ceil(ICE_CELL/2));
 let count=0;
 for(let row=y0;row<y1;row++)for(let col=x0;col<x1;col++)if(mask[row*16+col]&&++count>=4)return true;
 return false;
}
export function nativeWildIceDepthAt(t,x,y){
 const depth=nativeWildIceSubstrateDepthAt(t,x,y);
 if(!depth||wildIceSurfaceProtectedAt(t,x,y)||nativeWarmIceWaterAt(t,x,y))return null;
 const cx=Math.floor(x/ICE_CELL)*ICE_CELL+ICE_CELL/2,cy=Math.floor(y/ICE_CELL)*ICE_CELL+ICE_CELL/2;
 return (cx===x&&cy===y||!wildIceSurfaceProtectedAt(t,cx,cy))&&nativeIceVisibleAt(t,cx,cy)?depth:null;
}
export function hitNativeWildIce(t,x,y,notify=null){
 const depth=nativeWildIceDepthAt(t,x,y);
 return !!depth&&hitWildIce(t,x,y,depth,(cx,cy)=>nativeWildIceDepthAt(t,cx,cy),notify);
}
// Use the same authoritative visible-cover, water-depth and deck protection
// query for each member of the shared jump fracture cluster.
export function hitNativeWildIceCeiling(t,x,y,notify=null){
 return hitWildIceCeiling(t,x,y,(cx,cy)=>nativeWildIceDepthAt(t,cx,cy),notify);
}
export function tickNativeWildIceHeat(g){
 const t=g.trainTest;if(!t?.design.wildLands||t.design.activeRoom)return;
 tickWildIceHeat(g,t,(x,y)=>{
  return nativeWildIceDepthAt(t,x,y);
 },(p,r)=>{
  const out=[],seen=new Set();
  for(let cy=Math.floor((p.y-r)/256);cy<=Math.floor((p.y+r)/256);cy++)
   for(let cx=Math.floor((p.x-r)/256);cx<=Math.floor((p.x+r)/256);cx++)
    for(const prop of t.nativeCollision?.get(cx+':'+cy)||[])
     if(!seen.has(prop.id)){seen.add(prop.id);out.push(prop);}
  return out;
 });
}
function nativeCaveFloorOpen(t,r,tx,ty){
 if(t.design.activeRoom==='caverns'&&!hollowdeepInBounds((r.cx*50+tx)*32+16,(r.cy*50+ty)*32+16))return false;
 if(tx>=0&&ty>=0&&tx<50&&ty<50)return r.world.terrain[ty*50+tx]!=='cave_void';
 const x=(r.cx*50+tx)*32+16,y=(r.cy*50+ty)*32+16;
 if(x<0||y<0||x>=t.design.width||y>=t.design.height)return false;
 if(!t.design.activeRoom&&nativeWildBiome(t.design,x,y)!=='caverns')return true;
 const adjacent=nativeWildWorld(t,x,y,'caverns');
 if(!adjacent)return true;
 const ax=Math.floor(x/32)-adjacent.cx*50,ay=Math.floor(y/32)-adjacent.cy*50;
 return adjacent.world.terrain[ay*50+ax]!=='cave_void';
}
const iceNeighbors=[[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]];
function nativeSnowNeighbor(t,r,x,y,tx,ty,dx,dy){
 const localX=tx+dx,localY=ty+dy;
 if(nativeWildBiome(t.design,x+dx*32+16,y+dy*32+16)!=='ice')return false;
 if(localX>=0&&localX<50&&localY>=0&&localY<50)return r.world.terrain[localY*50+localX]==='snow';
 const wx=x+dx*32,wy=y+dy*32;
 const next=nativeWildWorld(t,wx+16,wy+16,'ice');
 if(!next)return false;
 return next.world.terrain[(wy/32-next.cy*50)*50+wx/32-next.cx*50]==='snow';
}
export function nativeIceSnowEdges(t,x,y,record=nativeWildWorld(t,x+16,y+16,'ice')){
 if(!record)return iceNeighbors.map(()=>false);
 const tx=x/32-record.cx*50,ty=y/32-record.cy*50;
 return iceNeighbors.map(([dx,dy])=>nativeSnowNeighbor(t,record,x,y,tx,ty,dx,dy));
}
export function nativeSwampFloor(t,r){
 return {x:r.cx*1600,y:r.cy*1600,at(tx,ty){
  if(tx>=0&&ty>=0&&tx<50&&ty<50)return r.world.terrain[ty*50+tx];
  // Continue the land sampler across generated regions. The Wild Lands water
  // mask draws the real river and pools independently of these floor tiles.
  const wx=r.cx*50+tx,wy=r.cy*50+ty;
  const next=nativeWildWorld(t,wx*32+16,wy*32+16,'swamp');
  return next?.world.terrain[(wy-next.cy*50)*50+wx-next.cx*50]??'mud';
 }};
}
export function drawNativeWildTile(c,t,x,y,originX,originY,scale){
 // No native region allocation or contour painting beyond the 64-unit wall fringe.
 if(t.design.activeRoom==='caverns'){const b=HOLLOWDEEP_BOUNDS;if(x+32<b.left-64||x>b.right+64||y+32<b.top-64||y>b.bottom+64)return;}
 // Paint the same native snow field without allocating a generated lake for
 // this authored apron. The rail deck and walkway are painted above it.
 if(t.design.wildLands&&!t.design.activeRoom&&(inOverlookNorthApron(WILDS_OVERLOOK,x+16,y+16)||overlookEastSnowAt(t.design,x+16,y+16)||
    inOverlookWestVerge(WILDS_OVERLOOK,x+16,y+16)&&nativeWildBiome(t.design,x+16,y+16)==='ice')&&wildLandsSurface(t.design,x+16,y+16)==='grass'){
  c.save();c.scale(1/scale,1/scale);c.translate(x-originX,y-originY);drawNativeSnow(c,0,0,x,y);c.restore();return;
 }
 const biome=nativeWildBiome(t.design,x+16,y+16);if(t.design.activeRoom===HOLLOW_ROOM||['mountain','forest','house','jungle','beach','desert'].includes(biome)||!t.design.activeRoom&&y<0&&wildLandsPathAt(x+16,y+16)||wildLandsSurface(t.design,x+16,y+16)!=='grass')return;
 const r=nativeWildWorld(t,x+16,y+16,biome);if(!r)return;const lx=x-r.cx*1600,ly=y-r.cy*1600,tx=Math.floor(lx/32),ty=Math.floor(ly/32),kind=r.world.terrain[ty*50+tx];c.save();c.scale(1/scale,1/scale);c.translate(x-originX-lx,y-originY-ly);c.beginPath();c.rect(lx,ly,32,32);c.clip();
 if(t.design.activeRoom==='caverns'){
  // Across native region seams, the contour samples the global cell field.
  const gx=Math.floor(x/32),gy=Math.floor(y/32),open=(a,b)=>nativeCaveFloorOpen(t,r,a-r.cx*50,b-r.cy*50);
  paintHollowdeepCell(c,lx,ly,gx,gy,kind,open,(a,b)=>nativeWildTile(t,a*32+16,b*32+16));
 }else if(biome==='caverns'&&kind==='cave_floor'){
  const edges=caveFloorEdges(tx,ty,(nx,ny)=>nativeCaveFloorOpen(t,r,nx,ny));
  // The stone field spans region boundaries, including the walkable portal approach.
  drawCaveFloorCell(c,lx,ly,32,42,r.cx*50+tx,r.cy*50+ty,edges);
 }else if(biome==='caverns'&&(kind==='water'||kind==='shallow')){
  drawCavePoolCell(c,lx,ly,42,r.cx*50+tx,r.cy*50+ty,(nx,ny)=>nativeWildTile(t,nx*32+16,ny*32+16));
 }else if(biome==='shadow'){
  // Sample one continuous stone field while keeping local Shadow geometry.
  const shadowFloorMaterial={x:r.cx*1600,y:r.cy*1600,seed:42};
  drawRealmGround(c,r.world,{sx:tx,sy:ty,ex:tx,ey:ty,shadowFloorMaterial});
 }else if(biome==='ice'){
  if(kind==='snow')drawNativeSnow(c,lx,ly,x,y);
  else if(kind==='ice')drawNativeIce(c,lx,ly,x,y,nativeIceSnowEdges(t,x,y,r));
  else drawWinterTile(c,kind,lx,ly);
 }else if(biome==='swamp'){
  const swampFloorMaterial=nativeSwampFloor(t,r);
  drawRealmGround(c,r.world,{sx:tx,sy:ty,ex:tx,ey:ty,swampFloorMaterial});
 }else if(biome==='caverns')drawRealmGround(c,r.world,{sx:tx,sy:ty,ex:tx,ey:ty});
 else if(biome==='graveyard')drawGraveyardGround(c,r.world,{sx:tx,sy:ty,ex:tx+1,ey:ty+1},cemeteryScale,{x:r.cx*1600,y:r.cy*1600});
 c.restore();
}
function collisionLayer(t){const layer=t.design.activeRoom||'surface';if(t.nativeCollisionRoom!==layer){t.nativeCollisionRoom=layer;t.cemeteryMarkers=new Set();t.nativeActivation=new Map();t.nativeCollision=new Map();t.nativePopulated=new Set();t.nativeCollisionAreas=new Set();delete t.nativeWheatCleared;delete t.nativeClearingProps;}}
const nativeBucket=p=>Math.floor(p.x/256)+':'+Math.floor((p.rootY??p.y)/256);
const clearVoidPyramid=t=>t.activeTwilightReality&&!t.design.activeRoom;
const onVoidPyramid=p=>voidPyramidClearsScenery(p.x,p.rootY??p.y);
function applyNativePropPosition(prop,position){
 const dx=position.x-prop.x,dy=position.y-prop.y;
 if(isRailwayTree(prop)){
  prop.artSourceX??=prop.x;prop.artSourceY??=prop.y;
  prop.artSourceRootY??=prop.rootY??prop.y;
  if(Number.isFinite(position.size)&&position.size!==prop.size){
   const ratio=position.size/prop.size,root=prop.rootY??prop.y;
   for(const key of ['width','height','depth','collisionWidth','collisionDepth'])if(Number.isFinite(prop[key]))prop[key]*=ratio;
   if(prop.beachFootprint)prop.beachFootprint=prop.beachFootprint.map(v=>v*ratio);
   if(prop.graveyardFootprint){
    const f=prop.graveyardFootprint;f.x=prop.x+(f.x-prop.x)*ratio;f.y=root+(f.y-root)*ratio;
    f.w*=ratio;f.h*=ratio;
   }
   prop.size=position.size;
  }
 }
 prop.x=position.x;prop.y=position.y;
 if(Number.isFinite(prop.rootY))prop.rootY+=dy;
 if(prop.graveyardFootprint){prop.graveyardFootprint.x+=dx;prop.graveyardFootprint.y+=dy;}
}
export function updateNativePropPlacement(t,prop,position){
 if(!railSafeIron(t,prop,position)||!railwayTreeClear(t,prop,position))return false;
 (t.liveEditNativePlacements??={})[prop.id]=position;
 const oldKey=nativeBucket(prop),oldList=t.nativeCollision?.get(oldKey),index=oldList?.indexOf(prop)??-1;
 applyNativePropPosition(prop,position);
 if(index>=0&&nativeBucket(prop)!==oldKey){
  oldList.splice(index,1);
  if(!oldList.length)t.nativeCollision.delete(oldKey);
  indexNativeProps(t,[prop]);
 }
 if(t.nativeWheatCleared?.delete(prop)||t.nativeClearingProps?.delete(prop))indexNativeProps(t,[prop]);
 delete t.nativeFarView;
}
function indexNativeProps(t,props){
 for(const p of props)indexNativeProp(t,p,nativeBucket(p));
}
function indexNativeProp(t,p,bucket){
  applyWildPlantProgress(t,p);
  if(p.rose)syncRoseGrowth(t,p);
  if(isCemeteryIron(p))prepareCemeteryIron(p,t.nativeCemeteryIronDamage?.[p.id]);
  if(p.kind==='pumpkin_crop'&&t.pickedPumpkins?.[p.id])p.picked=true;
  if(p.kind==='gravestone'){
   (t.cemeteryMarkers??=new Set()).add(p);
   const damage=t.nativeGravestoneDamage?.[p.id];
   if(Number.isFinite(damage)&&damage>0){p.hp=Math.max(0,p.maxHp-damage);p.harvest=p.maxHp-p.hp;p.depleted=p.hp===0;}
  }
  if(!t.nativeCollision.has(bucket))t.nativeCollision.set(bucket,[]);
  t.nativeCollision.get(bucket).push(p);
}
function piratePlankApproach(x,y){
 if(Math.abs(x-PIRATE_SHIP_BERTH.x)>380||Math.abs(y-PIRATE_SHIP_BERTH.y)>440)return false;
 const {plank}=PIRATE_SHIP_LAYOUT,local=pirateShipLocal(PIRATE_SHIP_BERTH,{x,y});
 return Math.abs(local.x-plank.x)<plank.width/2+35&&local.y>plank.farY-27&&local.y<plank.farY+105;
}
function clearingKind(surface,prop){
  if(surface&&eastwoodClearsProp(prop))return 1;
  const propY=prop.rootY??prop.y;
  if(surface&&fourIslandAt(prop.x,propY,8)&&!prop.id?.startsWith('four-ocean-islands:'))return 1;
  if(surface&&(prop.kind==='tall_grass'||prop.kind==='bush'||prop.kind==='forest_understory')){
   const pad=Math.ceil(prop.size*.45);
   if(WILD_BRIDGES.some(b=>Math.abs(prop.x-b.x)<b.w/2+pad&&Math.abs(propY-b.y)<b.h/2+pad))return 1;
  }
  // The beach tile grid can mask a pond visible to the fine shoreline sampler.
  if(surface&&prop.coastal&&isRailwayTree(prop)&&wildLandsSurfaceAt({wildLands:true},prop.x,propY)!=='grass')return 1;
  if(surface&&(forestClearsNative(prop)||fernGladeClearsScenery(prop)||brinebellClearing(prop.x,propY)||reedwatchClearsScenery(prop)||nothingLakeClearsProp(prop.x,propY)||northDesertBiome(prop.x,propY)==='desert'||hogwartsExteriorClearsScenery(prop.x,propY,prop.kind.includes('tree')?60:22)||northernRoad(prop.x,propY,prop.kind.includes('tree')?72:16)||
   coastalSiteGround(prop.x,propY)||mossbellClearsScenery(prop)||hollowClearing(prop.x,propY)||moonveilClearsScenery(prop)||redwoodClearsScenery(prop)||mossbellPathAt(prop.x,propY)||moonveilPathAt(prop.x,propY))){
   return 1;
  }
  const tree=prop.kind.includes('tree');
  if(surface&&prop.kind!=='forest_ruin'&&wildTallCropFieldAt(prop.x,prop.rootY??prop.y,tree?36:12,tree?28:10)){
   // The cultivated ground stays open. Keep the source props available for
   // existing local placement overrides, including those loaded after a visit.
   return 2;
  }
  return 0;
}

// The worker calculates static inclusion and collision cell addresses once.
// Runtime placements and damage still belong to the active game.
function prepareNativeRegion(record,surface){
 const cells=new Map();
 const clearing=new Uint8Array(record.accepted.length),buckets=[];
 for(let i=0;i<record.accepted.length;i++){
  const prop=record.accepted[i];
  clearing[i]=clearingKind(surface,prop);
  buckets.push(nativeBucket(prop));
  const cell=Math.floor(prop.x/256)+':'+Math.floor(prop.y/256);
  if(!cells.has(cell))cells.set(cell,[]);
  cells.get(cell).push(i);
 }
 return {clearing,buckets,cells};
}

function propsInRegionView(t,record,bounds){
 const cells=record.prepared?.cells;
 // Edited props can cross their original cells. The source list retains
 // their live coordinates and order for this uncommon path.
 if(!cells||t.liveEditNativePlacements)return record.accepted;
 const left=Math.floor((bounds.left-220)/256),right=Math.floor((bounds.right+220)/256);
 const top=Math.floor((bounds.top-220)/256),bottom=Math.floor((bounds.bottom+300)/256);
 if((right-left+1)*(bottom-top+1)>=cells.size)return record.accepted;
 const indices=[];
 for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
  const members=cells.get(x+':'+y);
  if(members)for(const i of members)indices.push(i);
 }
 indices.sort((a,b)=>a-b);
 return indices.map(i=>record.accepted[i]);
}

function activateNativeRegion(t,key,record,limit){
 if(t.nativePopulated.has(key))return true;
 const surface=t.design.wildLands&&!t.design.activeRoom;
 if(t.prepareWorkerRegions&&!record.prepared){
  record.prepared=prepareNativeRegion(record,surface);
  t.worldUpdates?.prepared(record);
 }
 const prepared=record.prepared;
 const start=t.nativeActivation.get(key)||0,end=Math.min(record.accepted.length,start+limit);
 for(let i=start;i<end;i++){
  const prop=syncHockeyChestProp(t,record.accepted[i]),edit=t.liveEditNativePlacements?.[prop.id];
  if(edit&&railSafeIron(t,prop,edit)&&railwayTreeClear(t,prop,edit)){
   applyNativePropPosition(prop,edit);
   indexNativeProp(t,prop,nativeBucket(prop));
   continue;
  }
  const kind=prepared?.clearing[i]??clearingKind(surface,prop);
  if(kind===1)(t.nativeClearingProps??=new WeakSet()).add(prop);
  else if(kind===2)(t.nativeWheatCleared??=new WeakSet()).add(prop);
  else indexNativeProp(t,prop,edit?nativeBucket(prop):(prepared?.buckets[i]??nativeBucket(prop)));
 }
 if(end<record.accepted.length){t.nativeActivation.set(key,end);return false;}
 t.nativeActivation.delete(key);
 t.nativePopulated.add(key);
 return true;
}

function warmNativeRegion(t){
 const queue=t.terrainStream?.regionActivation;
 if(!queue?.size)return;
 const [worldKey,record]=queue.entries().next().value;
 if(worldKey.startsWith((t.design.activeRoom||'surface')+':')){
  const key=[t.design.activeRoom||'surface',record.biome,record.cx,record.cy].join(':');
  if(!activateNativeRegion(t,key,record,32))return;
 }
 queue.delete(worldKey);
}

export function nativeWildProps(t,bounds){collisionLayer(t);warmNativeRegion(t);if(t.design.activeRoom===HOLLOW_ROOM)return t.visibleForest=[];const farView=(t.viewZoom||1)<.3,farKey=farView?[t.design.activeRoom||'surface',!!t.activeTwilightReality,(t.viewZoom||1)<.12?256:128,t.terrainStream?.generation||0,...['left','top','right','bottom'].map(k=>Math.floor(bounds[k]/128))].join(':'):null;if(farKey&&t.nativeFarView?.key===farKey){t.visibleForest=t.nativeFarView.props;return t.visibleForest;}
 const site=t.design.wildLands&&!t.design.activeRoom?cemeterySiteProps(t):[];
 const result=[...wildPortalRuins(t.design,t.activeTwilightReality),...wildSurfaceRelics(t.design),...site].filter(o=>{const pad=o.id===graveSite.id+':old-yew'?280:160;return o.x>bounds.left-pad&&o.x<bounds.right+pad&&o.y>bounds.top-pad&&o.y<bounds.bottom+pad;}),far=(t.viewZoom||1)<.3;t.nativeCollision??=new Map();t.nativePopulated??=new Set();
 if(!far)for(const crop of wildWheatProps(t.design,bounds)){
  if(crop.cropRoom==='caverns'&&crop.cropBorder&&nativeWildTile(t,crop.x,crop.rootY)!=='cave_floor')continue;
  result.push(crop);
 }
 if(site.length&&!t.nativePopulated.has(graveSite.id)){
  indexNativeProps(t,site);t.nativePopulated.add(graveSite.id);
 }
 if(t.design.wildLands&&!t.design.activeRoom){
  if(forestIntersects(bounds,510)){
   const authored=t.hogwartsForestPropDesign===t.design?t.hogwartsForestProps:(t.hogwartsForestProps=forestAuthoredProps((x,y)=>northernCoastMargin(x,y)>110&&!hogwartsExteriorBlocked(x,y,26,t.design)&&railwayTreeClear(t,{kind:'tree',x,y:y-38,rootY:y,size:110,procedural:true}),true,
    (x,y,size,kind)=>northernCoastMargin(x,y)>(kind==='tree'?84:65)&&!hogwartsExteriorBlocked(x,y,kind==='tree'?26:10,t.design)&&!hogwartsExteriorClearsScenery(x,y,kind==='tree'?46:12)&&!northernRoad(x,y,kind==='tree'?48:14)&&!nothingLakeClearsProp(x,y)&&!stationHardscapeHeightAt(t.design,x,y,kind==='tree'?35:12)&&!WILD_LANDS_GATES.some(g=>Math.hypot(g.x-x,g.y-y)<150)&&!wildSurfaceRelics(t.design).some(p=>Math.hypot(p.x-x,(p.rootY??p.y)-y)<65)&&railwayTreeClear(t,{kind:'tree',x,y:y-size*.35,rootY:y,size,procedural:true})));
   t.hogwartsForestPropDesign=t.design;
   if(!t.nativePopulated.has('forbidden-forest')){indexNativeProps(t,authored);t.nativePopulated.add('forbidden-forest');}
   result.push(...authored.filter(p=>p.x>bounds.left-240&&p.x<bounds.right+240&&p.rootY>bounds.top-220&&p.rootY<bounds.bottom+520));
  }
  if(olthoiIslandIntersects(bounds.left-260,bounds.top-260,bounds.right+260,bounds.bottom+260)){
   const authored=t.olthoiIslandProps??=OLTHOI_PROPS.map(p=>({...p}));
   if(!t.nativePopulated.has('shellreef-archipelago')){indexNativeProps(t,authored);t.nativePopulated.add('shellreef-archipelago');}
   result.push(...authored.filter(p=>p.x>bounds.left-200&&p.x<bounds.right+200&&p.rootY>bounds.top-200&&p.rootY<bounds.bottom+300));
  }
  if(northDesertIntersects(bounds,300)){
   const desert=t.northDesertPropDesign===t.design?t.northDesertScenery:northDesertProps(t);
   t.northDesertPropDesign=t.design;t.northDesertScenery=desert;
   if(!t.nativePopulated.has('north-desert')){
    for(const prop of desert){
     const placement=t.liveEditNativePlacements?.[prop.id];
     if(placement&&railwayTreeClear(t,prop,placement))applyNativePropPosition(prop,placement);
    }
    indexNativeProps(t,desert);t.nativePopulated.add('north-desert');
   }
   result.push(...desert.filter(p=>p.x>bounds.left-220&&p.x<bounds.right+220&&p.rootY>bounds.top-220&&p.rootY<bounds.bottom+300));
  }
  const mossbell=t.mossbellScenery??=mossbellScenery().filter(prop=>railwayTreeClear(t,prop));
  if(!t.nativePopulated.has(WILD_SLIME_HOLLOW.id)){
   indexNativeProps(t,mossbell);t.nativePopulated.add(WILD_SLIME_HOLLOW.id);
  }
  result.push(...mossbell.filter(p=>p.x>bounds.left-220&&p.x<bounds.right+220&&p.rootY>bounds.top-220&&p.rootY<bounds.bottom+300));
 }
 const columns=Math.ceil(t.design.width/1600),rows=Math.ceil(t.design.height/1600);
 const tracks=[t.route,...(t.otherRoutes??[])];
 const minRow=Math.floor(Math.max(wildLandsTop(t.design),bounds.top-220)/1600);
 for(let cy=minRow;cy<=Math.min(rows-1,Math.floor((bounds.bottom+220)/1600));cy++)for(let cx=Math.max(0,Math.floor((bounds.left-220)/1600));cx<=Math.min(columns-1,Math.floor((bounds.right+220)/1600));cx++){
 if(t.design.activeRoom==='caverns'){const b=HOLLOWDEEP_BOUNDS;if((cx+1)*1600<b.left||cx*1600>b.right||(cy+1)*1600<b.top||cy*1600>b.bottom)continue;}
  t.nativeKinds??=new Map();const kindKey=[t.design.activeRoom||'surface',cx,cy].join(':');let kinds=t.nativeKinds.get(kindKey);if(!kinds){
  kinds=new Set();
  for(const dx of [50,350,650,950,1250,1550])for(const dy of [50,350,650,950,1250,1550]){
   const x=cx*1600+dx,y=cy*1600+dy;
   if(wildLandsSurface(t.design,x,y)==='grass')kinds.add(nativeWildBiome(t.design,x,y));
  }
  t.nativeKinds.set(kindKey,kinds);
 }
 for(const kind of kinds){const record=nativeWildWorld(t,cx*1600+800,cy*1600+800,kind),key=[t.design.activeRoom||'surface',kind,cx,cy].join(':');if(!record)continue;if(!t.nativePopulated.has(key)){
 record.accepted??=record.props.filter(o=>{
  const y=o.rootY??o.y;
  if(!t.design.activeRoom&&olthoiIslandAt(o.x,y,16))return false;
  if(wildHomesteadYardAt(t.design,o.x,y)||inWildLandmark(t.design,o.x,y,45)||nativeWildBiome(t.design,o.x,y)!==kind||wildLandsSurface(t.design,o.x,y)!=='grass')return false;
  if(t.design.activeRoom)return (t.design.activeRoom!=='caverns'||hollowdeepInBounds(o.x,y))&&Math.hypot(o.x-8000,y-5490)>150;
  if(o.graveyard){
   if(!railSafeIron(t,o))return false;
   if(o.kind==='mausoleum'&&!cemeteryDoors.some(d=>d.x===o.x&&d.y===y))return false;
   if((cemeteryTrees.has(o.kind)||o.kind==='grave_briar'||o.kind==='cemetery_fence')&&wildCemeteryPathDistance(o.x,y)<44)return false;
  }
  const tree=isRailwayTree(o);
  // Rainwheel's south stair needs headroom for crowns north of their roots.
  if(tree){
   const stair=rainwheelSite(t.design)?.stairs[0];
   if(stair && o.x>stair.x-60 && o.x<stair.x+stair.w+60 &&
      y>stair.y && y<stair.y+stair.h+200)return false;
  }
  const jungleDistance=kind==='jungle'&&tree?jungleApproachDistance(o.x,y):Infinity;
  if(jungleDistance<220&&(jungleDistance<=83||forestHash(o.x,y)>=.67))return false;
  const margin=tree?Math.max(28,Math.min(57,(o.size||86)*.38)):Math.max(10,Math.min(31,(o.size||44)*.27));
  return !outlyingPierAt(o.x,y,margin)&&!mountainLand(o.x,y)&&!mountainTrail(o.x,y,-36)&&!piratePlankApproach(o.x,y)&&
   (!wildLandsPathAt(o.x,y)||mossbellPathAt(o.x,y))&&
   !stationVegetationBlocked(t.design,o.x,y,margin)&&
   !WILD_LANDS_GATES.some(s=>Math.hypot(s.x-o.x,s.y-y)<240)&&
   (tree?railwayTreeClear(t,o):tracks.every(track=>nearestTrainTrack(track,o.x,y).distance>65));
 });
 activateNativeRegion(t,key,record,Infinity);
 }
 for(const o of propsInRegionView(t,record,bounds)||[])if(o.x>bounds.left-220&&o.x<bounds.right+220&&o.y>bounds.top-220&&o.y<bounds.bottom+300&&(!far||o.size>=70&&forestHash(o.x,o.y)<.55)&&!t.nativeWheatCleared?.has(o)&&!t.nativeClearingProps?.has(o))result.push(o);
 }}const visible=clearVoidPyramid(t)?result.filter(p=>!onVoidPyramid(p)):result;
 if(far){const spacing=(t.viewZoom||1)<.12?256:128,groups=new Map();for(const o of visible){if(o.eastwoodPart){groups.set(o.id,o);continue;}const key=Math.floor(o.x/spacing)+':'+Math.floor((o.rootY??o.y)/spacing),old=groups.get(key);if(!old||(o.size||0)>(old.size||0))groups.set(key,o);}const lod=[...groups.values()];t.visibleForest=lod;if(farKey)t.nativeFarView={key:farKey,props:lod};return lod;}t.visibleForest=visible;return visible;
}
// Check accepted world props independently of the current camera. The doorway
// responds only in front of its ground contact.
export function nearbyNativeBayouShrine(t,x,y){
 if(t.nativeCollisionRoom!=='surface'||!t.nativeCollision)return null;
 let shrine=null,closest=Infinity;
 for(let cy=Math.floor((y-64)/256);cy<=Math.floor(y/256);cy++){
  for(let cx=Math.floor((x-44)/256);cx<=Math.floor((x+44)/256);cx++){
   for(const prop of t.nativeCollision.get(cx+':'+cy)||[]){
    if(prop.kind!=='bayou_shrine'||prop.depleted||prop.falling)continue;
    const depth=y-(prop.rootY??prop.y+prop.size*.19),offset=Math.abs(x-prop.x);
    if(depth<5||depth>64||offset>Math.min(44,prop.size*.21))continue;
    const distance=Math.hypot(offset,depth-26);
    if(distance<closest){shrine=prop;closest=distance;}
   }
  }
 }
 return shrine;
}

export function nativeWildBlocked(t,x,y,r=8,from=null,overSmallRock=false){if(eastwoodBlocked(t.design,x,y,r,from))return true;if(!streamRegion(t,x,y,100))return true;collisionLayer(t);if(wildPortalRuins(t.design,t.activeTwilightReality).some(o=>!o.overhead&&footprintHit(o,null,x,y,r))||wildSurfaceRelics(t.design).some(o=>footprintHit(o,null,x,y,r)))return true;
 if(t.design.wildLands&&!t.design.activeRoom&&!overSmallRock&&sunstoneBlocked(x,y,r,from))return true;
 if(t.design.wildLands&&!t.design.activeRoom&&mossbellCheckpointBlocked(x,y,r))return true;
 if(!t.design.activeRoom&&(wildHomesteadYardAt(t.design,x,y,180)||t.liveEditOutlyingTrees)&&wildHomestead(t.design).trees.some(o=>!o.depleted&&!o.falling&&footprintHit(o,t.spriteLibrary?.[o.kind],x,y,r,from)&&railwayTreeClear(t,o)))return true;
 const area=Math.floor(x/1600)+':'+Math.floor(y/1600),clearPyramid=clearVoidPyramid(t);
 t.nativeCollisionAreas??=new Set();
 if(!t.nativeCollisionAreas.has(area)){
  const visible=t.visibleForest;
  nativeWildProps(t,{left:x-200,top:y-200,right:x+200,bottom:y+200});
  t.visibleForest=visible;t.nativeCollisionAreas.add(area);
 }
 for(let cy=Math.floor((y-100)/256);cy<=Math.floor((y+100)/256);cy++)
  for(let cx=Math.floor((x-160)/256);cx<=Math.floor((x+160)/256);cx++)
   for(const p of t.nativeCollision.get(cx+':'+cy)||[]){
    if(p.kind==='wild_campsite'){if(tentBlocked(p,x,y,r,from))return true;continue;}
    if(p.kind==='grave_briar'||p.depleted||p.falling||wildIcePropMelted(t,p)||clearPyramid&&onVoidPyramid(p))continue;
    if(overSmallRock&&['rock','ice_rock'].includes(p.kind)&&p.size<=105&&!p.beachCliff)continue;
    if((from?.wingHover||from?.broomMount)&&from.jumpHeight>=32&&['cemetery_fence','cemetery_gate','grave_fence','grave_gate'].includes(p.kind))continue;
    if(isCemeteryIron(p)){if(cemeteryIronBlocked(p,x,y,r))return true;continue;}
    if(p.graveyardFootprint){
     const b=p.graveyardFootprint;
     if(Math.hypot(x-Math.max(b.x,Math.min(x,b.x+b.w)),y-Math.max(b.y,Math.min(y,b.y+b.h)))<r)return true;
    }else if(footprintHit(p,t.spriteLibrary?.[p.kind],x,y,r,from))return true;
   }
 return false;
}

export function harvestNativeGravestone(g,p,damage,range){
 const t=g.trainTest;
 if(!t?.design.wildLands||t.design.activeRoom||g.phase!=='play'||g.paused||p.room||p.ui||p.trainRide||p.hp<=0||damage<=0||range<=0)return false;
 const x=p.x,y=p.y,nearSite=Math.hypot(x-graveSite.x,y-graveSite.y)<190+range;
 if(!nearSite&&nativeWildBiome(t.design,x,y)!=='graveyard')return false;
 nativeWildBlocked(t,x,y,0);
 const candidates=[];
 for(let cy=Math.floor((y-range)/256);cy<=Math.floor((y+range)/256);cy++){
  for(let cx=Math.floor((x-range)/256);cx<=Math.floor((x+range)/256);cx++){
   for(const prop of t.nativeCollision?.get(cx+':'+cy)||[])if(prop.wildCemeteryScale&&prop.kind==='gravestone')candidates.push(prop);
  }
 }
 const stone=nearestGravestone(candidates,p,range,0);
 if(!stone)return false;
 chipGravestone(g,p,stone,damage,t.time);
 (t.nativeGravestoneDamage??={})[stone.id]=stone.harvest;
 if(stone.depleted)nativeGraveUnrest(g,p,stone);
 g.persist?.();return true;
}

export function nativeIceAt(t,x,y){return !!t?.design.wildLands&&!t.design.activeRoom&&!t.activeTwilightReality&&nativeWildBiome(t.design,x,y)==='ice'&&nativeWildTile(t,x,y)==='ice'&&!wildIceSurfaceProtectedAt(t,x,y);}
export function nativeWildIceMotion(g,p,mx,my,speed,dt){return iceSurfaceMotion(p,nativeIceAt(g.trainTest,p.x,p.y),0,mx,my,speed,dt);}
export function nearbyNativeIce(g,p){return g.trainTest?.design.wildLands&&(g.scenery||[]).find(o=>o._biome==='ice'&&!o.used&&['winter_cache','frost_shrub'].includes(o.kind)&&Math.hypot(p.x-iceBase(o).x,p.y+14-iceBase(o).y)<48);}
export function interactNativeIce(g,p){if(!nearbyNativeIce(g,p))return false;const view=g.trainTest.iceInteractionView??=Object.create(g);view.generatedEnvironment='ice';return interactIce(view,p);}

const portalRuins=new WeakMap();
export function wildPortalRuins(d,twilight=false){if(!d.wildLands||d.activeRoom)return [];let props=portalRuins.get(d);if(!props){props=WILD_LANDS_GATES.filter(gate=>gate.id!==HOLLOW_ROOM).flatMap(gate=>[[-105,52,82],[105,52,96],[0,252,28]].map(([dx,width,height],i)=>({id:gate.id+':portal-ruin:'+i,kind:'forest_ruin',x:gate.x+dx,y:gate.y-(dx===0?112:0),rootY:gate.y-(dx===0?112:0),width,depth:28,height,size:100,seed:31+dx,procedural:true,grassCap:dx!==0,overhead:dx===0,_biome:'forest'})));portalRuins.set(d,props);}return twilight?props.filter(prop=>!prop.id.startsWith('shadow:')):props;}
