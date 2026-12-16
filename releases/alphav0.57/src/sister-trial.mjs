import {enableExpeditionLayers,expeditionRoom,withExpeditionPlayer,withExpeditionTravellers,switchPartitionedExpeditionLayer} from './expedition-player-layers.mjs';
import {REEDWATCH_CAST} from './reedwatch-layout.mjs';
import {trialRoom,halls,axis,door,trialBlocked} from './sister-layout.mjs';
import {dressed,progress,altarDoor} from './reedwatch-lessons.mjs';
import {saberColors} from './reedwatch-gear.mjs';
import {give,ITEMS} from './items.mjs';

export const inTrial=(g,p)=>trialRoom(expeditionRoom(g,p));
const near=(p,a,r)=>Math.hypot(p.x-a.x,p.y-a.y)<=r;
const trial=(g,p)=>g.trainTest.reedwatch?.trials?.[expeditionRoom(g,p)];
export function travelTrial(g,p,enter){
 if(enter&&(!dressed(p)||!progress(p).opened||!near(p,altarDoor,21)))return false;
 if(!enter&&(!inTrial(g,p)||!near(p,door,34)))return false;
 const room=enter?'sister-trial-'+p.id:null;
 if(enter)(g.trainTest.reedwatch.trials??={})[room]??={stage:0};
 enableExpeditionLayers(g);
 withExpeditionPlayer(g,p,()=>withExpeditionTravellers(g,[p],()=>{
  if(!enter&&trial(g,p)?.started)resetHall(g,trial(g,p));
  switchPartitionedExpeditionLayer(g,room);
 }));
 Object.assign(p,enter?{x:800,y:1560,faceY:-1}:{x:13646,y:2372,faceY:1},
  {faceX:0,ui:null,moving:false,attack:0,charge:0,dashTime:0,consumeInput:true});
 g.persist?.();return true;
}
export function trialPrompt(g,p){
 if(near(p,door,34))return 'LEAVE THE TEMPLE';
 const a=trial(g,p)?.daka;
 return a&&near(p,a,55)?'SPEAK TO OLD DAKA':'';
}
function speak(p){
 p.ui={shop:'npc-dialogue',reedwatch:'daka',npcId:'reedwatch:daka',ownerDevice:p.device,index:0,color:0};
 p.consumeInput=true;p.moving=false;p.charge=0;
}
export function interactTrial(g,p){
 if(!trialPrompt(g,p)||p.hp<=0)return false;
 if(near(p,door,34))return travelTrial(g,p,false);
 speak(p);return true;
}
const encounters=[
 {opening:[['slime',-84,30],['slime',84,10]],reinforce:[['spirit',0,-102]],
  line:'I · The Drowned Choir · Draw the slimes around the well.',
  call:'A spirit answers. Step out of her circle or strike her to break the spell.'},
 {opening:[['skeleton',-76,0],['skeleton',72,-76]],reinforce:[['spirit',0,-96],['slime',82,28]],
  line:'II · The Bone Guard · Separate the guards. The dead will try to rise again.',
  call:'Strike the spirit before she raises a guard.'},
 {opening:[['shadow',0,-56]],
  line:'III · Your Shadow · It copies your last move. Bait it, then step aside.'},
];
const stats={
 slime:{hp:56,damage:15,speed:54},skeleton:{hp:88,damage:18,speed:68},
 spirit:{hp:84,damage:21,speed:65},shadow:{hp:360,damage:23,speed:102},
};
const chantTime=3.6;
function say(g,q,notice){
 q.notice=notice;q.noticeUntil=g.trainTest.time+4;
}
function resetHall(g,q){
 g.enemies=g.enemies.filter(e=>!e.trialRole);
 q.started=false;
 for(const key of ['wave','remaining','delay','raise','echoWarning'])delete q[key];
}
function summon(g,p,q,[role,dx,dy]){
 const shadow=role==='shadow',kind=shadow?'skeleton_unarmed':role==='spirit'?'ghost':role;
 const cy=halls[q.stage];
 // A runner can reach a reinforcement point before the call finishes.
 const options=[[dx,dy],[-dx,-dy],[-88,-42],[88,50]].map(([x,y])=>({x:axis+x,y:cy+y}));
 const {x,y}=options.find(a=>!near(p,a,74)&&!trialBlocked(g.trainTest,a.x,a.y,11)&&
  !g.enemies.some(e=>e.hp>0&&near(e,a,28)))||options[0];
 const id=g.nextId++,base=stats[role],hp=shadow?Math.max(base.hp,Math.min(420,p.maxHp*2)):base.hp;
 const e={id,group:id,kind,x,y,homeX:x,homeY:y,trialRole:role,faceX:0,faceY:1,
  step:0,cooldown:.85,attack:0,flash:0,timer:1,state:'hunt',aggro:true,hp,maxHp:hp};
 g.configureCreature(e,false);
 Object.assign(e,{...base,hp,maxHp:hp,faction:'enemy'});
 if(shadow)Object.assign(e,{name:p.name+'’s shadow',appearance:structuredClone(p.appearance),
  equipment:{...p.equipment},ventressRecovery:.75});
 if(role==='spirit'){
  e.name='Nightsister Spirit';
  e.ventressRecovery=q.stage===1?chantTime:.55;
 }
 g.enemies.push(e);q.remaining.push(id);
}
function finishHall(g,p,q){
 resetHall(g,q);q.stage++;
 if(q.stage===3){
  say(g,q,'Old Daka · The mirror is still.');
  q.daka={...REEDWATCH_CAST.find(a=>a.id==='daka'),x:axis,y:223};
  if(!p.ui)speak(p);
 }else{
  const heal=Math.min(15,Math.max(0,p.maxHp-p.hp));
  p.hp+=heal;
  say(g,q,'Seal broken · '+(heal>0?'The sisters restore your strength. ':'')+'Cross the north bridge.');
  g.onSound?.('loot',p);
 }
 g.persist?.();
}
function tickChant(g,p,q,alive,dt){
 const spirit=alive.find(e=>e.trialRole==='spirit');
 if(!spirit||spirit.hp<spirit.maxHp){
  delete q.raise;
  if(spirit)spirit.ventressRecovery=.95;
  say(g,q,'The chant breaks. The bones lie still.');
 }else if((q.raise-=dt)<=0){
  delete q.raise;summon(g,p,q,['skeleton',-84,28]);
  say(g,q,'One guard rises for a last stand.');g.persist?.();
 }
}
export function tickTrial(g,dt=.05){
 const t=g.trainTest,room=t.design.activeRoom;
 if(!trialRoom(room))return;
 const q=t.reedwatch?.trials?.[room];
 if(!q||q.stage>=3)return;
 const p=g.players.find(a=>expeditionRoom(g,a)===room&&!a.disconnected);
 if(!p)return;
 const cy=halls[q.stage],plan=encounters[q.stage];
 if(p.hp<=0||p.y>cy+(q.stage===0?152:218)){
  if(q.started){
   resetHall(g,q);say(g,q,'The seal holds. Return to the chamber to try again.');g.persist?.();
  }
  return;
 }
 if(!q.started){
  if(p.y>cy+132)return;
  resetHall(g,q);
  q.started=true;q.wave=0;q.remaining=[];
  for(const point of plan.opening)summon(g,p,q,point);
  say(g,q,plan.line);g.persist?.();return;
 }
 const actors=g.enemies.filter(e=>e.trialRole);
 // Earlier saves had a single group per chamber. Finish that group in place.
 if(!q.remaining){q.wave=1;q.remaining=actors.map(e=>e.id);}
 if(q.remaining.some(id=>!actors.some(e=>e.id===id))||(!actors.length&&!q.delay)){
  resetHall(g,q);return;
 }
 const alive=actors.filter(e=>e.hp>0);
 q.remaining=alive.map(e=>e.id);
 if(!q.wave&&plan.reinforce&&alive.length<=(q.stage===0?1:0)){
  if(q.delay==null){
   q.delay=q.stage===0 ? .95 : 1.25;
   say(g,q,q.stage===0?plan.call:'The bones are stirring. Watch for the spirit.');
  }
  q.delay-=dt;
  if(q.delay>0)return;
  delete q.delay;q.wave=1;
  for(const point of plan.reinforce)summon(g,p,q,point);
  if(q.stage===1){q.raise=chantTime;say(g,q,plan.call);}
  g.persist?.();return;
 }
 if(q.raise>0)tickChant(g,p,q,alive,dt);
 if(q.stage===2&&!q.echoWarning&&alive.some(e=>e.hp<=e.maxHp/2)){
  q.echoWarning=true;say(g,q,'Your shadow answers faster. Let it finish before you strike.');
 }
 if(!alive.length)finishHall(g,p,q);
}
const leave={label:'Leave',action:'close'};
export function trialDialogue(g,p){
 const npc=trial(g,p)?.daka;
 if(!npc||p.ui.ownerDevice!==p.device)return {choices:[leave]};
 const s=progress(p),ui=p.ui;
 const text='Each time you rushed to answer, your shadow had another stroke ready. Pride wants the last word, too. Take one breath and ask, “What am I protecting?” Sometimes it’s a sister. Sometimes it’s only the need to be right.';
 if(s.saber)return {npc,text,choices:[leave]};
 if(!ui.forge)return {npc,text,choices:[{label:'Choose my lightsaber color',action:'forge'},leave]};
 const color=Object.keys(saberColors)[ui.color];
 return {npc,crystals:saberColors,title:'The last trial · Choose your crystal',text:'Choose the light you will carry, Nightsister. You may bind one crystal.',
  choices:[{action:'bind',label:'Bind '+color+' lightsaber',swatch:saberColors[color]},
   {action:'previousColor',label:'Previous color'},{action:'nextColor',label:'Next color'},leave]};
}
export function trialAction(g,p,action){
 const ui=p.ui,s=progress(p),colors=Object.keys(saberColors);
 if(action.startsWith('crystal:')){
  ui.color=colors.indexOf(action.slice(8));
  ui.index=0;
 }
 if(action==='forge'){ui.forge=true;ui.index=2;}
 if(action.endsWith('Color')){
  ui.color=(ui.color+(action==='nextColor'?1:-1)+colors.length)%colors.length;
  ui.index=action==='nextColor'?2:1;
 }
 if(action==='bind'&&!s.saber){
  const id='sister_saber_'+colors[ui.color].toLowerCase();
  if(!give(p.inventory,id)){ui.notice='Free a pack slot. Your crystal will wait.';return true;}
  s.saber=id;ui.notice=ITEMS[id].name+' received. Return south to the front door.';
  g.onSound?.('loot',p);g.persist?.();
 }
 return true;
}
