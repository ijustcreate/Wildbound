import {GREYHAVEN_CRYSTAL,GREYHAVEN_CRYSTAL_ROOM} from './greyhaven-crystal-site.mjs';
import {hogwartsLocalPoint,hogwartsWorldPoint} from './hogwarts-coordinates.mjs';
import {drawHogwartsCrystalFortune} from './hogwarts-crystal-fortunes.mjs';
import {DIVINATION_TOWER_MAP,HOGWARTS_DIVINATION_ROOM,divinationTowerWalkable} from './hogwarts-divination-room.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {isCharmed} from './succubus-charm.mjs';
import {TRAIN_SEATED_PELVIS_HEIGHT} from './train-clips.mjs';

const {tables,furniture}=DIVINATION_TOWER_MAP;
const seats=[...tables.flatMap(table=>table.chairs),furniture.wingback];
const crystals=[...tables,furniture.readingTable];
const fixtures=[
  ...seats.map(seat=>({seat,label:seat.upholstered?'Sit on chair':'Sit on pouffe',reach:30})),
  ...crystals.map(crystal=>({crystal,label:'Read the crystal ball',reach:40})),
];
const choices=[{label:'Read another fortune',action:'read-again'},{label:'Step away',action:'close'}];
const sessions=new WeakMap();
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const roomActive=g=>g.trainTest?.design.activeRoom===HOGWARTS_DIVINATION_ROOM;
const greyhavenActive=g=>g.trainTest?.design?.activeRoom===GREYHAVEN_CRYSTAL_ROOM;
const onFoot=p=>p.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.swimming&&!p.broomMount&&!p.wingHover&&
  !(p.jumpHeight>0)&&!(p.jumpVelocity>0)&&!(p.dashTime>0)&&!(p.stun>0)&&!(p.frozen>0)&&!(p.sleeping>0)&&
  !isCharmed(p)&&!p.controlledFollowerId;

function session(g){
  if(!sessions.has(g.trainTest))sessions.set(g.trainTest,{occupied:new WeakMap(),litUntil:new Map(),previous:new WeakMap()});
  return sessions.get(g.trainTest);
}

export function activeDivinationSeat(g,p){
  const occupants=sessions.get(g.trainTest)?.occupied,record=occupants?.get(p);
  if(!record)return null;
  if(roomActive(g)&&onFoot(p)&&distance(p,record.park)<2)return record.seat;
  occupants.delete(p);
  return null;
}

export function nearbyDivinationFixture(g,p){
  if(!roomActive(g)||p.ui||!onFoot(p))return null;
  const at=hogwartsLocalPoint(p),seat=activeDivinationSeat(g,p);
  if(seat)return {stand:true,label:'Stand up',distance:-1};
  if(!divinationTowerWalkable(at.x,at.y,6))return null;
  let nearest=null;
  for(const fixture of fixtures){
    const gap=distance(at,fixture.seat||fixture.crystal);
    if(gap>fixture.reach||gap>=(nearest?.distance??Infinity))continue;
    const busy=fixture.seat&&g.players.some(other=>other!==p&&activeDivinationSeat(g,other)===fixture.seat);
    nearest={...fixture,distance:gap,label:busy?'Seat occupied':fixture.label,busy};
  }
  return nearest;
}

export function nearbyGreyhavenCrystal(g,p){
 if(!greyhavenActive(g)||p.ui||!onFoot(p))return null;
 const gap=distance(p,GREYHAVEN_CRYSTAL);
 return gap<=40?{crystal:GREYHAVEN_CRYSTAL,label:'Read the crystal ball',reach:40,distance:gap}:null;
}

function standUp(g,p){
  sessions.get(g.trainTest)?.occupied.delete(p);
  p.consumeInput=true;
}

export function tickDivinationSeat(g,p,input,use,jump){
  if(!activeDivinationSeat(g,p))return false;
  if(use||jump){standUp(g,p);return true;}
  if(Math.hypot(input.x||0,input.y||0)>.2){standUp(g,p);return false;}
  return true;
}

export function divinationSeatedSubject(p,seat){
  const faceX=seat.upholstered?-Math.sin(seat.side*.44):-seat.side;
  const faceY=seat.upholstered?Math.cos(seat.side*.44):-.45;
  const at=hogwartsWorldPoint(seat),lift=TRAIN_SEATED_PELVIS_HEIGHT*PLAYER_RENDER_SIZE/48;
  const actor={...p,x:at.x,y:at.y-seat.cushionHeight+lift,faceX,faceY,animationAction:'train_sit',moving:false,step:0};
  return {actor,seated:true,depth:seat.y+seat.ry+.1};
}

function readFortune(g,p,crystal){
  const state=session(g),u=p.ui;
  u.fortune=drawHogwartsCrystalFortune(g.random,state.previous.get(p));
  u.revision=(u.revision??0)+1;
  state.previous.set(p,u.fortune);
  state.litUntil.set(crystal.id,g.trainTest.time+1.8);
  const greyhaven=crystal===GREYHAVEN_CRYSTAL;
  g.onSound?.('hogwartsSpark',{...(greyhaven?crystal:hogwartsWorldPoint(crystal)),hogwartsRoom:greyhaven?GREYHAVEN_CRYSTAL_ROOM:HOGWARTS_DIVINATION_ROOM});
}

export function interactDivinationFixture(g,p,feature){
  const {stand,busy,seat,crystal}=feature;
  p.consumeInput=true;
  if(stand)standUp(g,p);
  else if(busy)return true;
  else if(seat){
    session(g).occupied.set(p,{seat,park:{x:p.x,y:p.y}});
    Object.assign(p,{moving:false,walking:false,moveSpeed:0,movementGait:'idle',locomotionTransition:null,
      charge:0,bowAiming:false,bowAimBlend:undefined,blocking:false});
    delete p.playerFrame;
    delete p.poseTime;
  }else{
    p.ui={shop:'npc-dialogue',ownerDevice:p.device,npcId:crystal.id,hogwartsCrystal:crystal.id,index:0};
    readFortune(g,p,crystal);
  }
  return true;
}

function readingCrystal(g,p){
  if(!p.ui?.hogwartsCrystal||!onFoot(p)||p.ui.ownerDevice!==p.device)return null;
  if(greyhavenActive(g))return p.ui.hogwartsCrystal===GREYHAVEN_CRYSTAL.id&&distance(p,GREYHAVEN_CRYSTAL)<=45?GREYHAVEN_CRYSTAL:null;
  if(!roomActive(g))return null;
  const at=hogwartsLocalPoint(p);
  return crystals.find(crystal=>crystal.id===p.ui.hogwartsCrystal&&distance(crystal,at)<=45)||null;
}

export function divinationCrystalActive(g,id){
  const here=id===GREYHAVEN_CRYSTAL.id?greyhavenActive(g):roomActive(g);
  return here&&(g.players.some(p=>p.ui?.hogwartsCrystal===id&&readingCrystal(g,p))||
    (sessions.get(g.trainTest)?.litUntil.get(id)??-Infinity)>g.trainTest.time);
}

export const validDivinationCrystalReading=(g,p)=>Boolean(readingCrystal(g,p));

export const divinationCrystalDialogue=p=>({npc:{name:'Crystal Ball'},title:'Crystal gazing',text:p.ui.fortune,choices});

export function divinationCrystalAction(g,p,action){
  const u=p.ui,crystal=readingCrystal(g,p);
  if(!crystal||action==='close'){p.ui=null;p.consumeInput=true;return true;}
  if(['next','prev','up','down'].includes(action)){
    u.index=(u.index+1)%choices.length;
    return true;
  }
  if(action==='use')action=choices[u.index]?.action;
  if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
  if(action==='read-again')readFortune(g,p,crystal);
  if(action==='close'){p.ui=null;p.consumeInput=true;}
  return true;
}
