import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {count} from './items.mjs';
import {HOLLOW_GATE} from './wild-mountain-layout.mjs';
import {scoobyCase} from './scooby-case-layout.mjs';
import {ownsScooby,recruitScooby,befriendScooby,scoobyLikesExplorer,reconcileScoobyWhistle} from './scooby-pet.mjs';

const characters=[
 {id:'fred',name:'Fred Jones',dx:115,dy:63,faceX:.55,faceY:1,
  appearance:{hair:'sidepart',hairColor:'#dfbd59',shirt:'#e1ddcc',pants:'#39688d',shoes:'#583a2d'},
  equipment:{back:'hogwarts_scarf_red'},
  greeting:'Okay, gang. Let’s work the wreck in pairs. The harbor ledger has One-Eyed Willy sailing in. No one ever saw his ship sail out.',
  clue:'We can use the gangplank. Once we see what’s walking around on deck, I’ll check the forward hold with Velma.'},
 {id:'velma',name:'Velma Dinkley',dx:171,dy:50,faceX:-.7,faceY:1,
  appearance:{hair:'bob',hairColor:'#884d3c',face:'glasses',shirt:'#da874c',pants:'#794045',shoes:'#8a4d51'},
  greeting:'A treasure tally and a harbor ledger with no return date. The tide marks put the wreck inside the mountain. The walking bones are the part I can’t account for.',
  clue:'The cabin door is forward of the hold’s bulkhead. At Willy’s table, examine the chair at the head. That’s where the captain would have sat.'},
 {id:'daphne',name:'Daphne Blake',dx:215,dy:81,faceX:-.8,faceY:.3,
  appearance:{hair:'long',hairColor:'#b6653e',shirt:'#79638f',pants:'#b17c91',shoes:'#61466c'},
  equipment:{back:'hogwarts_scarf_green'},
  greeting:'The sailor who told me about Willy’s gold drew every bend in this cave from memory. He went quiet when I asked what chased him out.',
  clue:'Watch the ceiling on those cave paths. If dust starts falling or a shadow gets bigger under your feet, move. You can look for clues once you’re clear.'},
 {id:'shaggy',name:'Shaggy Rogers',dx:191,dy:131,faceX:-.9,faceY:-.2,
  appearance:{hair:'shag',hairColor:'#846142',facialHair:'goatee',shirt:'#8b9b59',pants:'#855c49',shoes:'#4b463b'},
  greeting:'Like, the whole ship is his hiding place? Scoob and I volunteered to guard the lunch. We’re taking it really seriously.',
  clue:'Something was stomping around on the open deck, so we voted to look for clues on the beach. Two votes, and we both showed up.'},
 {id:'scooby',name:'Scooby-Doo',dx:137,dy:121,faceX:.8,faceY:.6,dog:true,
  greeting:'Ruh-roh! Rirate bones by the boat! Raggy, did you smell those too?',
  clue:'Right below deck! A chair and a big bone pirate. I’ll rait here with Raggy.'},
].map(({dx,dy,appearance,...npc})=>({...npc,npcId:npc.id,title:'Mystery Inc.',
 x:HOLLOW_GATE.x+dx,y:HOLLOW_GATE.y+dy,hp:1,maxHp:1,kind:npc.dog?'golden_retriever':'player',sprite:npc.dog?'golden_retriever':'player',
 appearance:{...DEFAULT_APPEARANCE,...appearance},equipment:npc.equipment||{},
}));

export {characters as MYSTERY_INC_PROFILES};

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const close={label:'Good luck with the case.',action:'close'};
const question={label:'Have you found a clue?',action:'clue'};
const giveSnack={label:'Give Scooby a Scooby Snack',action:'give-scooby-snack'};
const joinScooby={label:'I would love to have Scooby along!',action:'accept-scooby-whistle'};
const snackMoments=new WeakMap(),reunions=new WeakMap();

function mysterySiteOpen(g){
 const t=g.trainTest;
 return t?.design.wildLands&&!t.design.activeRoom&&!t.wildLandsOverview;
}

export function mysteryVisitors(g){
 if(!mysterySiteOpen(g))return [];
 // Keep the recruitment encounter available to other local explorers.
 const list=g.players?.length&&g.players.every(ownsScooby)?characters.filter(npc=>!npc.dog):characters;
 const heartTime=(snackMoments.get(g)??0)-(g.time||0);
 return heartTime>0?list.map(n=>n.dog?{...n,heartTime}:n):list;
}

function isVisitor(p){return p.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.broomMount&&!p.vehicleId&&!p.swimming;}

function nearby(g,p){
 if(!isVisitor(p)||p.ui||distance(HOLLOW_GATE,p)>310)return null;
 let best=null,reach=53;
 for(const npc of mysteryVisitors(g)){
  const gap=distance(npc,p);
  if(gap<reach){reach=gap;best=npc;}
 }
 return best;
}

export function mysteryPrompt(g,p){
 const npc=nearby(g,p);
 return npc?'TALK TO '+npc.name.toUpperCase():'';
}

export function interactMystery(g,p){
 if(mysterySiteOpen(g))reconcileScoobyWhistle(g,p,true);
 const npc=nearby(g,p);
 if(!npc)return false;
 p.ui={shop:'npc-dialogue',mysteryVisitor:npc.id,ownerDevice:p.device,index:0,node:'greeting'};
 p.consumeInput=true;p.interactUsed=true;p.charge=0;p.moving=false;
 g.onSound?.('ui',p);
 return true;
}

export function mysteryDialogue(g,p){
 const u=p.ui;
 const eligible=isVisitor(p)&&u.ownerDevice===p.device&&mysterySiteOpen(g);
 const visitors=u.node==='recruited'?characters:mysteryVisitors(g);
 const npc=eligible?visitors.find(n=>n.id===u.mysteryVisitor&&distance(n,p)<=80):null;
 if(!npc)return {text:u.mysteryVisitor==='scooby'?'Rook for me at the cave mouth. I’m raiting with Raggy.':'Mystery Inc. is back at the cave mouth.',choices:[close]};
 if(npc.id==='shaggy'&&u.node==='recruited'){
  return {npc,text:"Like, you two are practically best friends already! Take this whistle. When you need Scoob, give it a little toot. Have fun, buddy!",choices:[close]};
 }
 if(npc.dog&&scoobyLikesExplorer(p)){
  return {npc,text:"Rehehehe! Ranks! You're my friend! Raggy, look!",choices:[close]};
 }
 if(npc.id==='shaggy'&&scoobyLikesExplorer(p)){
  return {npc,text:"Zoinks! Like, Scoob really likes you! Want him to hang out with you for a while? I've got a whistle so you can call him whenever you need him.",choices:[joinScooby,close]};
 }
 const clue=u.node==='clue';
 const choices=clue?[]:[question];
 if(npc.dog&&!ownsScooby(p)&&count(p,'scooby_snack')>0)choices.push(giveSnack);
 choices.push(close);
 return {npc,text:clue?npc.clue:npc.greeting,choices};
}

export function mysteryDialogueAction(g,p,action){
 const u=p.ui,{npc,choices}=mysteryDialogue(g,p);
 if(action==='use')action=choices[u.index]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(!npc||action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(['next','down','prev','up'].includes(action)){
  const step=action==='next'||action==='down'?1:-1;
  u.index=(u.index+choices.length+step)%choices.length;
 }else if(action==='clue'&&u.node==='greeting'){
  u.node='clue';u.index=0;
 }else if(action===giveSnack.action&&choices.includes(giveSnack)&&befriendScooby(g,p)){
  snackMoments.set(g,(g.time||0)+3);
  g.effects?.push({x:npc.x,y:npc.y-46,text:'♥',color:'#ff9eaf',life:2});
  g.onSound?.('heal',npc);u.node='greeting';u.index=0;delete u.notice;
 }else if(action===joinScooby.action&&choices.includes(joinScooby)&&scoobyLikesExplorer(p)&&recruitScooby(g,p)){
  u.node='recruited';u.index=0;delete u.notice;
 }
 return true;
}

// One brief greeting per visit, with enough distance hysteresis that moving
// around Shaggy does not make Scooby loop the same interaction.
export function scoobyShaggyReunion(g,p,pet){
 const layer=g.trainTest?.design?.activeRoom||'surface';
 const shaggy=mysterySiteOpen(g)?characters.find(n=>n.id==='shaggy'):scoobyCase(layer)?.friends?.shaggy;
 const now=g.time||0;
 if(!shaggy||!isVisitor(p)||pet.swimming||pet.hp<=0||distance(p,shaggy)>190){
  reunions.delete(pet);return null;
 }
 let visit=reunions.get(pet);
 if(visit&&(visit.layer!==layer||now<visit.started)){reunions.delete(pet);visit=null;}
 if(!visit){
  if(distance(p,shaggy)>125||distance(pet,p)>165)return null;
  let point=null;
  for(let i=0;i<8;i++){
   const a=Math.atan2(pet.y-shaggy.y,pet.x-shaggy.x)+i*Math.PI/4;
   const candidate={x:shaggy.x+Math.cos(a)*26,y:shaggy.y+Math.sin(a)*26};
   if(!g.blocked(candidate.x,candidate.y,8,false,false,false,0)){point=candidate;break;}
  }
  if(!point)return null;
  visit={point,layer,started:now,until:now+4};reunions.set(pet,visit);
 }
 if(now>visit.until)return null;
 if(distance(pet,visit.point)<=8&&!visit.greeted){
  visit.greeted=true;visit.until=now+1.7;pet.heartTime=Math.max(pet.heartTime||0,1.7);
 }
 if(!visit.greeted){
  // The owner may be standing directly between Scooby and Shaggy. Walk
  // around them rather than repeatedly pushing into their collision circle.
  if(visit.waypoint&&distance(pet,visit.waypoint)<=8)delete visit.waypoint;
  if(!visit.waypoint){
   const dx=visit.point.x-pet.x,dy=visit.point.y-pet.y,span=Math.hypot(dx,dy)||1,fx=dx/span,fy=dy/span;
   const ox=p.x-pet.x,oy=p.y-pet.y,along=ox*fx+oy*fy,cross=ox*fy-oy*fx;
   if(along>0&&along<span&&Math.abs(cross)<30){
    for(const side of [cross>=0?1:-1,cross>=0?-1:1]){
     const waypoint={x:pet.x-fy*side*40,y:pet.y+fx*side*40};
     if(!g.blocked(waypoint.x,waypoint.y,8,false,false,false,0)){visit.waypoint=waypoint;break;}
    }
   }
  }
 }
 return {point:visit.waypoint||visit.point,shaggy,greeted:visit.greeted};
}