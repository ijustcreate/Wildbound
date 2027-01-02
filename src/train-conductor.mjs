import {requestConductorDestination,trainRouteStations} from './train-autostop.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {give} from './items.mjs';
import {trainCars,trainRiderWorld,trainWorld} from './train-track.mjs';
import {drawWorldSpeech} from './pixel-chat.mjs';
import {trainChatPlacement,rememberTrainChat} from './train-chat-placement.mjs';
import {northernServiceChoice,requestNorthernService} from './northern-rail.mjs';
import {onCurrentRailService,railServiceOfRide,trainCarsForService,withRailService} from './railway-dual-service.mjs';

const coaches=cs=>cs.filter(c=>['compartments','seats','caboose'].includes(c.kind));
const aisle=c=>c.kind==='compartments'?c.width/2-13:0;
const closeChoice={label:'Back to the carriage',action:'close'};
const services={
 A:{name:'Conductor Iona Reed',line:'Mainland loop',junction:'jungle',greeting:'Iona Reed, Track A, aboard the blue mainland train. We serve the southern loop; change trains at Wilds Junction for the northern islands.',
  look:{hair:'locs',hairColor:'#2f2428',skin:'#a57453',shirt:'#633b4b',pants:'#453744',shoes:'#312a34',eyeColor:'#8f6e54'}},
 B:{name:'Conductor Avery Flint',line:'Northern islands',junction:'wilds-junction-b',greeting:'Avery Flint, Track B, aboard the scarlet train. The islands, Castle Island and the aquarium are my run. Change at Wilds Junction for the mainland.',
  look:{hair:'sidepart',hairColor:'#67523d',skin:'#dbb08a',shirt:'#293c55',pants:'#26364b',shoes:'#282a32'}},
};
const conductorSpeech=(t,text)=>{t.conductorSpeech={text,started:t.time,until:t.time+Math.max(7,Math.ceil(text.length/65)*2.7+1)};};
function conductorReach(t,p,n){
 const r=p.trainRide;
 return n&&onCurrentRailService(t,r)&&p.hp>0&&!r.seat&&!r.driving&&!r.gangway&&!n.gangway&&r.car===n.car&&Math.hypot(r.x-n.x,r.y-n.y)<30;
}
function state(g,cs){const cars=coaches(cs);if(!cars.length)return null;const c=cars[0];return g.trainTest.conductor??={car:c.index,x:0,y:aisle(c),direction:1,phase:'walk',step:0,waitUntil:0,faceX:-1,faceY:0};}
export function tickTrainConductor(g,cs,dt,blocked){
 const t=g.trainTest;if(!t||t.derailed)return;const n=state(g,cs),cars=coaches(cs);if(!n)return;const c=cs[n.car];if(!c){delete t.conductor;return;}
 n.moving=false;if(t.time<n.waitUntil)return;
 const visitor=g.players.find(p=>conductorReach(t,p,n));
 if(visitor){const a=Math.atan2(visitor.trainRide.y-n.y,visitor.trainRide.x-n.x)+c.a;n.faceX=Math.cos(a);n.faceY=Math.sin(a);return;}
 const sign=-n.direction,end=sign*(c.length/2-14),speed=26;
 if(n.gangway){const [a,b]=[trainWorld(c,sign*(c.length/2-14),0),trainWorld(cs[n.gangway.to],-sign*(cs[n.gangway.to].length/2-14),0)],length=Math.hypot(b.x-a.x,b.y-a.y);n.gangway.progress=Math.min(1,n.gangway.progress+speed*dt/Math.max(1,length));n.moving=true;n.step+=speed*dt*.13;n.faceX=(b.x-a.x)/Math.max(1,length);n.faceY=(b.y-a.y)/Math.max(1,length);if(n.gangway.progress>=1){n.car=n.gangway.to;n.x=-sign*(cs[n.car].length/2-14);n.y=0;delete n.gangway;n.phase='enter';}return;}
 const goal=n.phase==='enter'?{x:n.x,y:aisle(c)}:n.phase==='align'?{x:end,y:0}:{x:end,y:aisle(c)},dx=goal.x-n.x,dy=goal.y-n.y,length=Math.hypot(dx,dy),step=Math.min(length,speed*dt);
 if(length>.1){const x=n.x+dx/length*step,y=n.y+dy/length*step;if(!blocked(t,c,x,y)){n.x=x;n.y=y;n.moving=true;n.step+=step*.13;n.faceX=Math.cos(c.a)*dx/length-Math.sin(c.a)*dy/length;n.faceY=Math.sin(c.a)*dx/length+Math.cos(c.a)*dy/length;}else n.waitUntil=t.time+1;return;}
 if(n.phase==='enter')n.phase='walk';else if(n.phase==='walk')n.phase='align';else{const next=cars[cars.findIndex(q=>q.index===n.car)+n.direction];if(next&&Math.abs(next.index-n.car)===1){n.gangway={to:next.index,direction:sign,progress:0};}else{n.direction*=-1;n.phase='enter';n.waitUntil=t.time+2.5;}}
}
export function trainConductor(g,cs){
 const t=g.trainTest;if(!t||t.derailed)return null;const n=state(g,cs);if(!n||!cs[n.car])return null;const car=cs[n.car],q=trainRiderWorld(cs,n),local={x:n.x,y:n.y};
 const service=t.railServiceState?t.railService:null,character=services[service];
 const actor={id:'train-conductor'+(service?'-'+service:''),name:character?.name||'The Conductor',sprite:'player',kind:'player',hp:1,invincible:true,unattackable:true,x:q.x,y:q.y-20-q.z,faceX:n.faceX,faceY:n.faceY,moving:n.moving,walking:true,step:n.step,moveSpeed:n.moving?26:0,equipment:{},appearance:{...DEFAULT_APPEARANCE,...(character??services.B).look,trainConductor:service||true}};
 return {id:service?'conductor-'+service:'conductor',name:actor.name,car,local,ride:{car:n.car,x:n.x,y:n.y,...(n.gangway?{gangway:{...n.gangway}}:{})},actor};
}
export function nearbyTrainConductor(g,p,cs){const n=trainConductor(g,cs);return conductorReach(g.trainTest,p,n?.ride)?n:null;}
export function interactTrainConductor(g,p,cs){
 const n=nearbyTrainConductor(g,p,cs);if(!n)return false;const t=g.trainTest;
 const service=t.railServiceState?t.railService:null;
 let greeting=services[service]?.greeting||'Tickets, please. I can tell you which platforms we serve and arrange a stop.';
 p.npcQuests??={};const s=p.npcQuests.train_students??={received:{},pending:[]};s.received??={};
 if(!s.received.conductor&&!p.inventory.some(i=>i?.type==='golden_train_ticket'&&i.qty>0)){
  if(!give(p.inventory,'golden_train_ticket',1))greeting='Make one space in your backpack for your golden ticket. We can still arrange a stop.';
  else{
   s.received.conductor=true;t.studentRewards??={};(t.studentRewards[p.id]??=[]).push({id:'conductor',type:'golden_train_ticket',qty:1});
   greeting=(service?greeting+' ':'')+'Keep this golden ticket in your backpack for ten percent more experience.';
   g.onSound?.('pickup',p);if(t.persistent)g.persist?.();
  }
 }
 p.ui={shop:'npc-dialogue',trainConductor:true,npcId:n.id,ownerDevice:p.device,node:'greeting',index:0,greeting,railService:service};
 p.consumeInput=true;p.charge=0;t.conductor.waitUntil=t.time+7;
 conductorSpeech(t,greeting);return true;
}

function activeConductorDialogue(g,p){
 const t=g.trainTest,u=p.ui;
 return t&&!t.derailed&&u?.trainConductor&&u.ownerDevice===p.device&&conductorReach(t,p,t.conductor)?t:null;
}

function inRiderService(g,p,run){
 const t=g.trainTest;
 return withRailService(t,railServiceOfRide(t,p.trainRide),run);
}

function trackStops(t,service){return withRailService(t,service,()=>trainRouteStations(t));}

function trackDirectory(t,p,npc){
 const u=p.ui,service=t.railService,destination=t.conductorDestination,transfer=destination?.transfer;
 const title='Track '+service+' · '+services[service].line;
 if(u.node==='transfer-arranged')return {npc,title:'Transfer at Wilds Junction',text:u.confirmation,choices:[closeChoice,{label:'All destinations',action:'stations'}]};
 if(u.node.startsWith('stations:')){
  const asked=u.node.slice(9),onThisTrain=asked===service,other=services[asked];
  if(!other)return {npc,title,text:u.greeting,choices:[{label:'All destinations',action:'stations'},closeChoice]};
  const choices=trackStops(t,asked).map(stop=>({label:stop.name,action:`station:${asked}:${stop.id}`,
   detail:stop.id===other.junction?'Platform '+asked+' · Transfer here':onThisTrain?'Direct on Track '+service:'Change at Wilds Junction'}));
  return {npc,title:'Track '+asked+' · '+other.line,text:onThisTrain?'Choose a direct stop.':'I can take you to Wilds Junction. Change to Track '+asked+' there.',
   notice:u.notice,choices:[...choices,{label:'Both tracks',action:'stations'},closeChoice]};
 }
 if(u.node==='stations')return {npc,title:'Wild Lands destinations',text:'Direct stations are on this track. Change trains at Wilds Junction to reach the other line.',
  choices:Object.entries(services).map(([id,entry])=>({label:'Track '+id+' · '+entry.line,action:'stations:'+id,detail:id===service?'This train':'Transfer at Wilds Junction'})).concat([{label:'Back to the conductor',action:'greeting'},closeChoice])};
 const current=trainRouteStations(t).find(stop=>stop.id===destination?.stationId);
 const follow=p.railTransfer?.service===service&&trainRouteStations(t).find(stop=>stop.id===p.railTransfer.stationId);
 return {npc,title,text:transfer?'We’ll stop at Wilds Junction. Change to Track '+transfer.service+' for '+transfer.name+'. Ask that conductor for the remaining journey time.':current?'We are taking the train to '+current.name+'.':u.greeting,
  choices:[...(follow?[{label:'Continue to '+follow.name,action:`station:${service}:${follow.id}`}]:[]),{label:'All destinations',action:'stations'},closeChoice]};
}

function routeTrackDestination(g,p,action){
 const t=g.trainTest,service=t.railService,[,requested,id]=action.split(':'),station=services[requested]&&trackStops(t,requested).find(stop=>stop.id===id);
 if(!station)return {ok:false,message:'That platform is unavailable.'};
 if(requested===service){
  const previous=p.railTransfer;delete p.railTransfer;
  const result=requestConductorDestination(g,p,id);
  if(!result.ok&&previous)p.railTransfer=previous;
  return result;
 }
 const transfer={service:requested,stationId:id,name:station.name},junction=trainRouteStations(t).find(stop=>stop.id===services[service].junction);
 if(!junction)return {ok:false,message:'Wilds Junction is unavailable on this track.'};
 const position=t.distance+(t.routeSegments?.at(-1)?.offset||0),delta=position-junction.s;
 const atTransfer=t.speed<.05&&Math.abs(delta-Math.round(delta/t.route.length)*t.route.length)<2.5;
 const previous=p.railTransfer;p.railTransfer=transfer;
 const result=atTransfer?{ok:true}:requestConductorDestination(g,p,junction.id,{transfer});
 if(!result.ok){if(previous)p.railTransfer=previous;else delete p.railTransfer;return result;}
 if(atTransfer)g.persist?.();
 return {ok:true,transfer:true,message:"That's on the other line. "+(atTransfer?"We're at Wilds Junction now.":"I'll take you to Wilds Junction. "+result.message)+' Switch to Track '+requested+' for '+station.name+'. Its conductor can tell you how long the rest of the journey will take.'};
}

export function trainConductorDialogueView(g,p){
 return inRiderService(g,p,()=>conductorView(g,p));
}
function conductorView(g,p){
 const t=activeConductorDialogue(g,p),u=p.ui;
 if(!t)return {text:'The conductor has moved on.',choices:[closeChoice]};
 const npc=trainConductor(g,t.railServiceState?trainCarsForService(t,t.railService):trainCars(t))?.actor,stops=trainRouteStations(t);
 if(t.railServiceState)return trackDirectory(t,p,npc);
 if(u.node==='stations')return {npc,title:'Stations on this line',text:stops.length?'Choose where you would like the train to stop.':'There are no platforms on this line.',notice:u.notice,choices:[...stops.map(stop=>({label:stop.name,action:'station:'+stop.id})),{label:'Back to the conductor',action:'greeting'},closeChoice]};
 const destination=stops.find(stop=>stop.id===t.conductorDestination?.stationId);
 const northern=northernServiceChoice(t);
 return {npc,title:'Railway service',text:destination?'We are taking the train to '+destination.name+'.':u.greeting,choices:[{label:'Which station?',action:'stations'},...(northern?[northern]:[]),closeChoice]};
}

export function trainConductorDialogueAction(g,p,action){
 return inRiderService(g,p,()=>conductorAction(g,p,action));
}
function conductorAction(g,p,action){
 const t=activeConductorDialogue(g,p),u=p.ui;
 if(!t||action==='close'){p.ui=null;p.consumeInput=true;return true;}
 const {choices}=conductorView(g,p);
 if(['next','prev','up','down'].includes(action)){
  const step=action==='next'||action==='down'?1:-1;
  u.index=(u.index+step+choices.length)%choices.length;return true;
 }
 if(action==='use')action=choices[u.index]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(!choices.some(choice=>choice.action===action))return true;
 if(action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(action==='stations'||action==='greeting'||action.startsWith('stations:')){u.node=action;u.index=0;delete u.notice;return true;}
 const result=t.railServiceState?routeTrackDestination(g,p,action):action==='north-rail-service'?requestNorthernService(g,p):requestConductorDestination(g,p,action.slice('station:'.length));
 if(!result.ok){u.notice=result.message;return true;}
 conductorSpeech(t,result.message);p.consumeInput=true;
 if(result.transfer){u.node='transfer-arranged';u.confirmation=result.message;u.index=0;delete u.notice;return true;}
 p.ui=null;
 return true;
}

export function tickTrainConductorDialogue(g,p){
 if(!inRiderService(g,p,()=>activeConductorDialogue(g,p))){p.ui=null;p.consumeInput=true;}
}

export function drawConductorSpeech(c,g,cs,camera,w,h,actors,n=trainConductor(g,cs)){
 const t=g.trainTest,s=t.conductorSpeech;
 if(!n||!s||s.until<t.time||!g.players.some(p=>onCurrentRailService(t,p.trainRide)&&(s.arrival||p.trainRide.car===n.car.index)&&!p.ui?.trainConductor))return;
 const x=w/2+(n.actor.x-camera.x)*camera.zoom,y=h/2+(n.actor.y-camera.y-36)*camera.zoom;
 const remote=s.arrival&&(x<0||x>w||y<0||y>h);
 const b=drawWorldSpeech(c,{text:s.text,name:t.railServiceState?n.actor.name:'Conductor',
  anchorX:remote?w/2:x,anchorY:remote?62:y,
  width:w,height:h,topInset:62,page:Math.floor((t.time-(s.started??s.until-7))/2.7),
  ...trainChatPlacement(g,cs,camera,w,h,actors||[n.actor],n.id)});
 if(b)rememberTrainChat(g,n.id,b);
 return b;
}
