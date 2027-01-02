import {fleeUndead} from './hardcore-characters.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {WIZARD_CARDS} from './wizard-cards.mjs';
import {DAY_LENGTH} from './night-cycle.mjs';
import {createResidentNavigation} from './resident-navigation.mjs';
import {CASTLE_PLAN_SIZE,CASTLE_SCALE} from './hogwarts-castle-plans.mjs';
import {HOGWARTS_FLOORS,hogwartsCastleBlocked,hogwartsCastleRoomAt} from './hogwarts-castle.mjs';
import {hogwartsLocalPoint,hogwartsWorldPoint} from './hogwarts-layout.mjs';
import {HOGWARTS_CAST,HOGWARTS_CAST_EXCHANGES} from './hogwarts-cast-schedule.mjs';
import {DIVINATION_CLASSROOM,DIVINATION_TOWER_MAP,HOGWARTS_DIVINATION_ROOM,divinationTowerWalkable} from './hogwarts-divination-room.mjs';
import {DIVINATION_LESSON_STOPS,DIVINATION_READINGS,DIVINATION_WALK_UP_OMENS,HOGWARTS_DIVINATION_CAST,TRELAWNEY_ID} from './hogwarts-divination-lesson.mjs';
import {HOGWARTS_OBSERVATORY_TEACHER,observatoryLessonText} from './hogwarts-observatory-room.mjs';
import {meteorStage,observatoryWeather} from './observatory-meteors.mjs';
import {observatoryLessonState} from './observatory-ui.mjs';
import {tickLibraryLibrarian} from './hogwarts-library-life.mjs';

const cards = new Map(WIZARD_CARDS.map(card => [card.id,card]));
const runtimes = new WeakMap();
const points = new WeakMap();
const distances = new Map();
const arrivalRoutes = new WeakMap();
const radius = 7;
const towerFloor = floor => floor===HOGWARTS_DIVINATION_ROOM;
const floorMap = id => towerFloor(id)?DIVINATION_TOWER_MAP:HOGWARTS_FLOORS[id];
const hasFloor = id => towerFloor(id)||Object.hasOwn(HOGWARTS_FLOORS,id);
const residentBlocked=(floor,x,y,r,design) => towerFloor(floor)?!divinationTowerWalkable(x,y,r):hogwartsCastleBlocked(floor,x,y,r,design);
const residentRoomAt=(floor,x,y) => towerFloor(floor)?DIVINATION_CLASSROOM:hogwartsCastleRoomAt(floor,x,y);
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const close = {label:'See you around the castle.',action:'close'};
const lessonMenu='observatory-lesson';
const lessonAction='observatory-object:';
const omenAction='divination-reading:';
const omenChoices=Object.entries(DIVINATION_READINGS).map(([key,reading])=>({label:reading.choice,action:omenAction+key}));

function floorDistances(destination) {
  if (distances.has(destination)) return distances.get(destination);
  const levels = new Map([[destination,0]]), pending = [destination];
  for (const floor of pending) {
    for (const {to} of floorMap(floor).ports) {
      if (!hasFloor(to) || levels.has(to)) continue;
      levels.set(to,levels.get(floor)+1);
      pending.push(to);
    }
  }
  distances.set(destination,levels);
  return levels;
}

function arrivalCanReach(floor,arrival,goal,radius) {
  let reachable=arrivalRoutes.get(goal);
  if (!reachable) {reachable=new Map();arrivalRoutes.set(goal,reachable);}
  const key=`${floor}:${arrival.x}:${arrival.y}:${radius}`;
  if (!reachable.has(key)) reachable.set(key,Boolean(residentNavigator().route({...arrival,story:floor,radius},goal,residentBlocked,false)));
  return reachable.get(key);
}

function stairGoals(floor,destination,blocked,r,goal) {
  const levels = floorDistances(destination);
  return floorMap(floor).ports.flatMap(port => {
    if (!hasFloor(port.to)) return [];
    if (floor===destination) {
      const returns=floorMap(port.to).ports.filter(back=>back.to===floor).map(back=>
        floorMap(floor).ports.find(landing=>landing.id===back.toPort));
      if (!returns.some(landing=>landing && arrivalCanReach(floor,landing.arrival,goal,r))) return [];
    } else if (!(levels.get(port.to)<levels.get(floor))) return [];
    const exit = floorMap(port.to).ports.find(candidate => candidate.id===port.toPort);
    if (!exit || blocked(port.to,exit.arrival.x,exit.arrival.y,r)) return [];
    if (port.to===destination && !arrivalCanReach(destination,exit.arrival,goal,r)) return [];
    const transfer = {...exit.arrival,story:port.to};
    return [port,port.arrival].map(({x,y}) => ({x,y,transfer}));
  });
}

let navigator;

function residentNavigator() {
  const size=CASTLE_PLAN_SIZE*CASTLE_SCALE;
  return navigator??=createResidentNavigation({width:size,height:size,hasStory:hasFloor,transferGoals:stairGoals,alternativeReach:0,floorRelays:true});
}

export function hogwartsShiftPoint(shift) {
  if (points.has(shift)) return points.get(shift);
  const {floor,room} = shift;
  const x = shift.x*CASTLE_SCALE, y = shift.y*CASTLE_SCALE;
  const fixed = floorMap(floor).ports;
  const clear = candidate => !residentBlocked(floor,candidate.x,candidate.y,radius+1) &&
    residentRoomAt(floor,candidate.x,candidate.y)===room;
  let point = null;
  for (let r=0; r<=128 && !point; r+=8) {
    const ring = r===0 ? [{x,y}] : Array.from({length:16},(_,i) => ({
      x:x+r*Math.cos(i*Math.PI/8),y:y+r*Math.sin(i*Math.PI/8),
    }));
    point = ring.find(candidate => clear(candidate) && fixed.every(port => distance(port,candidate)>36));
  }
  const destination = point ? {...point,story:floor} : null;
  points.set(shift,destination);
  return destination;
}

export function hogwartsShiftIndex(g,profile) {
  if (profile.shifts.length===1) return 0;
  const time = ((g.sky?.elapsed ?? g.trainTest?.time ?? 0)%DAY_LENGTH+DAY_LENGTH)%DAY_LENGTH;
  return time >= (profile.startAt ?? 24) && time < profile.changeAt ? 0 : 1;
}

function makeResident(g,profile,index) {
  const shift = hogwartsShiftIndex(g,profile);
  const point = hogwartsShiftPoint(profile.shifts[shift]);
  if (!point) return null;
  const card = cards.get(profile.id);
  const appearance = {...DEFAULT_APPEARANCE,...card?.appearance,...profile.look};
  const equipment = {...card?.equipment,...profile.gear};
  return {...point,id:`hogwarts:${profile.id}`,residentId:profile.id,name:profile.name||card.name,title:profile.title,
    profile,shift,index,kind:'player',sprite:'player',hp:1,maxHp:1,size:profile.size,
    faceX:0,faceY:1,step:0,appearance,equipment,speed:profile.speed??64,radius,
    visitorCreature:profile.visitorCreature,divinationCostume:profile.divinationCostume};
}

function cast(g) {
  const t = g.trainTest;
  if (!hasFloor(t?.design.activeRoom)) return null;
  if (!runtimes.has(t)) runtimes.set(t,{
    actors:HOGWARTS_CAST.map((profile,index) => makeResident(g,profile,index)).filter(Boolean),
    nextExchange:0,conversation:null,
  });
  const group=runtimes.get(t);
  if (towerFloor(t.design.activeRoom) && !group.divination) {
    const actors=HOGWARTS_DIVINATION_CAST.map((profile,i)=>makeResident(g,profile,group.actors.length+i)).filter(Boolean);
    group.actors.push(...actors);
    group.divination={stops:0,until:0,reading:null,audience:new WeakMap(),walkUps:0,choices:new WeakMap()};
  }
  t.imperioResidents=group.actors;t.imperioRoute=imperioRoute;
  return group;
}

function imperioRoute(actor,target){
 const from={...actor,...hogwartsLocalPoint(actor)},to={...hogwartsLocalPoint(target),story:actor.story};
 return residentNavigator().route(from,to,residentBlocked,false)?.waypoints.map(hogwartsWorldPoint);
}

function face(actor,target) {
  const gap = distance(actor,target);
  if (gap>.01) Object.assign(actor,{faceX:(target.x-actor.x)/gap,faceY:(target.y-actor.y)/gap});
}

export const hogwartsCastRoute = (position,destination) => residentNavigator().route({radius,...position},destination,residentBlocked);

export function hogwartsSight(floor,from,to,design) {
  const samples = Math.ceil(distance(from,to)/4);
  for (let i=1; i<samples; i++) {
    const t = i/samples;
    if (residentBlocked(floor,from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t,0,design)) return false;
  }
  return true;
}

function visitor(p) {
  return p.hp>0 && !p.room && !p.trainRide && !p.pirateRide && !p.broomMount && !p.wingHover && !p.vehicleId;
}

function inReach(g,p,actor,reach) {
  const floor = g.trainTest?.design.activeRoom;
  if (!actor || !visitor(p) || actor.story!==floor) return false;
  const local = hogwartsLocalPoint(p);
  return distance(actor,local)<=reach && hogwartsSight(floor,local,actor,g.trainTest.design);
}

const cueFor = {cast:'hogwartsSpark',read:'hogwartsPage',write:'hogwartsPage',tend:'hogwartsVial',watch:'hogwartsMechanism'};
const poses = {cast:'cast',read:'carry',write:'interact',tend:'pickup',look:'interact',watch:'interact',listen:'idle'};

function animate(actor,time,talking) {
  const shift = actor.profile.shifts[actor.shift];
  const beat = actor.demoAt === undefined ? (time+actor.index*1.43)%9 : time-actor.demoAt;
  const presenting = actor.demoAt !== undefined && beat<1.85;
  if (actor.demoAt !== undefined && !presenting) delete actor.demoAt;
  actor.interactionArt = false;
  actor.animationAction = undefined;
  actor.poseTime = undefined;
  actor.magic = 0;
  if (actor.moving || talking&&!presenting) return;
  if (beat >= 2.1 && !['read','listen'].includes(shift.activity)) return;
  actor.animationAction = poses[shift.activity];
  actor.poseTime = shift.activity==='read' ? .36+Math.sin(time*3)*.05 : Math.min(1,beat/1.3);
  if (shift.activity==='read') actor.interactionArt = 'openBook';
  if (shift.activity==='tend') actor.interactionArt = 'seedling';
  if (shift.activity==='cast' && beat>.3 && beat<1.2) actor.magic = (beat-.3)/.9;
}

function chooseExchange(g,group,floor,time) {
  if (time<group.nextExchange) return;
  group.nextExchange = time+8;
  const available = actor => actor.story===floor && !actor.imperio && !actor.moving && !g.players.some(p => p.ui?.hogwartsResident===actor.residentId);
  for (const {a,b,lines} of HOGWARTS_CAST_EXCHANGES) {
    const left = group.actors.find(actor => actor.residentId===a);
    const right = group.actors.find(actor => actor.residentId===b);
    if (!left || !right || !available(left) || !available(right) || distance(left,right)>132 || !hogwartsSight(floor,left,right,g.trainTest.design)) continue;
    if (!g.players.some(p => visitor(p) && distance(left,hogwartsLocalPoint(p))<208)) continue;
    const last = Math.max(left.lastExchange??-Infinity,right.lastExchange??-Infinity);
    if (time-last<42) continue;
    left.lastExchange = right.lastExchange = time;
    group.conversation = {left,right,lines,starts:time};
    return;
  }
}

function teachDivination(g,group,actor,dt,time,talker) {
  const lesson=group.divination;
  const offDuty=!towerFloor(g.trainTest.design.activeRoom)||talker;
  if (offDuty || time<lesson.until) {
    if (offDuty) lesson.reading=null;
    actor.moving=actor.walking=false;
    actor.moveSpeed=0;
    actor.movementGait='idle';
    if (talker) face(actor,hogwartsLocalPoint(talker));
    return;
  }
  lesson.reading=null;
  const desired=hogwartsShiftIndex(g,actor.profile);
  const changingShift=actor.shift!==desired;
  const index=lesson.stops%DIVINATION_LESSON_STOPS.length;
  const circuit=Math.floor(lesson.stops/DIVINATION_LESSON_STOPS.length);
  const stop=DIVINATION_LESSON_STOPS[index];
  const goal=hogwartsShiftPoint(changingShift?actor.profile.shifts[desired]:stop);
  if (!residentNavigator().walk(actor,goal,dt,residentBlocked,group.actors)) return;
  if (changingShift) {
    actor.shift=desired;
    lesson.until=time+1;
    return;
  }
  const student=stop.student&&group.actors.find(candidate=>candidate.residentId===stop.student&&distance(actor,candidate)<100&&
    hogwartsSight(HOGWARTS_DIVINATION_ROOM,actor,candidate)&&!g.players.some(p=>p.ui?.hogwartsResident===candidate.residentId));
  const walkUp=!stop.student&&g.players.find(p=>!p.ui&&time-(lesson.audience.get(p)??-Infinity)>42&&inReach(g,p,actor,78));
  const target=student||walkUp&&hogwartsLocalPoint(walkUp)||{x:actor.x+(actor.x<280?-1:1),y:actor.y};
  const source=stop.readings[circuit%stop.readings.length];
  const lines=walkUp?[DIVINATION_WALK_UP_OMENS[lesson.walkUps++%DIVINATION_WALK_UP_OMENS.length]]:source;
  face(actor,target);
  if (walkUp) lesson.audience.set(walkUp,time);
  actor.demoAt=time;
  const replyAt=time+3.7;
  lesson.until=replyAt+(student&&lines[1]?3.1:.7);
  lesson.reading={teacher:actor,student,lines,replyAt,ends:lesson.until-.55};
  lesson.stops++;
}

export function tickHogwartsCast(g,dt) {
  const group = cast(g);
  if (!group) return;
  const time = g.trainTest.time, floor = g.trainTest.design.activeRoom;
  const revision=g.boundlessSceneryRevision||0;
  if(!group.blocked||group.placementRevision!==revision){
    group.placementRevision=revision;
    group.blocked=(room,x,y,r)=>residentBlocked(room,x,y,r,g.trainTest.design);
  }
  const chat = group.conversation;
  if (chat && (chat.left.imperio || chat.right.imperio || chat.left.story!==floor || chat.right.story!==floor || time-chat.starts>=5.8 ||
      g.players.some(p => [chat.left.residentId,chat.right.residentId].includes(p.ui?.hogwartsResident)))) group.conversation=null;
  for (const actor of group.actors) {
    if(actor.story===g.trainTest.design.activeRoom&&fleeUndead(g,actor,dt))continue;
    if(actor.imperio)continue;
    if(g.sky?.campMorning&&actor.campMorning!==g.sky.campMorning){
      const shift=hogwartsShiftIndex(g,actor.profile),point=hogwartsShiftPoint(actor.profile.shifts[shift]);
      if(point)Object.assign(actor,point,{shift,moving:false,walking:false});
      actor.campMorning=g.sky.campMorning;
    }
    const talker = g.players.find(p => (p.ui?.hogwartsResident===actor.residentId||p.ui?.librarySite==='castle'&&p.ui?.npcId===actor.id&&!p.ui?.libraryShelf) && inReach(g,p,actor,100));
    if(actor.residentId==='madam_pince'){if(floor===actor.story)tickLibraryLibrarian(g,'castle',actor,dt);continue;}
    if (actor.residentId===TRELAWNEY_ID) {
      teachDivination(g,group,actor,dt,time,talker);
      animate(actor,time,Boolean(talker||group.divination.reading));
      continue;
    }
    const exchange = group.conversation;
    const reading=towerFloor(floor)&&group.divination?.reading;
    const partner = reading?.student===actor ? reading.teacher : exchange?.left===actor ? exchange.right : exchange?.right===actor ? exchange.left : null;
    if (talker || partner) {
      actor.moving = actor.walking = false;
      face(actor,talker ? hogwartsLocalPoint(talker) : partner);
    } else if (actor.profile.shifts.length>1) {
      const desired = hogwartsShiftIndex(g,actor.profile);
      const goal = hogwartsShiftPoint(actor.profile.shifts[desired]);
      if (residentNavigator().walk(actor,goal,dt,group.blocked,group.actors)) {
        if (actor.shift!==desired) Object.assign(actor,{shift:desired,faceX:0,faceY:1});
      }
    }
    animate(actor,time,Boolean(talker||partner));
  }
  for (const p of g.players) {
    if (p.ui?.hogwartsResident && !group.actors.some(actor => actor.residentId===p.ui.hogwartsResident && inReach(g,p,actor,100))) p.ui=null;
  }
  if (!group.conversation) chooseExchange(g,group,floor,time);
}

export function hogwartsCastActors(g) {
  return (cast(g)?.actors || []).filter(actor => actor.story===g.trainTest.design.activeRoom)
    .map(actor => ({...actor,...hogwartsWorldPoint(actor)}));
}

export function hogwartsCastSpeech(g) {
  const group=cast(g);
  const time=g.trainTest?.time;
  if(towerFloor(g.trainTest?.design.activeRoom)) {
    const reading=group?.divination?.reading;
    if(!reading||time>=reading.ends)return null;
    const reply=reading.student&&time>=reading.replyAt;
    const actor=reply?reading.student:reading.teacher;
    return {...hogwartsWorldPoint(actor),name:actor.name,text:reading.lines[reply?1:0]};
  }
  const teacher=group?.actors.find(a=>a.residentId===HOGWARTS_OBSERVATORY_TEACHER&&a.story===g.trainTest?.design.activeRoom);
  if(teacher){
    const weather=observatoryWeather(g.trainTest);
    if(weather.active&&(weather.age%58<8||weather.age>286))return {...hogwartsWorldPoint(teacher),name:teacher.name,
      text:weather.age>286?'Watch the treeline! The last one is coming down.':`Meteor shower! Look toward ${weather.az}°, about 20° up. Keep the treeline in view.`};
  }
  const chat = group?.conversation;
  if (!chat || chat.left.story!==g.trainTest.design.activeRoom) return null;
  const index = g.trainTest.time-chat.starts<2.9 ? 0 : 1;
  const actor = index ? chat.right : chat.left;
  return {...hogwartsWorldPoint(actor),name:actor.name,text:chat.lines[index]};
}

export function nearbyHogwartsResident(g,p) {
  if(p.fate)return null;
  if (p.ui) return null;
  const local = hogwartsLocalPoint(p);
  return (cast(g)?.actors || []).filter(actor => !actor.imperio&&inReach(g,p,actor,49))
    .sort((a,b) => distance(a,local)-distance(b,local))[0] || null;
}

export function openHogwartsResident(g,p,actor) {
  if (actor.imperio||!inReach(g,p,actor,49)) return false;
  p.ui = {shop:'npc-dialogue',ownerDevice:p.device,hogwartsResident:actor.residentId,npcId:actor.id,node:'greeting',index:0};
  p.consumeInput = true;
  g.onSound?.('ui',p);
  return true;
}

function talkingResident(g,p) {
  return cast(g)?.actors.find(actor => !actor.imperio&&actor.residentId===p.ui?.hogwartsResident && inReach(g,p,actor,100));
}

export function hogwartsResidentDialogue(g,p) {
  const actor = talkingResident(g,p);
  if (!actor) return {choices:[close]};
  const {node,observatoryLesson,notice,divinationOmen}=p.ui;
  const {topic}=actor.profile;
  const shift=actor.profile.shifts[actor.shift],greeting=node==='greeting';
  const astronomy=actor.residentId===HOGWARTS_OBSERVATORY_TEACHER;
  const stage=astronomy&&meteorStage(g.trainTest,p);
  const weather=astronomy&&observatoryWeather(g.trainTest);
  if(astronomy&&node==='shower-bearing')return {npc:actor,title:'The northern radiant',
    text:weather.active?`Aim at ${weather.az}°, about 20° above the northern treeline. Leave some beach pines in the bottom of the glass. The bright trails will last about ${Math.max(1,Math.ceil((300-weather.age)/60))} more minutes.`:'The shower has passed. I’ll call out when the next one begins.',choices:[close]};
  if(astronomy&&node==='star-assignment')return {npc:actor,title:'A star on the strand',
    text:'That flash was on Castle Island’s north beach, straight north of Hogwarts. Look for the split shore pines and a warm crater in the sand. Bring back a loose piece for your collection. I’ve marked the beach on your map.',choices:[close]};
  if (astronomy&&(node===lessonMenu||node?.startsWith(lessonAction))) {
    const entries=[...(observatoryLesson?.constellations||[]),...(observatoryLesson?.bodies||[])];
    const entry=entries.find(row=>node===lessonAction+row.id);
    const choices=entry?[{label:'See the rest of the sky',action:lessonMenu}]:
      entries.map(row=>({label:row.name,action:lessonAction+row.id}));
    choices.push({label:'Back to the conversation.',action:'greeting'},close);
    return {npc:actor,title:entry?.name||'The sky right now',text:observatoryLessonText(observatoryLesson,entry),choices,notice};
  }
  if (topic&&node==='topic') return {npc:actor,title:actor.title,text:topic.text,
    choices:[...topic.replies.map(({label},index)=>({label,action:`topic:${index}`})),{label:'Back to the conversation.',action:'greeting'},close]};
  const reply=node?.startsWith('topic:')&&topic?.replies[Number(node.slice(6))];
  if (reply) return {npc:actor,title:actor.title,text:reply.text,
    choices:[{label:'Try the other answer.',action:'topic'},{label:'Back to the conversation.',action:'greeting'},close]};
  const choices = [greeting ? {label:shift.question,action:'answer'} : {label:'Back to the conversation.',action:'greeting'}];
  if (greeting&&topic) choices.push({label:topic.label,action:'topic'});
  if (actor.residentId===TRELAWNEY_ID) choices.unshift(...omenChoices);
  if (astronomy) choices.unshift({label:'What is visible in the sky right now?',action:lessonMenu});
  if(weather?.active)choices.unshift({label:'Where is the meteor shower?',action:'shower-bearing'});
  if(stage==='witness'||stage==='assigned')choices.unshift({label:stage==='witness'?'I saw a star fall into the trees.':'Where did the star fall?',action:'star-assignment'});
  if(stage==='collected'&&greeting)return {npc:actor,title:actor.title,text:'Look at the gold seam in your fragment. Keep it. Very few astronomers get to hold the end of a light they saw cross the sky.',choices:[...choices,close]};
  if (shift.demonstration) choices.push({label:shift.demonstration,action:'demo'});
  choices.push(close);
  return {npc:actor,title:divinationOmen?.title??actor.title,text:divinationOmen?.text??(greeting?shift.greeting:shift.answer),choices,notice};
}

export function hogwartsResidentDialogueAction(g,p,action) {
  const ui=p.ui;
  if (ui.ownerDevice!==p.device) return true;
  const actor=talkingResident(g,p);
  if (!actor || action==='close') {p.ui=null;p.consumeInput=true;return true;}
  const view=hogwartsResidentDialogue(g,p);
  if (['up','down','next','prev'].includes(action)) {
    const count=view.choices.length;
    ui.index=(ui.index+(['down','next'].includes(action)?1:-1)+count)%count;
    return true;
  }
  const selected=action==='use' ? view.choices[ui.index]?.action : action;
  if (selected==='close') {p.ui=null;p.consumeInput=true;return true;}
  if ((selected==='topic'||selected?.startsWith('topic:'))&&view.choices.some(choice=>choice.action===selected)) {
    Object.assign(ui,{node:selected,index:0});
    return true;
  }
  if(selected==='shower-bearing'&&view.choices.some(c=>c.action===selected)){Object.assign(ui,{node:selected,index:0});return true;}
  if(selected==='star-assignment'&&view.choices.some(c=>c.action===selected)){
    g.trainTest.observatoryMeteors.observers[p.id]='assigned';
    Object.assign(ui,{node:selected,index:0});g.persist?.();return true;
  }
  if (selected===lessonMenu&&view.choices.some(choice=>choice.action===selected)) {
    Object.assign(ui,{node:selected,index:0,observatoryLesson:observatoryLessonState()});
    return true;
  }
  if (selected?.startsWith(lessonAction)&&view.choices.some(choice=>choice.action===selected)) {
    Object.assign(ui,{node:selected,index:0});
    return true;
  }
  if (selected?.startsWith(omenAction)&&actor.residentId===TRELAWNEY_ID&&view.choices.some(choice=>choice.action===selected)) {
    const method=selected.slice(omenAction.length);
    const reading=DIVINATION_READINGS[method];
    const counts=cast(g).divination.choices;
    const visits=counts.get(p)||{};
    const n=visits[method]??0;
    const divinationOmen={title:reading.title,text:reading.omens[n%reading.omens.length]};
    visits[method]=n+1;
    counts.set(p,visits);
    Object.assign(ui,{node:selected,index:0,divinationOmen,revision:(ui.revision??0)+1});
    actor.demoAt=g.trainTest.time;
    return true;
  }
  if (selected==='demo' && view.choices.some(choice => choice.action==='demo')) {
    actor.demoAt=g.trainTest.time;
    animate(actor,actor.demoAt,true);
    g.onSound?.(cueFor[actor.profile.shifts[actor.shift].activity]||'hogwartsBrush',hogwartsWorldPoint(actor));
    p.ui=null;p.consumeInput=true;
    return true;
  }
  if (selected==='answer' || selected==='greeting') Object.assign(ui,{node:selected,index:0,divinationOmen:undefined});
  return true;
}
