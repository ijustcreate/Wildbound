import {FELIX_ARCADE_FURNITURE,FELIX_ARCADE_ROOM,felixArcadeBlocked} from './felix-arcade-layout.mjs';
import {expeditionRoom} from './expedition-player-layers.mjs';
import {TRAIN_SEATED_PELVIS_HEIGHT} from './train-clips.mjs';
const chair=FELIX_ARCADE_FURNITURE.find(o=>o.id==='right-chair'),counter=FELIX_ARCADE_FURNITURE.find(o=>o.id==='counter');
const records=new WeakMap();
const onFoot=(g,p)=>!p.room&&expeditionRoom(g,p)===FELIX_ARCADE_ROOM&&p.hp>0&&!p.lobbyDisconnected&&!p.spectator&&!p.device?.startsWith('net:')&&!p.trainRide&&!p.vehicleId&&!p.broomMount&&!p.wingHover&&!p.jumpHeight&&!p.dashTime&&!p.stun&&!p.frozen&&!p.sleeping;
export function activeArcadeSeat(g,p){const r=records.get(p);if(!r)return null;if(onFoot(g,p)&&Math.hypot(p.x-r.x,p.y-r.y)<2)return chair;records.delete(p);return null;}
export function nearArcadeSeat(g,p){return onFoot(g,p)&&!p.ui&&p.x>=chair.x+chair.hx&&p.x<=chair.x+chair.hx+21&&Math.abs(p.y-chair.y)<=13&&!felixArcadeBlocked(p.x,p.y,7);}
export const arcadeSeatTaken=(g,p)=>(g.players||[]).some(q=>q!==p&&activeArcadeSeat(g,q));
export function sitArcadeChair(g,p){if(!nearArcadeSeat(g,p)||arcadeSeatTaken(g,p))return false;records.set(p,{x:p.x,y:p.y});Object.assign(p,{faceX:-1,faceY:0,moving:false,walking:false,moveSpeed:0,movementGait:'idle',attack:0,charge:0,blocking:false,bowAiming:false,consumeInput:true,interactUsed:true});for(const key of ['queuedAttack','swordStrike','swordFacing','swordDash','swordChargeAim','playerFrame','poseTime','locomotionTransition'])delete p[key];return true;}
export function tickArcadeSeat(g,p,input,jump){if(!activeArcadeSeat(g,p))return false;if(jump||Math.hypot(input.x||0,input.y||0)>.2||input.attack||input.dodge){records.delete(p);if(jump){p.jumpHeld=true;return true;}return false;}return true;}
export function arcadeSeatPose(p,size){return {...p,x:chair.x,y:chair.y-10+TRAIN_SEATED_PELVIS_HEIGHT*size/48,faceX:-1,faceY:0,animationAction:'train_sit',moving:false,step:0};}
export function nearArcadePrizeBooth(g,p){return onFoot(g,p)&&!p.ui&&p.y>=counter.y+counter.hy&&p.y<=counter.y+counter.hy+20&&Math.abs(p.x-counter.x)<=counter.hx&&!felixArcadeBlocked(p.x,p.y,7);}
