import {skyCabinetAppearance} from './felix-arcade-sky-theme.mjs';
import {LOBBY_FLOOR} from './lobby-geometry.mjs';
import {hearthIntrusion} from './floo-footprint.mjs';

// The original lobby authors its furniture in doubled world units. Half every
// measurement for the expedition scale (the Explorer is also half lobby size).
export const FELIX_ARCADE_ROOM='felix-arcade';
export const FELIX_ARCADE_NAME="Felix’s Arcade";
export const FELIX_ARCADE_SCALE=.5;
// Retain the original room exactly; the east annex is part of the same
// world layer. The opening connects two distinct rectangular floor plans.
export const FELIX_ARCADE_MAIN_BOUNDS=Object.freeze({x:0,y:0,w:520,h:320,left:0,top:0,right:520,bottom:320});
export const FELIX_ARCADE_BOUNDS=Object.freeze({x:0,y:0,w:852,h:320,left:0,top:0,right:852,bottom:320});
export const FELIX_ARCADE_ANNEX=Object.freeze({left:540,top:34,right:844,bottom:310});
export const FELIX_ARCADE_DOORWAY=Object.freeze({left:501,top:78,right:550,bottom:132});
export const FELIX_ARCADE_FLOOR=Object.freeze(Object.fromEntries(Object.entries(LOBBY_FLOOR).map(([k,v])=>[k,v*FELIX_ARCADE_SCALE])));

// The source lobby's fireplace center is (262,113). Arcades have a dedicated
// hearth with the same clearance by the back wall, and four safe landings.
export const FELIX_ARCADE_HEARTH=Object.freeze({id:FELIX_ARCADE_ROOM,room:FELIX_ARCADE_ROOM,name:FELIX_ARCADE_NAME,
 x:68,y:57,lit:true,footprint:Object.freeze({halfWidth:24,back:36,front:5}),approach:Object.freeze({x:68,y:70}),landing:Object.freeze({x:68,y:88})});

export const FELIX_ARCADE_GAME_TITLES=Object.freeze({'midnight-hunt':'Midnight Hunt','star-runner':'Star Runner','crystal-stack':'Crystal Stack','ironwood-siege':'Ironwood Siege','underhold':'Underhold','burrow-blitz':'Burrow Blitz','bubble-burrow':'Bubble Burrow','frog-crossing':'Frog Crossing','wilds-duel':'Wilds Duel','wildbound-rally':'Wildbound Rally','prize-claw':'Prize Claw','air-hockey':'Air Hockey','ghost-maze':'Ghost Maze','sky-squadron':'Dragon Riders','ember-vanguard':'Ember Vanguard','wildwest-pinball':'Wild West Pinball','jungle-temple-pinball':'Jungle Temple Pinball','skee-ball':'Skee-Ball','legendary-frontier':'Legendary Frontier','arcade-chess':'Chess'});
const cab=(id,theme,x,y,dir=0,playable=false)=>Object.freeze({kind:'cabinet',id,theme,x,y,dir,playable,title:FELIX_ARCADE_GAME_TITLES[id]});
export const FELIX_ARCADE_CABINETS=Object.freeze([
 cab('star-runner','star',124,72,0,true),
 cab('midnight-hunt','night',176,72,0,true),
 cab('crystal-stack','circuit',400,294,4,true),cab('ironwood-siege','moss',330,294,4,true),
 cab('burrow-blitz','burrow',27,150,7,true),cab('bubble-burrow','bubble',27,212,7,true),
 cab('underhold','treasure',493,146,1,true),cab('frog-crossing','frog',493,213,1,true),
 cab('wilds-duel','duel',120,294,4,true),cab('arcade-chess','moss',190,294,4,true),cab('wildbound-rally','race',405,72,0,true),cab('sky-squadron','ice',462,72,0,true),cab('prize-claw','claw',340,72,0,true),
 cab('ember-vanguard','moss',594,300,4,true),cab('legendary-frontier','treasure',662,300,4,true),
]);
export const FELIX_ARCADE_PRIMARY=FELIX_ARCADE_CABINETS.find(c=>c.id==='midnight-hunt');
export const FELIX_ARCADE_FURNITURE=Object.freeze([
 {id:'counter',kind:'counter',x:484,y:272,hx:28,hy:10},
 {id:'counter-stool',kind:'stool',x:498,y:242,hx:7,hy:5},
 {id:'air-hockey',kind:'air-hockey',x:140,y:180,hx:29,hy:14},
 {id:'ghost-maze',kind:'cocktail',theme:'star',title:'Ghost Maze',playable:true,x:370,y:186,hx:20,hy:12},
 {id:'right-chair',kind:'stool',x:401,y:186,hx:7,hy:5},
 {id:'bench',kind:'bench',residentBed:true,x:38,y:301,hx:25,hy:9},
 {id:'leaderboard',kind:'leaderboard',x:766,y:36,hx:62,hy:3},
 {id:'wildwest-pinball',kind:'pinball',title:'Wild West Pinball',theme:'treasure',playable:true,x:601,y:100,hx:22,hy:34},
 {id:'jungle-temple-pinball',kind:'pinball',title:'Jungle Temple Pinball',theme:'moss',playable:true,x:646,y:100,hx:22,hy:34},
 {id:'skee-ball',kind:'skee-ball',title:'Skee-Ball',theme:'race',playable:true,x:735,y:158,hx:34,hy:62},
 {id:'skee-ball-2',kind:'skee-ball',title:'Skee-Ball',theme:'race',playable:true,x:805,y:158,hx:34,hy:62},
].map(Object.freeze));
export const FELIX_ARCADE_FELIX_BED=FELIX_ARCADE_FURNITURE.find(o=>o.residentBed);
export const FELIX_ARCADE_DECOR=Object.freeze([
 {x:83,y:92,w:354,h:48},{x:83,y:150,w:354,h:48},
 {x:83,y:208,w:354,h:48},
]);
export const arcadeCabinetForward=c=>({x:-Math.sin(c.dir*Math.PI/4),y:Math.cos(c.dir*Math.PI/4)});
export function arcadeCabinetFootprint(c){
 // The height map uses a .57 y projection. Width remains 29 native pixels;
 // depth is 21 native pixels before squash. Collision follows the base, not
 // the taller top plate and bezel (players can pass behind).
 if(c.kind==='cocktail'||c.kind==='pinball'||c.kind==='skee-ball')return {hx:c.hx,hy:c.hy};
 const a=c.dir*Math.PI/4,absSin=Math.abs(Math.sin(a)),absCos=Math.abs(Math.cos(a));
 return {hx:14.5*absCos+10.5*absSin,hy:(14.5*absSin+10.5*absCos)*.57};
}
export function arcadeCabinetAccess(c){
 if(c.kind==='cocktail'||c.kind==='pinball'||c.kind==='skee-ball')return {x:c.x,y:c.y+c.hy+12};
 const f=arcadeCabinetForward(c),distance=(c.dir%2?28:22);
 return {x:c.x+Math.round(f.x*distance),y:c.y+Math.round(f.y*distance)};
}
function intrusion(x,y,r,b){
 const dx=Math.abs(x-b.x)-b.hx,dy=Math.abs(y-b.y)-b.hy;
 return Math.max(0,r-(Math.hypot(Math.max(0,dx),Math.max(0,dy))+Math.min(Math.max(dx,dy),0)));
}
const boxes=Object.freeze([...FELIX_ARCADE_CABINETS.map(c=>({...c,...arcadeCabinetFootprint(c)})),...FELIX_ARCADE_FURNITURE]);
export const arcadeFixtureBoxes=()=>boxes;
const FLOOR_RECTS=Object.freeze([FELIX_ARCADE_FLOOR,FELIX_ARCADE_DOORWAY,FELIX_ARCADE_ANNEX]);
const contains=(r,x,y)=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
// Test the true union rather than each room separately, so a player can
// cross the threshold without catching on the former exterior wall. Sample
// every 22.5 degrees at the actor boundary and the exact rectangle corners.
export function inWalkableArcadeFloor(x,y,r=0){
 if(!Number.isFinite(x+y)||!FLOOR_RECTS.some(f=>contains(f,x,y)))return false;
 if(r<=0)return true;
 if(FLOOR_RECTS.some(f=>x-r>=f.left&&x+r<=f.right&&y-r>=f.top&&y+r<=f.bottom))return true;
 for(let i=0;i<16;i++){const a=i*Math.PI/8;if(!FLOOR_RECTS.some(f=>contains(f,x+r*Math.cos(a),y+r*Math.sin(a))))return false;}
 // The two wall notches at each side of the threshold are concave. The
 // radius may not cross their inner corners, even between sample angles.
 for(const p of [[FELIX_ARCADE_FLOOR.right,FELIX_ARCADE_DOORWAY.top],[FELIX_ARCADE_FLOOR.right,FELIX_ARCADE_DOORWAY.bottom],[FELIX_ARCADE_ANNEX.left,FELIX_ARCADE_DOORWAY.top],[FELIX_ARCADE_ANNEX.left,FELIX_ARCADE_DOORWAY.bottom]])if(Math.hypot(x-p[0],y-p[1])<r-1e-6)return false;
 return true;
}
export function felixArcadeBlocked(x,y,radius=0,from){
 const r=Math.max(0,Number(radius)||0);
 if(!inWalkableArcadeFloor(x,y,r))return true;
 const h=FELIX_ARCADE_HEARTH;
 const next=boxes.map(p=>intrusion(x,y,r,p));next.push(hearthIntrusion(h,x,y,r));
 if(next.every(v=>v<=1e-6))return false;
 if(!Number.isFinite(from?.x+from?.y))return true;
 const old=boxes.map(p=>intrusion(from.x,from.y,r,p));
 old.push(hearthIntrusion(h,from.x,from.y,r));
 // Allow separating steps from a fixture on a stale embedded save;
 // never allow entering a new footprint.
 return !(next.every((v,i)=>v<=old[i]+1e-6)&&next.some((v,i)=>v<old[i]-1e-6));
}
export function nearestArcadeCabinet(p,{range=32}={}){
 if(!p||p.hp<=0||p.room||p.ui||p.lobbyDisconnected||p.jumpHeight>3)return null;
 let best=null,bestDistance=range;
 for(const c of [...FELIX_ARCADE_CABINETS,FELIX_ARCADE_GHOST_MAZE,...FELIX_ARCADE_FURNITURE.filter(o=>o.kind==='pinball')]){
  if(c.kind==='cocktail'){
   const dx=Math.abs(p.x-c.x),dy=Math.abs(p.y-c.y),distance=Math.hypot(Math.max(0,dx-c.hx),Math.max(0,dy-c.hy));
   if(distance<Math.min(18,bestDistance)&&(dx>=c.hx||dy>=c.hy)){best=c;bestDistance=distance;}continue;
  }
  const a=arcadeCabinetAccess(c),d=Math.hypot(p.x-a.x,p.y-a.y);
  if(c.kind==='pinball'){if(d<Math.min(22,bestDistance)&&p.y>=c.y+c.hy){best=c;bestDistance=d;}continue;}
  // The controls are in front. No obscured interaction through the cabinet
  // back or side, even on split screen. Other cabinets are decorative.
  const f=arcadeCabinetForward(c),dot=(p.x-c.x)*f.x+(p.y-c.y)*f.y;
  if(d<bestDistance&&dot>=12){best=c;bestDistance=d;}
 }
 return skyCabinetAppearance(best);
}

export const FELIX_ARCADE_GHOST_MAZE=FELIX_ARCADE_FURNITURE.find(o=>o.id==='ghost-maze');
export const FELIX_ARCADE_AIR_HOCKEY=FELIX_ARCADE_FURNITURE.find(o=>o.id==='air-hockey');
export function nearArcadeAirHockey(p){
 const t=FELIX_ARCADE_AIR_HOCKEY;
 if(!p||p.hp<=0||p.room||p.ui||p.lobbyDisconnected||p.jumpHeight>3)return false;
 const dx=Math.abs(p.x-t.x),dy=Math.abs(p.y-t.y);
 // Edge clearance: accessible from either end or from front/back.
 return Math.hypot(Math.max(0,dx-t.hx),Math.max(0,dy-t.hy))<=18 && (dx>=t.hx||dy>=t.hy);
}

// The public slate is mounted on the rear wall, with front-facing interaction
// only. No remote activation through another
// cabinet, and no floor support across the open center.
export const FELIX_ARCADE_LEADERBOARD=FELIX_ARCADE_FURNITURE.find(o=>o.id==='leaderboard');
export function nearArcadeLeaderboard(p){
 const t=FELIX_ARCADE_LEADERBOARD;
 if(!p||p.hp<=0||p.room||p.ui||p.lobbyDisconnected||p.jumpHeight>3||p.spectator||p.device?.startsWith('net:'))return false;
 const dx=Math.abs(p.x-t.x),dy=p.y-t.y;
 return dy>=t.hy&&dx<=t.hx-4&&dy<=t.hy+36;
}

export const FELIX_ARCADE_SKEEBALL_LANES=Object.freeze(FELIX_ARCADE_FURNITURE.filter(o=>o.kind==='skee-ball'));
export const FELIX_ARCADE_SKEEBALL=FELIX_ARCADE_SKEEBALL_LANES[0];
export function nearestArcadeSkeeBall(p){
 if(!p||p.hp<=0||p.room||p.ui||p.lobbyDisconnected||p.jumpHeight>3||p.spectator||p.device?.startsWith('net:'))return false;
 return FELIX_ARCADE_SKEEBALL_LANES.find(t=>{const a=arcadeCabinetAccess(t);return p.y>=t.y+t.hy&&Math.hypot(p.x-a.x,p.y-a.y)<20;})||null;
}
export function nearArcadeSkeeBall(p){return !!nearestArcadeSkeeBall(p);}
