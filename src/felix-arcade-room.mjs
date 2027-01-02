import {nearArcadeFelix,nearArcadeFelixRemains,inspectArcadeFelixRemains,openArcadeFelixDialogue,yieldFelixArcadeResident} from './felix-arcade-resident.mjs';
import {FELIX_ARCADE_ROOM,nearestArcadeCabinet,nearArcadeAirHockey,nearArcadeLeaderboard,nearArcadeSkeeBall,nearestArcadeSkeeBall} from './felix-arcade-layout.mjs';
import {arcadeSkeeBallPrompt,startArcadeSkeeBall,arcadeSkeeBallOwnsPlayer} from './felix-arcade-skeeball.mjs';
import {activeArcadeSeat,nearArcadeSeat,arcadeSeatTaken,sitArcadeChair,nearArcadePrizeBooth} from './felix-arcade-seating.mjs';
import {FELIX_ARCADE_GHOST_MAZE} from './felix-arcade-layout.mjs';
import {expeditionRoom} from './expedition-player-layers.mjs';
import {alleyFlooPrompt,interactFlooHearth} from './diagon-alley.mjs';
import {openFelixAirHockey,joinFelixAirHockey} from './felix-arcade-air-hockey.mjs';
import {openFelixArcadeLeaderboard} from './felix-arcade-leaderboard.mjs';
import {openFelixArcadeCabinet,isFelixArcadeOpen,joinFelixArcadeCabinet} from './felix-arcade-cabinet.mjs';

export const inFelixArcade=(g,p)=>!p.room&&expeditionRoom(g,p)===FELIX_ARCADE_ROOM;
export function felixArcadePrompt(g,p){
 if(!inFelixArcade(g,p)||p.ui||p.hp<=0||p.lobbyDisconnected||isFelixArcadeOpen(p.id))return '';
 if(arcadeSkeeBallOwnsPlayer(g,p))return arcadeSkeeBallPrompt(g,p);
 if(activeArcadeSeat(g,p))return 'PLAY GHOST MAZE / JUMP TO STAND';
 if(nearArcadeSeat(g,p))return arcadeSeatTaken(g,p)?'SEAT OCCUPIED':'SIT ON CHAIR';
 if(nearArcadeFelixRemains(p))return 'INSPECT REMAINS';
 if(nearArcadePrizeBooth(g,p))return 'PRIZE BOOTH';
 const hearth=alleyFlooPrompt(g,p);if(hearth)return hearth;
 if(nearArcadeLeaderboard(p))return 'READ LOCAL HIGH SCORES';
 if(nearArcadeAirHockey(p))return 'PLAY AIR HOCKEY';
 if(nearArcadeSkeeBall(p))return 'PLAY SKEE-BALL';
 const cabinet=nearestArcadeCabinet(p);return cabinet?.playable?'PLAY '+cabinet.title.toUpperCase():nearArcadeFelix(g,p)?'TALK TO FELIX':'';
}
export function interactFelixArcade(g,p){
 if(!inFelixArcade(g,p)||p.ui||p.hp<=0||p.lobbyDisconnected||isFelixArcadeOpen(p.id))return false;
 if(!activeArcadeSeat(g,p)&&nearArcadeSeat(g,p)){yieldFelixArcadeResident(g,p);sitArcadeChair(g,p);return true;}
 const remains=nearArcadeFelixRemains(p);if(remains)return inspectArcadeFelixRemains(g,p,remains);
 if(nearArcadePrizeBooth(g,p)){p.ui={shop:'npc-dialogue',arcadePrizeBooth:true,ownerDevice:p.device,index:0,node:'coming-soon'};p.consumeInput=true;p.interactUsed=true;p.moving=false;p.charge=0;return true;}
 if(interactFlooHearth(g,p))return true;
 if(nearArcadeSkeeBall(p)){yieldFelixArcadeResident(g,p,nearestArcadeSkeeBall(p));return startArcadeSkeeBall(g,p);}
 const board=nearArcadeLeaderboard(p),hockey=nearArcadeAirHockey(p),cabinet=activeArcadeSeat(g,p)?FELIX_ARCADE_GHOST_MAZE:nearestArcadeCabinet(p);
 if(!board&&!hockey&&!cabinet?.playable)return nearArcadeFelix(g,p)?openArcadeFelixDialogue(g,p):false;
 if(p.spectator||p.device?.startsWith('net:'))return false;
 yieldFelixArcadeResident(g,p,cabinet);
 if(hockey){const joined=joinFelixAirHockey(g,p);if(joined){if(joined==='next')g.message?.('Join the next Air Hockey game.');return true;}}
 if(cabinet?.playable&&!hockey&&!board){const joined=joinFelixArcadeCabinet(g,p,cabinet.id);if(joined){if(joined==='next')g.message?.('This game is in progress. Join the next game when it returns to the title.');else if(joined==='busy')g.message?.('This is a one-player game. Try again when the cabinet is free.');return true;}}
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
