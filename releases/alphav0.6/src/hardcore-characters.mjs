const hour=3600;
export const difficultyUnlocked=(profiles,key)=>key==='gentle'||key==='adventure'||(profiles?.data?.playtime?.[key==='wild'?'adventure':'wild']||0)>=hour;
export function applyZombieBite(p,difficulty){
 if(p.hp<=0||p.fate)return;
 p.zombieBite={age:0,paid:0,total:difficulty==='gentle'?6:difficulty==='wild'?30:15,span:difficulty==='adventure'?3:30};
}
export function resolveHardcoreDeath(g,p){
 if(!p.hardcore||p.hp>0||p.fate==='ghost')return false;
 const bitten=p.zombieBite&&p.fate!=='zombie';
 p.fate=bitten?'zombie':'ghost';p.fateRevision=Date.now();
 p.deathSite={x:p.x,y:p.y,room:g.trainTest?.design.activeRoom||p.room||null,wilds:!!g.trainTest?.design.wildLands};
 p.hp=bitten?p.maxHp:1;p.revive=0;p.ui=null;p.attack=p.charge=0;delete p.swordDash;
 if(bitten){for(const slot of ['gloves','feet']){delete p.equipment[slot];if(p.equipmentSockets)delete p.equipmentSockets[slot];}
  p.appearance={...p.appearance,skin:'#7c975d'};
 }
 delete p.zombieBite;g.persist?.();return true;
}
export function tickCharacterFates(g,dt,inputs){
 if(g.phase!=='play'||g.trainTest?.preparing||g.paused)return inputs;
 let result=inputs;
 for(const p of g.players){
  if(p.spectator||p.disconnected||p.lobbyDisconnected)continue;
  if(p.profileId){const time=p.difficultySeconds??={};time[g.difficulty]=(time[g.difficulty]||0)+dt;}
  if(p.zombieBite){
   const bite=p.zombieBite;bite.age=Math.min(30,bite.age+dt);
   const due=Math.min(bite.total,Math.floor(bite.age*bite.total/bite.span+1e-8));
   if(due>bite.paid&&!p.invincible)p.hp=Math.max(0,p.hp-(due-bite.paid));
   bite.paid=due;resolveHardcoreDeath(g,p);if(bite.age>=30)delete p.zombieBite;
  }
  resolveHardcoreDeath(g,p);
  if(!p.fate)continue;
  if(p.ui&&(p.ui.shop||p.fate==='ghost'&&p.ui.storage||Object.keys(p.ui).some(k=>/dialogue|resident|banker|merchant/i.test(k))))p.ui=null;
  if(result===inputs)result={...inputs};
  const input=inputs[p.device]||{};
  if(p.fate==='ghost'){
   result[p.device]=p.ui?{...input,attack:false,loot:false,drop:false,dropOne:false}:{x:input.x,y:input.y,inventory:input.inventory,close:input.close};
   p.hp=1;p.attack=0;p.blocking=false;
  }else{
   result[p.device]={...input,x:(input.x||0)*.57,y:(input.y||0)*.57};
   if(input.interact&&!p.fateInteractHeld){
    const corpse=g.enemies.find(e=>e.hp<=0&&!e.eaten&&/zombie|skeleton|goblin|bandit|pirate|captain|wizard|humanoid|knight|orc|archer/.test(e.kind)&&Math.hypot(e.x-p.x,e.y-p.y)<48);
    if(corpse&&p.hp<p.maxHp){corpse.eaten=true;p.hp=Math.min(p.maxHp,p.hp+18);g.onSound?.('heal',p);}
   }
   p.fateInteractHeld=!!input.interact;
  }
 }
 if(g.players.some(p=>p.fate==='zombie')){
  for(const npc of [...(g.questNpcs||[]),...(g.villageFollowers||[]),...(g.merchant?[g.merchant]:[])])fleeUndead(g,npc,dt);
 }
 return result;
}
export function drawFateAura(ctx,p,time,size){
 const scale=size/48;ctx.save();ctx.translate(p.x,p.y-(p.jumpHeight||0));ctx.scale(scale,scale);
 for(let i=0;i<6;i++){
  const t=(time*.45+i/6)%1,a=time+i*2.4;
  ctx.fillStyle='#79ad49';ctx.globalAlpha=.28*Math.sin(t*Math.PI);
  ctx.fillRect(Math.cos(a)*(5+4*t),-9-t*31,2+t*3,3+t*2);
 }
 if(p.fate==='zombie'){
  const cycle=Math.floor(time/3.4),phase=time%3.4;
  if(phase<2.45)for(let i=0;i<1+cycle%3;i++){
   const a=time*5+i*2.4,x=Math.cos(a)*(11+2*i),y=-23+Math.sin(a)*7;
   ctx.globalAlpha=Math.min(1,phase*4,(2.45-phase)*4);
   ctx.fillStyle='#292e20';ctx.fillRect(x,y,2,2);ctx.fillStyle='#a6aba1';ctx.fillRect(x+1,y-1,1,1);
  }
 }
 ctx.restore();
}
export function drawHardcorePedestal(c,x,y,width){
 c.save();c.translate(x,y);const h=width*.16;
 const deck=(dy,radius,tone)=>{
  c.fillStyle=tone;c.beginPath();
  for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4,px=Math.cos(a)*radius,py=dy+Math.sin(a)*h;i?c.lineTo(px,py):c.moveTo(px,py);}
  c.closePath();c.fill();
 };
 deck(5,width*.5,'#231c24');deck(2,width*.5,'#75564c');deck(0,width*.48,'#ac8b6b');deck(-2,width*.42,'#3d383e');
 c.strokeStyle='#d4aa77';c.lineWidth=1;c.beginPath();c.ellipse(0,-2,width*.33,h*.59,0,0,Math.PI*2);c.stroke();
 for(const f of [-.32,0,.32]){
  const y=h*(1-Math.abs(f))-.5;c.fillStyle='#69252d';c.fillRect(width*f-2,y,5,4);
  c.fillStyle='#f2a279';c.fillRect(width*f,y,1,2);
 }
 c.restore();
}

export function fleeUndead(g,npc,dt){
 const threat=g.players.find(p=>p.fate==='zombie'&&p.hp>0&&!p.room&&Math.hypot(p.x-npc.x,p.y-npc.y)<130);
 if(!threat)return false;
 const dx=npc.x-threat.x,dy=npc.y-threat.y,length=Math.hypot(dx,dy)||1;
 const x=npc.x+(dx||.1)/length*85*dt,y=npc.y+dy/length*85*dt;
 if(!g.blocked?.(x,y,6)){npc.x=x;npc.y=y;}
 npc.faceX=dx/length;npc.faceY=dy/length;npc.moving=true;return true;
}
export function drawDepartedHeroes(c,g,animator){
 for(const hero of g.departedHeroes||[]){
  if(g.players.some(p=>p.profileId===hero.id))continue;
  const site=hero.deathSite;if(!site||site.wilds!==!!g.trainTest?.design.wildLands)continue;
  const room=g.trainTest?.design.activeRoom||null,castle=room?.startsWith('hogwarts');
  if(site.room!==room&&!castle)continue;
  const visitor=castle&&site.room!==room,viewer=g.players[0];if(!viewer)continue;
  const anchor=visitor?{x:780,y:690}:site;
  const phase=(g.time||0)*.45+(hero.name.length%7);
  const x=anchor.x+Math.cos(phase)*18,y=anchor.y+Math.sin(phase)*9;
  animator.draw(c,{...hero,x,y,hp:1,fate:'ghost',sprite:'player',faceX:-Math.sin(phase),faceY:Math.cos(phase),moving:true,step:phase*2,equipment:{}},g.time,46);
  if(Math.hypot(viewer.x-x,viewer.y-y)<95&&Math.floor(g.time/3)%3===0){
   c.save();c.textAlign='center';c.font='9px system-ui';c.fillStyle='#dceee5';c.fillText(hero.name+' · Hello.',x,y-43);c.restore();
  }
 }
}
