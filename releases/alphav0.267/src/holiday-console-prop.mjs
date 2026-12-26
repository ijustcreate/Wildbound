import {drawLobbyTelevision} from './lobby-tv.mjs';
import {drawLobbyController} from './lobby-controller-art.mjs';
import {currentExpeditionRoom} from './expedition-player-layers.mjs';

export const POCKET_CONTROLLER_OFFSETS=[-39,39];
export const pocketRoom=g=>`${currentExpeditionRoom(g)||'surface'}:${g.players?.[0]?.room||'world'}`;
export const pocketController=(station,slot)=>({x:station.x+POCKET_CONTROLLER_OFFSETS[slot],y:station.y+21});

export function pocketConsoleSubject(g,visible){
 const station=g.pocketConsole;
 return station&&station.room===pocketRoom(g)&&visible(station,125)?{station,depth:station.y+21}:null;
}

export function drawPocketConsole(c,station){
 c.save();c.translate(Math.round(station.x),Math.round(station.y));c.scale(.64,.64);
 drawLobbyTelevision(c,{started:false},{x:0,y:0});
 for(const [slot,x]of POCKET_CONTROLLER_OFFSETS.entries()){
  const grip=x/.64;c.strokeStyle='#493844';c.lineWidth=2;c.beginPath();c.moveTo(slot?10:-10,28);c.lineTo(grip*.55,44);c.lineTo(grip,34);c.stroke();
  drawLobbyController(c,grip,34,slot);
 }
 c.restore();
}
