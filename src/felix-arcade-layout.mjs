import {LOBBY_FLOOR} from './lobby-geometry.mjs';

// The original lobby authors its furniture in doubled world units. Half every
// measurement for the expedition scale (the Explorer is also half lobby size).
export const FELIX_ARCADE_ROOM='felix-arcade';
export const FELIX_ARCADE_NAME="Felix’s Arcade";
export const FELIX_ARCADE_SCALE=.5;
export const FELIX_ARCADE_BOUNDS=Object.freeze({x:0,y:0,w:520,h:320,left:0,top:0,right:520,bottom:320});
export const FELIX_ARCADE_FLOOR=Object.freeze(Object.fromEntries(Object.entries(LOBBY_FLOOR).map(([k,v])=>[k,v*FELIX_ARCADE_SCALE])));

// The source lobby's fireplace center is (262,113). Arcades have a dedicated
// hearth with the same clearance by the back wall, and four safe landings.
export const FELIX_ARCADE_HEARTH=Object.freeze({id:FELIX_ARCADE_ROOM,room:FELIX_ARCADE_ROOM,name:FELIX_ARCADE_NAME,
 x:68,y:57,lit:true,approach:Object.freeze({x:68,y:62}),landing:Object.freeze({x:68,y:88})});

export const FELIX_ARCADE_GAME_TITLES=Object.freeze({'midnight-hunt':'Midnight Hunt','star-runner':'Star Runner','crystal-stack':'Crystal Stack','ironwood-siege':'Ironwood Siege','underhold':'Underhold','burrow-blitz':'Burrow Blitz','bubble-burrow':'Bubble Burrow','frog-crossing':'Frog Crossing','wilds-duel':'Wilds Duel','wildbound-rally':'Wildbound Rally','prize-claw':'Prize Claw'});
const cab=(id,theme,x,y,dir=0,playable=false)=>Object.freeze({kind:'cabinet',id,theme,x,y,dir,playable,title:FELIX_ARCADE_GAME_TITLES[id]});
export const FELIX_ARCADE_CABINETS=Object.freeze([
 cab('star-runner','star',157,79,0,true),
 cab('midnight-hunt','night',260,98,0,true),
 cab('crystal-stack','circuit',360,79,0,true),cab('ironwood-siege','moss',432,79,0,true),
 cab('burrow-blitz','race',37,150,7,true),cab('bubble-burrow','ice',35,212,6,true),
 cab('underhold','treasure',481,146,1,true),cab('frog-crossing','moss',485,213,2,true),
 cab('wilds-duel','moss',136,274,5,true),cab('wildbound-rally','race',208,274,4,true),cab('prize-claw','ice',379,274,3,true),
]);
export const FELIX_ARCADE_PRIMARY=FELIX_ARCADE_CABINETS.find(c=>c.id==='midnight-hunt');
export const FELIX_ARCADE_FURNITURE=Object.freeze([
 {id:'counter',kind:'counter',x:428,y:270,hx:28,hy:10},
 {id:'counter-stool',kind:'stool',x:428,y:292,hx:7,hy:5},
 {id:'air-hockey',kind:'air-hockey',x:140,y:180,hx:29,hy:14},
 {id:'left-chair',kind:'stool',x:100,y:216,hx:7,hy:5},
 {id:'right-table',kind:'cocktail',x:370,y:186,hx:20,hy:12},
 {id:'right-chair',kind:'stool',x:401,y:186,hx:7,hy:5},
 {id:'vending',kind:'vending',x:474,y:69,hx:11,hy:8},
 {id:'bench',kind:'bench',x:60,y:275,hx:25,hy:9},
].map(Object.freeze));
export const FELIX_ARCADE_DECOR=Object.freeze([
 {x:111,y:118,w:298,h:32},{x:233,y:145,w:54,h:94},
 {x:79,y:229,w:362,h:25},
]);
export const arcadeCabinetForward=c=>({x:-Math.sin(c.dir*Math.PI/4),y:Math.cos(c.dir*Math.PI/4)});
export function arcadeCabinetFootprint(c){
 // The height map uses a .57 y projection. Width remains 29 native pixels;
 // depth is 21 native pixels before squash. Collision follows the base, not
 // the taller top plate and bezel (players can pass behind).
 const a=c.dir*Math.PI/4,absSin=Math.abs(Math.sin(a)),absCos=Math.abs(Math.cos(a));
 return {hx:14.5*absCos+10.5*absSin,hy:(14.5*absSin+10.5*absCos)*.57};
}
export function arcadeCabinetAccess(c){
 const f=arcadeCabinetForward(c),distance=(c.dir%2?28:22);
 return {x:c.x+Math.round(f.x*distance),y:c.y+Math.round(f.y*distance)};
}
function intrusion(x,y,r,b){
 const dx=Math.abs(x-b.x)-b.hx,dy=Math.abs(y-b.y)-b.hy;
 return Math.max(0,r-(Math.hypot(Math.max(0,dx),Math.max(0,dy))+Math.min(Math.max(dx,dy),0)));
}
const boxes=Object.freeze([...FELIX_ARCADE_CABINETS.map(c=>({...c,...arcadeCabinetFootprint(c)})),...FELIX_ARCADE_FURNITURE]);
export const arcadeFixtureBoxes=()=>boxes;
export function felixArcadeBlocked(x,y,radius=0,from){
 const r=Math.max(0,Number(radius)||0),floor=FELIX_ARCADE_FLOOR;
 if(!Number.isFinite(x+y)||x-r<floor.left||x+r>floor.right||y-r<floor.top||y+r>floor.bottom)return true;
 // Same native Floo footprint as floo-footprint.mjs: rear wall and jambs
 // are solid; the center opening is walkable at a player's radius.
 const h=FELIX_ARCADE_HEARTH,dx=Math.abs(x-h.x),dy=y-h.y;
 const hearth=dx<24+r&&dy>-36-r&&dy<1+r&&(dy<-22+r||dx>17-r);
 const next=boxes.map(p=>intrusion(x,y,r,p));next.push(hearth?1:0);
 if(next.every(v=>v<=1e-6))return false;
 if(!Number.isFinite(from?.x+from?.y))return true;
 const old=boxes.map(p=>intrusion(from.x,from.y,r,p));
 const odx=Math.abs(from.x-h.x),ody=from.y-h.y;
 old.push(odx<24+r&&ody>-36-r&&ody<1+r&&(ody<-22+r||odx>17-r)?1:0);
 // Allow separating steps from a fixture on a stale embedded save;
 // never allow entering a new footprint.
 return !(next.every((v,i)=>v<=old[i]+1e-6)&&next.some((v,i)=>v<old[i]-1e-6));
}
export function nearestArcadeCabinet(p,{range=32}={}){
 if(!p||p.hp<=0||p.room||p.ui||p.lobbyDisconnected||p.jumpHeight>3)return null;
 let best=null,bestDistance=range;
 for(const c of FELIX_ARCADE_CABINETS){
  const a=arcadeCabinetAccess(c),d=Math.hypot(p.x-a.x,p.y-a.y);
  // The controls are in front. No obscured interaction through the cabinet
  // back or side, even on split screen. Other cabinets are decorative.
  const f=arcadeCabinetForward(c),dot=(p.x-c.x)*f.x+(p.y-c.y)*f.y;
  if(d<bestDistance&&dot>=12){best=c;bestDistance=d;}
 }
 return best;
}

export const FELIX_ARCADE_AIR_HOCKEY=FELIX_ARCADE_FURNITURE.find(o=>o.id==='air-hockey');
export function nearArcadeAirHockey(p){
 const t=FELIX_ARCADE_AIR_HOCKEY;
 if(!p||p.hp<=0||p.room||p.ui||p.lobbyDisconnected||p.jumpHeight>3)return false;
 const dx=Math.abs(p.x-t.x),dy=Math.abs(p.y-t.y);
 // Edge clearance: accessible from either end or from front/back.
 return Math.hypot(Math.max(0,dx-t.hx),Math.max(0,dy-t.hy))<=18 && (dx>=t.hx||dy>=t.hy);
}
