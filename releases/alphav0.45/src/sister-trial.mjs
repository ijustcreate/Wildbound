import {enableExpeditionLayers,expeditionRoom,withExpeditionPlayer,withExpeditionTravellers,switchPartitionedExpeditionLayer} from './expedition-player-layers.mjs';
import {REEDWATCH_CAST} from './reedwatch-layout.mjs';
import {trialRoom,halls,door} from './sister-layout.mjs';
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
 withExpeditionPlayer(g,p,()=>withExpeditionTravellers(g,[p],()=>switchPartitionedExpeditionLayer(g,room)));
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
const waves=[
 [['spirit',0,-110],['slime',-88,45],['slime',88,45]],
 [['skeleton',-70,-52],['skeleton',70,-52],['spirit',0,-116],['slime',0,6]],
 [['shadow',0,-60]],
];
const names=['I · The drowned choir','II · The bone guard','III · Your shadow'];
export function tickTrial(g){
 const t=g.trainTest;
 if(!trialRoom(t.design.activeRoom))return;
 const p=g.players.find(a=>a.hp>0&&!a.disconnected);
 if(!p)return;
 const q=trial(g,p);
 if(!q||q.stage>=3)return;
 const cy=halls[q.stage];
 if(!q.started){
  if(p.y>cy+190)return;
  g.enemies=g.enemies.filter(e=>!e.trialRole||e.hp>0);
  for(const [role,dx,dy] of waves[q.stage]){
   const shadow=role==='shadow',kind=shadow?'skeleton_unarmed':role==='spirit'?'ghost':role;
   const x=800+dx,y=cy+dy,id=g.nextId++,hp=shadow?Math.max(220,p.maxHp||0):role==='slime'?44:71;
   const e={id,group:id,kind,x,y,homeX:x,homeY:y,trialRole:role,faceX:0,faceY:1,
    step:0,cooldown:.8,attack:0,flash:0,timer:1,state:'hunt',aggro:true,hp,maxHp:hp};
   g.configureCreature(e,false);
   Object.assign(e,{hp,maxHp:hp,faction:'enemy',damage:shadow?21:13,speed:shadow?95:58});
   if(shadow)Object.assign(e,{name:p.name+'’s shadow',appearance:structuredClone(p.appearance),equipment:{...p.equipment}});
   if(role==='spirit')e.name='Nightsister Spirit';
   g.enemies.push(e);
  }
  q.started=true;t.notice=names[q.stage];t.noticeUntil=t.time+4;g.persist?.();return;
 }
 if(g.enemies.some(e=>e.trialRole&&e.hp>0))return;
 q.stage++;q.started=false;
 t.notice=q.stage===3?'Old Daka · The mirror is still.':'Seal broken · Cross the north bridge';
 t.noticeUntil=t.time+4;
 if(q.stage===3){
  q.daka={...REEDWATCH_CAST.find(a=>a.id==='daka'),x:800,y:223};
  if(!p.ui)speak(p);
 }
 g.persist?.();
}
const leave={label:'Leave',action:'close'};
export function trialDialogue(g,p){
 const npc=trial(g,p)?.daka;
 if(!npc||p.ui.ownerDevice!==p.device)return {choices:[leave]};
 const s=progress(p),ui=p.ui;
 const text='Your shadow wanted the last word. So did you. Next time you feel that pull, take one breath. Ask yourself, “What am I protecting?” Sometimes it’s a sister. Sometimes it’s only the need to be right.';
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
