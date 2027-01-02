const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),approach=(x,target,step)=>x+clamp(target-x,-step,step);
const roles={
 skeleton:{range:58,pace:25,wind:.36,lunge:34,recover:.64},
 slime:{range:48,pace:19,wind:.42,lunge:27,recover:.75},
 wolf:{range:105,pace:42,wind:.42,lunge:68,recover:.84},
 werewolf:{range:120,pace:43,wind:.55,lunge:83,recover:.95},
 spider:{range:78,pace:29,wind:.44,lunge:44,recover:.75},
 bat:{range:110,pace:37,wind:.48,lunge:54,recover:.75,fly:true},
 ghost:{range:115,pace:25,wind:.56,recover:.85,fly:true,shot:'wisp'},
 imp:{range:130,pace:29,wind:.48,recover:.78,fly:true,shot:'ember'},
 skeleton_wizard:{range:158,pace:16,wind:.58,recover:.95,shot:'rune'},
 golem:{range:142,pace:14,wind:.69,recover:1.05,shot:'stone'},
 beholder:{range:166,pace:18,wind:.62,recover:.95,fly:true,shot:'eye'},
 ward_mount:{range:185,pace:0,wind:.68,recover:1.18,shot:'ward',mount:true},
};
export const EMBER_ENCOUNTER_ROLES=Object.freeze(roles);
const targetOf=p=>({x:p.x,y:p.y});
const near=(e,p,range)=>Math.abs(e.x-p.x)<range&&Math.abs(e.y-p.y)<82;
function supportRange(e,level){
 const a=level.platforms.find(a=>a.y===e.originY&&e.originX>=a.x&&e.originX<=a.x+a.w);
 return a?[Math.max(a.x+8,e.originX-72),Math.min(a.x+a.w-8,e.originX+72)]:[e.originX-36,e.originX+36];
}
const nextAttack=(e,role,stage)=>Math.max(.6,role.recover+(e.uid%4)*.13-stage*.025);
function emit(e,p,role,stage,ops,seal=false){
 const spreads=seal&&e.id==='beholder'?[-.16,.16]:e.id==='skeleton_wizard'?[-.07,.07]:e.id==='golem'?[-.19,0,.19]:[0];
 const speed=(role.shot==='stone'?52:role.shot==='ward'?74:role.shot==='eye'?69:62)+stage*3;
 for(const spread of spreads)ops.fire(e.x+(e.dir||1)*(role.mount?11:0),e.y-12,e.aim||targetOf(p),spread,speed,role.shot||'seal');
 ops.spark(e.x,e.y-12,'#ecd4b0',3);ops.sound(role.mount?'ward':'enemy');
}
export function tickEmberEnemy(e,p,level,stage,dt,ops){
 const role=roles[e.id]||roles.skeleton,ePhase=e.intent||'patrol';
 const corridor=level.mode==='corridor';e.clock+=dt;e.flash=Math.max(0,e.flash-dt);e.shot=Math.max(0,(e.shot??1)-dt);
 e.intentTimer=Math.max(0,(e.intentTimer||0)-dt);
 if(corridor){
  const widest=stage===4?23:stage===2&&e.id==='imp'?16:5;
  if(ePhase==='patrol')e.x=clamp(e.originX+Math.sin(e.clock*(e.id==='beholder'?1.3:.95)+e.uid)*widest,34,350);
  e.dir=p.x<e.x?-1:1;
 }else if(!role.mount){
  const [lo,hi]=supportRange(e,level),contact=near(e,p,role.range||85);
  if(ePhase==='patrol'){
   const left=contact?p.x<e.x:Math.sin(e.clock*.75+e.uid)<0;e.dir=left?-1:1;
   const target=role.fly?(contact?clamp(p.x,e.originX-65,e.originX+65):e.originX+Math.sin(e.clock*.82+e.uid)*30):
    contact?(role.shot?clamp(p.x-e.dir*62,lo,hi):clamp(p.x,lo,hi)):clamp(e.originX+Math.sin(e.clock*.65+e.uid)*30,lo,hi);
   e.x=approach(e.x,target,role.pace*dt);
   if(role.fly)e.y=approach(e.y,e.originY-16+Math.sin(e.clock*2.4+e.uid)*10,28*dt);
  }
  if(ePhase==='active'&&role.lunge){
   const goal=e.aim?.x??p.x;e.x=approach(e.x,role.fly?clamp(goal,e.originX-72,e.originX+72):clamp(goal,lo,hi),role.lunge*dt*2.3);
   if(role.fly)e.y=approach(e.y,clamp(e.aim?.y??p.y,e.originY-42,e.originY+24),role.lunge*dt);
   if(e.id==='spider'||e.id==='slime'||e.id==='wolf'||e.id==='werewolf')e.y=e.originY-Math.sin(Math.PI*(1-e.intentTimer/(e.activeDuration||.34)))*(e.id==='spider'?20:e.id==='slime'?12:18);
  }
  if(ePhase==='recover'){if(role.fly)e.y=approach(e.y,e.originY-12,32*dt);else e.y=approach(e.y,e.originY,85*dt);}
 }else e.dir=p.x<e.x?-1:1;
 if(ePhase==='patrol'&&e.shot<=0&&(corridor||near(e,p,role.range))){
  e.intent='windup';e.intentTimer=role.wind;e.aim=targetOf(p);e.dir=p.x<e.x?-1:1;
 }else if(ePhase==='windup'&&e.intentTimer<=0){
  if(corridor||role.shot){emit(e,p,role,stage,ops,corridor);e.intent='recover';e.intentTimer=role.recover;}
  else {e.intent='active';e.activeDuration=.34;e.intentTimer=e.activeDuration;ops.sound('enemy');}
 }else if(ePhase==='active'&&e.intentTimer<=0){e.intent='recover';e.intentTimer=role.recover;}
 else if(ePhase==='recover'&&e.intentTimer<=0){e.intent='patrol';e.shot=nextAttack(e,role,stage);}
 if(!corridor&&!role.mount&&Math.abs(e.x-p.x)<11&&Math.abs(e.y-p.y)<16)ops.damage();
}

const bossPatterns={
 roots:['seed','thorn'],gates:['gate','gateFan'],web:['webFan','silkDrop'],mirror:['mirror','cross'],charge:['frostCharge','iceFan'],vent:['floorVent','forgeBurst'],sweep:['wingSweep','wingVolley'],crown:['crownFan','voidRift','summon'],
};
const floorAttacks=new Set(['seed','floorVent','voidRift']);
export const EMBER_BOSS_PATTERNS=Object.freeze(bossPatterns);
function bossMotion(b,level,dt){
 const a=b.clock;let x=b.originX,y=b.originY;
 switch(b.pattern){
  case'roots':x+=Math.sin(a*.8)*17;break;
  case'gates':x=192+Math.sin(a*.7)*58;break;
  case'web':x=192+Math.sin(a*1.05)*104;y+=Math.sin(a*2)*8;break;
  case'mirror':x=192+Math.sin(a*.95)*94;y+=Math.cos(a*1.45)*4;break;
  case'charge':x-=50+Math.sin(a*1.35)*28;break;
  case'vent':y-=12+(Math.sin(a*2)+1)*10;break;
  case'sweep':x-=55-Math.sin(a*.8)*48;y-=35-Math.sin(a*1.8)*20;break;
  case'crown':x-=40-Math.sin(a*.9)*45;y-=24-Math.sin(a*1.9)*23;break;
 }
 b.x=approach(b.x,x,94*dt);b.y=approach(b.y,y,78*dt);
}
export function tickEmberBoss(b,p,level,stage,dt,ops){
 b.clock+=dt;b.flash=Math.max(0,b.flash-dt);b.shot=Math.max(0,b.shot-dt);b.intentTimer=Math.max(0,(b.intentTimer||0)-dt);
 const phase=b.hp<=b.maxHp*.5?2:1;
 if(b.combatPhase!==phase){b.combatPhase=phase;if(phase===2){ops.spark(b.x,b.y-22,'#fbcd92',12);ops.sound('phase');}}
 const phaseName=b.intent||'patrol';
 if(phaseName==='patrol'||phaseName==='recover')bossMotion(b,level,dt);
 if(phaseName==='patrol'&&b.shot<=0){
  const attacks=bossPatterns[b.pattern],index=b.attackIndex??0;
  b.attackType=attacks[index%attacks.length];b.attackIndex=index+1;b.aim=targetOf(p);b.intent='windup';b.intentTimer=b.warmup=phase===2?.52:.7;ops.sound('warning');
  if(floorAttacks.has(b.attackType)){
   const lo=level.len-365,hi=level.len-24;ops.hazard({kind:b.attackType,x:clamp(p.x,lo,hi),y:level.floor,w:b.attackType==='seed'?17:19,warning:b.warmup,active:.48});
  }
 }else if(phaseName==='windup'&&b.intentTimer<=0){
  const target=b.aim||targetOf(p),originY=b.y-b.h*.53,speed=56+stage*4+phase*3;
  const fire=(spreads,style='boss',x=b.x,y=originY)=>spreads.forEach(spread=>ops.fire(x,y,target,spread,speed,style));
  switch(b.attackType){
   case'frostCharge':b.intent='active';b.intentTimer=.58;b.chargeDir=Math.sign(target.x-b.x)||-1;b.chargeStart=b.x;ops.sound('enemy');return;
   case'seed':case'floorVent':case'voidRift':fire([0],b.attackType);break;
   case'thorn':fire(phase===2?[-.34,-.16,0,.16,.34]:[-.18,0,.18],'thorn');break;
   case'gate':fire([0],'gate');break;
   case'gateFan':fire([- .28,0,.28],'gate');break;
   case'webFan':fire(phase===2?[-.36,-.18,0,.18,.36]:[-.24,0,.24],'web');break;
   case'silkDrop':ops.fire(b.x,originY,{x:target.x,y:target.y+35},-.14,speed*.72,'web');ops.fire(b.x,originY,{x:target.x,y:target.y+35},.14,speed*.72,'web');break;
   case'mirror':fire([-.25,0,.25],'mirror');break;
   case'cross':fire([-.31,.31],'mirror');fire([0],'mirror',b.x+(target.x>b.x?-34:34),originY+4);break;
   case'iceFan':fire([-.24,0,.24],'ice');break;
   case'forgeBurst':fire(phase===2?[-.4,-.2,0,.2,.4]:[-.2,0,.2],'ember');break;
   case'wingSweep':fire([-.45,-.15,.15,.45],'eye');break;
   case'wingVolley':fire([-.12,0,.12],'eye');break;
   case'crownFan':fire(phase===2?[-.42,-.21,0,.21,.42]:[-.26,0,.26],'wisp');break;
   case'summon':ops.summon(b);fire([-.15,.15],'wisp');break;
   default:fire([0]);
  }
  ops.spark(b.x,originY,'#eac8c7',4);ops.sound('enemy');b.intent='recover';b.intentTimer=phase===2?.74:1.02;
 }else if(phaseName==='active'){
  b.x=clamp(b.x+b.chargeDir*132*dt,level.len-355,level.len-24);
  if(Math.abs(b.x-p.x)<22&&Math.abs(b.y-p.y)<25)ops.damage();
  if(b.intentTimer<=0){b.intent='recover';b.intentTimer=.98;}
 }else if(phaseName==='recover'&&b.intentTimer<=0){b.intent='patrol';b.shot=phase===2?.68:.94;}
}
