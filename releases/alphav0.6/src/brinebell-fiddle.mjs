import {CUES} from './sound-bank.mjs';
export const FIDDLE_SECONDS=10,HAPPY_SECONDS=180,FIDDLE_RADIUS=185;
const clock=g=>g.sky?.elapsed??g.time??0;
export const fiddlePlaying=(g,state)=>state.fiddleEnds>clock(g);
export const fiddleHappy=(g,p)=>(p.npcQuests?.brinebell?.happyUntil??0)>clock(g);
export const fiddleExperience=(g,p,amount)=>amount*(fiddleHappy(g,p)?1.05:1);
export function startFiddle(g,jory,state){
 if(fiddlePlaying(g,state))return;
 state.fiddleEnds=clock(g)+FIDDLE_SECONDS;jory.moving=false;jory.animationAction='play_violin';
 g.onSound?.(CUES.brinebellFiddle,jory);g.trainTest.notice='Jory plays The Copper Gull Reel';g.trainTest.noticeUntil=g.trainTest.time+3;
}
export function tickFiddle(g,state){
 if(!state.fiddleEnds||fiddlePlaying(g,state))return;
 const ended=state.fiddleEnds;delete state.fiddleEnds;
 if(clock(g)-ended>2||g.trainTest.design.activeRoom||g.trainTest.activeTwilightReality)return;
 const jory=state.actors.find(a=>a.id==='brinebell_jory');
 if(!jory)return;
 for(const actor of state.actors){
  if(Math.hypot(actor.x-jory.x,actor.y-jory.y)<=FIDDLE_RADIUS)actor.fiddleHappyUntil=clock(g)+HAPPY_SECONDS;
 }
 for(const p of g.players){
  if(p.hp<=0||p.room||p.trainRide||p.brinebellBoat||p.disconnected||Math.hypot(jory.x-p.x,jory.y-p.y)>FIDDLE_RADIUS)continue;
  const record=((p.npcQuests??={}).brinebell??={met:[],errands:{}});
  record.happyUntil=clock(g)+HAPPY_SECONDS;
  g.effects?.push({x:p.x,y:p.y-36,text:'Lighthearted · +5% XP',color:'#ffde87',life:1.8});
 }
 g.persist?.();
}
export function drawFiddleNotes(c,a,time){
 c.save();
 for(let i=0;i<4;i++){
  const t=(time*.69+i*.25)%1,x=Math.round(a.x+Math.sin(i*3+t*3)*(10+t*18)),y=Math.round(a.y-35-31*t);
  c.globalAlpha=Math.min(1,t*9,(1-t)*7);c.fillStyle=['#ffdf88','#a4ece0','#f2bfcd','#e1eeb1'][i];c.fillRect(x,y,4,3);c.fillRect(x+3,y-8,2,9);c.fillRect(x+4,y-8,4,2);
 }
 c.restore();
}
export function drawHappySparkles(c,p,time){
 c.save();c.fillStyle='#ffe68f';
 for(let i=0;i<3;i++){
  const t=(time*.48+i/3)%1,x=Math.round(p.x+Math.sin(i*2.7+t*2)*15),y=Math.round(p.y-7-t*34);
  c.globalAlpha=Math.sin(t*Math.PI)**2;c.fillRect(x-2,y,5,1);c.fillRect(x,y-2,1,5);
 }
 c.restore();
}
