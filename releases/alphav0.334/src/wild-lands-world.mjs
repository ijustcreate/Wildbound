import {GUILD_ENDLESS_ROOM} from './guild-challenge-layout.mjs';
import {hiveRoom,olthoiHiveBlocked,hiveSurface} from './olthoi-hive-layout.mjs';
import {olthoiHivePrompt,interactOlthoiHive} from './olthoi-hive-runtime.mjs';
import {flooZone, FLOO_ZONES} from './floo-garden-zones.mjs';
import {hollowdeepContourDistance} from './hollowdeep-contour.mjs';
import {COVE,ladder,covePrompt,coveBlocked,pool,near,releaseSword} from './skull-cove.mjs';
import {COTTAGE,cottageBlocked} from './keeper-cottage.mjs';
import {DEN,DEN_GATE,denBlocked} from './spider-den.mjs';
import {spellTransition} from './portal-transition.mjs';
import {inTwilightReality} from './twilight-reality.mjs';
import {inDiagon,switchAlleyLayer} from './diagon-alley.mjs';
import {inDiagonArena} from './diagon-arena-layout.mjs';
import {leaveDiagonArena} from './diagon-arena.mjs';
import {CEMETERY_CAVERNS_GATE} from './cemetery-world-layout.mjs';
import {VAULTS,vaultBlocked} from './cemetery-vaults.mjs';
import {nativeWildTile,nearbyNativeBayouShrine} from './wild-native-biomes.mjs';
import {WILD_LANDS_SITES} from './wild-lands-content.mjs';
import {EAST_WILDS_WIDTH,HOLLOW_ROOM,HOLLOW_GATE,HOLLOW_EXIT,HOLLOW_ARRIVAL,hollowSurface,mountainLand,mountainSurface,mountainTerrainBlocked} from './wild-mountain-layout.mjs';
import {greywakeShoreAt} from './wild-mountain-shore.mjs';
import {eastWoodlandTerrain,sketchBiome,sketchGround,sketchSurface,sketchSurfaceAt,wildLandsPathAt,wildLandsTrailDistance} from './wild-lands-geography.mjs';
import {WILDS_OVERLOOK,inOverlookGround,inOverlookNorthApron,inOverlookWestVerge,inOverlookEastSnow} from './overlook-maze-layout.mjs';
import {clearPirateRide} from './pirate-ship.mjs';
import {brinebellSurface,brinebellBlocked} from './brinebell-layout.mjs';
import {reedwatchSurface} from './reedwatch-layout.mjs';
import {QUIDDITCH_ROOM} from './quidditch-layout.mjs';
import {inQuidditch,leaveQuidditchPitch} from './quidditch-scene.mjs';
import {wildHomesteadAt,wildHomesteadPoolAt} from './wild-homestead-layout.mjs';
import {gardenPondContains} from './diagon-garden-layout.mjs';
import {TIDEGLASS_BLOCKERS,tideglassGround,tideglassSurface} from './tideglass-layout.mjs';
import {castleSurface} from './wild-castle-site.mjs';
import {castleStory} from './wild-castle.mjs';
import {HOGWARTS_TUNNEL_ROOM,hogwartsLocalPoint,hogwartsMap} from './hogwarts-layout.mjs';
import {hogwartsTunnelSurface} from './hogwarts-tunnel.mjs';
import {scoobyCase,scoobyCaseBlocked} from './scooby-case-layout.mjs';
import {enableExpeditionLayers,expeditionRoom,switchPartitionedExpeditionLayer,withExpeditionTravellers} from './expedition-player-layers.mjs';
import {LAGOON_GROTTO,LAGOON_GROTTO_GATE,LAGOON_GROTTO_EXIT,LAGOON_GROTTO_ARRIVAL,nearLagoonGrotto,lagoonGrottoBlocked} from './lagoon-traversal.mjs';
import {coastalSiteBlocked,coastalSiteGround,coastalSiteSurface} from './wild-coastal-sites.mjs';
import {isLighthouseRoom,twilightLighthouseSurface} from './wildbound-twilight-lighthouse.mjs';
import {REDWOOD_LAKE,REDWOOD_SITE} from './redwood-layout.mjs';
import {holidayHubBlocked,holidayRoom,holidayWorldBlocked} from './holiday-layout.mjs';
import {trialRoom,trialBlocked} from './sister-layout.mjs';
import {VOID_MAZE_ROOM,VOID_SISTER_ROOM,pyramidMazeRoom} from './void-maze-layout.mjs';
import {TWILIGHT_PYRAMID_RETURN,TWILIGHT_PYRAMID_ROOM,voidPyramidChamberBlocked} from './twilight-pyramid-layout.mjs';
// The user's landscape sketch, expressed in world coordinates (Classic is 1600²).
export const WILD_LANDS_WIDTH=EAST_WILDS_WIDTH,WILD_LANDS_HEIGHT=9600;
export const WILD_LANDS_STOPS=[
 {id:'jungle',name:'Jungle Ruins',x:3000,y:1850},
 {id:'ice',name:'Frostmere',x:8200,y:4300},
 {id:'swamp',name:'Bayou',x:13200,y:1850},
 {id:'east',name:'East Forest',x:14000,y:4900},
 {id:'beach',name:'South Beach',x:12800,y:7800},
 {id:'house',name:'Homestead',x:8000,y:7800},
 {id:'graveyard',name:'Cemetery',x:3300,y:7800},
 {id:'west',name:'West Beach',x:1900,y:4400}
];
const SHADOW_GATE={id:'shadow',name:'Shadow Realm',x:14600,y:8500};
export const WILD_LANDS_GATES=[CEMETERY_CAVERNS_GATE,SHADOW_GATE,HOLLOW_GATE,DEN_GATE];
export const WILD_LANDS_REDWOOD_DESTINATIONS=[REDWOOD_SITE,{...REDWOOD_LAKE,approach:{x:15131,y:5378}}];
export const WILD_LANDS_EXIT={x:8000,y:5600};
export const wildHash=(x,y)=>{let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
export const wildLandsBiome=sketchBiome;
import {ASHEN_ROOM} from './ashen-duel.mjs';
import {FELIX_ARCADE_ROOM} from './felix-arcade-layout.mjs';
import {LOBBY_VISIT_ROOM} from './lobby-floo-visit-layout.mjs';
function resolveWildLandsSurface(d,x,y,sketch){
 if(d.activeRoom===GUILD_ENDLESS_ROOM)return 'grass';
 if(hiveRoom(d.activeRoom))return hiveSurface(x,y);
 if(d.activeRoom===ASHEN_ROOM||flooZone(d.activeRoom)||d.activeRoom===FELIX_ARCADE_ROOM||d.activeRoom===LAGOON_GROTTO||d.activeRoom===LOBBY_VISIT_ROOM)return 'grass';
 if(d.activeRoom===COVE)return pool(x,y)<1?'water':'grass';
 if(d.activeRoom===COTTAGE||d.activeRoom===VAULTS||d.activeRoom===DEN||scoobyCase(d.activeRoom))return 'grass';
 if(isLighthouseRoom(d))return 'grass';
 if(trialRoom(d.activeRoom)||d.activeRoom===TWILIGHT_PYRAMID_ROOM||pyramidMazeRoom(d.activeRoom))return 'grass';
 if(holidayRoom(d.activeRoom))return 'grass';
 if(d.activeRoom==='diagon')return gardenPondContains(x,y)?'water':'grass';
 if(d.activeRoom===QUIDDITCH_ROOM)return 'grass';
 if(d.activeRoom===HOGWARTS_TUNNEL_ROOM){
  const point=hogwartsLocalPoint({x,y});
  return hogwartsTunnelSurface(point.x,point.y);
 }
 if(castleStory(d.activeRoom)||hogwartsMap(d.activeRoom))return 'grass';
 if(d.activeRoom===HOLLOW_ROOM){const surface=hollowSurface(x,y);return surface==='void'?'water':surface;}
 if(d.activeRoom)return x>6500&&x<9500&&y>3900&&y<5900?'grass':'water';
 const brinebell=brinebellSurface(x,y);if(brinebell)return brinebell;
 const reedwatch=reedwatchSurface(x,y);if(reedwatch)return reedwatch;
 const castle=castleSurface(x,y);if(castle)return castle;
 const outcrop=twilightLighthouseSurface(x,y);if(outcrop)return outcrop;
 if(wildHomesteadPoolAt(d,x,y))return 'water';
 // The station clearing cuts through the river's natural shallows.
 // Continue the shelf around the newly exposed bank, including its corners.
 for(const stop of d.wildStops||[]){
  const dx=Math.abs(x-stop.x)-580,dy=Math.max(stop.y-390-y,y-stop.y-100);
  if(stop.id==='swamp'&&dx<130&&dy<130){
   // A rounded, shallow reed bank beneath the curved platform end.
   const bank=Math.hypot(Math.max(0,dx+104),Math.max(0,dy+104))-157+
    8*Math.sin(x*.042+y*.036)+5*Math.sin(y*.079-x*.031);
   if(bank<0)return 'grass';
   if(bank<54){
    const surface=sketch(x,y);
    return surface==='water'?'shallow':surface;
   }
  }
  if(dx<0&&dy<0)return 'grass';
  if(stop.id==='house'&&dx<48&&dy<48&&Math.hypot(Math.max(0,dx),Math.max(0,dy))<48){
   const surface=sketch(x,y);
   return surface==='water'?'shallow':surface;
  }
 }
 const mountain=mountainSurface(x,y);
 if(mountain==='grass')return mountain;
 const coastal=coastalSiteSurface(x,y);
 if(coastal)return coastal;
 const east=eastWoodlandTerrain(x,y);
 return east?woodlandSurface(east):tideglassSurface(x,y)||mountain||sketch(x,y);
}
const woodlandSurface=ground=>ground==='forest'||ground==='beach'?'grass':ground;
export function wildLandsSurface(d,x,y){
 return resolveWildLandsSurface(d,x,y,sketchSurface);
}
export function wildLandsSurfaceAt(d,x,y){
 if(hiveRoom(d.activeRoom))return hiveSurface(x,y);
 return resolveWildLandsSurface(d,x,y,sketchSurfaceAt);
}
// Separate this painted dry snow bank from procedural biome/prop identity:
 // the nearby existing firs, rocks and maze IDs must not be regenerated.
export const overlookEastSnowAt=(d,x,y)=>d.wildLands&&!d.activeRoom&&inOverlookEastSnow(WILDS_OVERLOOK,x,y)&&!wildLandsPathAt(x,y)&&wildLandsTrailDistance(x,y)>66&&wildLandsSurfaceAt(d,x,y)==='grass';
export function wildLandsGround(d,x,y,paintEastSnow=true){
 if(holidayRoom(d.activeRoom))return 'forest';
 if(d.activeRoom)return d.activeRoom==='shadow'?'shadow':'caverns';
 if(greywakeShoreAt(x,y)==='sand')return 'beach';
 if(mountainLand(x,y))return 'mountain';
 if(d.wildLands&&inOverlookNorthApron(WILDS_OVERLOOK,x,y))return 'ice';
 if(paintEastSnow&&overlookEastSnowAt(d,x,y))return 'ice';
 // Follow the surveyed snow edge immediately west of the former dirt walk.
 // The underlying sketch's house reservation is not a natural ground biome.
 if(d.wildLands&&inOverlookWestVerge(WILDS_OVERLOOK,x,y))
  return sketchGround(x,y)==='ice'||sketchGround(WILDS_OVERLOOK.x-100,y)==='ice'?'ice':'forest';
 if(d.wildLands&&(inOverlookGround(WILDS_OVERLOOK,x,y)||wildHomesteadAt(d,x,y)))return 'house';
 const coastal=coastalSiteGround(x,y);
 if(coastal)return coastal;
 const east=eastWoodlandTerrain(x,y);
 if(east==='forest'||east==='beach')return east;
 return tideglassGround(x,y)||sketchGround(x,y);
}
export function wildLandsTravel(g,id){
 const t=g.trainTest;if(!t?.design.wildLands)return {ok:false,message:'Enter The Wild Lands first.'};
 const stop=(t.design.wildStops||WILD_LANDS_STOPS).find(s=>s.id===id)||WILD_LANDS_GATES.find(s=>s.id===id)||
  WILD_LANDS_SITES.find(s=>s.id===id&&!s.room)||WILD_LANDS_REDWOOD_DESTINATIONS.find(s=>s.id===id);
 if(!stop)return {ok:false,message:'Unknown destination.'};
 if(inQuidditch(g)&&!leaveQuidditchPitch(g))return {ok:false,message:'Return to Diagon Alley through the Portkey first.'};
 if(inDiagonArena(g)&&!leaveDiagonArena(g))return {ok:false,message:'Return to Diagon Alley through the vault stairs first.'};
 if(inDiagon(g))switchAlleyLayer(g,null);
 else switchWildLandsLayer(g,null);
 t.wildLandsOverview=false;
 const arrival=stop.approach??{x:stop.x,y:stop.y-120};
 for(const [i,p]of g.players.entries()){
  const point=stop.id==='buried-pyramid'&&inTwilightReality(g,p)?TWILIGHT_PYRAMID_RETURN:arrival;
  clearPirateRide(p);
  delete p.mountainDescent;delete p.peakFlight;
  delete p.redwoodTier;delete p.redwoodFall;
  delete p.trainRide;Object.assign(p,{x:point.x+i*35,y:point.y,swimming:false,underBridge:false,trainDeck:false,trainGround:0,jumpHeight:0,jumpVelocity:0,ui:null});
 }
 spellTransition(g);return {ok:true,message:'Arrived at '+stop.name+(stop.id==='jungle'?' · an enchanted brick wall waits beside the station.':'.')};
}
const shadowWalker=p=>p.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.broomMount&&!p.wingHover&&!p.swimming;
export function nearbyShadowGate(g,p){
 if(!g.trainTest?.design.wildLands||!shadowWalker(p)||inTwilightReality(g,p))return null;
 const room=expeditionRoom(g,p),gate=room==='shadow'?WILD_LANDS_EXIT:!room?SHADOW_GATE:null;
 return gate&&Math.hypot(p.x-gate.x,p.y-gate.y)<=(gate===SHADOW_GATE?150:130)?gate:null;
}
function nearbyWildGate(g,p){
 const shadow=nearbyShadowGate(g,p);if(shadow)return shadow;
 const t=g.trainTest,d=t?.design;
 if(!d?.wildLands||flooZone(d.activeRoom)||d.activeRoom===FELIX_ARCADE_ROOM||d.activeRoom===LOBBY_VISIT_ROOM||d.activeRoom===COTTAGE||d.activeRoom===VAULTS||p.trainRide||p.pirateRide||inDiagon(g)||castleStory(d.activeRoom)||hogwartsMap(d.activeRoom))return null;
 if(d.activeRoom===LAGOON_GROTTO)return nearLagoonGrotto(t,p)?LAGOON_GROTTO_EXIT:null;
 if(!d.activeRoom&&nearLagoonGrotto(t,p))return LAGOON_GROTTO_GATE;
 if(d.activeRoom){
  if(d.activeRoom==='shadow')return null;
  const exit=d.activeRoom===HOLLOW_ROOM?HOLLOW_EXIT:WILD_LANDS_EXIT;
  if(d.activeRoom===HOLLOW_ROOM&&g.players.some(q=>q.pirateRide))return null;
  return t.wildLandsReturn&&Math.hypot(p.x-exit.x,p.y-exit.y)<=(exit===HOLLOW_EXIT?84:130)?exit:null;
 }
 if(g.players.some(q=>q.trainRide||q.pirateRide))return null;
 if(near(p,ladder,68))return ladder;
 const gate=WILD_LANDS_GATES.find(s=>s!==SHADOW_GATE&&Math.hypot(s.x-p.x,s.y-p.y)<(s===HOLLOW_GATE?105:150));
 if(gate||p.swimming||p.underBridge)return gate??null;
 const shrine=nearbyNativeBayouShrine(t,p.x,p.y);
 return shrine&&{id:'caverns',name:'Bayou Caverns',entrance:shrine.id,x:p.x,y:p.y};
}
export function wildLandsGatePrompt(g,p){
 const hive=olthoiHivePrompt(g,p);if(hive||hiveRoom(g.trainTest?.design?.activeRoom))return hive;
 if(g.trainTest?.design.activeRoom===COVE)return covePrompt(g,p)||(near(p,WILD_LANDS_EXIT,65)?'CLIMB OUT OF SKULL ROCK':'');
 if(nearbyWildGate(g,p)===ladder)return 'CLIMB DOWN INTO SKULL ROCK';
 const gate=nearbyWildGate(g,p);
 return gate===LAGOON_GROTTO_EXIT?'LEAVE WATERFALL GROTTO':gate===HOLLOW_EXIT?'LEAVE SMUGGLERS’ HOLLOW':gate===WILD_LANDS_EXIT?'RETURN TO THE WILD LANDS':gate?'ENTER '+gate.name.toUpperCase():'';
}
const roomActors=['enemies','loot','pickups','baits','spells','arrows','traps','effects','xpOrbs','ghosts','villageFollowers','boomerangs','rifleShots'];
function currentActors(g){return Object.fromEntries(roomActors.map(key=>[key,g[key]||[]]));}
function crossHollow(g,t,entering){
 const saved=entering?'hollowSurfaceActors':'hollowActors',incoming=entering?'hollowActors':'hollowSurfaceActors';
 t[saved]=currentActors(g);
 Object.assign(g,t[incoming]||Object.fromEntries(roomActors.map(key=>[key,[]])));
 delete t[incoming];
}
function crossBiomeRoom(g,t,room,entering){
 const layers=t.wildBiomeRoomActors??={};
 const outside='surface',saved=entering?outside:room,incoming=entering?room:outside;
 // Old saves may already be inside a chamber with no saved surface layer.
 if(!entering&&!layers[incoming])return;
 layers[saved]=currentActors(g);
 Object.assign(g,layers[incoming]||Object.fromEntries(roomActors.map(key=>[key,[]])));
 delete layers[incoming];
}
export function switchWildLandsLayer(g,room){
 if(switchPartitionedExpeditionLayer(g,room))return;
 const t=g.trainTest,previous=t.design.activeRoom||null;
 if(previous===(room||null))return;
 if(previous===HOLLOW_ROOM)crossHollow(g,t,false);
 else if(previous===LAGOON_GROTTO||previous===COVE||previous===DEN||previous==='caverns'||previous==='shadow'||castleStory(previous)||hogwartsMap(previous))crossBiomeRoom(g,t,previous,false);
 if(room===HOLLOW_ROOM)crossHollow(g,t,true);
 else if(room===LAGOON_GROTTO||room===COVE||room===DEN||room==='caverns'||room==='shadow'||castleStory(room)||hogwartsMap(room))crossBiomeRoom(g,t,room,true);
 t.design.activeRoom=room||undefined;
}
import {requestPartyTravel} from './party-travel.mjs';
export function interactShadowGate(g,p,agreed=false){
 const gate=nearbyShadowGate(g,p);
 if(!gate)return false;
 const leaving=gate===WILD_LANDS_EXIT;
 if(!agreed&&requestPartyTravel(g,p,'shadow-gate:'+leaving,leaving?'leave the Shadow Realm':'enter the Shadow Realm',()=>interactShadowGate(g,p,true)))return true;
 const travelers=agreed?[...g.players]:[p,...g.players.filter(q=>q!==p&&nearbyShadowGate(g,q)===gate&&!q.ui)];
 enableExpeditionLayers(g);
 withExpeditionTravellers(g,travelers,()=>switchPartitionedExpeditionLayer(g,leaving?null:'shadow'));
 const arrival=leaving?{x:SHADOW_GATE.x,y:SHADOW_GATE.y+180}:{x:8000,y:5450};
 for(const [i,q] of travelers.entries()){
  Object.assign(q,{x:arrival.x+i*35,y:arrival.y,swimming:false,underBridge:false,trainDeck:false,trainGround:0,trainVisualLift:0,
   jumpHeight:0,jumpVelocity:0,groundHeight:0,moving:false,dashTime:0,dashRecovery:0,slideX:0,slideY:0,attack:0,charge:0});
 }
 spellTransition(g,travelers);
 if(!leaving){
  const owned=travelers.some(q=>Object.values(q.equipment||{}).includes('rasputin_telequary')||(q.inventory||[]).some(item=>item?.type==='rasputin_telequary'&&item.qty>0));
  if(!owned&&!(g.loot||[]).some(item=>item.type==='rasputin_telequary'))g.dropLoot?.(8000,5450,'rasputin_telequary',1,'The Shadow Realm altar');
 }
 g.persist?.();
 return true;
}

export function wildLandsInteract(g,p,agreed=false){
 if(releaseSword(g,p))return true;
 if(interactOlthoiHive(g,p,agreed))return true;
 if(hiveRoom(g.trainTest?.design?.activeRoom))return false;
 if(g.trainTest?.design.activeRoom===COVE&&!near(p,WILD_LANDS_EXIT,65))return false;
 if(interactShadowGate(g,p))return true;
 const gate=nearbyWildGate(g,p);
 if(!gate)return false;
 if(!agreed&&requestPartyTravel(g,p,'wild-gate:'+gate.id,'travel through the portal',()=>wildLandsInteract(g,p,true)))return true;
 const t=g.trainTest;
 if(gate===LAGOON_GROTTO_GATE||gate===LAGOON_GROTTO_EXIT){
  const leaving=gate===LAGOON_GROTTO_EXIT;
  const travelers=agreed?[...g.players]:[p,...g.players.filter(q=>q!==p&&!q.ui&&nearLagoonGrotto(t,q))];
  enableExpeditionLayers(g);
  // A late-joining explorer must retain their current scene rather than
  // inherit the new active room through the fallback in expeditionRoom.
  for(const q of g.players)if(q.wildLandsRoom===undefined)q.wildLandsRoom=t.design.activeRoom||null;
  withExpeditionTravellers(g,travelers,()=>switchPartitionedExpeditionLayer(g,leaving?null:LAGOON_GROTTO));
  const at=leaving?LAGOON_GROTTO_GATE:LAGOON_GROTTO_ARRIVAL;
  for(const [i,q] of travelers.entries()){
   delete q.floatingPlatformId;delete q.lagoonHop;
   Object.assign(q,{x:at.x+(i%2?15:-15),y:at.y+(i<2?0:9),swimming:false,underBridge:false,trainDeck:false,trainGround:0,trainVisualLift:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,moving:false,dashTime:0,dashRecovery:0,slideX:0,slideY:0,attack:0,charge:0,consumeInput:true});
  }
  spellTransition(g,travelers);g.persist?.();return true;
 }
 if(gate===WILD_LANDS_EXIT||gate===HOLLOW_EXIT){
  // A save made inside the original cemetery gate keeps its destination,
  // but exits at the relocated surface portal. Bayou entrances are distinct.
  const saved=t.wildLandsReturn;
  const outside=saved?.id==='caverns'&&!saved.entrance&&saved.x===3900&&saved.y===6600?CEMETERY_CAVERNS_GATE:saved;
  switchWildLandsLayer(g,null);spellTransition(g,null,{sound:gate===HOLLOW_EXIT?'stairsUp':'portal'});
  for(const [i,q]of g.players.entries()){
   const entry=outside.entryPoints?.find(point=>point.id===q.id);
   const position=entry??(outside.entrance?{x:outside.x+i*19,y:outside.y}:{
    x:outside.x+(gate===HOLLOW_EXIT?i*19:i*35),y:outside.y+(gate===HOLLOW_EXIT?-25:180),
   });
   Object.assign(q,{x:position.x,y:position.y,swimming:false,trainGround:0});
  }
  g.persist?.();
  return true;
 }
 t.wildLandsReturn=gate.entrance?{...gate,entryPoints:g.players.map(({id,x,y})=>({id,x,y}))}:gate;
 const hollow=gate===HOLLOW_GATE,arrival=hollow?HOLLOW_ARRIVAL:{x:8000,y:5450};
 switchWildLandsLayer(g,gate.id);spellTransition(g,null,{sound:hollow?'stairsDown':'portal'});
 for(const [i,q]of g.players.entries())Object.assign(q,{x:arrival.x+i*(hollow?19:35),y:arrival.y,swimming:false,underBridge:false,trainGround:0,jumpHeight:0});

 g.persist?.();
 return true;
}

export function wildLandsBlocked(d,x,y,t=null,radius=0,overSmallRock=false,overFence=false,from=null,height=0){
 if(hiveRoom(d.activeRoom))return olthoiHiveBlocked(x,y,radius);
 if(d.activeRoom===LAGOON_GROTTO)return lagoonGrottoBlocked(x,y,radius);
 if(d.activeRoom===COTTAGE)return cottageBlocked(x,y,radius);
 if(d.activeRoom===VAULTS)return vaultBlocked(x,y,radius);
 if(d.activeRoom===COVE)return coveBlocked(x,y,radius);
 if(d.activeRoom===DEN)return denBlocked(x,y,radius);
 if(!d.activeRoom&&Math.hypot(x-DEN_GATE.x,(y-DEN_GATE.y+35)*2)<85+radius)return true;
 if(!d.activeRoom&&brinebellBlocked(d,x,y,radius,overFence,from))return true;
 if(trialRoom(d.activeRoom))return trialBlocked(t,x,y,radius);
 if(d.activeRoom===VOID_MAZE_ROOM)return false;
 if(d.activeRoom===TWILIGHT_PYRAMID_ROOM||d.activeRoom===VOID_SISTER_ROOM)return voidPyramidChamberBlocked(x,y,radius);
 if(scoobyCase(d.activeRoom))return scoobyCaseBlocked(d.activeRoom,x,y,radius);
 if(holidayRoom(d.activeRoom))return holidayWorldBlocked(d.activeRoom,x,y,radius);
 if(!d.activeRoom&&holidayHubBlocked(x,y,radius))return true;
 if(!d.activeRoom&&coastalSiteBlocked(x,y,radius,overSmallRock,height,from))return true;
 if(!d.activeRoom&&x>15520&&x<17200&&TIDEGLASS_BLOCKERS.some(s=>((x-s.x)/(s.rx+radius))**2+((y-s.y)/(s.ry+radius))**2<1))return true;
 if(d.activeRoom===HOLLOW_ROOM||!d.activeRoom)return mountainTerrainBlocked(d,x,y,radius);
 if(x<6530||x>9470||y<3930||y>5870)return true;
 if(d.activeRoom==='caverns'&&t){
  return hollowdeepContourDistance(x,y,(a,b)=>{
   const tile=nativeWildTile(t,a*32+16,b*32+16);return !!tile&&!tile.endsWith('_void');
  })>=0;
 }
 return !!(t&&nativeWildTile(t,x,y)?.endsWith('_void'));
}
