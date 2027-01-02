import {courtStructures,doorstep} from './maple-court.mjs';
import {activeHouseSeat,houseSeatPose} from './house-chair-seating.mjs';

// Seconds on the expedition clock. Meals can cross the dawn reset.
// wake, serve, leave, return, screen time, lights out, breakfast, show
export const routines=[
 [444, 4, 18,168,238,319,'banana pancakes','puppet pirates'],
 [451,10, 30,155,224,309,'pepper omelets','the relay finals'],
 [460,14, 35,172,248,350,'cheese on toast','live jazz'],
 [458,16, 41,162,235,334,'berry waffles','a wedding comedy'],
 [440,476,11,208,251,310,'lemon crepes','garden rescue'],
 [464,22, 48,158,262,372,'rice porridge','the late news'],
 [436,478,16,208,244,285,'honey rolls','the bake-off'],
 [449, 6, 26,151,215,298,'oatcakes','wild birds']
];
// Short exchanges leave room for the player to start a conversation.
const chatter={
 0:{eat:[[2,"Mine looks like a whale!"],[1,"Better eat it before it swims."],[3,"Pass the syrup, Captain!"]],
    watch:[[0,"I know that ship."],[3,"That's our laundry basket!"]]},
 1:{eat:[[1,"Last one done does dishes."],[0,"You started early!"]],
    watch:[[0,"Photo finish!"],[1,"Rewind. I blinked."]]},
 4:{eat:[[2,"Lemon crepes again?"],[0,"You two bought eighty lemons."],[1,"Wholesale!"]],
    watch:[[1,"Can we grow a lemon tree?"],[0,"Ask me after the frost."]]}
};
export function homeSpeech(n,a,actors,t){
 const mode=a.homeUse?.kind,lines=chatter[n.lot]?.[mode];
 if(!lines)return;
 const elapsed=(t-(mode==='eat'?routines[n.lot][1]:routines[n.lot][4])+480)%480;
 const line=lines[Math.floor((elapsed-3)/3)];
 if(!line||line[0]!==n.slot||elapsed%3>2.6)return;
 const fixture=mode==='eat'?'table':'screen';
 if(actors.some(b=>b!==a&&b.homeUse?.kind===mode&&b.homeUse[fixture]===a.homeUse[fixture]))return line[1];
}
const center=f=>({x:f.x+f.w/2,y:f.y+f.h/2});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const layouts=new WeakMap();
function layout(home){
 if(layouts.has(home))return layouts.get(home);
 const pieces=home.furniture,table=pieces.find(f=>f.dining);
 const chairs=pieces.filter(f=>f.kind==='chair'&&f.y<home.front)
  .sort((a,b)=>distance(center(a),center(table))-distance(center(b),center(table)));
 const fixtures=[...home.walls,...pieces];
 const nodes=[],grid=new Map(),step=8;
 // Build only reachable floor cells. Doors are openings, and the grid is
 // conservative even if the player has removed a wall or moved a chair.
 const entrance=doorstep(home,-18);
 const key=(x,y)=>x+y*65536;
 function cell(x,y){
  const id=key(x,y);
  if(grid.has(id))return grid.get(id);
  const blocked=x<home.left+8||x>home.right-8||y<home.top+8||y>home.front-8||
   fixtures.some(f=>x>f.x-7.5&&x<f.x+f.w+7.5&&y>f.y-7.5&&y<f.y+f.h+7.5);
  const p=blocked?null:{x,y,links:[],id:nodes.length};
  if(p)nodes.push(p);
  grid.set(id,p);return p;
 }
 const door=cell(entrance.x,entrance.y);
 for(const p of nodes)for(const [dx,dy] of [[step,0],[0,step],[-step,0],[0,-step]]){
  const other=cell(p.x+dx,p.y+dy);
  if(other)p.links.push(other);
 }
 const goals=new Map();
 function nearest(p){
  let best=Infinity,found;
  for(const q of nodes){
   const d=(q.x-p.x)**2+(q.y-p.y)**2;
   if(d<best){best=d;found=q;}
  }
  return found;
 }
 const plan={nodes,nearest,door,chairs,table,goals};
 layouts.set(home,plan);return plan;
}
function path(plan,start,end){
 const queue=[start],prev=new Int32Array(plan.nodes.length).fill(-1);
 prev[start.id]=start.id;
 for(const p of queue){
  if(p===end)break;
  for(const q of p.links)if(prev[q.id]<0){prev[q.id]=p.id;queue.push(q);}
 }
 const steps=[];
 for(let p=end;p!==start;p=plan.nodes[prev[p.id]])steps.push(p);
 return steps;
}
function activity(n,t){
 const {lot,slot,actor}=n,[wake,serve,,,tv,sleep]=routines[lot];
 const child=actor.size<40;
 const morning=t>=wake||t<n.departure;
 if(morning){
  if(t<n.departure&&t>=n.departure-3)return 'leave';
  const untilMeal=(serve-t+480)%480;
  if(untilMeal>0&&untilMeal<70){
   if(slot===(lot===0?1:0))return 'cook';
   if(untilMeal>12)return child?'sleep':'wash';
  }
  return 'eat';
 }
 if(t>=sleep-(child?23:0))return 'sleep';
 if(t>=tv)return 'watch';
 // Kit plays while the others read. In the Park and Reed homes only
 // one person does dishes, leaving the other residents free to relax.
 if(lot===0)return slot===0?'piano':slot===1?'wash':'read';
 if(lot===1)return slot===1?'wash':'read';
 if(lot===4)return slot===0?'wash':'read';
 return lot===6?'wash':'read';
}
function furnishing(n,kind,live){
 const {home,slot,lot}=n,plan=layout(home);
 const pieces=home.furniture,by=k=>pieces.filter(f=>f.kind===k);
 const beds=by('bed'),shared=(lot===0||lot===1)&&slot<2;
 const match={sleep:beds[lot===0?Math.max(0,slot-1):shared?0:slot],
  eat:plan.chairs[slot],cook:by('stove')[0],wash:by('sink')[0],
  watch:slot===3?plan.chairs[4]:by('sofa')[0],piano:by('piano')[0],
  read:slot===3?plan.chairs[4]:by('sofa')[0]};
 const source=match[kind];
 if(!source)return {kind:'leave',goal:plan.door};
 const index=pieces.indexOf(source);

 const f=live[index],table=live[pieces.indexOf(plan.table)],screen=live.find(p=>p.television);
 const anchor=center(f);
 if(f.kind==='sofa'){
  const offset=([0,1,4].includes(lot)?slot-1:0)*24;
  if(f.w>f.h)anchor.x+=offset;else anchor.y+=offset;
 }
 if(shared&&kind==='sleep')anchor.x+=slot?13:-13;
 const seat=f.kind==='chair'||f.kind==='sofa';
 const key=index+':'+slot;
 if(!plan.goals.has(key))plan.goals.set(key,plan.nearest(anchor));
 return {kind,goal:plan.goals.get(key),f,anchor,seat,table,screen,shared};
}
function station(g,n,kind,w){
 const live=courtStructures(g.trainTest?.finalGame).cottages[n.lot].furniture;
 if(w.furniture!==live){w.furniture=live;w.targets=new Map();}
 if(!w.targets.has(kind))w.targets.set(kind,furnishing(n,kind,live));
 const s=w.targets.get(kind);
 const {f,table,screen,seat,anchor}=s;
 if(!f)return s;
 const unavailable=p=>!p||p.destroyed||Object.values(p.sectionDamage||{}).some(s=>s.broken);
 const taken=unavailable(f)||kind==='eat'&&unavailable(table)||kind==='watch'&&unavailable(screen)||
  g.players?.some(p=>kind==='sleep'?p.bedRest?.x===f.x&&p.bedRest.y===f.y:
   seat&&activeHouseSeat(g,p)===f&&distance(houseSeatPose(p,f,48),houseSeatPose(anchor,f,48))<12);
 if(taken)return w.waiting??={kind:'wait',goal:layout(n.home).nearest(n.indoor)};
 return s;
}
function settle(a,s){
 const {goal,anchor}=s;
 a.homeUse=s;a.moving=a.walking=false;a.step=0;
 const dx=anchor?anchor.x-goal.x:0,dy=anchor?anchor.y-goal.y:1;
 a.faceX=Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0;a.faceY=a.faceX?0:Math.sign(dy);
}
export function atHome(g,n,a,w,t,dt,arrive=false){
 const kind=activity(n,t),plan=layout(n.home);
 if(arrive)Object.assign(a,{x:plan.door.x,y:plan.door.y,indoors:true,step:0});
 // A real woken resident stays standing beside the assigned bed during a brief
 // conversation. Keep its native schedule and return to that same bed afterward.
 if(a.residentWake){
  if(kind==='sleep'&&g.time<a.residentWake.until&&!a.residentWake.bed.destroyed){
   a.homeUse=null;a.moving=a.walking=false;return;
  }
  delete a.residentWake;
 }
 const target=station(g,n,kind,w);
 if(!dt){
  Object.assign(a,{x:target.goal.x,y:target.goal.y});settle(a,target);
  return;
 }
 if(w.homeGoal!==target.goal){
  w.homeGoal=target.goal;
  w.steps=path(plan,plan.nearest(a),target.goal);
 }
 let remaining=dt*78;
 while(w.steps.length&&remaining>0){
  const next=w.steps.at(-1),d=distance(a,next);
  a.homeUse=null;
  if(d>0){
   a.faceX=(next.x-a.x)/d;a.faceY=(next.y-a.y)/d;
   a.x+=a.faceX*Math.min(d,remaining);a.y+=a.faceY*Math.min(d,remaining);
   a.step+=Math.min(d,remaining)/8;a.moving=a.walking=true;
  }
  if(d>remaining)return;
  w.steps.pop();remaining-=d;
 }
 if(!w.steps.length&&a.homeUse!==target)settle(a,target);
}

