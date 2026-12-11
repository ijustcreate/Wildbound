import {give,ITEMS} from './items.mjs';
import {clearShot,navigateEnemy} from './navigation.mjs';
import {REEDWATCH_GEAR,REEDWATCH_OUTFITS} from './reedwatch-gear.mjs';
import {REEDWATCH_CAST,REEDWATCH_TROOPER,REEDWATCH_WARDS,inReedwatch,reedwatchActive,reedwatchArenaAt} from './reedwatch-layout.mjs';

const quest=g=>g.trainTest.reedwatch??={wards:0};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const availableOnFoot=p=>p.hp>0&&!p.room&&!p.swimming&&!p.underBridge&&!p.trainRide&&!p.vehicleId&&
 !p.pirateRide&&!p.broomMount&&!p.wingHover&&!p.unavailable&&!p.disconnected;
const available=p=>availableOnFoot(p)&&(p.jumpHeight||0)<8;
const leave={label:'Leave',action:'close'};
const title='The Lanterns Went Under';
export const REEDWATCH_REWARD='reedwatch_ward_lantern';

const lines={
 talia:'The mill bell rang last night. We took the bell down years ago. Light the first ward on the boardwalk and tell the lookout I sent you.',
 archer:'There is a jammed ward lantern past the old mill. Say the word and I will cut it loose.',
 spirit:'I kept the flame while they raised the gate. I can still hear it ringing under the water.',
 ventress:'Watch my feet. Dodge sideways when I lunge, and step clear when I draw both blades back.',
 daka:'The dead remember light. Once the spirit shows you where she stood, my ember can burn in the last ward.',
 talzin:'Bring me the ward stone when the armored dead falls. Its return will quiet the shrine.',
 merrin:'Someone is walking under the mill. Light the second ward and I can show you her trail.',
 aktropaw:'We raised the sentry to stand watch. When the stone split, it forgot the hand that summoned it.',
 klothow:'Three flames. One each for the path, the drowned, and the return.',
 lakesis:'I know the woman by the mill. She waited out here all night when the water rose.',
};

export function reedwatchResidents(t){
 if(!reedwatchActive(t))return [];
 const q=t.reedwatch;
 return REEDWATCH_CAST.filter(a=>a.id!=='spirit'||(q?.wards>=2&&!q.complete));
}

function target(g,p){
 const t=g.trainTest;
 if(!reedwatchActive(t)||!available(p)||!inReedwatch(p.x,p.y,30))return null;
 const q=t.reedwatch;
 const ward=q?.started&&q.wards<3?REEDWATCH_WARDS[q.wards]:null;
 if(ward&&distance(p,ward)<30)return {ward:true};
 return reedwatchResidents(t).reduce((best,a)=>distance(p,a)<(best?distance(p,best):47)?a:best,null);
}

export function reedwatchPrompt(g,p){
 const at=target(g,p);
 return at?.ward?'LIGHT WARD LANTERN':at?'TALK TO '+at.name.toUpperCase():'';
}

function notice(g,text){
 const t=g.trainTest;t.notice=text;t.noticeUntil=t.time+5;
}

function update(g,text,cue,p){
 notice(g,text);if(cue)g.onSound?.(cue,p);
 g.persist?.();
}

export function interactReedwatch(g,p){
 const at=target(g,p);
 if(!at)return false;
 if(at.ward){
  const q=quest(g);
  if(q.wards===1&&!q.archerReady)notice(g,'Ask the lookout to free this lantern first.');
  else if(q.wards===2&&!q.ember)notice(g,'The last ward needs Old Daka’s ember.');
  else{
   q.wards++;
   update(g,q.wards===3?'3/3 wards lit · The Night Trooper stirs.':q.wards===2?
    '2/3 wards lit · Find Merrin by the mill.':'1/3 wards lit · Talk to the lookout.','loot',p);
  }
  return true;
 }
 p.ui={shop:'npc-dialogue',reedwatch:at.id,npcId:'reedwatch:'+at.id,ownerDevice:p.device,index:0};
 p.consumeInput=true;p.moving=false;p.charge=0;
 return true;
}

export function reedwatchDialogue(g,p){
 const ui=p.ui,t=g.trainTest,q=t?.reedwatch??{wards:0};
 const npc=ui?.ownerDevice===p.device&&available(p)&&reedwatchResidents(t).find(a=>a.id===ui.reedwatch&&distance(p,a)<58);
 if(!npc)return {text:'The shrine is out of earshot.',choices:[leave]};
 let text=lines[npc.id],choice;
 switch(npc.id){
  case 'talia':
   if(!q.started)choice={label:'Investigate the flooded shrine',action:'start'};
   else text=q.complete?'Listen. The bell is quiet again.':'Follow the boardwalk. Look for the lamp posts.';
   break;
  case 'archer':
   if(q.wards===1&&!q.archerReady)choice={label:'Free the second lantern',action:'archer'};
   else if(q.archerReady)text='It is clear. Follow the planks past the wheel.';
   break;
  case 'merrin':
   if(q.wards===2&&!q.trail)choice={label:'Reveal the spirit trail',action:'trail'};
   else if(q.trail)text='Follow the green reflections. Old Daka is waiting at the far landing.';
   break;
  case 'daka':
   if(q.trail&&!q.ember)choice={label:'Take the last flame',action:'ember'};
   else if(q.ember)text='Carry the ember to the stone landing and light the last ward.';
   break;
  case 'ventress':
   if(!q.sparred&&q.wards<3&&!q.sparring&&reedwatchArenaAt(p.x,p.y,12))choice={label:'Practice against Ventress',action:'spar'};
   if(q.sparred)text='You found the opening after my strikes. Use it at the gate.';
   break;
  case 'talzin':
   if(q.defeated&&!q.complete)choice={label:'Return the ward stone',action:'complete'};
   else if(q.complete){
    text='The shrine is quiet. The return bridge is down.';
    if(!p.npcQuests?.reedwatch?.claimed)choice={label:'Take the Reedwatch ward lantern',action:'claim'};
   }
   break;
 }
 const wardrobeUnlocked=q.complete||npc.id==='ventress'&&q.sparred||npc.id==='spirit'&&q.trail;
 const extra=npc.id==='talzin'?['trooper','spirit']:[];
 const claimed=p.npcQuests?.reedwatch?.gear||{};
 const gear=wardrobeUnlocked&&[npc.id,...extra].flatMap(id=>Object.values(REEDWATCH_OUTFITS[id]))
  .find(id=>REEDWATCH_GEAR[id]&&!claimed[id]);
 const gift=gear?{label:'Take '+ITEMS[gear].name,action:'gear:'+gear}:null;
 return {npc,text:ui.notice||text,choices:[choice,gift,leave].filter(Boolean)};
}

export function reedwatchDialogueAction(g,p,action){
 const ui=p.ui,view=reedwatchDialogue(g,p),choices=view.choices;
 if(action==='use')action=choices[ui.index]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(action==='close'||!view.npc){p.ui=null;p.consumeInput=true;return true;}
 if(['next','prev','down','up'].includes(action)){
  ui.index=(ui.index+(['next','down'].includes(action)?1:-1)+choices.length)%choices.length;
  return true;
 }
 if(!choices.some(c=>c.action===action))return true;
 const q=quest(g);
 delete ui.notice;ui.index=0;
 if(action.startsWith('gear:')){
  const id=action.slice(5);
  if(!give(p.inventory,id)){ui.notice='Make room in your pack and come back.';return true;}
  const progress=((p.npcQuests??={}).reedwatch??={});
  (progress.gear??={})[id]=true;
  update(g,'You received '+ITEMS[id].name+'.','loot',p);
  return true;
 }
 switch(action){
  case 'start':q.started=true;update(g,title+' · Light the first ward.','loot',p);break;
  case 'archer':q.archerReady=true;update(g,'The Archer freed the second lantern.','bow',p);break;
  case 'trail':q.trail=true;update(g,'Merrin revealed the trail to Old Daka.','loot',p);break;
  case 'ember':q.ember=true;update(g,'Old Daka gave you the last flame.','loot',p);break;
  case 'spar':q.sparring=true;p.ui=null;update(g,'Watch Ventress’s attack and dodge clear.',null,p);break;
  case 'complete':q.complete=true;update(g,title+' complete · Return bridge lowered.','loot',p);break;
  case 'claim':
   if(!give(p.inventory,REEDWATCH_REWARD)){ui.notice='Make room in your pack and come back.';break;}
   ((p.npcQuests??={}).reedwatch??={}).claimed=true;
   update(g,'You received a Reedwatch ward lantern.','loot',p);
   break;
 }
 return true;
}

function guard(g,id,anchor,hp,damage){
 const name=id==='trooper'?'Night Trooper':'Asajj Ventress';
 const actor={id:g.nextId++,kind:'shore_goblin',name,reedwatchFighter:id,shoreRole:'melee',
  ...anchor,homeX:anchor.x,homeY:anchor.y,hp,maxHp:hp,damage,speed:61,faceX:0,faceY:1,step:0,
  state:'hunt',attack:0,cooldown:1,flash:0,timer:1,shoreColor:0};
 g.configureCreature(actor,false);
 Object.assign(actor,{faction:'enemy',hp,maxHp:hp,damage,speed:61});
 g.enemies.push(actor);
}

export function tickReedwatch(g){
 const t=g.trainTest,q=t?.reedwatch;
 if(!q||!reedwatchActive(t))return;
 const participants=g.players.filter(p=>available(p)&&reedwatchArenaAt(p.x,p.y,30));
 if(q.wards>=3&&q.sparring){
  q.sparring=false;g.enemies=g.enemies.filter(a=>a.reedwatchFighter!=='ventress');
 }
 if(!participants.length){
  for(const a of g.enemies)if(a.reedwatchFighter&&a.hp>0&&(a.moving||!reedwatchArenaAt(a.x,a.y))){
   Object.assign(a,{x:a.homeX,y:a.homeY,moving:false});
  }
  return;
 }
 if(q.wards===3&&!q.defeated&&!g.enemies.some(a=>a.reedwatchFighter==='trooper'))
  guard(g,'trooper',REEDWATCH_TROOPER,95+(participants.length-1)*22,12);
 else if(q.sparring&&!q.sparred&&!g.enemies.some(a=>a.reedwatchFighter==='ventress'))
  guard(g,'ventress',REEDWATCH_TROOPER,132+(participants.length-1)*32,13);
}

const duelMoves={
 sweep:{tell:.39,active:.14,recover:.54,reach:48,halfAngle:1.12,damage:1},
 lunge:{tell:.56,active:.28,recover:.66,reach:94,width:10,damage:1.28},
 crosscut:{tell:.72,active:.16,recover:.8,reach:66,halfAngle:Math.PI,damage:1.45},
};
const openingPattern=['sweep','lunge','sweep'];
const lastStandPattern=['lunge','sweep','crosscut','sweep'];

export function tickVentress(g,e,targets,dt){
 e.moving=false;
 const party=targets.filter(p=>availableOnFoot(p)&&reedwatchArenaAt(p.x,p.y,16));
 const target=party.reduce((best,p)=>!best||distance(e,p)<distance(e,best)?p:best,null);
 if(!target||e.frozen>0||e.stun>0||e.state==='snared'){
  e.ventressMove=null;
  e.ventressRecovery=.45;
  e.stun=Math.max(0,(e.stun||0)-dt);
  if(e.state==='snared'){e.timer-=dt;if(e.timer<=0)e.hp=0;}
  else if(!target)Object.assign(e,{x:e.homeX,y:e.homeY});
  return;
 }
 if(e.ventressRecovery>0){
  e.ventressRecovery=Math.max(0,e.ventressRecovery-dt);
  return;
 }
 const fierce=e.hp<=e.maxHp*.5;
 let strike=e.ventressMove;
 if(!strike){
  const pattern=fierce?lastStandPattern:openingPattern;
  const style=pattern[(e.ventressTurn||0)%pattern.length],move=duelMoves[style];
  const range=distance(e,target);
  if(range>move.reach-6||!clearShot(g,e,target)){
   e.moving=navigateEnemy(g,e,target,dt);
   return;
  }
  const aim=Math.atan2(target.y-e.y,target.x-e.x),fx=Math.cos(aim),fy=Math.sin(aim);
  Object.assign(e,{faceX:fx,faceY:fy,state:'windup'});
  e.ventressMove={style,x:e.x,y:e.y,fx,fy,aim,age:0,hits:[],...move,
   ...(fierce?{tell:move.tell*.88,recover:move.recover*.79}:{})};
  e.ventressTurn=(e.ventressTurn||0)+1;
  return;
 }
 const previous=strike.age;
 strike.age+=dt;
 if(strike.age<strike.tell)return;
 if(previous<strike.tell){e.state='attack';g.onSound?.('swing',e);}
 const progress=Math.min(1,(strike.age-strike.tell)/strike.active);
 if(strike.style==='lunge'){
  const x=strike.x+strike.fx*strike.reach*progress,y=strike.y+strike.fy*strike.reach*progress;
  if(!strike.stopped&&reedwatchArenaAt(x,y)&&!g.blocked(x,y,10,false,false,false,0)&&clearShot(g,e,{x,y})){
   Object.assign(e,{x,y,moving:true});
  }else strike.stopped=true;
 }
 for(const p of party){
  if(strike.hits.includes(p.id)||(p.jumpHeight||0)>18)continue;
  const dx=p.x-strike.x,dy=p.y-strike.y,forward=dx*strike.fx+dy*strike.fy;
  const range=Math.hypot(dx,dy),cross=Math.abs(dx*strike.fy-dy*strike.fx);
  const pass=(e.x-strike.x)*strike.fx+(e.y-strike.y)*strike.fy;
  const hit=strike.style==='lunge'?forward>=-4&&forward<=pass+9&&cross<=strike.width:
   range<=strike.reach&&(range<1||forward/range>=Math.cos(strike.halfAngle));
  if(hit&&clearShot(g,e,p)){strike.hits.push(p.id);g.hurt(p,e.damage*strike.damage,e);}
 }
 if(progress>=1){
  e.ventressMove=null;e.ventressRecovery=strike.recover;e.state='recover';e.moving=false;
 }
}

export function recordReedwatchDefeat(g,actor){
 if(!actor.reedwatchFighter||!reedwatchActive(g.trainTest))return false;
 const q=quest(g);
 if(actor.reedwatchFighter==='trooper'){
  q.defeated=true;update(g,'Ward stone recovered · Return to Mother Talzin.','loot',actor);
 }else{
  q.sparred=true;q.sparring=false;update(g,'Sparring complete · Ventress yields.',null,actor);
 }
 return true;
}
