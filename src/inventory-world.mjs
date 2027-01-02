import {canDropRoomLoot,dropRoomLoot} from './room-loot-data.mjs';
import {railwayLootAnchor} from './railway-loot.mjs';
import {dropNothingDesktopItem} from './wildbound-desktop-portal.mjs';
import {EMPRESS_PEARL} from './wildbound-desktop-items.mjs';
import {initializeField} from './field-systems.mjs';

export const canTossBait=(game,p)=>game.phase==='play'&&p.hp>0&&p.fate!=='ghost'&&!p.room&&!p.trainRide&&!p.pirateRide&&
  (!game.trainTest||game.trainTest.design?.wildLands&&!game.trainTest.design.activeRoom);

export const canDropInventoryItem=(game,p)=>p.fate!=='ghost'&&(!p.room||canDropRoomLoot(game,p))&&
  (['play','won','lobby'].includes(game.phase)||game.tvWorld?.players.has(p.id));
export function dropInventoryItem(game,p,type,qty=1,metadata={}){
  if(p.fate==='ghost')return false;
  if(type==='babblefish')metadata={...metadata,babblefishOwner:String(p.profileId??p.id)};
  if(p.nothingDesktop){
    if(type===EMPRESS_PEARL||!Number.isSafeInteger(qty)||qty<1)return false;
    const recovery=initializeField(p).overflow;
    const item=structuredClone({...metadata,type,qty,desktopDropRecovery:true});
    if(!dropNothingDesktopItem(game,p,type,metadata))return false;
    // The inventory caller clears/reduces the source and persists only after
    // this synchronous transfer. The smoke is transient, Recovery is durable.
    recovery.push(item);
    if(p.ui)p.ui.notice='';
    return true;
  }
  if(p.room)return dropRoomLoot(game,p,type,qty,metadata);
  if(game.tvWorld?.players.has(p.id))return game.tvWorld.dropItem(p.id,type,qty,metadata);
  if(game.phase==='lobby'&&game.dropLobbyItem)return game.dropLobbyItem(p,type,qty,metadata);
  const anchor=railwayLootAnchor(game,p);
  return game.dropLoot(anchor?.x??p.x,anchor?.y??p.y,type,qty,p.name+' dropped',true,{...metadata,...anchor,playerDropped:true});
}

export function collectNearbyWorldLoot(game,p,onlyPlayerDrops=false){
  const loot=game.nearbyLoot?.(p);
  if(onlyPlayerDrops)return !!loot?.playerDropped&&game.collect(p,loot);
  if(loot){game.collect(p,loot);return true;}
  const arrow=game.nearbyArrow?.(p);
  if(arrow){game.collectArrow(p,arrow);return true;}
  return false;
}
