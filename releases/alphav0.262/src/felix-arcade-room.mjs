import {FELIX_ARCADE_ROOM,nearestArcadeCabinet} from './felix-arcade-layout.mjs';
import {expeditionRoom} from './expedition-player-layers.mjs';
import {alleyFlooPrompt,interactFlooHearth} from './diagon-alley.mjs';
import {openFelixArcadeCabinet,isFelixArcadeOpen} from './felix-arcade-cabinet.mjs';

export const inFelixArcade=(g,p)=>expeditionRoom(g,p)===FELIX_ARCADE_ROOM;
export function felixArcadePrompt(g,p){
 if(!inFelixArcade(g,p)||p.ui||p.hp<=0||p.lobbyDisconnected||isFelixArcadeOpen(p.id))return '';
 const hearth=alleyFlooPrompt(g,p);if(hearth)return hearth;
 return nearestArcadeCabinet(p)?.playable?'PLAY MIDNIGHT HUNT':'';
}
export function interactFelixArcade(g,p){
 if(!inFelixArcade(g,p)||p.ui||p.hp<=0||p.lobbyDisconnected||isFelixArcadeOpen(p.id))return false;
 if(interactFlooHearth(g,p))return true;
 if(!nearestArcadeCabinet(p)?.playable||p.spectator||p.device?.startsWith('net:'))return false;
 if(isFelixArcadeOpen()){
  // The physical machine has one player slot. A second local player keeps
  // their character and controller; nobody hijacks another player's run.
  g.message?.('Someone is already playing Midnight Hunt.');return true;
 }
 const controllerIndex=p.device?.startsWith('pad:')?Number(p.device.slice(4)):undefined;
 p.moving=false;p.walking=false;p.charge=0;p.consumeInput=true;p.interactUsed=true;
 const opened=openFelixArcadeCabinet({game:g,playerId:p.id,controllerIndex,onClose:()=>{
  p.consumeInput=true;p.interactUsed=true;p.moving=false;p.walking=false;
 }});
 if(!opened)g.message?.('Midnight Hunt cabinet is not available right now.');
 return true;
}
export const arcadeExplorerOccupied=(p)=>isFelixArcadeOpen(p.id);
