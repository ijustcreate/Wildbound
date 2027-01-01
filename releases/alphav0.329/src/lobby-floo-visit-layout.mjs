import {LOBBY_BOARD} from './lobby-board.mjs';
import {LOBBY_FLOOR,LOBBY_CHESS_TABLE,LOBBY_DESK_BELL,LOBBY_TV} from './lobby-geometry.mjs';
import {LOBBY_FIREPLACE_GOAL,LOBBY_FIREPLACE_BODY_HALF_WIDTH,LOBBY_FIREPLACE_FRONT} from './lobby-fireplace-ball.mjs';
import {LOBBY_HOP_FURNITURE} from './lobby-furniture-streak.mjs';
import {hearthBlocks} from './floo-footprint.mjs';

// The same original lobby art is drawn at native expedition scale. This is
// a visitable room in the existing expedition, NOT the game-start lobby.
export const LOBBY_VISIT_ROOM='lobby-floo-visit';
export const LOBBY_VISIT_NAME='The Lobby';
export const LOBBY_VISIT_SCALE=.5;
export const LOBBY_VISIT_BOUNDS=Object.freeze({x:0,y:0,w:520,h:320,left:0,top:0,right:520,bottom:320});
export const LOBBY_VISIT_FLOOR=Object.freeze(Object.fromEntries(Object.entries(LOBBY_FLOOR).map(([k,v])=>[k,v*.5])));
export const LOBBY_VISIT_HEARTH=Object.freeze({id:'lobby',room:LOBBY_VISIT_ROOM,name:LOBBY_VISIT_NAME,x:LOBBY_FIREPLACE_GOAL.x*.5,y:LOBBY_FIREPLACE_GOAL.y*.5,lit:true,
 footprint:{halfWidth:LOBBY_FIREPLACE_BODY_HALF_WIDTH*.5,back:(LOBBY_FIREPLACE_GOAL.y-LOBBY_FLOOR.top)*.5,front:LOBBY_FIREPLACE_FRONT*.5},
 approach:{x:LOBBY_FIREPLACE_GOAL.x*.5,y:LOBBY_FIREPLACE_GOAL.y*.5+14},
 landing:{x:LOBBY_FIREPLACE_GOAL.x*.5,y:LOBBY_FIREPLACE_GOAL.y*.5+18}});
const half=({x,y,w,h})=>({x:x*.5,y:y*.5,w:w*.5,h:h*.5});
export const LOBBY_VISIT_STATION=Object.freeze({x:635*.5,y:165*.5});
export const nearLobbyVisitStation=p=>Math.hypot(p.x-LOBBY_VISIT_STATION.x,p.y-(LOBBY_VISIT_STATION.y+15))<=23;
export const LOBBY_VISIT_BOARD=Object.freeze(half(LOBBY_BOARD));
export const nearLobbyVisitBoard=p=>!!p&&Number.isFinite(p.x+p.y)&&Math.hypot(p.x-Math.max(LOBBY_VISIT_BOARD.x,Math.min(p.x,LOBBY_VISIT_BOARD.x+LOBBY_VISIT_BOARD.w)),p.y-Math.max(LOBBY_VISIT_BOARD.y,Math.min(p.y,LOBBY_VISIT_BOARD.y+LOBBY_VISIT_BOARD.h)))<=22;
export const LOBBY_VISIT_FIXTURES=Object.freeze([
 LOBBY_BOARD,
 {x:593,y:175,w:84,h:11},
 {x:LOBBY_CHESS_TABLE.x-42,y:LOBBY_CHESS_TABLE.y-3,w:84,h:15},
 {x:LOBBY_DESK_BELL.x-29,y:LOBBY_DESK_BELL.y-5,w:58,h:13},
 {x:LOBBY_TV.x,y:LOBBY_TV.y,w:LOBBY_TV.w,h:LOBBY_TV.h},
 ...LOBBY_HOP_FURNITURE,
].map(half));
export function lobbyVisitBlocked(x,y,r=0,from=null){
 const f=LOBBY_VISIT_FLOOR;
 if(!Number.isFinite(x+y)||x-r<f.left||x+r>f.right||y-r<f.top||y+r>f.bottom)return true;
 if(hearthBlocks(LOBBY_VISIT_HEARTH,x,y,r,from))return true;
 return LOBBY_VISIT_FIXTURES.some(b=>Math.hypot(x-Math.max(b.x,Math.min(x,b.x+b.w)),y-Math.max(b.y,Math.min(y,b.y+b.h)))<Math.max(.001,r));
}
export function lobbyVisitReturnKey(p){return p.profileId?'hero:'+p.profileId:'player:'+p.id;}
export function lobbyVisitReturn(t,p){const v=t?.lobbyFlooReturns?.[lobbyVisitReturnKey(p)];return typeof v?.id==='string'&&v.id!=='lobby'?v:null;}
export function rememberLobbyVisitReturn(t,p,from,twilight){(t.lobbyFlooReturns??={})[lobbyVisitReturnKey(p)]={id:from.id,twilight:twilight===true};}
export function forgetLobbyVisitReturn(t,p){if(t.lobbyFlooReturns)delete t.lobbyFlooReturns[lobbyVisitReturnKey(p)];}
