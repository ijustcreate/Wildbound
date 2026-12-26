import {FELIX_ARCADE_ROOM,nearestArcadeCabinet,nearArcadeAirHockey,nearArcadeLeaderboard} from './felix-arcade-layout.mjs';
import {expeditionRoom} from './expedition-player-layers.mjs';
import {alleyFlooPrompt,interactFlooHearth} from './diagon-alley.mjs';
import {openFelixAirHockey} from './felix-arcade-air-hockey.mjs';
import {openFelixArcadeLeaderboard} from './felix-arcade-leaderboard.mjs';
import {openFelixArcadeCabinet,isFelixArcadeOpen} from './felix-arcade-cabinet.mjs';

export const inFelixArcade=(g,p)=>!p.room&&expeditionRoom(g,p)===FELIX_ARCADE_ROOM;
export function felixArcadePrompt(g,p){
 if(!inFelixArcade(g,p)||p.ui||p.hp<=0||p.lobbyDisconnected||isFelixArcadeOpen(p.id))return '';
 const hearth=alleyFlooPrompt(g,p);if(hearth)return hearth;
 if(nearArcadeLeaderboard(p))return 'READ LOCAL HIGH SCORES';
 if(nearArcadeAirHockey(p))return 'PLAY AIR HOCKEY';
 const cabinet=nearestArcadeCabinet(p);return cabinet?.playable?'PLAY '+cabinet.title.toUpperCase():'';
}
export function interactFelixArcade(g,p){
 if(!inFelixArcade(g,p)||p.ui||p.hp<=0||p.lobbyDisconnected||isFelixArcadeOpen(p.id))return false;
 if(interactFlooHearth(g,p))return true;
 const board=nearArcadeLeaderboard(p),hockey=nearArcadeAirHockey(p),cabinet=nearestArcadeCabinet(p);
 if((!board&&!hockey&&!cabinet?.playable)||p.spectator||p.device?.startsWith('net:'))return false;
 if(isFelixArcadeOpen()){
  // The physical machine has one player slot. A second local player keeps
  // their character and controller; nobody hijacks another player's run.
  g.message?.('Someone is already playing an arcade cabinet.');return true;
 }
 const controllerIndex=p.device?.startsWith('pad:')?Number(p.device.slice(4)):undefined;
 p.moving=false;p.walking=false;p.charge=0;p.consumeInput=true;p.interactUsed=true;
 const open=board?openFelixArcadeLeaderboard:hockey?openFelixAirHockey:openFelixArcadeCabinet;
 const opened=open({game:g,playerId:p.id,controllerIndex,gameId:cabinet?.id,onClose:()=>{
  p.consumeInput=true;p.interactUsed=true;p.moving=false;p.walking=false;
 }});
 if(!opened)g.message?.((board?'Local records':hockey?'Air Hockey':cabinet.title)+' is not available right now.');
 return true;
}
export const arcadeExplorerOccupied=(p)=>isFelixArcadeOpen(p.id);
