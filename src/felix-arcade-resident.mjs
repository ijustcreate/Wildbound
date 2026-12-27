import {FELIX_ARCADE_ROOM,FELIX_ARCADE_CABINETS,FELIX_ARCADE_FURNITURE,arcadeCabinetAccess,nearestArcadeCabinet,felixArcadeBlocked} from './felix-arcade-layout.mjs';
import {activeArcadeSeat,arcadeSeatPose} from './felix-arcade-seating.mjs';
import {expeditionRoom} from './expedition-player-layers.mjs';
import {createResidentNavigation} from './resident-navigation.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {ITEMS} from './items.mjs';

const residents=new WeakMap();
const chair=FELIX_ARCADE_FURNITURE.find(o=>o.id==='right-chair');
const chairAccess={x:chair.x+21,y:chair.y,story:0};
const games=['star-runner','wildbound-rally','crystal-stack','burrow-blitz','sky-squadron','midnight-hunt','wilds-duel'].map(id=>FELIX_ARCADE_CABINETS.find(c=>c.id===id));
const navigation=createResidentNavigation({width:812,height:320,hasStory:s=>s===0,transferGoals:()=>[],spacing:6,alternativeReach:16});
const collision=(_story,x,y,r)=>felixArcadeBlocked(x,y,r);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const roomPeers=g=>(g.players||[]).filter(p=>!p.room&&p.hp>0&&!p.lobbyDisconnected&&expeditionRoom(g,p)===FELIX_ARCADE_ROOM);
const stand=a=>Object.assign(a,{moving:false,walking:false,moveSpeed:0,movementGait:'idle',arcadeFelixPlaying:false,arcadeFelixDozing:false});
const face=(a,b)=>{const len=distance(a,b)||1;a.faceX=(b.x-a.x)/len;a.faceY=(b.y-a.y)/len;};
const away=[{x:242,y:118,story:0},{x:230,y:224,story:0},{x:310,y:112,story:0},{x:392,y:236,story:0},{x:280,y:210,story:0},{x:82,y:230,story:0}];
export const FELIX_ARCADE_REMAINS=Object.freeze([{x:464,y:247,id:'folded'},{x:480,y:235,id:'slumped'}].map(Object.freeze));
export function arcadeFelixResident(g){
 const key=g.trainTest;if(!key)return null;
 if(!residents.has(key)){
  residents.set(key,{id:'arcade-felix-resident',npcId:'arcade-felix-resident',kind:'player',sprite:'explorer-teal',name:'Felix',x:242,y:118,story:0,radius:7,speed:45,hp:100,faceX:0,faceY:1,step:0,arcadeFelix:true,appearance:{...DEFAULT_APPEARANCE,heightLevel:'3',face:'classic',skin:'#c68d65',eyeColor:'#483223',hair:'crop',hairColor:'#322923',facialHair:'fullbeard',facialHairColor:'#40352c',shirt:'#5d4357',pants:'#383637',shoes:'#68472e'},equipment:ITEMS.neff_beanie_olive?{head:'neff_beanie_olive'}:{},phase:'wander',timer:1,gameIndex:0,rounds:0,waypoint:0});
 }
 return residents.get(key);
}
function chooseAway(a,peers){
 let best=null,score=-Infinity;
 for(const p of away){let s=Math.min(100,...peers.map(q=>distance(p,q)))-distance(p,a)*.18;if(s>score&&distance(p,a)>19){best=p;score=s;}}
 return best||away[0];
}
export function yieldFelixArcadeResident(g,p,cabinet){
 const a=arcadeFelixResident(g);if(!a)return;
 if(distance(a,p)<48||cabinet&&a.cabinet===cabinet.id||a.phase==='sleeping'&&distance(p,chairAccess)<50){
  stand(a);a.phase='yield';a.timer=1.8;a.cabinet=null;a.target=chooseAway(a,roomPeers(g));
 }
}
function cabinetTarget(c){const point=arcadeCabinetAccess(c);const len=distance(c,point);return {x:point.x+(c.x-point.x)*3/len,y:point.y+(c.y-point.y)*3/len,story:0};}
function nextGame(a,peers){
 for(let i=0;i<games.length;i++){const c=games[a.gameIndex++%games.length],target=cabinetTarget(c);if(peers.every(p=>distance(p,target)>39)){a.phase='walk-game';a.cabinet=c.id;a.target=target;return;}}
 a.phase='yield';a.target=chooseAway(a,peers);a.timer=2;
}
export function tickFelixArcadeResident(g,dt){
 const a=arcadeFelixResident(g);if(!a)return;
 const peers=roomPeers(g),traffic=peers.map(p=>({x:p.x,y:p.y,story:0,radius:8}));
 const talking=peers.find(p=>p.ui?.arcadeFelix);
 if(talking){stand(a);face(a,talking);return;}
 dt=Math.max(0,Math.min(.05,dt));a.timer-=dt;
 const occupied=a.cabinet&&peers.some(p=>distance(p,cabinetTarget(games.find(c=>c.id===a.cabinet)))<39);
 if((a.phase==='playing'||a.phase==='walk-game')&&occupied){yieldFelixArcadeResident(g,peers.find(p=>distance(p,cabinetTarget(games.find(c=>c.id===a.cabinet)))<39),games.find(c=>c.id===a.cabinet));}
 if(['walk-chair','sleeping'].includes(a.phase)&&peers.some(p=>activeArcadeSeat(g,p)||distance(p,chairAccess)<36)){
  stand(a);a.phase='yield';a.timer=2;a.target=chooseAway(a,peers);
 }
 if(a.phase==='playing'){
  stand(a);a.arcadeFelixPlaying=true;face(a,games.find(c=>c.id===a.cabinet));
  if(a.timer<=0){a.rounds++;a.phase='wander';a.timer=.6;a.cabinet=null;a.arcadeFelixPlaying=false;}
  return;
 }
 if(a.phase==='sleeping'){stand(a);a.arcadeFelixDozing=true;if(a.timer<=0){a.rounds=0;a.phase='wander';a.timer=.5;a.arcadeFelixDozing=false;}return;}
 if(a.phase==='wander'){
  stand(a);if(a.timer>0)return;
  if(a.rounds>=2&&peers.every(p=>!activeArcadeSeat(g,p)&&distance(p,chairAccess)>36)){a.phase='walk-chair';a.target=chairAccess;}
  else nextGame(a,peers);
 }
 if(!a.target)return;
 const arrived=navigation.walk(a,a.target,dt,collision,traffic);
 if(arrived){
  stand(a);
  if(a.phase==='walk-game'&&distance(a,a.target)<8){a.phase='playing';a.timer=12;face(a,games.find(c=>c.id===a.cabinet));a.arcadeFelixPlaying=true;}
  else if(a.phase==='walk-chair'&&distance(a,chairAccess)<8){a.phase='sleeping';a.timer=18;a.arcadeFelixDozing=true;}
  else {a.phase='wander';a.timer=1;a.cabinet=null;}
 }
}
export function arcadeFelixRenderActor(g,size){const a=arcadeFelixResident(g);return a?.phase==='sleeping'?arcadeSeatPose(a,size):a?.phase==='playing'?{...a,animationAction:'idle'}:a;}
export function nearArcadeFelix(g,p){const a=arcadeFelixResident(g);return !!a&&distance(a,p)<=27;}
export function nearArcadeFelixRemains(p){
 const remains=FELIX_ARCADE_REMAINS.filter(o=>distance(o,p)<=22).sort((a,b)=>distance(a,p)-distance(b,p))[0];
 if(!remains)return undefined;
 const cabinet=nearestArcadeCabinet(p);
 return cabinet&&distance(arcadeCabinetAccess(cabinet),p)<=distance(remains,p)?undefined:remains;
}
const lines={
 hello:['You came through the fire? Ha! I haven’t seen a new face in a very long time. I’m Felix. Pick a game if you like. I’ll make room.',['arrival','floo','games','visitors']],
 arrival:['I came in expecting to play a game for a little while. Then I couldn’t find the way home. The fire just turned blue when I touched it. It never takes me anywhere.',['floo','time','construct']],
 floo:['That fireplace works for you, doesn’t it? I stood there for hours. Maybe the world knows the difference between you and me. I don’t want you to get stuck here on my account.',['help','construct','games']],
 help:['Try the fire whenever you want to leave. You have a way out, and I hope you keep it. If you find another way through someday, come tell me. For now, I’m all right.',['time','games']],
 inspect:['Oh. You found them. They came through here once, too. We played together. They looked for every way out. None worked for them either. But that was a long time ago.',['visitors','time','construct']],
 visitors:['Only a handful of people have ever found this place. Those two tried all kinds of things to leave. I still remember them arguing over whose turn it was. You’re the first visitor I’ve seen in ages.',['time','floo','construct']],
 time:['Time doesn’t work the same in here. I sleep in that little chair, wake up, and the games are still running. I can’t tell whether a week or a thousand years has passed.',['construct','games','floo']],
 construct:['Every thing is a construct. The prizes, the fire, the games, maybe even the chair. I wonder what the person on the other side sees when I move. I know what I feel, though. That has to count for something.',['games','help','time']],
 games:['I’ve had a lot of practice. But the best part of an arcade was never the high score. It was watching someone else discover the game. Go on, I’ll yield the machine.',['arrival','visitors','construct']]
};
const labels={arrival:'How did you get here?',floo:'Why can’t you use the fire?',help:'Can I help you find a way out?',inspect:'Who were they?',visitors:'Has anyone else come through?',time:'How long have you been here?',construct:'What do you mean, a construct?',games:'What do you do here?'};
export function openArcadeFelixDialogue(g,p,remains=false){
 const a=arcadeFelixResident(g);if(!a)return false;
 stand(a);a.phase='wander';a.timer=2;a.cabinet=null;face(a,p);
 p.ui={shop:'npc-dialogue',arcadeFelix:true,ownerDevice:p.device,index:0,node:remains?'inspect':'hello'};p.consumeInput=true;p.interactUsed=true;p.moving=false;p.charge=0;return true;
}
export function arcadeFelixDialogueView(g,p){
 const a=arcadeFelixResident(g);if(!p.ui?.arcadeFelix||!a)return null;
 const [text,choices]=lines[p.ui.node]||lines.hello;
 return {title:'Felix',npc:a,text,choices:[...choices.map(id=>({label:labels[id],action:'felix:'+id})),{label:'See you around.',action:'close'}]};
}
export function arcadeFelixDialogueAction(g,p,action){
 if(!p.ui?.arcadeFelix)return false;
 if(p.ui.ownerDevice!==p.device)return true;
 const choices=arcadeFelixDialogueView(g,p)?.choices||[];
 if(action==='use')action=choices[p.ui.index||0]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(['next','down','up','prev'].includes(action)){p.ui.index=((p.ui.index||0)+(['up','prev'].includes(action)?-1:1)+choices.length)%choices.length;return true;}
 if(choices.some(c=>c.action===action)&&action?.startsWith('felix:')){p.ui.node=action.slice(6);p.ui.index=0;}
 return true;
}
