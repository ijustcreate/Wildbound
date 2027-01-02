import {spawnTargets,getSpawn} from './live-edit-spawns.mjs';
import {brinebellSheep,brinebellActors} from './brinebell.mjs';
import {renderedEnemyActors} from './editor-render-visibility.mjs';
import {actorRenderSize,PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {placementTargets,getPlacement,inspectSceneryTargets} from './live-edit-placement.mjs';
import {wildLandsGround,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {editedSurface,terrainSize,gridId} from './live-world-grid.mjs';
import {expeditionRoom,currentExpeditionRoom} from './expedition-player-layers.mjs';
// Origin is identity-based only: a live enemy can roam far from its post.
export function authoredSpawnOrigin(game,a){
 const id=a.wildSpawnKey||a.merlockCamp||((a.kind==='sheep')?a.id:null);
 const origin=id&&getSpawn(game,String(id));return origin||null;
}
function actors(game){
 const local=currentExpeditionRoom(game),surface=!game.trainTest?.design?.activeRoom;
 const all=[...(game.players||[]),...renderedEnemyActors(game),...(game.ghosts||[]),...(game.villageFollowers||[]),...(surface&&game.trainTest?.brinebell?[...brinebellSheep(game),...brinebellActors(game)]:[])];
 return all.filter(a=>a&&a.id!=null&&a.hp>0&&!a.room&&!a.hidden&&!a.disconnected&&!a.spectator&&!a.controlledBy&&expeditionRoom(game,a)===local);
}
function actorDescriptor(game,a){
 const size=(game.players.includes(a)?PLAYER_RENDER_SIZE:actorRenderSize(a))||43;
 const lift=(a.jumpHeight||0)+(a.groundHeight||a.trainGround||0)+(a.impFlightHeight||a.succubusFlightHeight||0);
 const y=a.y-lift,bounds={x:a.x-size*.55,y:y-size*.95,w:size*1.1,h:size*1.08};
 const origin=authoredSpawnOrigin(game,a);
 return {id:'inspect-actor:'+a.id,actorId:a.id,inspection:'actor',label:a.displayName||a.name||String(a.kind||'explorer').replaceAll('_',' '),kind:a.kind||'player',x:a.x,y:a.y,bounds,readOnly:true,hp:a.hp,maxHp:a.maxHp,state:a.state||a.animationAction||(a.moving?'moving':'idle'),nativeKey:a.wildSpawnKey||a.hiveKey||a.xenoSpawnId||a.broodEggKey||null,originId:origin?.id||null,origin,group:a.merlockCamp||null};
}
const distanceBox=(p,b)=>Math.hypot(p.x-Math.max(b.x,Math.min(p.x,b.x+b.w)),p.y-Math.max(b.y,Math.min(p.y,b.y+b.h)));
export function hitInspectActor(game,point,tolerance=4){
 if(game.trainTest?.wildLandsOverview||game.liveEditView?.mapZoom<.42||!point)return null;
 return actors(game).filter(a=>Math.abs(point.x-a.x)<Math.max(100,actorRenderSize(a)*1.8)&&Math.abs(point.y-a.y)<Math.max(140,actorRenderSize(a)*2.5+(a.jumpHeight||0)+(a.groundHeight||0)+(a.impFlightHeight||0))).map(a=>actorDescriptor(game,a)).filter(a=>distanceBox(point,a.bounds)<=tolerance).sort((a,b)=>distanceBox(point,a.bounds)-distanceBox(point,b.bounds)||b.y-a.y)[0]||null;
}
export function spawnHit(game,point,tolerance=10,{actorsFirst=false}={}){
 const unit=hitInspectActor(game,point,Math.min(tolerance,8)),candidates=spawnTargets(game,point,tolerance);
 const pin=candidates.find(t=>Math.hypot(point.x-t.x,point.y-t.y)<=tolerance);
 if(actorsFirst&&unit)return unit;
 if(pin)return pin;
 if(unit)return unit.origin?{...unit.origin,selectedActor:unit}:unit;
 return candidates[0]||null;
}
function terrain(game,point){
 const d=game.trainTest?.design;if(!d?.wildLands||!Number.isFinite(point.x+point.y))return null;
 const x=Math.floor(point.x/terrainSize)*terrainSize,y=Math.floor(point.y/terrainSize)*terrainSize;
 return {id:'inspect-terrain:'+gridId(point.x,point.y,terrainSize),inspection:'terrain',label:'Terrain · '+(d.activeRoom||'Wild Lands'),x:point.x,y:point.y,bounds:{x,y,w:terrainSize,h:terrainSize},readOnly:true,ground:wildLandsGround(d,point.x,point.y),surface:wildLandsSurfaceAt(d,point.x,point.y),override:editedSurface(d,point.x,point.y)??null};
}
export function inspectTarget(game,point,tolerance=6){
 const actor=hitInspectActor(game,point,Math.min(tolerance,8));if(actor)return actor;
 const spawn=spawnTargets(game,point,tolerance).find(t=>Math.hypot(point.x-t.x,point.y-t.y)<=tolerance);
 if(spawn)return {...spawn,inspection:'spawn'};
 if(!(game.liveEditView?.mapZoom<.42)){
  const prop=placementTargets(game,point,undefined,Math.min(tolerance,10))[0];
  if(prop)return {...prop,inspection:'object',readOnly:true};
  const fixed=inspectSceneryTargets(game,point,Math.min(tolerance,10))[0];if(fixed)return {...fixed,inspection:'object',fixedScenery:true,readOnly:true};
 }
 return terrain(game,point);
}
export function refreshInspection(game,target){
 if(!target)return null;
 if(target.inspection==='actor'){
  const a=actors(game).find(a=>String(a.id)===String(target.actorId));return a?actorDescriptor(game,a):{...target,missing:true,hp:null,state:'Not currently loaded',origin:target.originId?getSpawn(game,target.originId):null};
 }
 if(target.inspection==='spawn'){const s=getSpawn(game,target.id);return s?{...s,inspection:'spawn'}:{...target,missing:true};}
 if(target.inspection==='object'){const o=target.fixedScenery?inspectSceneryTargets(game,null,0,target.id)[0]:getPlacement(game,target.id);return o?{...o,inspection:'object',readOnly:true}:{...target,missing:true};}
 if(target.inspection==='terrain')return terrain(game,target);
 return target;
}
export function spawnResizeHandle(target,project){
 if(!target?.radius||target.readOnly)return null;
 return project({x:target.x+target.radius,y:target.y});
}
export function drawSpawnMarkers(ctx,game,project,width,height,selected,unit=null){
 ctx.save();ctx.lineWidth=1.5;ctx.font='bold 11px system-ui';ctx.textBaseline='middle';
 for(const spawn of spawnTargets(game)){
  const center=project(spawn);if(!center)continue;
  const outer=spawn.radius&&project({x:spawn.x+spawn.radius,y:spawn.y});
  const radius=outer?Math.max(3,Math.hypot(center.x-outer.x,center.y-outer.y)):0;
  if(center.x+radius+10<0||center.x-radius-10>width||center.y+radius+10<0||center.y-radius-10>height)continue;
  const active=spawn.id===selected?.id;ctx.strokeStyle=active?'#ffe09b':'#a7efc0';ctx.fillStyle=active?'#ffe09b':'#c0ffd1';
  if(radius){ctx.setLineDash(active?[]:[5,4]);ctx.beginPath();ctx.arc(center.x,center.y,radius,0,Math.PI*2);ctx.stroke();ctx.fillStyle=active?'#f0cc6827':'#73f3b51b';ctx.fill();}
  ctx.setLineDash([]);ctx.fillStyle=active?'#ffe09b':'#b6ffd0';ctx.fillRect(center.x-4,center.y-4,8,8);ctx.strokeStyle='#143426';ctx.strokeRect(center.x-4,center.y-4,8,8);
  if(active){ctx.fillStyle='#182c23';ctx.fillRect(center.x+8,center.y-20,Math.min(290,ctx.measureText(spawn.label).width+12),19);ctx.fillStyle='#ffe09b';ctx.fillText(spawn.label,center.x+14,center.y-10);const handle=spawnResizeHandle(spawn,project);if(handle){ctx.fillRect(handle.x-5,handle.y-5,10,10);ctx.strokeRect(handle.x-5,handle.y-5,10,10);}}
 }
 if(unit?.originId&&!unit.missing){const origin=getSpawn(game,unit.originId),a=project(unit),b=origin&&project(origin);if(a&&b){ctx.strokeStyle='#ffdda4';ctx.setLineDash([5,3]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}}
 ctx.restore();
}
export function inspectionText(target){
 if(!target)return 'Click a living unit, prop, spawn marker or terrain.';
 const lines=[target.label,'ID: '+(target.actorId??target.nativeId??target.id),'World: '+Math.round(target.x)+', '+Math.round(target.y)];
 if(target.inspection==='actor')lines.push('Type: '+target.kind,'HP: '+(target.hp==null?'—':Math.round(target.hp))+(target.maxHp!=null?' / '+Math.round(target.maxHp):''),'State: '+target.state,'Native spawn key: '+(target.nativeKey||'None'),'Editable origin: '+(target.originId||'None (scripted or not supported)'));
 if(target.inspection==='terrain')lines.push('Native biome: '+(target.ground||'Unknown'),'Engine surface: '+(target.surface||'Unknown'),'Edited surface: '+(target.override||'Original'));
 if(target.inspection==='object')lines.push('Type: '+(target.kind||target.category||'Object'),'Inspect only');
 if(target.selectedActor)lines.push('Selected live actor: '+target.selectedActor.label+' · ID '+target.selectedActor.actorId);
 if(target.inspection==='spawn'||target.category==='spawns')lines.push('Shape: '+target.shape,'Count: '+target.count+' (authored)','Type: '+target.type+' (authored)',...(target.radius?['Radius: '+target.radius]:[]));
 if(target.missing)lines.push('No longer loaded; previous identity retained.');
 return lines.join('\n');
}
