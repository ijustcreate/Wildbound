// Quiet, original camp life for frogfolk only. The agenda is ephemeral and
// indexed once per tick; only hearth state persists across expeditions saves.

const frames=new WeakMap(),agendas=new WeakMap(),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clock=g=>g.trainTest?.time??g.time??0;
const hash=s=>{let h=2166136261;for(const c of String(s)){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;};
const live=e=>e.kind==='bullywug'&&e.merlockCamp&&e.hp>0&&e.faction==='enemy'&&!e.controlledBy;
const calm=(g,e)=>live(e)&&!e.attack&&!e.shoreAction&&!e.shoreRecovery&&!e.stun&&!e.rooted&&!e.frozen&&!e.sleeping&&!e.wildAwareOf?.length&&!(e.wildRetaliation?.until>g.time)&&!e.flash&&e.state!=='snared';
function groups(g){const t=clock(g);let f=frames.get(g);if(f?.time===t&&f.list===g.enemies)return f.map;const map=new Map();
 for(const e of g.enemies||[])if(live(e)){let group=map.get(e.merlockCamp);if(!group)map.set(e.merlockCamp,group=[]);group.push(e);}
 for(const group of map.values())group.sort((a,b)=>(a.merlockPost??99)-(b.merlockPost??99));
 frames.set(g,{time:t,list:g.enemies,map});return map;
}
function agenda(g,key){let map=agendas.get(g);if(!map)agendas.set(g,map=new Map());let a=map.get(key);if(!a){a={next:clock(g)+6+hash(key)%7,serial:0,active:null,night:null};map.set(key,a);}return a;}
function fireState(g,key){
 const t=g.trainTest;if(!t||typeof key!=='string'||key.length>100)return null;
 let map=t.bullywugCampFires;if(!map||typeof map!=='object'||Array.isArray(map))map=t.bullywugCampFires={};
 if(!Object.hasOwn(map,key)&&Object.keys(map).length>=128)return null;
 let state=map[key];if(!state||typeof state.lit!=='boolean'||!Number.isFinite(state.nextOut)||state.nextOut<0||state.nextOut>clock(g)+180){state=map[key]={lit:true,nextOut:clock(g)+45+hash(key)%36,outAt:null};}
 return state;
}
export function bullywugCampFireLit(g,camp){const f=g.trainTest?.bullywugCampFires?.[camp.key];return f?.lit!==false;}
export function bullywugBedPoint(camp,post){const anchors=[[-33,22],[36,19],[-42,-15],[41,-13]];const a=anchors[Math.max(0,Math.min(3,(post??1)-1))];return {x:camp.x+a[0],y:camp.y+a[1]};}
function face(e,point){const d=dist(e,point)||1;e.faceX=(point.x-e.x)/d;e.faceY=(point.y-e.y)/d;}
function move(g,e,camp,point,dt,dryAt){
 const d=dist(e,point);if(d<3){e.moving=false;return true;}
 let vx=(point.x-e.x)/d,vy=(point.y-e.y)/d,step=Math.min(d,e.speed*.40*dt);
 // Stay off the stone/log centre even if destinations lie across the hearth.
 const rx=e.x-camp.x,ry=e.y-camp.y,r=Math.hypot(rx,ry)||1,nextR=Math.hypot(rx+vx*step,ry+vy*step);
 if(nextR<21&&nextR<r){const sign=(rx*(point.y-camp.y)-ry*(point.x-camp.x))>=0?1:-1;vx=-ry/r*sign;vy=rx/r*sign;}
 if(dryAt&&!dryAt(e.x+vx*step,e.y+vy*step)){e.moving=false;return false;}
 e.faceX=vx;e.faceY=vy;e.moving=!!g.moveActor(e,vx*step,vy*step);e.animationAction=e.moving?'walk':'idle';delete e.poseTime;
 return d<=4;
}
function emote(e,text,time,duration=1.8){e.bullywugEmote={text,until:time+duration};}
function resetActor(e){if(!e.bullywugSocial)return;delete e.bullywugSocial;delete e.poseTime;e.moving=false;if(!e.shoreAction)e.animationAction='idle';}
function cancel(a,group,time){if(a.active){a.active=null;a.next=time+12+(a.serial%4)*3;for(const e of group)resetActor(e);}}
function prepare(e,kind,time){e.bullywugSocial=kind;e.moving=false;e.state='idle';delete e.returningToWildSpawn;delete e.poseTime;}
function pickAgenda(g,camp,key,a,group,fire,time,night){
 const caster=group.find(e=>e.shoreRole==='healer'),free=group.filter(e=>calm(g,e)&&dist(e,camp)<105);
 if(fire&&!fire.lit&&caster&&free.includes(caster)&&time-(fire.outAt??time)>=3){return {kind:'relight',ids:[caster.id],started:time,phase:'approach',touchAt:null,points:{[caster.id]:{x:camp.x+26,y:camp.y-14}},end:time+12};}
 if(night||time<a.next||!free.length)return null;
 a.serial++;const n=(a.serial+hash(key))%5;
 if(caster&&free.includes(caster)&&(a.morning||n===0)){a.morning=false;return {kind:'spell',ids:[caster.id],started:time,phase:'gesture',gestureAt:time,points:{},end:time+2.3};}
 if(free.length>=2&&n!==1){const first=free[(a.serial+1)%free.length],second=free.find(e=>e!==first),side=a.serial%2===0?1:-1,mid={x:camp.x+side*46,y:camp.y+3};return {kind:'pair',ids:[first.id,second.id],started:time,phase:'approach',points:{[first.id]:{x:mid.x-14,y:mid.y},[second.id]:{x:mid.x+14,y:mid.y}},end:time+10};}
 const e=free[a.serial%free.length];
 return {kind:'fire-poke',ids:[e.id],started:time,phase:'approach',points:{[e.id]:{x:camp.x+(a.serial%2?25:-25),y:camp.y+13}},end:time+8};
}
function stepAgenda(g,camp,key,a,group,fire,time,night){
 if(a.last===time)return;a.last=time;
 if(a.night===true&&!night){a.morning=true;a.next=Math.min(a.next,time+3+hash(key)%4);}a.night=night;
 if(group.some(e=>!calm(g,e))){cancel(a,group,time);return;}
 if(fire?.lit&&time>=fire.nextOut){fire.lit=false;fire.outAt=time;fire.nextOut=time+90;const e=group.find(v=>v.shoreRole!=='healer')||group[0];if(e)emote(e,'Ribbit?',time,2);cancel(a,group,time);}
 if(night&&a.active&&a.active.kind!=='relight')cancel(a,group,time);
 const current=a.active;
 if(current&&(time>=current.end||!current.ids.every(id=>group.some(e=>e.id===id))))cancel(a,group,time);
 if(!a.active)a.active=pickAgenda(g,camp,key,a,group,fire,time,night);
 const act=a.active;if(!act)return;
 if(act.phase==='approach'&&act.ids.every(id=>{const e=group.find(v=>v.id===id);return e&&dist(e,act.points[id])<5;})){act.phase='gesture';act.gestureAt=time;act.end=time+(act.kind==='pair'?3.8:2.3);}
 if(act.phase!=='gesture')return;
 const elapsed=time-act.gestureAt,first=group.find(e=>e.id===act.ids[0]),second=group.find(e=>e.id===act.ids[1]);
 if(act.kind==='pair'){
  if(!act.spoke&&elapsed>.45){act.spoke=true;emote(first,'Ribbit…',time,1.4);}
  if(!act.reply&&elapsed>1.7){act.reply=true;emote(second,'Heh!',time,1.7);}
 }else if(act.kind==='fire-poke'&&!act.spoke&&elapsed>.8){act.spoke=true;emote(first,'Ribbit.',time,1.2);}
 else if((act.kind==='relight'||act.kind==='spell')&&!act.spoke&&elapsed>1.1){
   act.spoke=true;first.bullywugMagicUntil=time+.7;first.healEffect=.45;
   if(act.kind==='relight'&&fire){fire.lit=true;fire.outAt=null;fire.nextOut=time+48+hash(key+':'+a.serial)%42;g.onSound?.('heal',first);emote(first,'Ribbit!',time,1.4);}
 }
}
export function cancelBullywugCampSocial(g,e){if(e.kind!=='bullywug'||!e.merlockCamp)return;const group=groups(g).get(e.merlockCamp)||[];cancel(agenda(g,e.merlockCamp),group,clock(g));resetActor(e);}
export function tickBullywugCampSocial(g,e,camp,dt,{night=false,dryAt}={}){
 if(e.kind!=='bullywug'||!e.merlockCamp)return false;
 const key=e.merlockCamp,time=clock(g),a=agenda(g,key),group=groups(g).get(key)||[],fire=fireState(g,key);
 if(!group.length)return false;stepAgenda(g,camp,key,a,group,fire,time,night);
 const task=a.active;
 if(!task||!task.ids.includes(e.id)){resetActor(e);return false;}
 prepare(e,task.kind,time);
 if(task.phase==='approach'){move(g,e,camp,task.points[e.id],dt,dryAt);return true;}
 const elapsed=time-task.gestureAt;
 if(task.kind==='pair'){const other=group.find(v=>v.id!==e.id&&task.ids.includes(v.id));if(other)face(e,other);e.animationAction=elapsed>.65&&elapsed<1.3&&e.id===task.ids[0]?'attack':'guard';e.poseTime=elapsed>.65&&elapsed<1.3&&e.id===task.ids[0]?Math.min(.53,(elapsed-.65)*.85):null;return true;}
 if(task.kind==='relight'||task.kind==='spell'){if(task.kind==='relight')face(e,camp);e.animationAction='cast';e.poseTime=Math.min(1,elapsed/1.65);return true;}
 face(e,camp);e.animationAction=elapsed>.4&&elapsed<1.4?'spear':'guard';e.poseTime=elapsed>.4&&elapsed<1.4?Math.min(.55,(elapsed-.4)*.6):null;return true;
}
export function bullywugCombatRibbit(g,e){
 if(e.kind!=='bullywug')return;const time=clock(g);
 if(e.merlockCamp){const a=agenda(g,e.merlockCamp);if((a.combatAt??-Infinity)+18>time)return;a.combatAt=time;}
 g.onSound?.('bullywugCroak',e);
 if(hash(e.merlockCamp||e.id)%3===0||hash(Math.floor(time/11)+':'+e.id)%4===0)emote(e,'RIBBIT!',time,1.1);
}
export function sanitizeBullywugCampFires(raw){
 const out={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
 for(const [key,v] of Object.entries(raw)){if(Object.keys(out).length>=128)break;if(!key.startsWith('merlock-camp:')||key.length>100||typeof v?.lit!=='boolean'||!Number.isFinite(v.nextOut)||v.nextOut<0)continue;
  out[key]={lit:v.lit,nextOut:v.nextOut,outAt:Number.isFinite(v.outAt)&&v.outAt>=0?v.outAt:null};
 }return out;
}
export function drawBullywugCampEmote(c,e,size,time){
 if(e.kind!=='bullywug'||e.hp<=0)return;
 if(e.bullywugMagicUntil>time){c.save();c.fillStyle='#a6dca3';for(let i=0;i<5;i++){const a=time*6+i*1.26;c.fillRect(Math.round(e.x+Math.cos(a)*9),Math.round(e.y-size*.65+Math.sin(a)*7),2,2);}c.restore();}
 const em=e.bullywugEmote;if(!em||em.until<=time)return;
 c.save();c.globalAlpha=Math.min(1,(em.until-time)*3);c.font='7px monospace';c.textAlign='center';c.textBaseline='middle';const w=Math.ceil(c.measureText(em.text).width)+7,x=Math.round(e.x),y=Math.round(e.y-size*.9-9);
 c.fillStyle='#24332e';c.fillRect(x-w/2-1,y-6,w+2,13);c.fillStyle='#dddab0';c.fillRect(x-w/2,y-5,w,11);c.fillRect(x-2,y+6,2,2);c.fillStyle='#354237';c.fillText(em.text,x,y);c.restore();
}
