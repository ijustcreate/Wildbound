import {GUILD_ROOM,GUILD_CHALLENGES,GUILD_ENDLESS_ROOM,GUILD_ENDLESS_NAME,GUILD_ENDLESS_BOUNDS} from './guild-challenge-layout.mjs';
import {guildReturnFor,guildChallengeAvailable} from './guild-challenge-runtime.mjs';
import {drawGuildEndlessMap} from './guild-challenge-art.mjs';
import {hiveRoom,OLTHOI_HIVE_BOUNDS,OLTHOI_HIVE_NAME,OLTHOI_HIVE_ENTRANCES} from './olthoi-hive-layout.mjs';
import {drawOlthoiHiveMap} from './olthoi-hive-art.mjs';
import {eventTestBoardInScene} from './event-test-scene.mjs';
import {ALIEN_CAVE_ROOM,ALIEN_CAVE_BOUNDS,ALIEN_CAVE_RETURN,ALIEN_CAVE_ALIEN} from './frozen-alien-cave.mjs';
import {QUIDDITCH_ROOM,QUIDDITCH_PITCH,QUIDDITCH_RETURN,drawQuidditchMap} from './quidditch-layout.mjs';
import {ASHEN_ROOM,ASHEN_NAME,ASHEN_BOUNDS,ASHEN_HEARTH} from './ashen-duel.mjs';
import {drawAshenGround} from './ashen-duel-art.mjs';
import {FELIX_ARCADE_ROOM,FELIX_ARCADE_NAME,FELIX_ARCADE_BOUNDS,FELIX_ARCADE_HEARTH} from './felix-arcade-layout.mjs';
import {LOBBY_VISIT_ROOM,LOBBY_VISIT_BOUNDS,LOBBY_VISIT_HEARTH,LOBBY_VISIT_NAME} from './lobby-floo-visit-layout.mjs';
import {drawLobbyVisitMap} from './lobby-floo-visit-scene.mjs';
import {drawArcadeMapFixtures} from './felix-arcade-room-art.mjs';
import {drawAlienCaveGround} from './frozen-alien-cave-art.mjs';
import {activeHostile} from './adaptive-music-threat.mjs';
import {renderedEnemyActors} from './editor-render-visibility.mjs';
import {BOARD_TABLE,hasBoardTable} from './board-table.mjs';
import {wildHomesteadBoardTable} from './wild-homestead-layout.mjs';
import {boardMarkerEnabled} from './board-marker-setting.mjs';
import {expeditionRoom,expeditionReality} from './expedition-player-layers.mjs';
import {onCourt} from './maple-court.mjs';
import {finalMapDiscovery} from './final-expedition.mjs';
import {radarHouseScope,houseRadarKnowledge,houseRadarKnown,houseRadarSight,paintHouseRadarCapture,HOUSE_RADAR_RANGE} from './radar-house-interior.mjs';
import {residents} from './maple-court-people.mjs';
import {hogwartsCastActors} from './hogwarts-cast.mjs';
import {HOGWARTS_ORIGIN,hogwartsMap} from './hogwarts-layout.mjs';
import {alleyResidentsFor} from './diagon-residents.mjs';
import {ALLEY_SHOPS,ALLEY_PATHS,ALLEY_SHOP_HEARTH,ALLEY_PITCH_PORTKEY} from './diagon-alley.mjs';
import {WARDROBE_TUMNUS,WARDROBE_WILDS_SITE,wardrobeWildsSiteActive,wardrobeWildsPortalVisible} from './wardrobe-wilds-site.mjs';
import {wardrobeLucyLocation} from './wardrobe-lucy.mjs';
import {WARDROBE_ROOM_BOUNDS,WARDROBE_ROOM_LAYOUT} from './wardrobe-room-layout.mjs';
import {drawWardrobeRoomGround,drawWardrobeRoomForeground,drawWardrobeSouthDoor} from './wardrobe-room-art.mjs';
import {wildLandsSurface} from './wild-lands-world.mjs';

export const radarDotColors=Object.freeze({enemy:'#ff5558',neutral:'#f5cf52',npc:'#61ed83',player:'#70baff'});
export const RADAR_RADIUS=580,RADAR_MAX_DOTS=64;
const size=768,limit=4;
const byGame=new WeakMap();
const WORLD_CELLS=32;
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const sameScene=(g,p,a)=>!a.room&&(!a.wildLandsRoom||a.wildLandsRoom===expeditionRoom(g,p))&&(a.twilightReality===undefined||a.twilightReality===expeditionReality(g,p));
export const radarHeading=p=>(p?.faceX||p?.faceY)?Math.atan2(p.faceX,-p.faceY):0;
export function radarPoint(p,a,radius=RADAR_RADIUS,r=1,clampToRim=false){
 const dx=a.x-p.x,dy=a.y-p.y,scale=r/radius;
 let x=dx*scale,y=dy*scale;
 const length=Math.hypot(x,y);
 if(length>r){if(!clampToRim)return null;x*=r/length;y*=r/length;}
 return {x,y};
}
export function radarActorCategory(a,explicit=null){
 if(explicit)return explicit;
 if(a?.npc||a?.npcId||a?.kind==='npc'||a?.isNpc)return 'npc';
 return a?.neutral||a?.wildlife||a?.friendly||a?.pet||a?.hunterPet||!activeHostile(a)?'neutral':'enemy';
}
export function radarPlayer(g,r){
 return g.players.find(p=>!p.room&&p.hp>0&&r.cameraOwnerIds?.includes(p.id))||
  g.players.find(p=>!p.room&&p.hp>0)||g.players.find(p=>!p.room);
}
function keyFor(g,p){
 const t=g.trainTest,d=t?.design,room=d?.activeRoom||'surface';
 const local=g.mapMode==='boundless'&&!t||room==='diagon'||room==='wardrobe-room';
 return [g.seed,room,t?.activeTwilightReality?'void':'normal',onCourt(t)?t?.finalGame?.western?'west':'court':'wild',
  g.generatedEnvironment,g.mapMode,p.northernAquarium?'aquarium':p.northernTunnel?'tunnel':'ordinary',local?Math.floor(p.x/160):'',local?Math.floor(p.y/160):''].join(':');
}
function getCache(g){
 let entries=byGame.get(g);if(!entries){entries=new Map();byGame.set(g,entries);}return entries;
}
const colorForSurface=v=>({water:'#23546d',shallow:'#4a8b93',ice:'#a3c9d2',bridge:'#af9262',sand:'#bca46c',road:'#676765',path:'#a18a69',snow:'#d5e3e9',caverns:'#66747a',cave_void:'#253038'})[v]||'#526d49';
export function fallbackCapture(g,p,canvas,pen){
 const room=g.trainTest?.design.activeRoom;
 if(room===GUILD_ENDLESS_ROOM){const b=GUILD_ENDLESS_BOUNDS;pen.save();pen.scale(size/b.w,size/b.h);drawGuildEndlessMap(pen);pen.restore();return {left:b.x,top:b.y,width:b.w,height:b.h,x:0,y:0,w:size,h:size};}
 if(room===QUIDDITCH_ROOM){const b=QUIDDITCH_PITCH,w=b.right-b.left,h=b.bottom-b.top;pen.save();pen.scale(size/w,size/h);pen.translate(-b.left,-b.top);drawQuidditchMap(pen);pen.restore();return {left:b.left,top:b.top,width:w,height:h,x:0,y:0,w:size,h:size};}
 if(room===ASHEN_ROOM){const b=ASHEN_BOUNDS;pen.save();pen.scale(size/b.w,size/b.h);drawAshenGround(pen,0);pen.restore();return {left:b.x,top:b.y,width:b.w,height:b.h,x:0,y:0,w:size,h:size};}
 if(hiveRoom(room)){const b=OLTHOI_HIVE_BOUNDS,scale=size/Math.max(b.w,b.h),w=b.w*scale,h=b.h*scale,x=(size-w)/2,y=(size-h)/2;pen.save();pen.translate(x,y);pen.scale(scale,scale);drawOlthoiHiveMap(pen);pen.restore();return {left:b.x,top:b.y,width:b.w,height:b.h,x,y,w,h};}
 if(flooZone(room)){const z=room==='moonblossom-sanctum'?MOONBLOSSOM_ZONE:VERDANT_ZONE,b=z.bounds;pen.save();pen.scale(size/b.w,size/b.h);pen.translate(-b.x,-b.y);z.drawMap(pen);pen.restore();return {left:b.x,top:b.y,width:b.w,height:b.h,x:0,y:0,w:size,h:size};}
 if(room===LOBBY_VISIT_ROOM){
  const b=LOBBY_VISIT_BOUNDS;pen.save();pen.scale(size/b.w,size/b.h);drawLobbyVisitMap(pen);pen.restore();
  return {left:b.x,top:b.y,width:b.w,height:b.h,x:0,y:0,w:size,h:size};
 }
 if(room===FELIX_ARCADE_ROOM){
  const b=FELIX_ARCADE_BOUNDS;pen.save();pen.scale(size/b.w,size/b.h);pen.translate(-b.x,-b.y);
  drawArcadeMapFixtures(pen);pen.restore();
  return {left:b.x,top:b.y,width:b.w,height:b.h,x:0,y:0,w:size,h:size};
 }
 if(room===ALIEN_CAVE_ROOM){
  const b=ALIEN_CAVE_BOUNDS;pen.save();pen.scale(size/b.w,size/b.h);pen.translate(-b.x,-b.y);
  drawAlienCaveGround(pen,{time:0});
  // The return arch is visible locally; deliberately no exterior secret marker.
  if(!pen.radarCapture){pen.strokeStyle='#ddbcff';pen.lineWidth=3;pen.beginPath();pen.ellipse(ALIEN_CAVE_RETURN.x,ALIEN_CAVE_RETURN.y,5,7,0,0,6.283);pen.stroke();}
  pen.restore();
  return {left:b.x,top:b.y,width:b.w,height:b.h,x:0,y:0,w:size,h:size};
 }
 if(room==='wardrobe-room'){
  const b=WARDROBE_ROOM_BOUNDS;pen.save();pen.scale(size/b.w,size/b.h);pen.translate(-b.x,-b.y);
  drawWardrobeRoomGround(pen,g,b);drawWardrobeRoomForeground(pen,g,b);drawWardrobeSouthDoor(pen,g,b);pen.restore();
  return {left:b.x,top:b.y,width:b.w,height:b.h,x:0,y:0,w:size,h:size};
 }
 if(room==='diagon'){
  const bounds={left:6600,top:3300,width:3300,height:2600};
  pen.save();pen.scale(size/bounds.width,size/bounds.height);pen.translate(-bounds.left,-bounds.top);
  pen.fillStyle='#303a37';pen.fillRect(bounds.left,bounds.top,bounds.width,bounds.height);
  for(const a of ALLEY_PATHS){if(!Number.isFinite(a.x+a.y+a.w+a.h))continue;pen.fillStyle='#91897a';pen.fillRect(a.x,a.y,a.w,a.h);}
  for(const shop of ALLEY_SHOPS){pen.fillStyle=shop.color||'#6a5d54';pen.fillRect(shop.x-86,shop.y-66,172,132);pen.strokeStyle='#d1bb8a';pen.lineWidth=6;pen.strokeRect(shop.x-86,shop.y-66,172,132);}
  pen.restore();return {...bounds,x:0,y:0,w:size,h:size};
 }
 // Areas that do not yet have a native full-map renderer still use the live
 // surface resolver rather than a stale image. Bound by 48 x 48 cells.
 const side=1536,left=Math.floor((p.x-side/2)/WORLD_CELLS)*WORLD_CELLS,top=Math.floor((p.y-side/2)/WORLD_CELLS)*WORLD_CELLS;
 const cell=size/(side/WORLD_CELLS),d=g.trainTest?.design;
 for(let y=0;y<side/WORLD_CELLS;y++)for(let x=0;x<side/WORLD_CELLS;x++){
  const wx=left+x*WORLD_CELLS+WORLD_CELLS/2,wy=top+y*WORLD_CELLS+WORLD_CELLS/2;
  let terrain;try{terrain=d?wildLandsSurface(d,wx,wy):undefined;}catch{}
  pen.fillStyle=colorForSurface(terrain);pen.fillRect(x*cell,y*cell,cell+.15,cell+.15);
 }
 return {left,top,width:side,height:side,x:0,y:0,w:size,h:size};
}
function staticMap(g,r,p,paint,now,interior){
 const cache=getCache(g),key=keyFor(g,p)+(interior?':interior:'+interior.id:''),entry=cache.get(key);
 const discovery=interior?houseRadarKnowledge(g,interior):finalMapDiscovery(g.trainTest);
 const version=[g.explored?.size||0,g.house?.destructionRevision||0,g.trainTest?.design?.wildStops?.length||0,g.trainTest?.finalGame?.opened||false,discovery.id,discovery.revision,discovery.topology||''].join(':');
 // Discovery can change while the player walks across the same cached map.
 // Retain the existing refresh budget, but never reuse a map from a replaced
 // discovery dictionary (load/new expedition/reset) with different fog.
 if(entry&&entry.discoveryId===discovery.id&&(entry.version===version||now-entry.at<(interior?250:1800)&&entry.topology===discovery.topology)){cache.delete(key);cache.set(key,entry);return entry;}
 const canvas=entry?.canvas||document.createElement('canvas');canvas.width=canvas.height=interior?384:size;
 const pen=canvas.getContext('2d');pen.imageSmoothingEnabled=false;pen.radarCapture=true;pen.radarMarks=[];
 const capture=Object.assign(Object.create(r),{ctx:pen,canvas,webPopupMap:true,splitChild:false,hudAnchor:null,playHudMap:null,playHudBounds:[],minimapTravelTargets:[],camera:{...r.camera,x:p.x,y:p.y},radarCapture:true});
 let target,start=performance.now();
 if(interior)target=paintHouseRadarCapture(g,interior,canvas,pen);
 else try{paint(capture,size,size);target=capture.minimapTravelTargets[0];}catch(e){console.warn('Radar terrain fallback:',e?.message);}
 const room=g.trainTest?.design.activeRoom;
 // Known rooms with no full map have their own native fallback. A generic
 // surface miniature isn't an interior map.
 if(!interior&&(room===GUILD_ENDLESS_ROOM||hiveRoom(room)||room===QUIDDITCH_ROOM||room==='wardrobe-room'||room==='diagon'||room===ALIEN_CAVE_ROOM||room===FELIX_ARCADE_ROOM||room===LOBBY_VISIT_ROOM||room===ASHEN_ROOM||flooZone(room)||!target)){
  pen.clearRect(0,0,size,size);pen.radarMarks.length=0;
  const map=fallbackCapture(g,p,canvas,pen);target={x:map.x,y:map.y,w:map.w,h:map.h,world:{left:map.left,top:map.top,width:map.width,height:map.height}};
 }
 const {x,y,w,h,world}=target;
 const markers=pen.radarMarks.map(m=>({x:world.left+(m.x-x)*world.width/w,y:world.top+(m.y-y)*world.height/h,kind:m.kind}));
 pen.radarMarks=null;pen.radarCapture=false;
 const result={canvas,x,y,w,h,world,markers,version,discoveryId:discovery.id,topology:discovery.topology,at:now,cost:performance.now()-start,actorAt:-Infinity,dots:[]};
 cache.delete(key);cache.set(key,result);
 while(cache.size>limit){const oldest=cache.keys().next().value;cache.delete(oldest);}
 return result;
}
// Reuse the visible railway terrain tiles at their true world coordinates.
 // This adds the same local native pixels as the zoomed-in game without
 // constructing or requesting any terrain of our own. Full-map geography
 // underneath remains visible at the edge of streamed tiles.
function localTerrain(g,p,entry,now){
 const t=g.trainTest,d=t?.design;
 if(!d?.wildLands||onCourt(t)||d.activeRoom||t.activeTwilightReality||!t.wildFloorChunks&&!t.terrainStream?.ready)return null;
 const span=1536,left=Math.floor((p.x-span/2)/256)*256,top=Math.floor((p.y-span/2)/256)*256;
 const key=left+':'+top;
 let q=entry.local;
 if(q&&q.key===key&&now-q.at<500)return q;
 const canvas=q?.canvas||document.createElement('canvas');canvas.width=canvas.height=256;
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.scale(canvas.width/span,canvas.height/span);c.translate(-left,-top);let tiles=0;
 const ready=t.terrainStream?.ready,local=t.wildFloorChunks;
 for(const width of [2048,512]){
  const firstX=Math.floor(left/width),lastX=Math.floor((left+span)/width),firstY=Math.floor(top/width),lastY=Math.floor((top+span)/width);
  for(let cy=firstY;cy<=lastY;cy++)for(let cx=firstX;cx<=lastX;cx++){
   const id='surface:'+width+':'+cx+':'+cy,image=(ready?.get('floor:'+id)||local?.get(id));
   if(image?.width&&image?.height){c.drawImage(image,cx*width,cy*width,width,width);tiles++;}
  }
 }
 q={canvas,left,top,span,key,at:now,tiles};entry.local=q;return q;
}
function collectDots(g,p,entry,now,r,interior,interiorSight){
 if(now-entry.actorAt<160&&entry.actorOwner===p.id)return entry.dots;
 entry.actorOwner=p.id;
 const dots=entry.dots;dots.length=0;entry.actorAt=now;
 const seen=new Set(),rad=RADAR_RADIUS+100;
 function add(a,category=null){
  if(!valid(a)||a===p||!sameScene(g,p,a)||a.hp===0||a.dead||a.defeated||a.hidden||a.controlledBy||a.smokeMonsterRole==='wisp'||interiorSight&&!interiorSight(a))return;
  const dx=a.x-p.x,dy=a.y-p.y,d=dx*dx+dy*dy;
  if(d>rad*rad)return;
  const tag=a.id==null?a:a.id;if(seen.has(tag))return;seen.add(tag);
  const dot={a,category:radarActorCategory(a,category),d};
  if(dots.length<RADAR_MAX_DOTS)dots.push(dot);
  else{let worst=0;for(let i=1;i<dots.length;i++)if(dots[i].d>dots[worst].d)worst=i;if(d<dots[worst].d)dots[worst]=dot;}
 }
 for(const a of g.players)if(a!==p&&expeditionRoom(g,a)===expeditionRoom(g,p)&&expeditionReality(g,a)===expeditionReality(g,p))add(a,'player');
 for(const a of renderedEnemyActors(g))add(a);
 for(const a of g.ghosts||[])add(a);
 for(const a of g.villageFollowers||[])add(a,'npc');
 for(const a of g.npcs||[])add(a,'npc');
 for(const a of g.trainTest?.npcs||[])add(a,'npc');
 for(const a of r.radarSceneActors||[])add(a,'npc');
 const t=g.trainTest,room=t?.design.activeRoom;
 if(room?.startsWith('hogwarts'))for(const a of hogwartsCastActors(g))add(a,'npc');
 if(room==='diagon')for(const a of alleyResidentsFor(g))add(a,'npc');
 if(onCourt(t))for(const a of residents(g))if(interior||!a.indoors)add(a,'npc');
 if(room===ALIEN_CAVE_ROOM)add({...ALIEN_CAVE_ALIEN,id:'frozen-alien',wildLandsRoom:room},'npc');
 if(room==='wardrobe-room'&&t.wardrobeRoom?.lucyRevealed)add({...wardrobeLucyLocation(g),id:'lucy'},'npc');
 if(wardrobeWildsSiteActive(g))add(WARDROBE_TUMNUS,'npc');
 for(const a of g.realmState?.animals||[])add(a,'neutral');
 return dots;
}
export function transitionPoints(g,p,entry){
 const result=entry.markers;
 const points=result.slice(),room=g.trainTest?.design?.activeRoom;
 const guildReturn=GUILD_CHALLENGES.find(a=>a.room===room&&guildReturnFor(g,p)?.id===a.id),returnMark=guildReturn?[{...guildReturn.return,kind:'portal'}]:[];
 if(room===GUILD_ENDLESS_ROOM)return returnMark;
 if(room===GUILD_ROOM)points.push(...GUILD_CHALLENGES.filter(a=>guildChallengeAvailable(a.id)).map(a=>({x:a.x,y:a.y,kind:'portal'})));
 if(room?.startsWith('hogwarts')){
  const map=hogwartsMap(room);for(const a of map?.ports||[])points.push({x:HOGWARTS_ORIGIN.x+a.x,y:HOGWARTS_ORIGIN.y+a.y,kind:'door'});
  for(const a of map?.hearths||[])points.push({x:HOGWARTS_ORIGIN.x+a.x,y:HOGWARTS_ORIGIN.y+a.y,kind:'portal'});
 }
 if(room===QUIDDITCH_ROOM)return [{...QUIDDITCH_RETURN,kind:'portal'}];
 if(room===ASHEN_ROOM)return [{...ASHEN_HEARTH,kind:'portal'},...returnMark];
 if(hiveRoom(room))return OLTHOI_HIVE_ENTRANCES.map(e=>({...e.inside,kind:'door'}));
 if(flooZone(room))return [{...flooZone(room).hearth,kind:'portal'},...returnMark];
 if(room===LOBBY_VISIT_ROOM)return [{...LOBBY_VISIT_HEARTH,kind:'portal'}];
 if(room===FELIX_ARCADE_ROOM)return [{...FELIX_ARCADE_HEARTH,kind:'portal'}];
 if(room===ALIEN_CAVE_ROOM){return [{...ALIEN_CAVE_RETURN,kind:'portal'}];}
 if(room==='wardrobe-room')points.push({...WARDROBE_ROOM_LAYOUT.threshold,kind:'portal'});
 if(room==='diagon')points.push({...ALLEY_SHOP_HEARTH,kind:'portal'},{...ALLEY_PITCH_PORTKEY,kind:'portal'});
 if(wardrobeWildsPortalVisible(g))points.push({...WARDROBE_WILDS_SITE,kind:'portal'});
 for(const a of g.portals||[])if(valid(a)&&!a.closing&&sameScene(g,p,a))points.push({...a,kind:'portal'});
 // Ordinary house/interior/shop doors are not navigation landmarks. Keep authored area transitions and portals.
 return points;
}
function boardPoint(g){
 if(g.trainTest?.design?.activeRoom===GUILD_ENDLESS_ROOM)return null;
 if(hiveRoom(g.trainTest?.design?.activeRoom)||g.trainTest?.design?.activeRoom===QUIDDITCH_ROOM||g.trainTest?.design?.activeRoom===ASHEN_ROOM||flooZone(g.trainTest?.design?.activeRoom)||g.trainTest?.design?.activeRoom===LOBBY_VISIT_ROOM||g.trainTest?.design?.activeRoom===FELIX_ARCADE_ROOM||g.trainTest?.design?.activeRoom===ALIEN_CAVE_ROOM||!hasBoardTable(g))return null;
 const b=eventTestBoardInScene(g)||(g.trainTest?wildHomesteadBoardTable(g.trainTest.design):BOARD_TABLE);
 return b?{x:b.x+b.w/2,y:b.y+b.h/2,kind:'board'}:null;
}
function marker(c,x,y,kind,s=1){
 c.save();c.translate(x,y);c.scale(s,s);c.lineWidth=1.4;
 if(kind==='board'){
  c.fillStyle='#302a24';c.strokeStyle='#fff0a3';c.fillRect(-4,-4,8,8);c.strokeRect(-3.5,-3.5,7,7);
  c.fillStyle='#fff0a3';for(const [a,b] of [[-1.7,-1.7],[1.4,-1.7],[0,0],[-1.7,1.4],[1.4,1.4]])c.fillRect(a,b,1.2,1.2);
 }else if(kind==='portal'){
  c.strokeStyle='#ddbcff';c.shadowColor='#a783d9';c.shadowBlur=2;c.beginPath();c.ellipse(0,0,3,4,0,0,6.283);c.stroke();
 }else{
  c.fillStyle='#282522';c.fillRect(-3,-3.5,6,7);c.strokeStyle='#e5cb8c';c.strokeRect(-2.5,-3,5,6);c.fillStyle='#fff3cb';c.fillRect(.8,-.4,1,1);
 }
 c.restore();
}
export function titleFor(g){
 if(g.trainTest?.design.activeRoom===GUILD_ENDLESS_ROOM)return GUILD_ENDLESS_NAME;
 const t=g.trainTest,room=t?.design.activeRoom;
 if(onCourt(t))return t.finalGame?.western?'Maple Town · 1885':'Maple Town';
 if(room===QUIDDITCH_ROOM)return 'Quidditch Pitch';
 if(room===ASHEN_ROOM)return ASHEN_NAME;
 if(hiveRoom(room))return OLTHOI_HIVE_NAME;
 if(flooZone(room))return flooZone(room).name;
 if(room===LOBBY_VISIT_ROOM)return LOBBY_VISIT_NAME;
 if(room===FELIX_ARCADE_ROOM)return FELIX_ARCADE_NAME;
 if(room==='wardrobe-room')return 'Wardrobe room';
 if(room===ALIEN_CAVE_ROOM)return 'Secret ice cavern';
 if(room)return room.replace(/[-_]/g,' ').replace(/\b\w/g,m=>m.toUpperCase());
 if(t?.design.wildLands)return 'The Wilds';
 return (g.generatedEnvironment||'Expedition').replace(/\b\w/g,m=>m.toUpperCase());
}
/** Paint one cached map crop and capped marker overlay. No dev click travel. */
export function drawRadarMinimap(r,g,box,paint,now=performance.now()){
 const p=radarPlayer(g,r);if(!valid(p))return false;
 const c=r.ctx,{x,y,diameter}=box,rad=diameter/2,centerX=x+rad,centerY=y+rad,inner=rad-2;
 const interior=radarHouseScope(g,p);
 const entry=staticMap(g,r,p,paint,now,interior),theta=radarHeading(p),range=interior?HOUSE_RADAR_RANGE:(hiveRoom(g.trainTest?.design?.activeRoom)||flooZone(g.trainTest?.design?.activeRoom)||[FELIX_ARCADE_ROOM,ALIEN_CAVE_ROOM,LOBBY_VISIT_ROOM].includes(g.trainTest?.design?.activeRoom))?240:RADAR_RADIUS,zoom=inner/range,scale=diameter/112;
 c.save();c.translate(centerX,centerY);
 c.fillStyle='#10272e';c.beginPath();c.arc(0,0,rad,0,6.283);c.fill();
 c.save();c.beginPath();c.arc(0,0,inner,0,6.283);c.clip();
 c.save();c.imageSmoothingEnabled=false;
 const {world}=entry;const local=interior?null:localTerrain(g,p,entry,now);
 c.drawImage(entry.canvas,entry.x,entry.y,entry.w,entry.h,(world.left-p.x)*zoom,(world.top-p.y)*zoom,world.width*zoom,world.height*zoom);
 if(local?.tiles){c.globalAlpha=.7;c.drawImage(local.canvas,(local.left-p.x)*zoom,(local.top-p.y)*zoom,local.span*zoom,local.span*zoom);c.globalAlpha=1;}
 c.restore();
 // Terrain and markers stay fixed north-up.
 const interiorSight=interior?houseRadarSight(g,interior,p):null;
 const collected=collectDots(g,p,entry,now,r,interior,interiorSight),dots=interiorSight?collected.filter(({a})=>interiorSight(a)):collected;
 for(const {a,category} of dots){const q=radarPoint(p,a,range,inner-3);if(!q)continue;
  const dr=Math.max(1.35,2.35*scale);c.fillStyle='#101820';c.beginPath();c.arc(q.x,q.y,dr+.65,0,6.283);c.fill();c.fillStyle=radarDotColors[category];c.beginPath();c.arc(q.x,q.y,dr,0,6.283);c.fill();
 }
 if(!entry.liveTransitions||now-entry.transitionsAt>=160){entry.liveTransitions=transitionPoints(g,p,entry);entry.transitionsAt=now;}
 let marks=0;for(const a of entry.liveTransitions){if(marks>=24)break;if(!valid(a)||interior&&!houseRadarKnown(g,interior,a))continue;const q=radarPoint(p,a,range,inner-5);if(q){marker(c,q.x,q.y,a.kind,Math.max(.65,scale));marks++;}}
 const board=boardMarkerEnabled?boardPoint(g):null;if(board&&valid(board)&&(!interior||houseRadarKnown(g,interior,board))){const q=radarPoint(p,board,range,inner-6,!interior);if(q)marker(c,q.x,q.y,'board',Math.max(.75,scale));}
 c.restore();
 c.strokeStyle='#f9efda';c.lineWidth=Math.max(1.4,2*scale);c.beginPath();c.arc(0,0,rad-1,0,6.283);c.stroke();
 // North always stays at the top; only the player arrow turns.
 const nX=0,nY=-(inner-6*scale);
 c.fillStyle='#15242b';c.beginPath();c.arc(nX,nY,Math.max(4,6*scale),0,6.283);c.fill();c.font='bold '+Math.max(6,9*scale)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#eee4d4';c.fillText('N',nX,nY);
 c.save();c.rotate(theta);c.fillStyle='#73e5ec';c.strokeStyle='#f1ffff';c.lineWidth=Math.max(.75,scale);c.beginPath();const arrow=Math.max(4,6*scale);c.moveTo(0,-arrow);c.lineTo(arrow*.7,arrow*.66);c.lineTo(0,arrow*.23);c.lineTo(-arrow*.7,arrow*.66);c.closePath();c.fill();c.stroke();c.restore();
 c.restore();
 const root=r.mapHudRoot||r;const probe=root.radarProbe??={captures:0,frames:0,markers:0};
 if(entry.reported!==true){probe.captures++;probe.lastCaptureMs=entry.cost;entry.reported=true;}
 probe.frames++;probe.markers=dots.length+marks;probe.last={player:p.id,room:g.trainTest?.design.activeRoom||null,heading:theta,mapRotation:0,north:{x:nX,y:nY},diameter,title:interior?interior.label+' · Interior':titleFor(g),interior:interior?.id||null,cached:true,localTiles:entry.local?.tiles||0,terrain:entry.world,board:!!board,marks,categories:dots.reduce((out,d)=>{out[d.category]=(out[d.category]||0)+1;return out;},{})};
 return true;
}

import {flooZone, FLOO_ZONES} from './floo-garden-zones.mjs';
import {MOONBLOSSOM_ZONE} from './moonblossom-sanctum-scene.mjs';
import {VERDANT_ZONE} from './verdant-glasshouse.mjs';
