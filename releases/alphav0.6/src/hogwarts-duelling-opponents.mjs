import {DEFAULT_APPEARANCE} from './appearance.mjs';

const uniform=Object.freeze({chest:'hogwarts_student_robes',pants:'hogwarts_trousers',feet:'hogwarts_shoes',hand1:'alley_ashwood_wand'});

function wandDuelist(profile,appearance,scarf){
 return Object.freeze({sprite:'player',...profile,
  appearance:Object.freeze({...DEFAULT_APPEARANCE,...appearance}),
  equipment:Object.freeze({...uniform,back:`hogwarts_scarf_${scarf}`}),
 });
}

export const DUELLING_PRACTICE_TIERS=Object.freeze([
 Object.freeze({id:'brassback',tier:1,name:'Brassback Beetle',kind:'beetle',hp:42,damage:6,speed:43,
  pattern:'Read the beetle’s short windup, then strike from the side.'}),
 Object.freeze({id:'reed-wing',tier:2,name:'Reed-wing Bat',kind:'bat',hp:55,damage:8,speed:72,
  pattern:'Move across the flight path when the bat hangs in the air.'}),
 Object.freeze({id:'tangle-tusk',tier:3,name:'Tangle-tusk Boar',kind:'boar',hp:88,damage:10,speed:62,
  pattern:'Step clear of the charge and cast while the boar digs in its heels.'}),
 Object.freeze({id:'slate-maw',tier:4,name:'Slate-maw Crawler',kind:'cave_monster',hp:112,damage:13,speed:57,
  pattern:'Watch where the crawler crouches, make room for its pounce, then counter.'}),
 wandDuelist({id:'fenwick',tier:5,name:'Aster Fenwick',kind:'skeleton_wizard',hp:138,damage:15,speed:65,
  pattern:'Move across Aster’s line of fire, then cast between bolts.'},
  {skin:'#aa765c',hair:'sidepart',hairColor:'#402d35',eyeColor:'#50807a',shirt:'#51466c',build:'slim'},'blue'),
]);

export const DUELLING_RIVALS=Object.freeze([
 wandDuelist({id:'corvin',name:'Rowan Corvin',kind:'skeleton_wizard',hp:105,damage:11,speed:62,
  pattern:'Rowan uses straight bolts to keep the center lane clear.'},
  {skin:'#805743',hair:'curls',hairColor:'#35262c',eyeColor:'#9e7142',shirt:'#654851'},'red'),
 wandDuelist({id:'thistle',name:'Briar Thistle',kind:'water_elemental',hp:115,damage:12,speed:57,
  pattern:'Briar sends cold shots across the ring. Leave room to step sideways.'},
  {skin:'#bf9275',hair:'long',hairColor:'#796055',eyeColor:'#55866c',shirt:'#3a574e'},'green'),
 wandDuelist({id:'ashdown',name:'Pip Ashdown',kind:'fire_elemental',hp:106,damage:14,speed:68,
  pattern:'Pip’s fire spells come quickly. Change direction when the wand comes up.'},
  {skin:'#d2a27a',hair:'spikes',hairColor:'#8d552e',eyeColor:'#4c5e78',shirt:'#784a41'},'red'),
 wandDuelist({id:'rill',name:'Mina Rill',kind:'water_elemental',hp:132,damage:15,speed:67,
  pattern:'Mina moves into range quickly and fires bolts that can slow your retreat.'},
  {skin:'#9f6852',hair:'braids',hairColor:'#292b3b',eyeColor:'#547f82',shirt:'#525467'},'blue'),
 wandDuelist({id:'vale',name:'Orla Vale',kind:'fire_elemental',hp:135,damage:16,speed:62,
  pattern:'Orla has the stamina for a long match. Keep moving after each exchange.'},
  {skin:'#70483d',hair:'crop',hairColor:'#3b2930',eyeColor:'#8b6948',shirt:'#5e5245'},'green'),
 wandDuelist({id:'inkwood',name:'Ellis Inkwood',kind:'skeleton_wizard',hp:156,damage:16,speed:74,
  pattern:'Ellis closes the distance between bolts. Keep an open route around the ring.'},
  {skin:'#c09277',hair:'waves',hairColor:'#53362e',eyeColor:'#4b7471',shirt:'#514459'},'blue'),
]);

const opponentsById=new Map([...DUELLING_PRACTICE_TIERS,...DUELLING_RIVALS].map(profile=>[profile.id,profile]));

export function duellingOpponent(definitionOrId,{id,x,y,group='hogwarts-duelling'}={}){
 const profile=opponentsById.get(definitionOrId?.id??definitionOrId);
 if(!profile||id==null||!Number.isFinite(x)||!Number.isFinite(y))return null;
 const {kind,name,hp,damage,speed,sprite,appearance,equipment}=profile;
 return {
  id,duellingOpponent:profile.id,kind,skin:kind,name,group,x,y,homeX:x,homeY:y,
  hp,maxHp:hp,damage,speed,faction:'enemy',state:'hunt',aggro:true,
  moving:false,faceX:-1,faceY:0,step:0,attack:0,cooldown:1,flash:0,dx:0,dy:0,
  timer:0,tacticTime:1.6,orbit:1,temperament:'patient',
  ...(sprite&&{sprite,appearance:{...appearance},equipment:{...equipment}}),
 };
}
