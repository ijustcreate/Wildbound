import {prepareTrialTiles} from './regions/sister-temple/sister-tiles.mjs';
import {drawSisterTell} from './regions/sister-temple/sister-tell.mjs';
import {box,oval,glow,pick} from './regions/sister-temple/sister-pixels.mjs';
import {marshFloor,prepareMarshFloor,drawMarshBoardwalkWakes} from './regions/reedwatch/reedwatch-marsh.mjs';
import {drawReedwatchStone} from './regions/reedwatch/reedwatch-stones.mjs';
import {drawMarshWater,drawMarshLights} from './regions/reedwatch/reedwatch-water.mjs';
import {post,gate,shrine,altar} from './regions/reedwatch/reedwatch-shrine.mjs';
import {camp,lookout,mill} from './regions/reedwatch/reedwatch-buildings.mjs';
import {drawProp} from './environment.mjs';
import {drawWildSiteChest} from './wild-lands-art.mjs';
import {reedwatchResidents} from './reedwatch.mjs';
import {idleResidentTime} from './resident-presentation.mjs';
import {underLoad} from './simulation-cadence.mjs';
import {drawPlayer,playerMotion} from './player-motion.mjs';
import {loadHumanoidArt} from './humanoid-hd.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {REEDWATCH_COSTUMES} from './reedwatch-gear.mjs';
import {REEDWATCH_BASIN,REEDWATCH_CAMP,REEDWATCH_CAMP_SHELTER,REEDWATCH_BLIND,REEDWATCH_MILL,
 REEDWATCH_SHRINE,REEDWATCH_ALTAR,REEDWATCH_GATE,REEDWATCH_WARDS,REEDWATCH_TREES,REEDWATCH_STONES,reedwatchSceneActive,reedwatchSceneQuest} from './reedwatch-layout.mjs';

const castLooks={
 talia:{hair:'topknot',hairColor:'#e5d0ba'},
 archer:{hair:'none',build:'slender'},
 spirit:{hair:'none',build:'slender'},
 ventress:{hair:'none',face:'warpaint',build:'slender',heightLevel:'4'},
 daka:{hair:'waves',hairColor:'#dfd4c5',heightLevel:'2',face:'old'},
 talzin:{hair:'none',face:'warpaint',build:'broad'},
 merrin:{hair:'sidepart',hairColor:'#e7d2bf',build:'slender'},
 aktropaw:{hair:'none',build:'broad'},
 klothow:{hair:'none',build:'slender',heightLevel:'4'},
 lakesis:{hair:'none',heightLevel:'2'},
 trooper:{skin:'#a87d6a',hair:'none',build:'broad',heightLevel:'4'},
};
const sisterLook={...DEFAULT_APPEARANCE,skin:'#f6f5fd',shirt:'#743744',pants:'#49343d',shoes:'#402f38'};
const intersects=(b,r,pad=0)=>r.x+r.w+pad>b.left&&r.x-pad<b.right&&r.y+r.h+pad>b.top&&r.y-pad<b.bottom;
const seen=(b,p,pad)=>p.x+pad>=b.left&&p.x-pad<=b.right&&p.y+pad>=b.top&&p.y-pad<=b.bottom;
const campLamp={x:13232,y:2386};
const lamps=[campLamp,...REEDWATCH_WARDS];
const illuminated=(q,i)=>i===0||i<=(q?.wards||0);

export function drawReedwatchGround(c,g,bounds){
 if(!reedwatchSceneActive(g.trainTest)||!intersects(bounds,REEDWATCH_BASIN,1900))return;
 if(!intersects(bounds,REEDWATCH_BASIN,30)){
  prepareMarshFloor(g.trainTest.design);
  return;
 }
 const q=reedwatchSceneQuest(g.trainTest);
 if(q?.parting)prepareTrialTiles();
 marshFloor(c,g.trainTest.design);
 drawMarshWater(c,g.time,bounds,q?.wards);
 drawMarshBoardwalkWakes(c,g,bounds);
 for(const [i,p] of lamps.entries())if(illuminated(q,i))
  glow(c,p.x+12,p.y,38,i?'#83ef9459':'#ffb65161',.56);
 if(q?.trail&&!q.complete)for(let i=0;i<8;i++){
  const x=13569+Math.round(Math.sin(i*.85)*9),y=2574-i*11;
  glow(c,x,y,9,'#78ff9c70');box(c,x,y,4,2,i%3?'#8ece89':'#c0ffaa');
 }
}
const lights=[[13168,2374,52],[13414,2350,34],[13470,2491,37],[13501,2491,35],
 [13584,2338,42],[13708,2338,42],[13646,2268,60,true]];
export function drawReedwatchLights(c,g,bounds,dark){
 if(!reedwatchSceneActive(g.trainTest)||!intersects(bounds,REEDWATCH_BASIN,140))return;
 const q=reedwatchSceneQuest(g.trainTest);
 drawMarshLights(c,g.time,bounds,dark);
 c.save();
 if(dark>.03){
  c.globalAlpha=dark*.65;c.globalCompositeOperation='screen';
  for(const [x,y,r,green] of lights)glow(c,x,y,r,green?'#54f8939c':'#ffb1588b');
  for(const p of REEDWATCH_STONES)if(p.h>=40)glow(c,p.x,p.y-p.h+19,27,'#59ff9ba6');
  glow(c,13646-Math.round((q?.parting||0)*36),2318,54,'#67fd9db0');
  if(q?.parting)glow(c,13646,2337,56,'#77ffc399');
  for(const [i,p] of lamps.entries())if(illuminated(q,i))
   glow(c,p.x+13,p.y-17,48,i?'#83ef948a':'#ffc36196');
 }
 c.globalCompositeOperation='source-over';
 for(let i=0;i<40;i++){
  const a=g.time*(.45+i%5*.09)+i*11;
  const x=13248+pick(464,i,42)+6*Math.sin(a),y=2394+pick(228,i,13)+3*Math.cos(a*.7);
  c.globalAlpha=(.26+.6*dark)*Math.max(0,Math.sin(a));
  if(c.globalAlpha>.08){glow(c,x,y,6,'#8cff9780');box(c,x,y,1,1,'#edff9d');}
 }
 c.restore();
}

export const readyReedwatchCast=loadHumanoidArt;
export function drawVentressTells(c,g){
 for(const e of g.enemies)if(e.reedwatchFighter==='ventress')drawSisterTell(c,e);
}

export function drawReedwatchActor(c,a,time,face=a,animator){
 const id=a.reedwatchFighter||a.id,equipment=REEDWATCH_COSTUMES[id];
 if(!equipment)return false;
 const shade=id==='spirit';
 const foot=a.y-(a.groundHeight||0)-(a.jumpHeight||0);
 if(!shade)oval(c,Math.round(a.x),Math.round(foot),9,3,'#17142a69');
 const move=a.ventressMove;
 const strike=move?{sweep:'swipe_one',lunge:'swipe_two',crosscut:'swipe_big'}[move.style]:null;
 const action=a.hp<=0?'death':strike||(
  a.shoreAction?'slash':a.ventressRecovery>0||a.shoreRecovery>0?'block':a.moving?'run':'idle');
 const clip=playerMotion.clips[action];
 const progress=move?(move.age<move.tell ? .36*move.age/move.tell :
  Math.min(1,.36+.64*(move.age-move.tell)/move.active)):a.shoreAction?a.poseTime:null;
 const frame=Number.isFinite(progress)?progress*(clip.length-1):undefined;
 c.save();
 c.imageSmoothingEnabled=false;
 const actor={id:a.reedwatchFighter?a.id:'reedwatch:'+id,sprite:'player',kind:'player',speechMouth:a.speechMouth,
  reedwatchResident:a.reedwatchFighter?null:id,
  x:a.x,y:foot,faceX:face.faceX??0,faceY:face.faceY??1,equipment,step:a.step,moving:a.moving,
  appearance:{...sisterLook,...castLooks[id]},
  animationAction:action==='idle'?undefined:action,playerFrame:frame,hp:a.hp??100,deathTime:a.deathTime,
  energyBladeActive:true};
 if(animator)animator.draw(c,actor,time,48);
 else{
  c.translate(Math.round(actor.x),Math.round(actor.y));
  drawPlayer(c,actor,time);
 }
 c.restore();
 return true;
}

// Tall facades are sorted at their footprint. Fade the whole cached sprite
// if the player walks along its back wall, leaving the route visible.
function occluder(g,x,y,rx,height,paint){
 return c=>{
  const covers=p=>p.hp>0&&p.y<y&&p.y>y-height&&Math.abs(p.x-x)<rx;
  const fade=g.players.some(covers)||g.enemies.some(e=>e.reedwatchFighter&&covers(e));
  if(fade){c.save();c.globalAlpha*=.36;}
  paint(c);
  if(fade)c.restore();
 };
}
export function reedwatchSubjects(g,bounds,animator){
 if(!reedwatchSceneActive(g.trainTest)||!intersects(bounds,REEDWATCH_BASIN,160))return [];
 const out=[],t=g.trainTest,q=reedwatchSceneQuest(t);
 const add=(p,depth,draw,pad=160)=>{if(seen(bounds,p,pad))out.push({depth,reedwatchPaint:draw});};
 for(const [r,paint,height] of [[REEDWATCH_CAMP_SHELTER,camp,98],[REEDWATCH_BLIND,lookout,80],[REEDWATCH_MILL,mill,125]]){
  const x=Math.round(r.x+r.w/2),y=r.y+r.h;
  add({x,y},y,occluder(g,x,y,r.w/2+9,height,c=>paint(c,x,y,g.time)));
 }
 if((t.viewZoom||1)>=.3)add(REEDWATCH_CAMP,REEDWATCH_CAMP.y+6,c=>{
  drawWildSiteChest(c,t,REEDWATCH_CAMP,.28);
  const {name,x,y}=REEDWATCH_CAMP;
  c.save();c.font='11px system-ui';c.textAlign='center';
  c.fillStyle='#19232b';c.fillText(name,x-32,y-110);
  c.fillStyle='#f3deb1';c.fillText(name,x-32,y-111);c.restore();
 });
 const sx=REEDWATCH_ALTAR.x+18,sy=REEDWATCH_SHRINE.y+REEDWATCH_SHRINE.h;
 // Residents on the upper terrace stand in front of the carved rear wall.
 const back=REEDWATCH_SHRINE.y+12;
 add({x:sx,y:sy},back,occluder(g,sx,back,79,110,c=>shrine(c,sx,sy)));
 add(REEDWATCH_ALTAR,REEDWATCH_ALTAR.y+REEDWATCH_ALTAR.h,c=>altar(c,q?.parting||0,g.time));
 for(const p of REEDWATCH_STONES)add(p,p.y,occluder(g,p.x,p.y,18,p.h,c=>drawReedwatchStone(c,p)),72);
 for(const p of REEDWATCH_TREES){
  // The 128px tree is rooted at row 122. Include moss sway and the
  // ground ellipse, but don't paint a full tree-height below the roots.
  const half=p.size*.55+5;
  if(p.x+half<bounds.left||p.x-half>bounds.right||p.y+p.size*.1+4<bounds.top)continue;
  add(p,p.y,occluder(g,p.x,p.y,p.size*.39,p.size,c=>drawProp(c,
  {...p,y:p.y-25,rootY:p.y,variant:0,realm:'swamp',procedural:true},g.time,
  {environment:'swamp',generatedEnvironment:'swamp',phase:'play',scenery:[]})),p.size+20);
 }
 add(REEDWATCH_GATE,REEDWATCH_GATE.y+REEDWATCH_GATE.h,c=>gate(c,q?.complete));
 for(const [i,p] of lamps.entries())add(p,p.y,c=>post(c,p.x,p.y,illuminated(q,i),i>0,g.time));
 for(const a of reedwatchResidents(t)){
  if(a.id==='ventress'&&q?.sparring)continue;
  add(a,a.y,c=>{
   const speaker=g.players.find(p=>p.ui?.reedwatch===a.id||p.ui?.twilightMumble?.name===a.name);
   // These are stationary residents, not fighters. Stagger their cached idle
   // portraits under pressure so all nine rigs do not rebuild on one frame.
   const nearby=g.players.some(p=>p.hp>0&&Math.hypot(p.x-a.x,p.y-a.y)<56);
   const reduce=!speaker&&!nearby&&!a.moving&&!a.speechMouth&&!g.liveEditView&&underLoad(g);
   const poseTime=idleResidentTime(g.time,a.id,reduce);
   drawReedwatchActor(c,a,poseTime,speaker?{faceX:speaker.x-a.x,faceY:speaker.y-a.y}:a,animator);
  },64);
 }
 return out;
}
