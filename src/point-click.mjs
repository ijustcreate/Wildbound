import {assignPointCompanionOrder,clearPointCompanionOrder} from './point-click-companion-orders.mjs';
import {actorRadius,segmentOpen,findPath,clearShot} from './navigation.mjs';
import {boundedSideRoute} from './local-navigation-recovery.mjs';
import {hostileEnemy} from './enemy-systems.mjs';
import {creatures} from './definitions.mjs';
import {ITEMS} from './items.mjs';
import {trainPrompt} from './train-test.mjs';
import {ownedFollowers,controlledFollower} from './follower-control.mjs';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const sameLayer=(p,e)=>(p.room??null)===(e.room??null)&&(e.wildLandsRoom==null||e.wildLandsRoom===(p.wildLandsRoom??null));
const at=(x,y)=>({x,y});
const offsets=[[0,0],[16,0],[-16,0],[0,16],[0,-16],[24,24],[-24,24],[24,-24],[-24,-24],[36,0],[-36,0],[0,36],[0,-36]];
export const POINT_CLICK_KEY='wildbound-keyboard-control-scheme';
export function pointClickBlocked(g,p,x,y){return g.blocked(x,y,actorRadius(p),false,!!p.swimming,false,0,p.groundHeight||0,false,p);}
function reachable(p,goal,blocked){return distance(p,goal)<2||segmentOpen(p,goal,blocked,5);}
function nearestGround(g,p,point){for(const [dx,dy] of offsets){const q=at(point.x+dx,point.y+dy);if(!pointClickBlocked(g,p,q.x,q.y))return q;}return null;}
function promptAt(g,p,point){if(!g.trainTest)return '';try{return trainPrompt(g,{...p,x:point.x,y:point.y,ui:null,courtSeat:null})||'';}catch{return '';}}
function targetAt(g,p,point){return (g.enemies||[]).filter(e=>hostileEnemy(e)&&creatures[e.kind]?.faction!=='neutral'&&sameLayer(p,e)&&!e.unattackable&&distance(e,point)<=Math.max(22,actorRadius(e)+12)).sort((a,b)=>distance(a,point)-distance(b,point))[0]||null;}
export class PointClickOrders{
 constructor(){this.cancel();this.selected=new Set();}
 cancel(p,clearGroup=true){this.command=null;this.drag=null;if(clearGroup&&p?.hunterPet)clearPointCompanionOrder(p.hunterPet);if(p&&this.autoCharging){p.charge=0;}this.autoCharging=false;}
 // No persistent movement or interaction intent enters saved player records.
 select(g,p,contains){const selectable=[p,...ownedFollowers(g,p)].filter(a=>a===p||a===controlledFollower(g,p)||a===p.hunterPet);this.selected=new Set(selectable.filter(contains).map(a=>a.id));return this.selected;}
 click(g,p,point){
  this.cancel(p);if(!p||p.ui||p.hp<=0||!Number.isFinite(point.x)||!Number.isFinite(point.y))return false;
  const heroSelected=!this.selected.size||this.selected.has(p.id)||this.selected.has(controlledFollower(g,p)?.id),pet=p.hunterPet,petSelected=pet&&this.selected.has(pet.id)&&pet!==controlledFollower(g,p);const enemy=targetAt(g,p,point);if(enemy){if(petSelected)assignPointCompanionOrder(g,p,pet,{kind:'attack',enemy});if(!heroSelected)return !!petSelected;this.command={kind:'attack',enemy,id:enemy.id,room:p.room??null,world:g.trainTest?.design,started:g.time||0,route:[],last:at(p.x,p.y),progress:g.time||0};return true;}
  const goal=nearestGround(g,p,point);if(!goal)return false;
  if(petSelected){const petGoal=heroSelected?nearestGround(g,p,at(goal.x+24,goal.y+14))||goal:goal;assignPointCompanionOrder(g,p,pet,{kind:'move',goal:petGoal});}if(!heroSelected)return !!petSelected;
  const label=promptAt(g,p,point),match=label&&[goal,...offsets.map(([x,y])=>at(point.x+x,point.y+y))].find(q=>!pointClickBlocked(g,p,q.x,q.y)&&promptAt(g,p,q)===label);
  this.command={kind:match?'interact':'move',goal:match||goal,label:match?label:null,room:p.room??null,world:g.trainTest?.design,started:g.time||0,route:[],last:at(p.x,p.y),progress:g.time||0};return true;
 }
 input(g,p,under={}){
  const result={...under,x:0,y:0,walkX:0,walkY:0};const c=this.command,now=g.time||0;
  if(!c)return result;
  if(!p||p.hp<=0||p.ui||p.room!==undefined&&(p.room??null)!==c.room||g.trainTest?.design!==c.world||p.vehicleId||p.trainRide||g.openingBoard||g.phase!=='play'){this.cancel(p);return result;}
  if(under.interact||under.attack||under.dodge||under.inventory||under.portal){this.cancel(p);return result;}
  let goal=c.goal,enemy=c.enemy;
  if(c.kind==='attack'){
   if(!(g.enemies||[]).includes(enemy)||!hostileEnemy(enemy)||creatures[enemy.kind]?.faction==='neutral'||!sameLayer(p,enemy)||enemy.unattackable){this.cancel(p);return result;}
   const def=ITEMS[p.equipment?.hand1],ranged=!!(def?.magic||def?.base==='bow'||def?.base==='wand'||def?.range>90),range=ranged?Math.min(140,def?.range||110):Math.max(22,actorRadius(enemy)+17),d=distance(p,enemy);
   if(d<=range&&clearShot(g,p,enemy)){
    const phase=(now-(c.attackAt??=now))%.65;
    result.aimX=enemy.x-p.x;result.aimY=enemy.y-p.y;result.attack=phase<(ranged?.38:.12);this.autoCharging=result.attack;
    c.progress=now;return result;
   }
   if(this.autoCharging){p.charge=0;this.autoCharging=false;}delete c.attackAt;
   const angle=Math.atan2(p.y-enemy.y,p.x-enemy.x),r=Math.max(12,range-8);goal=[0,1,-1,2,-2,3,-3,4].map(i=>at(enemy.x+Math.cos(angle+i*Math.PI/4)*r,enemy.y+Math.sin(angle+i*Math.PI/4)*r)).filter(q=>!pointClickBlocked(g,p,q.x,q.y)&&clearShot(g,{...p,...q},enemy)).sort((a,b)=>distance(p,a)-distance(p,b))[0];
   if(!goal){this.cancel(p);return result;}
  }
  if(distance(p,goal)<=8){if(c.kind==='interact'&&promptAt(g,p,p)===c.label)result.interact=true;this.cancel(p,false);return result;}
  if(distance(p,c.last)>3){c.last=at(p.x,p.y);c.progress=now;}if(now-c.progress>2.5||now-c.started>90){this.cancel(p);return result;}
  const blocked=(x,y)=>pointClickBlocked(g,p,x,y);
  // Full ray checks are bounded to a local horizon; longer trips use successive
  // native grid routes. No direct position writes or obstacle bypass.
  const d=distance(p,goal),local=d>448?at(p.x+(goal.x-p.x)*448/d,p.y+(goal.y-p.y)*448/d):goal;
  if(!c.nextRoute||now>=c.nextRoute||!c.route.length||distance(c.planned||local,local)>40){
   if(reachable(p,local,blocked))c.route=[local];
   else {c.route=findPath(g,p,local)||[];if(!c.route.length)c.route=boundedSideRoute(p,local,blocked,192)||[];}
   c.planned=local;c.nextRoute=now+.45;
  }
  while(c.route.length&&distance(p,c.route[0])<=8)c.route.shift();
  const next=c.route[0];if(!next)return result;
  const dx=next.x-p.x,dy=next.y-p.y,length=Math.hypot(dx,dy);
  if(length>0){const scale=Math.min(1,length/12)/length;result.x=result.walkX=dx*scale;result.y=result.walkY=dy*scale;}
  return result;
 }
}
