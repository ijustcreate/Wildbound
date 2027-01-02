// A separate original adult fantasy humanoid costume on the actual human rig.
// No retired Ashwing ID; the first Succubus remains its own renderer/model.
import {defaultSuccubusMotion,succubusVisualActor} from './succubus-motion.mjs';
import {drawPlayer,facingIndex,validateMotion,upgradePlayerMotion} from './player-motion.mjs';
import {SUCCUBUS_EQUIPMENT} from './items.mjs';
export function defaultSuccubusHumanoidMotion(){const m=defaultSuccubusMotion();m.name='Velvet Succubus / adult human winged rig';m.type='succubus_humanoid';
 Object.assign(m.palette,{head:'#e9b49c',headShade:'#b67874',body:'#783a55',bodyShade:'#492a42',arms:'#e9b49c',armShade:'#b67874',legs:'#3e263e',legShade:'#2b2036'});
 m.appendagePalette={ink:'#312239',base:'#75456e',dark:'#49314f',light:'#ba789b',bone:'#d89cbd'};return m;}
export const succubusHumanoidMotion=defaultSuccubusHumanoidMotion();
export function replaceSuccubusHumanoidMotion(m){if(m?.type!=='succubus_humanoid'||!validateMotion(m,defaultSuccubusHumanoidMotion()))throw Error('Invalid Velvet Succubus');Object.assign(succubusHumanoidMotion,upgradePlayerMotion(m));}
export function succubusHumanoidVisualActor(a,time=0,m=succubusHumanoidMotion){const d=facingIndex(a.faceX,a.faceY),front=d===0||d===1||d===7;
 const actor=succubusVisualActor(a,time,m);
 actor.appearance={skin:'#e9b49c',shirt:'#783a55',pants:'#3e263e',shoes:'#37243b',hair:'long',hairColor:'#793f63',face:'elf',build:'slim',eyeColor:'#b8e7d5',...a.appearance};
 actor.equipment={...SUCCUBUS_EQUIPMENT,...a.equipment,neck:front?'charm':null};actor.succubusHumanoidNative=true;if(!a.animationAction&&!a.attack&&!a.succubusAttack&&a.hp>0&&!(a.frozen>0)&&a.state!=='snared'&&(a.wingHover||a.jumpHeight>1)){actor.animationAction='fly';delete actor.playerFrame;delete actor.poseTime;}return actor;}
export function drawSuccubusHumanoid(c,a,time,m=succubusHumanoidMotion,pose=null){return drawPlayer(c,succubusHumanoidVisualActor(a,time,m),time,m,pose);}
