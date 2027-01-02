import {drawDirectionalFx} from './directional-fx.mjs';
import {reserveDirectionalParticleFrame} from './particles.mjs';
import {ITEMS,stat} from './items.mjs';
import {starfallCircle} from './redwood-starfall.mjs';
import {damageDebug,traceCircle,traceContact} from './damage-range-debug.mjs';
import {giantDamageScale} from './strange-mushroom.mjs';
import {phylacteryBonus} from './lich-treasure.mjs';
export const STORMGLASS_WAND='storm_wand';
export const STORM_CHAIN_RANGE=96,STORM_CHAIN_HOPS=2,STORM_CHANNEL_INTERVAL=.72,STORM_CHANNEL_CHARGE=.62,STORM_CHANNEL_TARGETS=5;
const states=new WeakMap(),channels=new WeakMap(),MAX_EVENTS=32;
const slotOf=p=>['hand1','hand2'].find(s=>p.equipment?.[s]===STORMGLASS_WAND);
const roomKey=g=>g.trainTest?.design?.activeRoom||'outdoors';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const eligible=(g,e)=>e&&e.hp>0&&!e.room&&!e.defeated&&!e.unattackable&&e.allyOwner==null&&!e.friendly&&!e.neutral&&!['ally','neutral'].includes(e.faction)&&!(g.players||[]).includes(e)&&!(e.jumpHeight>30);
const canAim=p=>!!slotOf(p)&&p.hp>0&&!p.room&&!p.ui&&!p.consumeInput&&!p.swimming&&!p.stun&&!p.frozen&&!p.sleeping&&!p.broomMount&&!p.controlledFollowerId;
function events(g,create=false){
 let state=states.get(g);const layer=roomKey(g),world=g.trainTest;
 if(state&&(state.layer!==layer||state.world!==world)){states.delete(g);state=null;}
 if(!state&&create){state={layer,world,events:[]};states.set(g,state);}
 if(!state)return [];
 for(let i=state.events.length-1;i>=0;i--)if(g.time>state.events[i].until||g.time<state.events[i].at)state.events.splice(i,1);
 return state.events;
}
export const stormglassEffects=g=>events(g).slice();
function effect(g,from,to,kind,seed,zone=null){
 const list=events(g,true);if(list.length>=MAX_EVENTS)list.shift();
 list.push({from:{x:from.x,y:from.y},to:{x:to.x,y:to.y},kind,seed,at:g.time,until:g.time+(kind==='beam'?.48:.39),zone});
}
export function stormglassCircle(p){return starfallCircle(p);}
// One roll on a real, successfully damaging charged hit. Distinct nearest
// visible targets, two hops maximum; no generated projectile can recurse.
export function chainStormglass(g,caster,primary,bolt,targets,clearShot,hit){
 if(!caster||!bolt?.stormglass||bolt.stormChained||bolt.hostile||!(bolt.stormCharge>=STORM_CHANNEL_CHARGE)||!primary||!Number.isFinite(bolt.damage))return 0;
 bolt.stormChained=true;
 const chance=.28+.25*Math.max(0,Math.min(1,(bolt.stormCharge-.62)/.58));
 if((g.random?.()??Math.random())>=chance)return 0;
 const visited=new Set([primary]);let from=primary,count=0;
 for(let hop=0;hop<STORM_CHAIN_HOPS;hop++){
  let next=null,best=STORM_CHAIN_RANGE;
  for(const target of targets(g,caster)){if(!eligible(g,target)||visited.has(target))continue;
   const d=dist(from,target);if(d>best||!clearShot(g,from,target,3))continue;
   if(d===best&&next)continue;best=d;next=target;
  }
  if(!next)break;
  visited.add(next);const damage=Math.max(1,Math.round(bolt.damage*(hop===0?.55:.35)));
  if(damageDebug.player){traceCircle(g,'player',from.x,from.y,STORM_CHAIN_RANGE,'Stormglass chain range',caster);traceContact(g,'player',next,'Stormglass chain contact');}
  hit(next,damage,caster,bolt);effect(g,{x:from.x,y:from.y-18},{x:next.x,y:next.y-18},'link',(bolt.visualSeed||0)+hop*71);
  count++;from=next;
 }
 return count;
}
// Returns true only when a held channel owns the attack release. Charging
// normally outside the aim mode still launches the ordinary magic bolt.
export function tickStormglassInput(g,p,input,old,targets,clearShot,hit,noMana=()=>{}){
 let state=channels.get(p);
 if(state&&(state.world!==g.trainTest||state.room!==roomKey(g))){channels.delete(p);state=null;}
 if(!input.attack){const consume=!!(old.attack&&state?.used);channels.delete(p);return consume;}
 if(!canAim(p)||g.openingBoard||!p.bowAiming||!input.block||p.doodadAttackConsumed||p.charge<STORM_CHANNEL_CHARGE)return false;
 if(!state){state={used:false,nextAt:g.time,world:g.trainTest,room:roomKey(g),pulse:0};channels.set(p,state);}
 if(g.time+1e-6<state.nextAt)return false;
 state.used=true;state.nextAt=g.time+STORM_CHANNEL_INTERVAL;
 const slot=slotOf(p),def=ITEMS[p.equipment[slot]],cost=(def.manaCost||15)*.8*(1-Math.min(.75,stat(p,'manaDiscount')));
 if((p.mana??100)<cost){noMana(p);return false;}
 p.mana=(p.mana??100)-cost;
 const site=stormglassCircle(p),damage=Math.max(1,Math.round((def.damage+stat(p,'damageBonus')+stat(p,'spellDamage'))*.65*phylacteryBonus(p)*giantDamageScale(p)));
 const locked=targets(g,p).filter(e=>eligible(g,e)&&dist(site,e)<=site.radius&&clearShot(g,p,e,3)).sort((a,b)=>dist(site,a)-dist(site,b)).slice(0,STORM_CHANNEL_TARGETS);
 if(damageDebug.player)traceCircle(g,'player',site.x,site.y,site.radius,'Stormglass overhead lightning aim disk',p);
 for(const [i,target] of locked.entries()){
  hit(target,damage,p,{owner:p.id,slot,stormglass:true,stormChannel:true,damage});
  if(damageDebug.player)traceContact(g,'player',target,'Stormglass overhead contact');
  effect(g,{x:target.x+(i%2?18:-16),y:target.y-148},{x:target.x,y:target.y-14},'beam',state.pulse*113+i*17,site);
 }
 if(!locked.length)effect(g,{x:site.x-12,y:site.y-148},{x:site.x,y:site.y},'beam',state.pulse*113,site);
 state.pulse++;p.attackClip='cast';p.attackDuration=.24;p.attack=Math.max(p.attack||0,.24);g.onSound?.('magic',p);
 if(p.hp>0)p.hp=Math.min(p.maxHp,p.hp+stat(p,'castHeal'));
 return false;
}
const px=n=>Math.round(n);
function path(c,points){c.beginPath();c.moveTo(px(points[0].x),px(points[0].y));for(const p of points.slice(1))c.lineTo(px(p.x),px(p.y));}
function stroke(c,points,color,width,alpha){c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width;path(c,points);c.stroke();}
function lightning(c,event,now,alpha){
 const a=event.from,b=event.to,dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy)||1,sideX=-dy/n,sideY=dx/n,steps=event.kind==='beam'?8:6;
 const phase=Math.max(0,Math.min(1,(now-event.at)/(event.until-event.at))),flicker=Math.floor(now*22),seed=event.seed+flicker*37;
 const points=[a];for(let i=1;i<steps;i++){const t=i/steps,offset=Math.sin(seed+i*8.71)*Math.min(13,n*.10)*(i%2?.95:.6);points.push({x:a.x+dx*t+sideX*offset,y:a.y+dy*t+sideY*offset});}points.push(b);
 const fade=(1-phase)**.7,glow=event.kind==='beam'?8:5;
 stroke(c,points,'#65bbff',glow,alpha*fade*.20);stroke(c,points,'#39d6ff',event.kind==='beam'?3.8:2.8,alpha*fade*.82);stroke(c,points,'#f3ffff',1.3,alpha*fade);
 // Two small branching tendrils are keyed to the same main bolt.
 for(let i=0;i<2;i++){const p=points[2+i*2],angle=seed*.7+i*2.4,branch={x:p.x+Math.cos(angle)*15,y:p.y+Math.sin(angle)*14};
  stroke(c,[p,{x:(p.x+branch.x)*.5+4,y:(p.y+branch.y)*.5-3},branch],'#a3edff',1,alpha*fade*.65);}
 c.globalAlpha=alpha*fade;c.fillStyle='#e3ffff';c.fillRect(px(b.x)-2,px(b.y),5,1);c.fillRect(px(b.x),px(b.y)-2,1,5);
}
function aimCircle(c,site,alpha,ready,now){
 c.globalAlpha=alpha*(ready?.13:.06);c.fillStyle='#5ac9ee';c.beginPath();c.arc(site.x,site.y,site.radius,0,Math.PI*2);c.fill();
 c.globalAlpha=alpha*(ready?.92:.55);c.lineWidth=1.4;c.strokeStyle=ready?'#ddfdff':'#7bd7ed';c.stroke();
 c.globalAlpha=alpha*(ready?.7:.42);c.fillStyle='#b7f5ff';
 for(let i=0;i<8;i++){const a=i*Math.PI/4+now*.12,x=px(site.x+Math.cos(a)*site.radius),y=px(site.y+Math.sin(a)*site.radius);c.fillRect(x-1,y,3,1);c.fillRect(x,y-1,1,3);}
}
export function drawStormglass(c,g,visible,foreground=false){
 const list=events(g),players=foreground?[]:(g.players||[]).filter(p=>canAim(p)&&p.bowAiming);
 if(!list.length&&!players.length)return;
 c.save();const alpha=c.globalAlpha;
 if(!foreground){
  for(const p of players){const site=stormglassCircle(p);if(visible(site,site.radius+15))aimCircle(c,site,alpha,p.charge>=STORM_CHANNEL_CHARGE,g.time);}
  const paintedZones=new Set();
  for(const event of list){
   if(event.kind!=='beam'||!event.zone||paintedZones.has(event.zone)||!visible(event.zone,event.zone.radius+20))continue;
   paintedZones.add(event.zone);
   const age=Math.max(0,g.time-event.at),life=Math.max(.001,event.until-event.at);
   c.globalAlpha=alpha;
   drawDirectionalFx(c,'static_field',event.zone.x,event.zone.y,age,{size:event.zone.radius*1.68,loop:true,opacity:Math.min(.85,(1-age/life)*2.5),permit:reserveDirectionalParticleFrame});
  }
  for(const event of list){if(event.kind!=='beam'||!event.zone||!visible(event.to,80))continue;const t=(g.time-event.at)/(event.until-event.at);c.globalAlpha=alpha*(1-t)*.28;c.strokeStyle='#89e6ff';c.lineWidth=2;c.beginPath();c.ellipse(event.to.x,event.to.y+14,8+t*18,4+t*9,0,0,Math.PI*2);c.stroke();}
 }else for(const event of list)if(visible(event.to,170)||visible(event.from,170))lightning(c,event,g.time,alpha);
 c.restore();
}
