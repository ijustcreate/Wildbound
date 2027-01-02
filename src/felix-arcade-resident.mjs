import {FELIX_ARCADE_ROOM,FELIX_ARCADE_BOUNDS,FELIX_ARCADE_CABINETS,FELIX_ARCADE_FURNITURE,FELIX_ARCADE_FELIX_BED,arcadeCabinetAccess,nearestArcadeCabinet,felixArcadeBlocked} from './felix-arcade-layout.mjs';
import {expeditionRoom,expeditionPlayers} from './expedition-player-layers.mjs';
import {arcadeGold} from './felix-arcade-credit.mjs';
import {createResidentNavigation} from './resident-navigation.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {ITEMS} from './items.mjs';

const residents=new WeakMap();
const bed=FELIX_ARCADE_FELIX_BED;
// Keep the NPC's navigation anchor on actual walkable floor; only the render
// pose rests atop the bench, just like a normal character lying in a bed.
const bedAccess={x:bed.x,y:bed.y-bed.hy-10,story:0};
const games=[...['star-runner','wildwest-pinball','wildbound-rally','skee-ball','crystal-stack','jungle-temple-pinball','burrow-blitz','skee-ball-2','sky-squadron','midnight-hunt','wilds-duel'].map(id=>[...FELIX_ARCADE_CABINETS,...FELIX_ARCADE_FURNITURE].find(c=>c.id===id))];
const navigation=createResidentNavigation({width:FELIX_ARCADE_BOUNDS.w,height:FELIX_ARCADE_BOUNDS.h,hasStory:s=>s===0,transferGoals:()=>[],spacing:6,alternativeReach:16});
const collision=(_story,x,y,r)=>felixArcadeBlocked(x,y,r);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const roomPeers=g=>(g.players||[]).filter(p=>!p.room&&p.hp>0&&!p.lobbyDisconnected&&expeditionRoom(g,p)===FELIX_ARCADE_ROOM);
const stand=a=>Object.assign(a,{moving:false,walking:false,moveSpeed:0,movementGait:'idle',arcadeFelixPlaying:false,arcadeFelixDozing:false});
const face=(a,b)=>{const len=distance(a,b)||1;a.faceX=(b.x-a.x)/len;a.faceY=(b.y-a.y)/len;};
const away=[{x:242,y:118,story:0},{x:230,y:224,story:0},{x:310,y:112,story:0},{x:392,y:236,story:0},{x:280,y:210,story:0},{x:82,y:230,story:0}];
// Move the folded visitor south of the counter, just outside the prize-booth approach. The tighter local radius stays behind Crystal Stack's front-control zone.
export const FELIX_ARCADE_REMAINS=Object.freeze([{x:433,y:298,id:'folded',inspectRadius:16},{x:505,y:303,id:'slumped'}].map(Object.freeze));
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
 if(distance(a,p)<48||cabinet&&a.cabinet===cabinet.id||a.phase==='sleeping'&&distance(p,bedAccess)<36){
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
 tickFelixInspectSpeech(g,a,peers);
 dt=Math.max(0,Math.min(.05,dt));a.timer-=dt;
 const occupied=a.cabinet&&peers.some(p=>distance(p,cabinetTarget(games.find(c=>c.id===a.cabinet)))<39);
 if((a.phase==='playing'||a.phase==='walk-game')&&occupied){yieldFelixArcadeResident(g,peers.find(p=>distance(p,cabinetTarget(games.find(c=>c.id===a.cabinet)))<39),games.find(c=>c.id===a.cabinet));}
 if(a.phase==='walk-bed'&&peers.some(p=>distance(p,bedAccess)<18)){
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
  if(a.rounds>=2&&peers.every(p=>distance(p,bedAccess)>25)){a.phase='walk-bed';a.target=bedAccess;}
  else nextGame(a,peers);
 }
 if(!a.target)return;
 const arrived=navigation.walk(a,a.target,dt,collision,traffic);
 if(arrived){
  stand(a);
  if(a.phase==='walk-game'&&distance(a,a.target)<8){a.phase='playing';a.timer=12;face(a,games.find(c=>c.id===a.cabinet));a.arcadeFelixPlaying=true;}
  else if(a.phase==='walk-bed'&&distance(a,bedAccess)<8){a.phase='sleeping';a.timer=18;a.arcadeFelixDozing=true;}
  else {a.phase='wander';a.timer=1;a.cabinet=null;}
 }
}
export function arcadeFelixRenderActor(g,size){const a=arcadeFelixResident(g);return a?.phase==='sleeping'?{...a,x:bed.x,y:bed.y-6,faceX:-Math.SQRT1_2,faceY:-Math.SQRT1_2,animationAction:'sleep',arcadeFelixDozing:true,moving:false,walking:false}:a?.phase==='playing'?{...a,animationAction:'idle'}:a;}
export function nearArcadeFelix(g,p){const a=arcadeFelixResident(g);return !!a&&distance(a,p)<=27;}
export function nearArcadeFelixRemains(p){
 const remains=FELIX_ARCADE_REMAINS.filter(o=>distance(o,p)<=(o.inspectRadius??22)).sort((a,b)=>distance(a,p)-distance(b,p))[0];
 if(!remains)return undefined;
 const cabinet=nearestArcadeCabinet(p);
 return cabinet&&distance(arcadeCabinetAccess(cabinet),p)<=distance(remains,p)?undefined:remains;
}
// Inspection is a spatial conversation, not a remote modal. Felix may come
// within earshot; the explorer can leave, decline, or keep playing meanwhile.
const remainsLines=Object.freeze({folded:'Oh, him. We tried the fire a hundred ways. None got him out. That was a long time ago.',slumped:'That poor guy sat down to wait for a way home. I still remember his laugh. Time doesn’t work the same in here.'});
export function inspectArcadeFelixRemains(g,p,remains){
 const a=arcadeFelixResident(g);if(!a||!remains)return false;
 const now=g.trainTest.time||0,text=remainsLines[remains.id]||remainsLines.folded;
 if(a.inspectSpeech?.playerId===p.id&&a.inspectSpeech?.remains===remains.id&&a.inspectSpeech.until>now)return true;
 a.inspectSpeech={playerId:p.id,remains:remains.id,text,until:now+13,started:null};
 if(distance(a,p)<=120&&!p.ui){stand(a);a.phase='wander';a.timer=6;a.cabinet=null;a.target=null;face(a,p);a.inspectSpeech.started=now;a.inspectSpeech.until=now+6.5;}
 return true;
}
function tickFelixInspectSpeech(g,a,peers){
 const speech=a.inspectSpeech;if(!speech)return;
 const now=g.trainTest.time||0,who=peers.find(p=>p.id===speech.playerId);
 if(!who||now>=speech.until){delete a.inspectSpeech;return;}
 if(speech.started!=null)return;
 if(distance(a,who)<=120){stand(a);a.phase='wander';a.timer=5;a.cabinet=null;a.target=null;face(a,who);speech.started=now;speech.until=now+6.5;return;}
 if(a.phase==='inspect-approach')return;
 for(let r=32;r<=72;r+=8)for(let i=0;i<8;i++){
  const theta=i*Math.PI/4,x=who.x+Math.cos(theta)*r,y=who.y+Math.sin(theta)*r;
  if(felixArcadeBlocked(x,y,7)||Math.hypot(x-who.x,y-who.y)<25)continue;
  stand(a);a.phase='inspect-approach';a.cabinet=null;a.target={x,y,story:0};a.timer=0;return;
 }
}
export function arcadeFelixSpeech(g){const a=arcadeFelixResident(g),s=a?.inspectSpeech,now=g.trainTest?.time||0;if(!s||s.started==null||s.until<=now)return null;return {actor:a,text:s.text,elapsed:now-s.started,playerId:s.playerId};}
const lines={
 hello:['Whoa. You actually came through! I’m Felix. Go on, try something. If a game feels off, tell me what happened, not just whether you liked it. I’m always curious.',['games','arrival','feedback','visitors']],
 arrival:['I came for one more round. You know how that goes. Except the way home disappeared; the fireplace wouldn’t take me anywhere. At first I tried to win every game to unlock the exit. Great theory. Absolutely terrible plan.',['floo','time']],
 floo:['Blue fire. Whole body turns into scan lines. Great effect! Except when I do it, nothing happens. I’m either missing a flag or the fire knows I belong here. It works for you; don’t waste that.',['help','experiments','time']],
 help:['If you discover something, tell me. But until then I’d rather you played and had fun than spent your whole visit trying to solve me. Promise me you’ll use the fireplace before you get stuck.',['time','games','experiments']],
 visitors:['Two people came through a long time ago. One kept trying to beat my scores. The other sat in the corner, convinced the fire would eventually turn green. We played together for a while. The fire wouldn’t take them home either.',['time','floo','arrival']],
 time:['Time doesn’t work the same in here. I close my eyes on the bench, open them, and the cabinets are still running. It could be a day or a century. But I can still tell when a jump is one frame late. Sometimes I think everything here is a construct, even the clock.',['construct','games','visitors']],
 construct:['Every thing is a construct. The prizes, the fire, the floor under your boots. Maybe somebody on the other side is nudging pixels around right now. So what? A story still matters if someone cares about it.',['experiments','arrival','time']],
 games:['Oh, the games! Try Dragon Riders. Then try something completely different. That’s what makes an arcade work: different ideas just a few steps apart. By the way, if I’m at a machine, tell me to move.',['feedback','art','favorites','arrival']],
 feedback:['Don’t just tell me it’s fun. Was the jump immediate? Could you see the enemy coming? Did the sound make a hit feel like a hit? Small things add up. Make one better, test it, then make the next thing better.',['art','favorites','games']],
 art:['Pixel art isn’t just drawing little squares. I like a silhouette you understand in one glance, a lovely bit of light under a piece of furniture, a tiny animation that makes a thing feel alive. The details should have a reason.',['feedback','experiments','games']],
 favorites:['One minute I want to fly a dragon, the next I’m designing a world around a squirrel. That’s the trouble with games: every finished idea grows three more. I wouldn’t have it any other way.',['games','experiments','art']],
 experiments:['I keep making little experiments. What if I take the same game and change only its skin? What if the world is underneath the screen? You never know which silly thought becomes the best bit until you can play it. Sometimes this whole room feels more like a construct than a place.',['construct','feedback','arrival']]
};
const labels={arrival:'How did you get here?',floo:'Why doesn’t the fireplace work for you?',help:'Can I help you find a way out?',visitors:'Has anyone else come through?',time:'How long have you been here?',construct:'What do you mean, a construct?',games:'What should I play?',feedback:'How should I test a game?',art:'What makes good pixel art?',favorites:'What are you into lately?',experiments:'What are you tinkering with?'};
export function openArcadeFelixDialogue(g,p){
 // A fresh, deliberate talk in the arcade is the only gift trigger. Never
 // mint gold in the repeatedly evaluated dialogue view or choice handler.
 if(!p||p.ui||p.hp<=0||p.room||p.lobbyDisconnected||!expeditionPlayers(g).includes(p)||expeditionRoom(g,p)!==FELIX_ARCADE_ROOM)return false;
 const a=arcadeFelixResident(g);if(!a||!nearArcadeFelix(g,p))return false;
 stand(a);a.phase='wander';a.timer=2;a.cabinet=null;a.target=null;delete a.inspectSpeech;face(a,p);
 const gold=arcadeGold(p),gift=!p.spectator&&!p.device?.startsWith('net:')?Math.max(0,5-gold):0;
 p.ui={shop:'npc-dialogue',arcadeFelix:true,ownerDevice:p.device,index:0,node:'hello',...(gift?{arcadeGoldGift:gift,revision:gift}:{})};p.consumeInput=true;p.interactUsed=true;p.moving=false;p.charge=0;
 if(gift){p.coins=5;g.persist?.();}
 return true;
}
export function arcadeFelixDialogueView(g,p){
 const a=arcadeFelixResident(g);if(!p.ui?.arcadeFelix||!a)return null;
 const [normalText,branches]=lines[p.ui.node]||lines.hello;
 const gift=p.ui.node==='hello'?p.ui.arcadeGoldGift:0,text=gift?'Hey man, do you need some spare change? Here you go.':normalText;
 // A clarification can refer only to the concept this line actually introduced.
 const choices=branches.filter(id=>id!=='construct'||/\bconstruct\b/i.test(text));
 return {title:'Felix',npc:a,text,...(gift?{notice:'+'+gift+' gold · '+arcadeGold(p)+' gold available'}:{}),choices:[...choices.map(id=>({label:labels[id],action:'felix:'+id})),{label:'See you around.',action:'close'}]};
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
