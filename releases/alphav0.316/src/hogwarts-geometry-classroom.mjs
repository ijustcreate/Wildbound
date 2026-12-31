import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {DAY_LENGTH} from './day-clock-phase.mjs';
import {hogwartsLocalPoint,hogwartsWorldPoint} from './hogwarts-coordinates.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {TRAIN_SEATED_PELVIS_HEIGHT} from './train-clips.mjs';
import {isCharmed} from './succubus-charm.mjs';
import {give} from './items.mjs';
import {GEOMETRY_FLOOR,GEOMETRY_ROOM,GEOMETRY_SEATS,GEOMETRY_TEACHER_POINT,geometryRoomContains} from './hogwarts-geometry-layout.mjs';
import {GEOMETRY_LESSONS as L,GEOMETRY_REWARD,GEOMETRY_EXAM_PASS,GEOMETRY_CLASS_HOURS,geometryClassOpen} from './hogwarts-geometry-course.mjs';

export const GEOMETRY_TEACHER_ID='septima_venn';
const teacher={id:'hogwarts:'+GEOMETRY_TEACHER_ID,npcId:GEOMETRY_TEACHER_ID,name:'Professor Septima Venn',title:'Arithmancy · Geometry & Metaphysics',
 kind:'player',sprite:'player',hp:1,maxHp:1,size:52,faceX:0,faceY:1,step:0,
 appearance:{...DEFAULT_APPEARANCE,skin:'#c99b79',hair:'pilot_coil',face:'glasses_round',hairColor:'#453b46',shirt:'#354f53',pants:'#3b3648',shoes:'#3c3134',eyeColor:'#647c77',build:'slim'},
 equipment:{hand1:'alley_ashwood_wand',chest:'arcanist_robe',feet:'hogwarts_shoes'}};
const runtime=new WeakMap(),clock=()=>performance.now()/1000;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const activeFloor=g=>g.trainTest?.design.activeRoom===GEOMETRY_FLOOR;
const onFoot=p=>p.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.swimming&&!p.broomMount&&!p.wingHover&&!(p.jumpHeight>0)&&!(p.dashTime>0)&&!(p.stun>0)&&!(p.frozen>0)&&!p.sleeping&&!isCharmed(p)&&!p.controlledFollowerId;
const hour=g=>(6+(((g.sky?.elapsed??0)%DAY_LENGTH+DAY_LENGTH)%DAY_LENGTH)*24/DAY_LENGTH)%24;
export const geometryTeacherOnDuty=g=>geometryClassOpen(hour(g));
const store=g=>{if(!runtime.has(g.trainTest))runtime.set(g.trainTest,{occupied:new WeakMap()});return runtime.get(g.trainTest);};
function record(p){
 p.npcQuests??={};const r=p.npcQuests.geometryClass??={};
 r.seen=Array.isArray(r.seen)?[...new Set(r.seen.filter(id=>L.some(l=>l.id===id)))]:[];
 r.passed=r.passed===true;r.claimed=r.claimed===true;return r;
}
const saved=p=>p.npcQuests?.geometryClass;
const finished=p=>L.every(l=>saved(p)?.seen?.includes(l.id));
const pick=(label,action,detail)=>({label,action,...(detail?{detail}:{})});
const close=pick('Not now, Professor.','close');
function changed(g,p){p.consumeInput=true;g.uiRevision=(g.uiRevision||0)+1;}
function persist(g){g.persist?.();}
export function activeGeometrySeat(g,p){
 const map=runtime.get(g.trainTest)?.occupied,r=map?.get(p);
 if(!r)return null;
 if(activeFloor(g)&&onFoot(p)&&geometryRoomContains(hogwartsLocalPoint(p))&&gap(p,r.park)<2)return r.seat;
 map.delete(p);return null;
}
export function validGeometryDialogue(g,p){
 return p.ui?.shop==='npc-dialogue'&&p.ui.geometryClass===true&&p.ui.ownerDevice===p.device&&!!activeGeometrySeat(g,p);
}
export function geometryTeacherActor(g,now=clock()){
 if(!activeFloor(g)||(!geometryTeacherOnDuty(g)&&!g.players.some(p=>validGeometryDialogue(g,p))))return null;
 const board=geometryBoardState(g,now),casting=board.lesson!==null&&board.progress<1;
 return {...teacher,...hogwartsWorldPoint(GEOMETRY_TEACHER_POINT),moving:false,
  faceX:0,faceY:casting?-1:1,animationAction:casting?'cast':undefined,poseTime:casting?Math.min(1,((now-board.began)%1.4)/1.1):undefined,magic:casting ? .55 : 0};
}
export function nearbyGeometryTarget(g,p){
 if(!activeFloor(g)||p.ui||!onFoot(p))return null;
 const at=hogwartsLocalPoint(p);
 if(!geometryRoomContains(at))return null;
 const seat=activeGeometrySeat(g,p);
 if(seat)return {stand:true,label:'Stand up',distance:-1};
 let best=null;
 for(const s of GEOMETRY_SEATS){
  const d=gap(at,s);if(d>31||d>=(best?.distance??Infinity))continue;
  const busy=g.players.some(other=>other!==p&&activeGeometrySeat(g,other)===s);
  best={seat:s,distance:d,busy,label:busy?'Seat occupied':geometryTeacherOnDuty(g)?'Sit for Geometry & Metaphysics':'Sit at desk'};
 }
 const d=gap(at,GEOMETRY_TEACHER_POINT);
 if(geometryTeacherOnDuty(g)&&d<42&&d<(best?.distance??Infinity))best={teacher:true,distance:d,label:'Ask Professor Venn about class'};
 return best;
}
function stand(g,p){runtime.get(g.trainTest)?.occupied.delete(p);if(p.ui?.geometryClass)p.ui=null;changed(g,p);}
function begin(g,p){p.ui={shop:'npc-dialogue',ownerDevice:p.device,npcId:GEOMETRY_TEACHER_ID,geometryClass:true,node:'intro',index:0,lesson:0,drawAt:clock(),revision:0};changed(g,p);}
export function interactGeometryTarget(g,p,target){
 if(!target)return false;
 if(target.stand){stand(g,p);return true;}
 if(target.busy)return true;
 if(target.teacher){g.trainTest.notice='Take a seat, explorer. I teach '+GEOMETRY_CLASS_HOURS+'.';g.trainTest.noticeUntil=g.trainTest.time+4;p.consumeInput=true;return true;}
 if(!target.seat||!GEOMETRY_SEATS.includes(target.seat)||g.players.some(o=>o!==p&&activeGeometrySeat(g,o)===target.seat))return false;
 store(g).occupied.set(p,{seat:target.seat,park:{x:p.x,y:p.y}});
 Object.assign(p,{moving:false,walking:false,moveSpeed:0,movementGait:'idle',locomotionTransition:null,charge:0,bowAiming:false,blocking:false});
 delete p.playerFrame;delete p.poseTime;p.consumeInput=true;
 if(geometryTeacherOnDuty(g))begin(g,p);
 return true;
}
export function tickGeometrySeat(g,p,input,use,jump){
 if(!activeGeometrySeat(g,p))return false;
 if(p.ui?.geometryClass)return true;
 if(use||jump){stand(g,p);return true;}
 if(Math.hypot(input.x||0,input.y||0)>.2){stand(g,p);return false;}
 return true;
}
export function geometrySeatedSubject(g,p){
 const seat=activeGeometrySeat(g,p);if(!seat)return null;
 const at=hogwartsWorldPoint(seat),lift=TRAIN_SEATED_PELVIS_HEIGHT*PLAYER_RENDER_SIZE/48;
 return {actor:{...p,x:at.x,y:at.y-seat.cushionHeight+lift,faceX:0,faceY:-1,animationAction:'train_sit',moving:false,step:0},seated:true,depth:seat.y+seat.ry+.1};
}
function lessonChoices(l,i){return [...l.questions.map((q,j)=>pick(q.label,'ask:'+j,q.level)),pick(i===L.length-1?'Finish the course':'Next drawing','nextLesson'),close];}
function menu(g,p){
 const u=p.ui,r=saved(p)||{},lesson=L[u.lesson]||L[0],base={npc:geometryTeacherActor(g)||{...teacher,...hogwartsWorldPoint(GEOMETRY_TEACHER_POINT)},title:teacher.title,notice:u.notice||''};
 if(u.node==='intro')return {...base,text:'Good day, '+(p.name||'explorer')+'. Would you like to learn about geometry and metaphysics? I trained apprentice curse-breakers to reason from patterns rather than superstition. Let us draw, investigate, and decide what we can actually know.',choices:[pick(r.seen?.length?'Continue the course':'Yes, teach me.','begin'),...(finished(p)?[pick('Review every drawing','review'),pick('Take the optional exam','exam')]:[]),...(r.passed&&!r.claimed?[pick('Claim my Geometer’s Compass','claim')]:[]),close]};
 if(u.node==='lesson')return {...base,title:lesson.title,text:lesson.summary,choices:lessonChoices(lesson,u.lesson)};
 if(u.node==='answer')return {...base,title:lesson.title+' · '+lesson.questions[u.question].level,text:lesson.questions[u.question].answer,choices:[pick('Ask another question','lesson'),pick(u.lesson===L.length-1?'Finish the course':'Next drawing','nextLesson'),close]};
 if(u.node==='finished')return {...base,text:'Six drawings, one way of thinking: notice, test, explain, and ask better questions. Would you like to demonstrate what you learned? Answer at least five of six questions correctly and I will award you an enchanted Geometer’s Compass.',choices:[pick('Yes, take the exam','exam'),pick('Review the course','review'),...(r.passed&&!r.claimed?[pick('Claim my compass','claim')]:[]),close]};
 if(u.node==='exam'){const n=u.examIndex,c=L[n].check;return {...base,title:'Exam · '+(n+1)+' of '+L.length,text:c.prompt,choices:c.options.map((a,j)=>pick(a,'answer:'+j)).concat(close)};}
 if(u.node==='examFeedback'){const c=L[u.examIndex].check;return {...base,title:u.correct?'Well reasoned!':'Let us think this through',text:c.explanation,choices:[pick(u.examIndex===L.length-1?'See results':'Next question','examNext'),close]};}
 if(u.node==='result'){const pass=u.score>=GEOMETRY_EXAM_PASS;return {...base,title:pass?'Geometry Scholar':'Keep investigating',text:'You answered '+u.score+' of '+L.length+' correctly. '+(pass?'Excellent reasoning. You have earned the Geometer’s Compass.':'Five correct answers are needed. Revisit any lesson and try again; your curiosity is what matters.'),choices:[...(pass&&!r.claimed?[pick('Claim Geometer’s Compass','claim')]:[]),pick('Try again','exam'),pick('Review the course','review'),close]};}
 return {...base,text:'Keep asking good questions, explorer.',choices:[close]};
}
export function geometryDialogueView(g,p){return validGeometryDialogue(g,p)?menu(g,p):null;}
function setNode(g,p,node){const u=p.ui;u.node=node;u.index=0;u.notice='';u.revision++;changed(g,p);}
function drawLesson(g,p,i){
 const u=p.ui;u.lesson=i;u.drawAt=clock();setNode(g,p,'lesson');
 const r=record(p);if(!r.seen.includes(L[i].id)){r.seen.push(L[i].id);persist(g);}
 g.onSound?.('hogwartsSpark',hogwartsWorldPoint(GEOMETRY_TEACHER_POINT));
}
export function geometryDialogueAction(g,p,action){
 const u=p.ui;if(!validGeometryDialogue(g,p)||action==='close'){p.ui=null;changed(g,p);return true;}
 const view=menu(g,p),choices=view.choices;
 if(['next','down','prev','up'].includes(action)){u.index=((u.index||0)+(action==='next'||action==='down'?1:-1)+choices.length)%choices.length;changed(g,p);return true;}
 if(action==='use')action=choices[u.index||0]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(!choices.some(c=>c.action===action&&!c.disabled))return true;
 if(action==='close'){p.ui=null;changed(g,p);return true;}
 if(action==='begin'||action==='review'){const first=L.findIndex(l=>!saved(p)?.seen?.includes(l.id));drawLesson(g,p,action==='review'||first<0?0:first);return true;}
 if(action?.startsWith('ask:')){u.question=Number(action.slice(4));setNode(g,p,'answer');return true;}
 if(action==='lesson'){setNode(g,p,'lesson');return true;}
 if(action==='nextLesson'){if(u.lesson+1<L.length)drawLesson(g,p,u.lesson+1);else setNode(g,p,'finished');return true;}
 if(action==='exam'){if(!finished(p)){u.notice='Finish all six lessons before the exam.';changed(g,p);return true;}u.examIndex=0;u.score=0;u.drawAt=clock();setNode(g,p,'exam');return true;}
 if(action?.startsWith('answer:')){u.correct=Number(action.slice(7))===L[u.examIndex].check.correct;if(u.correct)u.score++;setNode(g,p,'examFeedback');return true;}
 if(action==='examNext'){
  if(u.examIndex+1<L.length){u.examIndex++;u.drawAt=clock();setNode(g,p,'exam');}
  else{if(u.score>=GEOMETRY_EXAM_PASS){const r=record(p);r.passed=true;persist(g);}setNode(g,p,'result');}return true;
 }
 if(action==='claim'){
  const r=record(p);if(!r.passed||r.claimed)return true;
  if(!give(p.inventory,GEOMETRY_REWARD)){u.notice='Your pack is full. Make room and return to claim your compass.';changed(g,p);return true;}
  r.claimed=true;persist(g);g.onSound?.('loot',p);u.notice='Geometer’s Compass received!';changed(g,p);return true;
 }
 return true;
}
export function geometryBoardState(g,now=clock(),viewer=null){
 if(!activeFloor(g))return {lesson:null,progress:0,began:0};
 const u=(viewer?[viewer]:g.players).filter(p=>validGeometryDialogue(g,p)).map(p=>p.ui).filter(u=>['lesson','answer','exam','examFeedback','finished','result'].includes(u.node)).sort((a,b)=>b.drawAt-a.drawAt)[0];
 if(!u)return {lesson:null,progress:0,began:0};
 const i=u.node==='exam'||u.node==='examFeedback'?u.examIndex:u.lesson;
 return {lesson:L[i]?.id||null,progress:Math.max(0,Math.min(1,(now-u.drawAt)/5)),began:u.drawAt};
}
