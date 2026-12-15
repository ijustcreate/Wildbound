import {give,ITEMS} from './items.mjs';
import {clearShot,navigateEnemy} from './navigation.mjs';
import {REEDWATCH_GEAR,REEDWATCH_OUTFITS} from './reedwatch-gear.mjs';
import {REEDWATCH_CAST,REEDWATCH_TROOPER,REEDWATCH_WARDS,inReedwatch,reedwatchActive,reedwatchArenaAt} from './reedwatch-layout.mjs';

import {dressed,altarDoor,progress,nextLesson,lessonStep,stepMessage,performStep} from './reedwatch-lessons.mjs';
import {travelTrial,trialDialogue,trialAction,inTrial} from './sister-trial.mjs';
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
 const offset=t.reedwatch?.parting||0;
 return REEDWATCH_CAST.filter(a=>a.id==='spirit'?q?.wards>=2&&!q.complete:a.id!=='ventress'||!q?.sparring).map(a=>{
  const dx={talzin:36,klothow:-10,lakesis:7,aktropaw:-6}[a.id];
  return dx&&offset?{...a,x:a.x+offset*dx}:a;
 });
}

function target(g,p){
 const t=g.trainTest;
 if(!reedwatchActive(t)||!available(p)||!inReedwatch(p.x,p.y,30))return null;
 const q=t.reedwatch;
 const step=lessonStep(p);
 if(step&&distance(p,step)<26)return {step};
 if(dressed(p)&&p.npcQuests?.reedwatch?.opened&&distance(p,altarDoor)<21)return {door:true};
 const ward=q?.started&&q.wards<3?REEDWATCH_WARDS[q.wards]:null;
 if(ward&&distance(p,ward)<30)return {ward:true};
 return reedwatchResidents(t).reduce((best,a)=>distance(p,a)<(best?distance(p,best):47)?a:best,null);
}

export function reedwatchPrompt(g,p){
 const at=target(g,p);
 if(at?.step)return at.step.label.toUpperCase();
 if(at?.door)return 'ENTER NIGHTSISTER TEMPLE';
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
 if(at.step){update(g,performStep(p,g.trainTest.time),'loot',p);return true;}
 if(at.door)return travelTrial(g,p,true);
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
 if(inTrial(g,p))return trialDialogue(g,p);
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
   if((q.wards<3||q.defeated)&&!q.sparring&&reedwatchArenaAt(p.x,p.y,12))choice={label:q.sparred?'Challenge Ventress again':'Duel Ventress',action:'spar'};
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
 const state=p.npcQuests?.reedwatch,l=q.sparred&&nextLesson(p);
 let lesson,card;
 if(npc.id==='ventress'&&q.sparred){
  text=l?'A duel earns you my attention. Want my gear? Serve my sisters. Start with '+l.mentor.name+'.':'You earned every stitch. Wear all five pieces and speak with Old Daka.';
  if(l&&!state?.sent)lesson={label:'Earn my gear · '+l.title,action:'seek'};
 }
 if(l&&state?.sent){
  const active=state.lesson===l.item,ready=active&&!lessonStep(p);
  card={title:l.title,description:active?stepMessage(p):'Speak with '+l.mentor.name,progress:state.step||0,target:l.steps.length,ready,reward:l.item};
  if(npc.id===l.mentor.id){
   text=ready?l.ending:l.line;
   if(!active)lesson={label:'Accept · '+l.title,action:'lesson'};
   if(ready)lesson={label:'Claim '+ITEMS[l.item].name,action:'earn'};
  }
 }
 if(dressed(p)){
  if(npc.id==='daka'){
   text='The stone behind Mother Talzin opens for you. Three chambers wait. Come back through the front door.';
   lesson={label:'Open the Nightsister temple',action:'open'};
  }
  text='Nightsister. '+text;
 }
 const wardrobeUnlocked=npc.id!=='ventress'&&(q.complete||npc.id==='spirit'&&q.trail);
 const extra=npc.id==='talzin'?['trooper','spirit']:[];
 const claimed=p.npcQuests?.reedwatch?.gear||{};
 const gear=wardrobeUnlocked&&[npc.id,...extra].flatMap(id=>Object.values(REEDWATCH_OUTFITS[id]))
  .find(id=>REEDWATCH_GEAR[id]&&!claimed[id]);
 const gift=gear?{label:'Take '+ITEMS[gear].name,action:'gear:'+gear}:null;
 return {npc,text,quest:card,choices:[lesson,choice,gift,leave].filter(Boolean)};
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
 const pick=action?.startsWith('crystal:')&&Object.hasOwn(view.crystals||{},action.slice(8));
 if(!pick&&!choices.some(c=>c.action===action))return true;
 const q=quest(g);
 delete ui.notice;ui.index=0;ui.revision=(ui.revision||0)+1;
 if(inTrial(g,p))return trialAction(g,p,action);
 const s=progress(p),l=nextLesson(p);
 if(action==='seek'||action==='lesson'||action==='earn'||action==='open'){
  if(action==='open'){s.opened=true;ui.notice='Approach the door behind Mother Talzin.';}
  if(action==='seek'){s.sent=true;ui.notice='Find '+l.mentor.name+'.';}
  if(action==='lesson'){s.lesson=l.item;s.step=0;ui.notice=stepMessage(p);}
  if(action==='earn'){
   if(!give(p.inventory,l.item)){ui.notice='Make room in your pack and come back.';return true;}
   (s.gear??={})[l.item]=true;delete s.lesson;delete s.step;
   ui.notice=ITEMS[l.item].name+' earned. '+(nextLesson(p)?'Find '+nextLesson(p).mentor.name+'.':'Wear all five pieces and speak to Old Daka.');
  }
  update(g,ui.notice,'loot',p);return true;
 }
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

export function tickReedwatch(g,dt=.05){
 const t=g.trainTest,q=t?.reedwatch;
 if(!q||!reedwatchActive(t))return;
 for(const p of g.players)if(p.moving&&p.npcQuests?.reedwatch?.listenAt!=null)delete progress(p).listenAt;
 const open=g.players.some(p=>availableOnFoot(p)&&dressed(p)&&distance(p,altarDoor)<120);
 q.parting=Math.max(0,Math.min(1,(q.parting||0)+(open?1:-1)*dt*2.5));
 const participants=g.players.filter(p=>available(p)&&reedwatchArenaAt(p.x,p.y,30));
 if(q.wards>=3&&!q.defeated&&q.sparring){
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
 else if(q.sparring&&!g.enemies.some(a=>a.reedwatchFighter==='ventress'&&a.hp>0))
  guard(g,'ventress',REEDWATCH_TROOPER,246+(participants.length-1)*60,17);
}

const duelMoves={
 sweep:{tell:.39,active:.14,recover:.54,reach:48,halfAngle:1.12,damage:1},
 lunge:{tell:.56,active:.28,recover:.66,reach:94,width:10,damage:1.28},
 crosscut:{tell:.72,active:.16,recover:.8,reach:66,halfAngle:Math.PI,damage:1.45},
};
const openingPattern=['sweep','lunge','sweep'];
const patterns=[openingPattern,['crosscut','lunge','lunge'],['lunge','crosscut','sweep','crosscut']];
const taunts=[
 'I · Ventress: Eyes up, acolyte. My blades lie. My feet do not.',
 'II · Ventress: Still backing away? The dead of Dathomir have longer arms.',
 'III · Ventress: Good. Now let us see who you are when the fear comes.'
];

export function tickVentress(g,e,targets,dt){
 e.moving=false;
 const shadow=e.trialRole==='shadow';
 const party=targets.filter(p=>availableOnFoot(p)&&(shadow||reedwatchArenaAt(p.x,p.y,16)));
 const target=party.reduce((best,p)=>!best||distance(e,p)<distance(e,best)?p:best,null);
 if(!target||e.frozen>0||e.stun>0||e.state==='snared'){
  e.ventressMove=null;
  e.ventressRecovery=.45;
  e.stun=Math.max(0,(e.stun||0)-dt);
  if(e.state==='snared'){e.timer-=dt;if(e.timer<=0)e.state='hunt';}
  else if(!target)Object.assign(e,{x:e.homeX,y:e.homeY});
  return;
 }
 if(e.ventressRecovery>0){
  e.ventressRecovery=Math.max(0,e.ventressRecovery-dt);
  return;
 }
 const phase=e.hp<=e.maxHp/3?2:e.hp<=2*e.maxHp/3?1:0;
 if(e.duelPhase!==phase){
  e.duelPhase=phase;e.ventressTurn=0;e.ventressMove=null;
  e.speed=[72,91,108][phase];
  if(!shadow)notice(g,taunts[phase]);
 }
 let strike=e.ventressMove;
 if(!strike){
  const pattern=patterns[phase];
  const style=pattern[(e.ventressTurn||0)%pattern.length],move=duelMoves[style];
  const range=distance(e,target);
  if(range>move.reach-6||!clearShot(g,e,target)){
   e.moving=navigateEnemy(g,e,target,dt);
   return;
  }
  const aim=Math.atan2(target.y-e.y,target.x-e.x),fx=Math.cos(aim),fy=Math.sin(aim);
  Object.assign(e,{faceX:fx,faceY:fy,state:'windup'});
  e.ventressMove={style,x:e.x,y:e.y,fx,fy,aim,age:0,hits:[],...move,
   tell:move.tell*[1,.91,.77][phase],recover:phase===2&&style!=='crosscut' ? .16 : move.recover*(phase ? .72 : 1)};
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
  if(!strike.stopped&&(shadow||reedwatchArenaAt(x,y))&&!g.blocked(x,y,10,false,false,false,0)&&clearShot(g,e,{x,y})){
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
  q.sparred=true;q.sparring=false;update(g,'Ventress yields · Speak to her to earn her gear.',null,actor);
 }
 return true;
}
