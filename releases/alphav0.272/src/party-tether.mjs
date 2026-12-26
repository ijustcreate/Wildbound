import {cameraSettings} from './multiplayer-camera.mjs';
import {multiplayerViewMode} from './multiplayer-view-setting.mjs';
import {expeditionPlayers,expeditionSceneFor} from './expedition-player-layers.mjs';
import {playCameraZoom} from './render-settings.mjs';

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const living=p=>p&&!(p.hp<=0)&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const sceneOf=(g,p)=>expeditionSceneFor(g,p)+'|'+(p.room||'world')+'|'+(p.mapleWest?'west':'east')+'|'+(p.pirateRide?.level==='hold'?'hold':'surface')+'|'+(p.trainRide?'train':'outside')+'|'+(p.northernAquarium||p.northernTunnel?'aquarium':'world');
export function partyTetherEnabled(game){return multiplayerViewMode()==='together'&&expeditionPlayers(game).filter(living).length>1;}

// Camera units, not physical pixels. The same minimum zoom and padding used
// by cameraFit determine how far a party may spread. This keeps both axes
// independently scrollable and avoids a circular invisible wall.
export function partyTetherSpan(players,viewport={},settings=cameraSettings()){
 const zoom=Math.min(settings.minZoom,playCameraZoom(players)),padding=Math.max(0,settings.padding||0);
 const width=Math.max(1,Number(viewport.w)||640),height=Math.max(1,Number(viewport.h)||360);
 return {x:Math.max(16,width/zoom-2*padding),y:Math.max(16,height/zoom-2*padding)};
}
export function axisTetherLimits(others,current,span){
 if(!others.length)return [-Infinity,Infinity];
 const min=Math.min(...others),max=Math.max(...others);
 // Let players walk back into range after resizing or enabling together mode
 // while spread out; never make an already-separated party unable to regroup.
 const previous=Math.max(span,Math.max(max,current)-Math.min(min,current));
 return [Math.min(current,max-previous),Math.max(current,min+previous)];
}
export function partyTetherLimits(game,actor,settings){
 if(!partyTetherEnabled(game)||!living(actor))return null;
 const party=expeditionPlayers(game).filter(living);if(!party.includes(actor)||actor.room)return null;
 const peers=party.filter(p=>p!==actor&&sceneOf(game,p)===sceneOf(game,actor));
 if(!peers.length)return null;
 const span=partyTetherSpan([actor,...peers],game.multiplayerViewBounds,settings);
 return {x:axisTetherLimits(peers.map(p=>p.x),actor.x,span.x),y:axisTetherLimits(peers.map(p=>p.y),actor.y,span.y)};
}
export const tetherCoordinate=(limits,axis,value)=>limits?clamp(value,...limits[axis]):value;

// Some scripted movement writes positions without invoking Game.moveActor
// (knockback, companion pounce, floating platforms, specialised crawl routes).
// Reconcile ordinary on-foot positions after the simulation, but never move
// train/pirate/vehicle passengers independently of their rigid carrier or touch
// an actual scene change. Common movement already uses a per-step limit.
export function withPartyTether(game,callback){
 if(!partyTetherEnabled(game))return callback();
 const party=expeditionPlayers(game).filter(living),before=new Map(party.map(p=>[p,{x:p.x,y:p.y,scene:sceneOf(game,p)}]));
 try{return callback();}finally{
  const settings=cameraSettings();
  const viewport=game.multiplayerViewBounds;
  const stable=expeditionPlayers(game).filter(p=>living(p)&&before.has(p)&&before.get(p).scene===sceneOf(game,p));
  const byScene=new Map();for(const p of stable){const scene=sceneOf(game,p);if(!byScene.has(scene))byScene.set(scene,[]);byScene.get(scene).push(p);}
  for(const players of byScene.values()){
   if(players.length<2)continue;
   const allowed=partyTetherSpan(players,viewport,settings),original=players.map(p=>before.get(p));
   for(const axis of ['x','y']){
    const prevSpan=Math.max(...original.map(p=>p[axis]))-Math.min(...original.map(p=>p[axis])),cap=Math.max(allowed[axis],prevSpan);
    let actual=Math.max(...players.map(p=>p[axis]))-Math.min(...players.map(p=>p[axis]));
    if(actual<=cap+.0001)continue;
    // Move only the ordinary character whose direct motion worsened the span.
    // Restore a legal coordinate without dragging a stationary peer.
    const moving=players.filter(p=>!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId).sort((a,b)=>Math.abs(b[axis]-before.get(b)[axis])-Math.abs(a[axis]-before.get(a)[axis]));
    for(const p of moving){const other=players.filter(q=>q!==p).map(q=>q[axis]),old=before.get(p)[axis],min=Math.min(...other),max=Math.max(...other);
     const target=clamp(p[axis],Math.min(old,max-cap),Math.max(old,min+cap));
     if(Math.abs(target-p[axis])>.0001){p[axis]=target;if(axis==='x')p.slideX=0;else p.slideY=0;}
     actual=Math.max(...players.map(q=>q[axis]))-Math.min(...players.map(q=>q[axis]));if(actual<=cap+.0001)break;
    }
   }
  }
 }
}
