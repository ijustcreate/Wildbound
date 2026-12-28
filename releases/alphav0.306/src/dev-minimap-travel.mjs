import {togetherParty} from './party-travel.mjs';
import {validRecoveryPoint} from './safe-recovery.mjs';
import {clearPirateRide} from './pirate-ship.mjs';
import {wakeFromBed} from './house-living.mjs';
import {clearSwordPolish} from './sword-charge-state.mjs';
import {spellTransition} from './portal-transition.mjs';
import {currentExpeditionRoom,expeditionPlayers} from './expedition-player-layers.mjs';
import {switchAlleyLayer} from './diagon-alley.mjs';
import {planWildGroundArrivals,placeWildTraveler} from './wrong-turn-travel.mjs';
import {switchWildLandsLayer,WILD_LANDS_GATES} from './wild-lands-world.mjs';
import {RAILWAY_SERVICES,withRailService} from './railway-dual-service.mjs';
import {syncStationAssets} from './railway-station.mjs';

function groundArrivals(game,target,party){
  const candidates=[target];
  for(let r=24;r<=240;r+=24)for(let i=0;i<12;i++){
    const angle=i*Math.PI/6;
    candidates.push({x:target.x+Math.cos(angle)*r,y:target.y+Math.sin(angle)*r});
  }
  const positions=[];
  for(const player of party){
    const point=candidates.find(p=>positions.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=20)&&validRecoveryPoint(game,{...player,room:null},p));
    if(!point)return null;
    positions.push(point);
  }
  return positions;
}

function placeGroundTraveler(player,position){
  wakeFromBed(player);
  clearPirateRide(player);
  clearSwordPolish(player);
  Object.assign(player,{x:position.x,y:position.y,room:null,ui:null,consumeInput:true,moving:false,
    dx:0,dy:0,swimming:false,diveDepth:0,groundHeight:0,jumpHeight:0,jumpVelocity:0,jumpHeld:false,
    charge:0,attack:0,dashTime:0,dashRecovery:0,dashGhosts:[],wingHover:false});
}

export function travelFromDevMinimap(game,target){
 if(togetherParty(game)){game.message?.('Switch to Dynamic before developer teleporting.');return false;}
  const party=expeditionPlayers(game),train=game.trainTest;
  if(game.remoteAuthoritative||!party.length||!['play','won'].includes(game.phase))return false;
  if(party.some(p=>p.ui?.carry||p.vehicleId||p.broomMount||p.controlledFollowerId)){
    game.message?.('Put away any carried item and leave mounts or companion control before moving the party.');
    return false;
  }
  const room=target.room||null;
  const positions=train?planWildGroundArrivals(game,room,target,party,384):groundArrivals(game,target,party);
  if(!positions){game.message?.('No clear landing near that minimap point.');return false;}
  if(train){
    if(currentExpeditionRoom(game)==='diagon'&&room!=='diagon')switchAlleyLayer(game,null);
    switchWildLandsLayer(game,room);
    if(room&&!train.wildLandsReturn){
      const gate=WILD_LANDS_GATES.find(site=>site.id===room);
      if(gate)train.wildLandsReturn=gate;
    }
    for(const service of RAILWAY_SERVICES)withRailService(train,service,state=>{
      if(party.some(p=>p.id===state.driver))state.driver=null;
    });
    train.wildLandsOverview=false;
    syncStationAssets(game);
  }
  for(const [i,p] of party.entries()){
    if(train)placeWildTraveler(game,p,{position:positions[i]});
    else placeGroundTraveler(p,positions[i]);
    for(const key of ['roomX','roomY','redwoodTier','redwoodFall','animationAction','queuedAttack'])delete p[key];
    p.previousInput={};
  }
  spellTransition(game,party);
  game.persist?.();
  return true;
}
