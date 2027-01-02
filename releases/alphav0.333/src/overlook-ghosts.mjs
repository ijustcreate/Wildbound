import {overlookMazeFor,nearbyOverlookParts} from './overlook-maze.mjs';
import {creatures} from './definitions.mjs';
import {clearShot} from './navigation.mjs';
import {interruptGhost,tickGhostTrail} from './ghost-ai.mjs';

const STEP=16,R=11,WAKE=480,SLEEP=700,NOTICE=155,REGROW=480;
const homes=[[.23,.18],[.73,.18],[.27,.42],[.76,.46],[.22,.72],[.71,.78]];
const graphs=new WeakMap(),populations=new WeakMap(),d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clock=g=>g.trainTest?.time??g.time??0;
const within=(m,p)=>p.x>m.x+R&&p.x<m.x+m.w-R&&p.y>m.y+R&&p.y<m.y+m.h-R;
const eligible=p=>p.hp>0&&!p.room&&!p.disconnected&&!p.spectator&&!p.unavailable&&p.fate!=='ghost'&&!p.trainRide&&!p.lobbyDisconnected;
const token=m=>`${m.x}:${m.y}`;
// Patrol graph is built once for each authored arrangement. Broken hedges open
// shortcuts to the player but do not make idle spirits leave the original paths.
export function overlookGhostGraph(m){
 let cached=graphs.get(m.parts);if(cached)return cached;
 const nodes=[],byCell=new Map();
 const open=(x,y)=>{if(!within(m,{x,y})||Math.abs(x-m.chest.x)<34&&Math.abs(y-m.chest.y)<25)return false;for(const p of nearbyOverlookParts(m,x,y,R)){const qx=Math.max(p.x,Math.min(x,p.x+p.w)),qy=Math.max(p.y,Math.min(y,p.y+p.h));if((x-qx)**2+(y-qy)**2<R*R)return false;}return true;};
 for(let row=0;row*STEP<m.h;row++)for(let col=0;col*STEP<m.w;col++){const x=m.x+col*STEP+8,y=m.y+row*STEP+8;if(open(x,y)){const n={x,y,col,row,neighbors:[]};nodes.push(n);byCell.set(`${col}:${row}`,n);}}
 for(const n of nodes)for(const [x,y] of [[-1,0],[1,0],[0,-1],[0,1]]){const q=byCell.get(`${n.col+x}:${n.row+y}`);if(q&&open((n.x+q.x)/2,(n.y+q.y)/2))n.neighbors.push(q);}
 const seen=new Set(),components=[];for(const n of nodes){if(seen.has(n))continue;const queue=[n];seen.add(n);for(let i=0;i<queue.length;i++)for(const q of queue[i].neighbors)if(!seen.has(q)){seen.add(q);queue.push(q);}components.push(queue);}
 const path=components.sort((a,b)=>b.length-a.length)[0]||[];
 const nearest=(x,y)=>path.reduce((best,n)=>!best||(n.x-x)**2+(n.y-y)**2<(best.x-x)**2+(best.y-y)**2?n:best,null);
 cached={nodes:path,nearest,homes:homes.map(([x,y])=>nearest(m.x+x*m.w,m.y+y*m.h))};graphs.set(m.parts,cached);return cached;
}
function spawn(g,m,index,node,record){
 const s=creatures.ghost.stats,e={id:g.nextId++,kind:'ghost',skin:'ghost',name:'Overlook Ghost',group:`overlook-spirit-${index}`,overlookGhost:index,overlookGhostMap:token(m),x:node.x,y:node.y,homeX:node.x,homeY:node.y,hp:s.hp,maxHp:s.hp,damage:s.damage,speed:s.speed,state:'idle',faceX:0,faceY:1,step:0,attack:0,cooldown:.7,flash:0,dx:0,dy:0,timer:1,tacticTime:1.6,orbit:1,temperament:'patient'};
 g.configureCreature(e,false);if(record?.hp>0)e.hp=Math.min(record.hp,e.hp);g.enemies.push(e);return e;
}
export function tickOverlookGhostPopulation(g){
 const t=g.trainTest,scene=t?.design?.activeRoom??g.generatedEnvironment,realm=t?.activeTwilightReality??false,now=clock(g),prior=populations.get(g);if(prior?.scene===scene&&prior.realm===realm&&now>=prior.at&&now-prior.at<.4)return;populations.set(g,{scene,realm,at:now});
 const m=overlookMazeFor(g),players=(g.players||[]).filter(eligible);let active=g.enemies.filter(e=>e.overlookGhost!=null&&e.hp>0),remove=null;
 for(const e of active){if(m&&e.overlookGhostMap===token(m)&&players.some(p=>d(p,e)<SLEEP))continue;(remove??=new Set()).add(e);if(m&&e.overlookGhostMap===token(m))(m.state.ghosts??={})[e.overlookGhost]={hp:e.hp};}
 if(remove){g.enemies=g.enemies.filter(e=>!remove.has(e));active=active.filter(e=>!remove.has(e));}
 if(!m||!players.some(p=>p.x>m.x-WAKE&&p.x<m.x+m.w+WAKE&&p.y>m.y-WAKE&&p.y<m.y+m.h+WAKE))return;
 const state=m.state.ghosts||{},graph=overlookGhostGraph(m);
 for(let i=0;i<graph.homes.length;i++){const home=graph.homes[i],record=state[i];if(!home||active.some(e=>e.overlookGhost===i)||record?.defeatedAt!=null&&clock(g)-record.defeatedAt<REGROW||!players.some(p=>d(p,home)<WAKE)||players.some(p=>d(p,home)<56)||g.blocked(home.x,home.y,R))continue;spawn(g,m,i,home,record);}
}
export function recordOverlookGhostDefeat(g,e){const m=e.overlookGhost!=null&&overlookMazeFor(g);if(!m||e.overlookGhostMap!==token(m))return;(m.state.ghosts??={})[e.overlookGhost]={defeatedAt:clock(g)};g.persist?.();}
export function overlookGhostTargets(g,e,targets){if(e.overlookGhost==null)return targets;const m=overlookMazeFor(g);if(!m||e.overlookGhostMap!==token(m))return [];
 // No supernatural radar: an actual nearby corridor sightline wakes the native
 // ghost combat routine. Once obscured, it goes back to its path rather than homing.
 const seen=targets.filter(p=>eligible(p)&&within(m,p)&&d(e,p)<(e.state==='hunt'?210:NOTICE)&&clearShot(g,e,p));if(seen.length)patrol.delete(e);return seen;}
const patrol=new WeakMap();
export function tickOverlookGhostIdle(g,e,dt){if(e.overlookGhost==null||e.hp<=0||e.faction==='ally'||e.state==='snared'||e.frozen>0||e.flash>0||e.hit>0)return false;
 const m=overlookMazeFor(g);if(!m||e.overlookGhostMap!==token(m))return false;const graph=overlookGhostGraph(m);interruptGhost(e);e.state='idle';
 let p=patrol.get(e);if(!p){p={seed:(e.overlookGhost+1)*937,goal:null,previous:null};patrol.set(e,p);}
 if(!p.goal||d(e,p.goal)<.5){const current=p.goal&&d(e,p.goal)<.5?p.goal:graph.nearest(e.x,e.y);if(!current){e.moving=false;tickGhostTrail(e,dt);return true;}
  if(d(e,current)>.5)p.goal=current;else {let choices=current.neighbors.filter(n=>n!==p.previous);if(!choices.length)choices=current.neighbors;p.seed=(Math.imul(1664525,p.seed)+1013904223)>>>0;p.previous=current;p.goal=choices[p.seed%Math.max(1,choices.length)]||null;}}
 if(p.goal){const length=d(e,p.goal),step=Math.min(length,e.speed*.57*dt*(e.rooted>0?.45:1));if(length>0){e.faceX=(p.goal.x-e.x)/length;e.faceY=(p.goal.y-e.y)/length;const moved=g.moveActor(e,e.faceX*step,e.faceY*step,false);if(moved<step*.05){p.goal=null;p.previous=null;}}}
 else e.moving=false;tickGhostTrail(e,dt);return true;
}
