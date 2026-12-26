import {drawPlayer,directionVector} from './player-motion.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {count,take} from './items.mjs';
import {wardrobeRoomBlocked,WARDROBE_ROOM_LAYOUT,WARDROBE_ROOM_FLOOR} from './wardrobe-room-layout.mjs';
import {expeditionRoom,expeditionPlayers} from './expedition-player-layers.mjs';
import {drawWorldSpeech} from './pixel-chat.mjs';

// World position is in the room's scale-two world coordinates, not atlas pixels.
export const WARDROBE_LUCY_ROOM='wardrobe-room';
export const wardrobeLucyPosition=Object.freeze({x:8090,y:5330});
const CLOSE={label:'See you later, Lucy.',action:'close'};
const NPC=Object.freeze({
 id:'wardrobe-lucy',npcId:'wardrobe-lucy',name:'Lucy',title:'A little explorer',
 ...wardrobeLucyPosition,hp:1,maxHp:1,kind:'player',sprite:'explorer-teal',
 faceX:0,faceY:1,equipment:{},
 appearance:{...DEFAULT_APPEARANCE,heightLevel:'1',hair:'bob',hairColor:'#805431',shirt:'#cba47a',pants:'#69472f',shoes:'#493025',skin:'#efbc96',face:'rosy_cheeks',facialHair:'none'}
});
const roomState=g=>g.trainTest?.wardrobeRoom;
const activeRoom=g=>g.trainTest?.design?.activeRoom===WARDROBE_LUCY_ROOM;
const state=g=>activeRoom(g)?roomState(g):null;
export function wardrobeLucyLocation(g){
 const s=roomState(g),q=s?.lucyPosition;
 return Number.isFinite(q?.x)&&Number.isFinite(q?.y)&&
  q.x>=WARDROBE_ROOM_FLOOR.left&&q.x<=WARDROBE_ROOM_FLOOR.right&&
  q.y>=WARDROBE_ROOM_FLOOR.top&&q.y<=WARDROBE_ROOM_FLOOR.bottom?q:wardrobeLucyPosition;
}
const distance=(g,p)=>Math.hypot(p.x-wardrobeLucyLocation(g).x,p.y-wardrobeLucyLocation(g).y);
const talked=s=>!!(s?.lucyTalked||s?.lucyQuestOffered||s?.lucyQuestComplete);
const party=g=>(expeditionPlayers(g)||[]).filter(p=>eligible(g,p));
function eligible(g,p){
 return !!roomState(g)?.lucyRevealed&&expeditionRoom(g,p)===WARDROBE_LUCY_ROOM&&p?.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.broomMount&&!p.vehicleId&&!p.swimming;
}
function nearby(g,p){
 return eligible(g,p)&&!p.ui&&distance(g,p)<=48;
}
function validTalk(g,p){
 return eligible(g,p)&&p.ui?.shop==='npc-dialogue'&&p.ui.wardrobeLucy&&p.ui.ownerDevice===p.device&&distance(g,p)<=76;
}
// Stale dialogue is not a game lock. Once the visitor leaves the range or
// their input ownership changes, release only Lucy's panel. Other inventories
// and explicit in-range conversation remain independent.
export function releaseStaleWardrobeLucyDialogue(g,p){
 if(!p?.ui?.wardrobeLucy||validTalk(g,p))return false;
 p.ui=null;p.consumeInput=false;return true;
}
const hasIce=p=>Array.isArray(p.inventory)&&count(p,'raw_ice')>=1;
function page(u,node,notice=''){
 u.node=node;u.notice=notice;u.index=0;u.revision=(u.revision||0)+1;
}
export function wardrobeLucyPrompt(g,p){
 return nearby(g,p)?'TALK TO LUCY':'';
}
export function interactWardrobeLucy(g,p){
 if(!nearby(g,p))return false;
 const s=roomState(g),first=!talked(s);s.lucyTalked=true;
 if(first)g.persist?.();
 p.ui={shop:'npc-dialogue',wardrobeLucy:true,ownerDevice:p.device,index:0,node:s.lucyQuestComplete?'thanks':s.lucyQuestOffered?'quest':'greeting'};
 p.consumeInput=true;p.interactUsed=true;p.menuRepeat=0;p.charge=0;p.moving=false;
 g.onSound?.('ui',p);return true;
}
export function wardrobeLucyDialogueView(g,p){
 if(!validTalk(g,p))return {text:'Lucy is waiting beside the wardrobe.',choices:[CLOSE]};
 const s=roomState(g),u=p.ui;
 const view={npc:{...NPC,...wardrobeLucyLocation(g)},title:NPC.title,text:'',choices:[],notice:u.notice||''};
 if(s.lucyQuestComplete){
  view.text=u.node==='handed-in'
   ?"It really is ice! It's so cold! Thank you! Now my brothers and sister will have to believe me when I tell them there's another world in the wardrobe."
   :"I told them there was snow behind the wardrobe. This little piece of ice is all the proof I need! Let's keep it our secret until I can show them.";
  view.choices=[{label:'Happy exploring, Lucy!',action:'close'}];return view;
 }
 if(s.lucyQuestOffered){
  const ready=hasIce(p);
  view.text=ready?"Oh! Did you find some snow on the other side? May I see it?":"I wish I could show Peter, Susan and Edmund what lies behind those coats. Could you bring me a little snow or ice from the other side?";
  view.quest={title:'A little proof',description:'Bring Lucy one piece of Raw ice from the snowy world.',progress:ready?1:0,target:1,ready};
  view.choices=ready?[{label:'Give Lucy one piece of Raw ice.',action:'lucy:ice'}]:[{label:"I'll fetch it. Wait here.",action:'close'}];
  if(ready)view.choices.push(CLOSE);
  return view;
 }
 if(u.node==='snow'){
  view.text="Snow? Inside the wardrobe? I knew it! I was playing hide-and-seek, but nobody will believe me. Would you bring me a tiny bit of the snow or ice, so I can show my brothers and sister?";
  view.choices=[{label:"I'll bring you some.",action:'lucy:accept'},{label:'Perhaps later.',action:'close'}];
 }else{
  view.text="Oh! You startled me! I was hiding for hide-and-seek. Did you come out of that wardrobe? Where on earth have you been?";
  view.choices=[{label:"Through the wardrobe. There's a snowy world beyond it.",action:'lucy:snow'},{label:"I didn't mean to spoil your hiding place.",action:'close'}];
 }
 return view;
}
export function wardrobeLucyDialogueAction(g,p,action){
 const u=p.ui;if(!u?.wardrobeLucy)return false;
 if(action==='close'||!validTalk(g,p)){p.ui=null;p.consumeInput=false;return true;}
 const s=roomState(g),{choices}=wardrobeLucyDialogueView(g,p);
 if(['next','down','prev','up'].includes(action)){
  u.index=((u.index||0)+choices.length+(['next','down'].includes(action)?1:-1))%choices.length;return true;
 }
 if(action==='use')action=choices[u.index||0]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(!choices.some(c=>c.action===action))return true;
 if(action==='close'){p.ui=null;p.consumeInput=false;return true;}
 if(action==='lucy:snow'){page(u,'snow');return true;}
 if(action==='lucy:accept'&&!s.lucyQuestOffered){
  s.lucyQuestOffered=true;page(u,'quest');g.persist?.();return true;
 }
 if(action==='lucy:ice'&&!s.lucyQuestComplete&&s.lucyQuestOffered){
  // Recheck the acting explorer's own backpack at the moment of handoff.
  // take() is atomic for insufficient quantities and preserves all other slots.
  if(!hasIce(p)||!take(p.inventory,'raw_ice',1)){
   page(u,'quest','The ice is gone. Bring Lucy a fresh piece.');return true;
  }
  s.lucyQuestComplete=true;page(u,'handed-in');
  g.onSound?.('heal',p);g.persist?.();
 }
 return true;
}
// Deterministic scenic route: all points stay clear of the cabinet leaves, test
// switch, and enclosed floor edges. Movement uses the same radius-aware room
// collision as explorers, so an open/closing door cannot be crossed.
const route=Object.freeze([
 {x:8130,y:5394,look:{x:8008,y:5340}},{x:8152,y:5462,look:{x:8216,y:5290}},
 {x:8078,y:5500,look:{x:8008,y:5553}},{x:7974,y:5490,look:{x:7820,y:5260}},
 {x:7914,y:5420,look:{x:7850,y:5280}},{x:8004,y:5412,look:{x:8008,y:5340}},
 {x:8098,y:5400,look:{x:8008,y:5340}},
]);
const runtime=new WeakMap(),RADIUS=7,WALK_SPEED=37;
const idleLines=Object.freeze([
 "I wonder if it snows there all year?",
 "What a queer little wardrobe.",
 "Do you think the trees can talk?",
 "The light through those windows is lovely!",
 "I do hope Peter will believe me.",
 "Is there a lamppost in the wood?",
 "Have you met anyone on the other side?",
 "The coats smell quite ordinary, don't they?",
 "Are there animals that can speak?",
 "I wonder where that snowy path leads.",
 "How can a whole forest fit in a wardrobe?",
 "Do the stars look the same over there?"
]);
const proofLines=Object.freeze([
 "I can't wait to show them the ice!",
 "If only they could see the snowy wood!",
 "We must tell Susan all about it."
]);
const SAY_RANGE=155;
const lockedDoorLine='My brother locked me in while we were playing hide-and-seek!';
function say(a,text,time=4.5){a.speech=text;a.emote=time;}
export function wardrobeLucySpeech(g){
 const s=roomState(g);if(!s?.lucyRevealed)return '';
 const a=motion(g);return a.emote>0?a.speech||'':'';
}
const vectorDirection=(dx,dy)=>(Math.round(Math.atan2(-dx,dy)/(Math.PI/4))+8)%8;
function motion(g){
 const s=roomState(g);let a=runtime.get(g);
 if(!a||a.room!==s){
  a={room:s,index:0,pause:.7,target:null,walking:false,walkElapsed:0,direction:0,dwellCount:0,emote:0,speech:'',idleDelay:2.4,idleIndex:0};
  runtime.set(g,a);
 }
 return a;
}
function lookAt(a,q,target){
 if(Math.hypot(target.x-q.x,target.y-q.y)>.1)a.direction=vectorDirection(target.x-q.x,target.y-q.y);
}
function canStep(s,players,q,next){
 if(wardrobeRoomBlocked(next.x,next.y,RADIUS,s,q))return false;
 for(const p of players){
  const afterward=Math.hypot(next.x-p.x,next.y-p.y);
  // Avoid a live explorer but allow a separating move if one walks into Lucy.
  if(afterward<19&&afterward<=Math.hypot(q.x-p.x,q.y-p.y)+.001)return false;
 }
 return true;
}
function stepToward(s,players,q,a,dist){
 const dx=a.target.x-q.x,dy=a.target.y-q.y,len=Math.hypot(dx,dy);
 if(len<.6)return null;
 const n=Math.min(dist,len),theta=Math.atan2(dy,dx);
 // Broad steering samples (direct first), favor progress toward the waypoint
 // and never move through a collision just to keep the animation walking.
 for(const delta of [0,.34,-.34,.68,-.68,1.1,-1.1,1.55,-1.55]){
  const next={x:q.x+Math.cos(theta+delta)*n,y:q.y+Math.sin(theta+delta)*n};
  if(canStep(s,players,q,next))return next;
 }
 return null;
}
export function tickWardrobeLucy(g,dt){
 const s=roomState(g);if(!s?.lucyRevealed||!Number.isFinite(dt)||dt<=0)return false;
 // A stale panel previously stayed in the explorer input branch while Lucy
 // was free to wander: that made her movement appear to freeze the player.
 for(const p of expeditionPlayers(g)||[])releaseStaleWardrobeLucyDialogue(g,p);
 const players=party(g),a=motion(g);if(!players.length){a.walking=false;a.speech='';a.emote=0;return false;}
 const q=wardrobeLucyLocation(g);dt=Math.min(.1,dt);
 if(a.emote>0){a.emote=Math.max(0,a.emote-dt);if(!a.emote)a.speech='';}
 a.idleDelay=Math.max(0,a.idleDelay-dt);
 const talker=players.find(p=>validTalk(g,p));
 if(talker){
  a.walking=false;a.pause=Math.max(a.pause,1.6);a.speech='';a.emote=0;a.idleDelay=Math.max(a.idleDelay,4);lookAt(a,q,talker);return false;
 }
 // Occasional local comments are world speech, never a conversation panel.
 // Only speak when an explorer is within earshot and no explicit talk is open.
 const listener=players.find(p=>!p.ui&&distance(g,p)<=SAY_RANGE);
 if(listener&&!a.emote&&!a.idleDelay&&!a.walking){
  if(!talked(s)&&!a.idleIndex){say(a,'Oh! Did you come through the wardrobe?');}
  else{
   const lines=s.lucyQuestComplete&&a.idleIndex%3===0?proofLines:idleLines;
   say(a,lines[a.idleIndex%lines.length]);
  }
  a.idleIndex++;a.idleDelay=12+(a.idleIndex%4)*2;
  lookAt(a,q,listener);
 }
 if(!talked(s)){
  // Before the first conversation she stays next to the door where she hid.
  a.walking=false;
  const closest=players.reduce((n,p)=>!n||distance(g,p)<distance(g,n)?p:n,null);
  if(closest&&distance(g,closest)<140)lookAt(a,q,closest);
  return false;
 }
 if(a.pause>0){a.pause=Math.max(0,a.pause-dt);a.walking=false;return false;}
 if(!a.target){a.target=route[a.index%route.length];a.index=(a.index+1)%route.length;a.stuck=0;}
 const gap=Math.hypot(a.target.x-q.x,a.target.y-q.y);
 if(gap<1){
  const stop=a.target;a.target=null;a.walking=false;a.dwellCount++;
  // Every third stop gazes at the wardrobe a little longer. Other stops keep
  // her last natural facing; the scene is lively without constant pacing.
  if(a.dwellCount%3===0){lookAt(a,q,WARDROBE_ROOM_LAYOUT.threshold);a.pause=3.2;}
  else {lookAt(a,q,stop.look||WARDROBE_ROOM_LAYOUT.threshold);a.pause=2.1+(a.dwellCount%3)*.55;}
  return false;
 }
 const next=stepToward(s,players,q,a,dt*WALK_SPEED);
 if(!next){
  a.walking=false;a.stuck=(a.stuck||0)+dt;
  if(a.stuck>1.2){a.target=null;a.pause=.65;}
  return false;
 }
 if(Math.hypot(next.x-a.target.x,next.y-a.target.y)>=gap-.05){
  a.stuck=(a.stuck||0)+dt;
  if(a.stuck>1.4){a.target=null;a.pause=.65;}
 }else a.stuck=0;
 lookAt(a,q,next);a.walking=true;a.walkElapsed+=dt;s.lucyPosition=next;
 return true;
}
export function emoteWardrobeLucyLockedDoor(g,p){
 if(!eligible(g,p))return false;
 const a=motion(g);say(a,lockedDoorLine);a.idleDelay=Math.max(a.idleDelay,8);
 const q=wardrobeLucyLocation(g);a.walking=false;a.pause=Math.max(a.pause,2.4);lookAt(a,q,p);
 return true;
}
export function drawWardrobeLucyEmote(ctx,g,bounds){
 if(!state(g)?.lucyRevealed||!bounds)return false;
 const speech=wardrobeLucySpeech(g);if(!speech||!party(g).some(p=>distance(g,p)<=SAY_RANGE||speech===lockedDoorLine))return false;
 const q=wardrobeLucyLocation(g);
 drawWorldSpeech(ctx,{text:speech,anchorX:q.x,anchorY:q.y-30,
  bounds,name:'Lucy',topInset:64,bottomInset:16,maxWidth:165,avoid:party(g).map(p=>({x:p.x-14,y:p.y-42,w:28,h:44}))});
 return true;
}
// Same humanoid joints and eight-direction skinning as the explorers. The
 // short height preset preserves a proportionately larger child's head; a
 // reduced scene size makes her clearly smaller than the adult party.
 export const LUCY_RENDER_SIZE=PLAYER_RENDER_SIZE*.84;
 export function wardrobeLucyRigActor(g){
   const a=motion(g),q=wardrobeLucyLocation(g),f=directionVector(a.direction);
   const speaking=a.emote>0;
   return {...NPC,...q,faceX:f[0],faceY:f[1],moving:a.walking,walking:a.walking,
     animationAction:a.walking?'walk':'idle',step:a.walkElapsed*WALK_SPEED*.13/.84,
     speechMouth:speaking?(Math.floor(a.emote*8)%3)*.4:0};
 }
 export function drawWardrobeLucy(ctx,g,animator){
   if(!state(g)?.lucyRevealed||!animator)return false;
   const actor=wardrobeLucyRigActor(g);
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.fillStyle='rgba(44,31,24,.22)';ctx.beginPath();ctx.ellipse(actor.x,actor.y+1,7,2.5,0,0,Math.PI*2);ctx.fill();ctx.restore();
   animator.draw(ctx,actor,g.time||0,LUCY_RENDER_SIZE);
   return true;
 }
 export function drawWardrobeLucyPortrait(ctx,width,height,time=0){
   // Paint the same native rig with an integer pixel enlargement, feet
   // anchored at the bottom just as the previous full-body portrait was.
   const scale=Math.min(4,Math.floor(Math.min((width-16)/30,(height-12)/45)));
   if(scale<=0)return false;
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(Math.round(width/2),Math.round(height-8));ctx.scale(scale,scale);
   drawPlayer(ctx,{...NPC,x:0,y:0,faceX:0,faceY:1,animationAction:'idle',moving:false,walking:false,speechMouth:0},time);
   ctx.restore();return true;
 }
 