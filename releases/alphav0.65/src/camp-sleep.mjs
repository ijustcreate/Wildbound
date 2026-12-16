import {advanceRoseGrowth} from './rose-growth.mjs';
import {findPlayerCamp,nearTent} from './wild-campsite.mjs';
import {CAMP} from './fossil-hollow-art.mjs';
import {expeditionPlayers,expeditionRoom,expeditionReality} from './expedition-player-layers.mjs';
import {DAY_LENGTH,ensureNightCycle} from './night-cycle.mjs';
import {actionInputLabel} from './action-prompts.mjs';

export function atSleepTent(g,p){
 if(!p||p.hp<=0||p.room||p.ui||p.trainRide||p.trainDeck||p.broomMount)return false;
 if(g.trainTest?.design.wildLands&&!expeditionRoom(g,p)&&!expeditionReality(g,p)&&nearTent(CAMP,p))return true;
 return !!findPlayerCamp(g,p,site=>nearTent(site,p));
}
export function requestCampSleep(g,p){
 if(!atSleepTent(g,p))return false;
 if(!g.campSleep){
  const members=expeditionPlayers(g);
  g.campSleep={phase:'vote',members:members.map(a=>a.id),yes:[],held:{},age:0,armed:false};
 }
 return true;
}
export function tickCampSleep(g,dt,inputs){
 const vote=g.campSleep;
 if(!vote)return false;
 const party=g.players;
 if(party.length!==vote.members.length||!party.every(p=>vote.members.includes(p.id))){
  delete g.campSleep;return true;
 }
 if(vote.phase==='vote'){
  for(const p of party){
   const input=inputs[p.device]||{},yes=!!input.interact,no=!!input.attack;
   const was=vote.held[p.id]||{};
   if(vote.armed&&no&&!was.no){vote.phase='release';break;}
   if(vote.armed&&yes&&!was.yes&&!vote.yes.includes(p.id))vote.yes.push(p.id);
   vote.held[p.id]={yes,no};
  }
  vote.armed=true;
  if(vote.phase==='vote'&&vote.yes.length===party.length)vote.phase='fade';
 }else if(vote.phase==='fade'){
  vote.age+=Math.min(dt,.1);
  if(vote.age>=.5&&!vote.woke){
   const sky=ensureNightCycle(g);
   sky.days=Math.floor(sky.elapsed/DAY_LENGTH)+1;
   advanceRoseGrowth(g.trainTest,sky.days-sky.elapsed/DAY_LENGTH);
   sky.elapsed=sky.days*DAY_LENGTH;sky.phase='day';
   sky.campMorning=sky.days;vote.woke=true;g.persist?.();
  }
  if(vote.age>=1.25)vote.phase='release';
 }else if(!party.some(p=>inputs[p.device]?.interact||inputs[p.device]?.attack)){
  for(const p of party){p.interactTime=0;p.interactUsed=false;p.previousInput={};g.trainTest?.previous?.delete(p.id);}
  delete g.campSleep;
 }
 return true;
}
export function drawCampSleep(renderer,g){
 const v=g.campSleep;
 if(!v||v.phase==='release')return;
 const c=renderer.ctx,{w,h}=renderer.viewport;
 c.save();c.setTransform(c.canvas.width/w,0,0,c.canvas.height/h,0,0);
 if(v.phase==='fade'){
  c.fillStyle='black';c.globalAlpha=Math.max(0,Math.min(1,v.age/.48,(1.25-v.age)/.52));c.fillRect(0,0,w,h);
 }else{
  c.fillStyle='#101a19b8';c.fillRect(0,0,w,h);
  const rows=g.players,box=Math.min(390,w-16),left=(w-box)/2,top=(h-76-rows.length*25)/2;
  c.fillStyle='#1d2c28';c.fillRect(left,top,box,70+rows.length*25);
  c.fillStyle='#f2dfa7';c.font='bold 16px sans-serif';c.textAlign='center';c.fillText('Sleep until morning?',w/2,top+26);
  c.font='12px sans-serif';c.fillText('Everyone must agree.',w/2,top+46);
  rows.forEach((p,i)=>{
   const answer=v.yes.includes(p.id)?'Yes':actionInputLabel(g,p,'interact')+' · Yes     '+actionInputLabel(g,p,'attack')+' · No';
   c.fillStyle='#f3eed8';c.textAlign='left';c.fillText(p.name||'Player '+p.id,left+16,top+70+i*25,box*.4);
   c.textAlign='right';c.fillText(answer,left+box-16,top+70+i*25,box*.54);
  });
 }
 c.restore();
}
