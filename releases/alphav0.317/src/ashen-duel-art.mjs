import {ASHEN_NAME,ASHEN_BOUNDS,ASHEN_HEARTH,ashenDuelState} from './ashen-duel.mjs';
import {drawInteractionPrompts} from './interaction-prompts.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {drawCastleFlagstones,castleWall,castleFurniture,drawCastleCandle} from './wild-castle-interior-art.mjs';
import {drawFlooHearth,drawFlooFlame} from './floo-art.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
const TAU=Math.PI*2;
const circle=(c,x,y,r,fill,stroke,line=1)=>{c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}};
// The floor stays in ordinary world coordinates; these perspective ellipses
// are visual masonry, never collision or damaging shapes.
const ell=(c,x,y,rx,ry,fill,stroke,line=1)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}};
const polygon=(c,pts,fill,stroke=null)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.stroke();}};
const palette=['#27282e','#34343d','#3c3b46','#45434d','#4e4b54'];
let groundStamp;
function paintStone(c){
 c.fillStyle='#101119';c.fillRect(0,0,540,420);
 drawCastleFlagstones(c,20,36,500,368,palette,27,18);
 // Low side-wall bases and raised rear masonry sit outside the playable path.
 for(const [x,y,w,h] of [[7,36,13,368],[520,36,13,368],[20,16,500,20]])castleWall(c,{x,y,w,h,kind:'inside',profile:'rear'});
 const cx=270,cy=227;
 for(const [r,fill,stroke] of [[182,'#24242e','#69616a'],[176,'#45404a','#24242e'],[164,'#34323c','#827166'],[142,'#2c2b35','#514c57'],[131,'#46414c','#76626b'],[119,'#35323d','#201f28'],[84,'#292833','#817269'],[76,'#463d48','#24222e']]){
  ell(c,cx,cy+2,r,r*.82,'#1a1b24');ell(c,cx,cy,r,r*.82,fill,stroke,2);
 }
 for(let i=0;i<32;i++){const a=i*TAU/32;
  for(const [r0,r1] of [[84,119],[131,164],[176,182]]){c.strokeStyle='#22212a';c.lineWidth=1;c.beginPath();c.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0*.82);c.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1*.82);c.stroke();}
  if(i%2===0){const x=cx+Math.cos(a)*148,y=cy+Math.sin(a)*148*.82;c.fillStyle='#867378';c.fillRect(Math.round(x-2),Math.round(y-1),4,2);}
 }
 ell(c,cx,cy,53,43,'#33303d','#7b686c',2);ell(c,cx,cy,38,31,'#24232d','#514856',1);
 for(let i=0;i<8;i++){const a=i*TAU/8,x=cx+Math.cos(a)*28,y=cy+Math.sin(a)*22;polygon(c,[[x,y-2],[x+4,y],[x,y+2],[x-4,y]],'#8d7473');}
 polygon(c,[[cx,cy-23],[cx+25,cy],[cx,cy+23],[cx-25,cy]],'#493c4b','#ad8e83');
 polygon(c,[[cx,cy-13],[cx+13,cy],[cx,cy+13],[cx-13,cy]],'#292633','#8e7988');
 for(let i=0;i<5;i++){const x=199-i*5,y=29+i*8,w=142+i*10;drawCastleFlagstones(c,x,y,w,8,['#302d34','#554b50','#62595d','#73676a','#817477'],20,8);c.fillStyle='#26232a';c.fillRect(x,y+6,w,2);}
 // Recessed altar behind the Warden, distinct stone faces and taper.
 polygon(c,[[236,21],[304,21],[315,29],[225,29]],'#8e7778','#3b343e');
 polygon(c,[[225,29],[315,29],[310,42],[230,42]],'#51434c','#28252d');
 polygon(c,[[240,42],[300,42],[304,48],[236,48]],'#66545d','#2b2730');
 for(const x of [36,504,157,383]){const y=x===36||x===504?58:28;
  castleFurniture(c,{kind:'post',x:x-7,y,w:14,h:16},0,false);
 }
 // Darkened room corners with consistent light falloff, cached once.
 const vign=c.createRadialGradient(270,211,100,270,211,310);vign.addColorStop(0,'#16131c00');vign.addColorStop(1,'#0d0e16b8');c.fillStyle=vign;c.fillRect(0,0,540,420);
}
export function drawAshenGround(c,time=0){
 if(typeof document!=='undefined'){if(!groundStamp){groundStamp=document.createElement('canvas');groundStamp.width=540;groundStamp.height=420;paintStone(groundStamp.getContext('2d'));}c.drawImage(groundStamp,0,0);}else paintStone(c);
 for(const [x,y] of [[120,75],[420,75]]){
  const glow=c.createRadialGradient(x,y-23,2,x,y-18,57);glow.addColorStop(0,'#efa46a56');glow.addColorStop(1,'#d8884e00');c.fillStyle=glow;c.fillRect(x-57,y-75,114,114);
  ell(c,x,y+2,23,7,'#16141d99');polygon(c,[[x-17,y-3],[x+17,y-3],[x+13,y+4],[x-13,y+4]],'#5b4850','#24222c');
  polygon(c,[[x-9,y-23],[x+9,y-23],[x+6,y-3],[x-6,y-3]],'#60515a','#211e2a');
  polygon(c,[[x-20,y-31],[x+20,y-31],[x+13,y-22],[x-13,y-22]],'#75616b','#211e2a');
  ell(c,x,y-31,21,6,'#a68a73','#30252d');ell(c,x,y-31,15,4,'#3e2830');c.save();c.translate(x,y-27);c.scale(1.6,1.65);drawFlooFlame(c,time+x*.03,false);c.restore();
 }
 for(const x of [183,204,336,357])drawCastleCandle(c,x,53,time,x);
}
function blade(c,x,y,angle,length=53){
 c.save();c.translate(x,y);c.rotate(angle);
 polygon(c,[[-6,-4],[-8,-length+13],[0,-length],[8,-length+13],[6,-4]],'#231a31','#ae82c0');
 polygon(c,[[0,-length],[-2,-length+13],[-2,-5],[3,-5],[3,-length+14]],'#8e70a7');
 polygon(c,[[-10,-7],[0,-4],[10,-7],[7,1],[-7,1]],'#c3a4dc','#3e304f');
 polygon(c,[[-3,1],[3,1],[3,10],[-3,10]],'#5d506e');circle(c,0,12,3,'#ab88b9','#3e304f');c.restore();
}
// Render-only appearance: the combat actor stays an isolated duel actor. Gear
// is existing authored Wildbound equipment, not loot or altered item stats.
export const ASHEN_WARDEN_GEAR=Object.freeze({head:'horned_helm',shoulders:'moon_shoulders',chest:'sun_plate',cape:'deaths_shroud',gloves:'iron_gauntlets',pants:'ash_greaves',feet:'moon_steps',hand1:'moon_blade'});
const clamp01=x=>Math.max(0,Math.min(1,x));
export function ashenWardenPose(s,time=0){
 const b=s.boss,m=s.move,name=m?.name||s.lastMove;
 const duration=s.phaseDuration||s.config.windup?.[name]||1,progress=clamp01(1-(s.timer||0)/Math.max(.001,duration));
 let action=b.moving?'walk':'idle',poseTime;
 if(s.mode==='ready'||s.mode==='transition'){action='found_unique';poseTime=clamp01(1-s.timer/(s.mode==='ready'?1.25:s.config.transition||1.35));}
 else if(s.mode==='windup'){
  action=name==='combo'?(m?.swing%2?'swipe_two':'swipe_one'):name==='lunge'?'slash':name==='slam'?'jump_takeoff':name==='retreat'?'dash':'cast';
  poseTime=(name==='slam'||name==='retreat')?progress*.48:progress*.34;
 }else if(s.mode==='strike'){
  action=name==='combo'?(m?.swing%2?'swipe_one':'swipe_two'):name==='lunge'?'slash':name==='slam'?(progress<.48?'jump_air':'jump_fall'):name==='retreat'?'dash':'cast';
  poseTime=name==='slam'?progress:Math.min(.87,.34+progress*.53);
 }else if(s.mode==='recovery'){
  action=name==='slam'?'land':name==='combo'?'swipe_one':name==='lunge'?'slash':name==='retreat'?'dash':'cast';poseTime=name==='slam'?progress:.78+progress*.22;
 }else if(s.mode==='salute'&&!b.moving){action='interact';poseTime=clamp01(s.timer/.5);}
 return {...b,id:'ashen-warden-rig',sprite:'player',kind:'player',nativeSkeletalHead:true,field:{cosmetics:{dye:'#51445d'}},equipment:ASHEN_WARDEN_GEAR,appearance:{skin:'#282331',shirt:'#38303e',pants:'#353440',shoes:'#252632',hair:'crop',hairColor:'#292535',eyeColor:'#d8b7f4',heightLevel:'4',build:'broad'},animationAction:action,...(poseTime===undefined?{}:{poseTime}),walking:action==='walk',moving:action==='walk'||action==='run',flash:0,attack:0,hit:0};
}
function drawBoss(renderer,c,s,time){
 const b=s.boss,pose=ashenWardenPose(s,time),size=s.config.size;
 ell(c,b.x,b.y+1,size*.26,size*.085,'#11111ab8');ell(c,b.x,b.y,size*.17,size*.045,'#11101ac4');
 if(s.phase===2){ell(c,b.x,b.y,size*.31,size*.10,null,'#b98bce71',2);for(let i=0;i<6;i++){const phase=(time*.9+i/6)%1,a=i*TAU/6+time*.4,x=b.x+Math.cos(a)*size*.28,y=b.y-Math.round(phase*size*.65);c.fillStyle='#b78fd8a0';c.fillRect(Math.round(x),Math.round(y),2,3);}}
 if(s.mode==='strike'&&s.move?.name==='lunge'){
  const d=s.move.dir;
  for(let i=3;i>0;i--){c.save();c.globalAlpha=.14-i*.025;c.filter='brightness(.7) saturate(.6)';renderer.animator.draw(c,{...pose,x:b.x-d.x*i*13,y:b.y-d.y*i*13,id:'ashen-lunge-'+i},time,size);c.restore();}
 }
 c.save();c.filter=b.flash>0?'brightness(2.1) saturate(.16)':s.phase===2?'brightness(.78) saturate(.55) hue-rotate(15deg)':'brightness(.64) saturate(.38)';renderer.animator.draw(c,pose,time,size);c.restore();
 if(s.mode==='strike'&&['combo','lunge'].includes(s.move?.name)){
  const m=s.move,d=m.dir,a=Math.atan2(d.y,d.x),p=clamp01(1-s.timer/Math.max(.001,s.phaseDuration||.3));
  if(m.name==='combo'){
   const bladeR=76,arcCenter=a+(m.swing%2?1:-1)*(p-.5)*.7;
   c.lineWidth=9*(1-p)+2;c.strokeStyle='#6d5073'+Math.round(190*(1-p)).toString(16).padStart(2,'0');c.beginPath();c.arc(b.x,b.y,bladeR,arcCenter-1.08,arcCenter+1.08);c.stroke();
   c.lineWidth=2;c.strokeStyle='#e4c8e1'+Math.round(220*(1-p)).toString(16).padStart(2,'0');c.beginPath();c.arc(b.x,b.y,bladeR+4,arcCenter-1.02,arcCenter+1.02);c.stroke();
  }else{
   for(let i=0;i<7;i++){const spread=(i-3)*7,x=b.x-d.x*(18+i*7)-d.y*spread,y=b.y-d.y*(18+i*7)+d.x*spread;c.strokeStyle=i%2?'#bba5d590':'#78648c90';c.lineWidth=i%2?1:2;c.beginPath();c.moveTo(x,y);c.lineTo(x-d.x*22,y-d.y*22);c.stroke();}
  }
 }
}
function drawHazards(c,s){
 for(const h of s.hazards){
  const delay=h.delay-h.age;
  if(h.kind==='smoke'){circle(c,h.x,h.y,h.r,delay>0?'#c4765430':'#51426384',delay>0?'#e9b06d':'#9d77c0',2);if(delay<=0){for(let i=0;i<10;i++){const phase=(h.age*.5+i*.17)%1,a=i*TAU/10;ell(c,h.x+Math.cos(a+h.age*.6)*h.r*.55,h.y+Math.sin(a+h.age*.6)*h.r*.45-phase*16,9+phase*13,5+phase*8,'#302339'+Math.round((1-phase)*120).toString(16).padStart(2,'0'));}}}
  else{circle(c,h.x,h.y,h.r,delay>0?'#a15e5950':'#211d3588',delay>0?'#eeb889':'#726186',2);const lift=delay>0?(delay>.2?56+Math.sin(h.age*3)*3:Math.max(0,delay*280)):0;blade(c,h.x,h.y-lift-(delay>0?61:49),Math.PI,delay>0?61:49);if(delay<=0&&h.age-h.delay<.2)circle(c,h.x,h.y,h.r*(h.age-h.delay)/.2,null,'#f8dfde',3);}
 }
 if(s.impact){const p=s.impact.age/s.impact.life,r=Math.max(2,s.impact.r*p);circle(c,s.impact.x,s.impact.y,r,null,'#e8c9ae'+Math.round((1-p)*240).toString(16).padStart(2,'0'),Math.max(1,5*(1-p)));}
 const m=s.move,b=s.boss;if(!m||s.mode!=='windup')return;
 c.save();c.strokeStyle='#ecb375';c.fillStyle='#be73563e';c.lineWidth=2;
 if(m.name==='lunge'){const end={x:b.x+m.dir.x*s.config.lungeSpeed*.48,y:b.y+m.dir.y*s.config.lungeSpeed*.48},px=-m.dir.y*29,py=m.dir.x*29;c.beginPath();c.moveTo(b.x+px,b.y+py);c.lineTo(end.x+px,end.y+py);c.lineTo(end.x-px,end.y-py);c.lineTo(b.x-px,b.y-py);c.closePath();c.fill();c.stroke();}
 else if(m.name==='combo'){const a=Math.atan2(m.dir.y,m.dir.x);c.beginPath();c.moveTo(b.x,b.y);c.arc(b.x,b.y,90,a-1.25,a+1.25);c.closePath();c.fill();c.stroke();}
 else if(m.name==='slam')circle(c,m.goal.x,m.goal.y,79,'#d2865850','#ffe0a0',3);
 else if(m.name==='smoke')circle(c,m.goal.x,m.goal.y,35,'#b9796b45','#e8b28d',2);
 c.restore();
}
export function drawAshenScene(renderer,g,w,h,bounds,party,promptFor){
 const c=renderer.ctx,s=ashenDuelState(g);drawAshenGround(c,g.time||0);
 c.save();c.translate(ASHEN_HEARTH.x,ASHEN_HEARTH.y);drawFlooHearth(c,g.time||0,true,true,true);c.restore();
 if(s)drawHazards(c,s);
 const actors=party.filter(p=>!p.room&&p.hp>0).map(p=>({depth:p.y,paint:()=>{c.save();c.fillStyle='#18162084';c.beginPath();c.ellipse(p.x,p.y+2,10,3,0,0,TAU);c.fill();c.restore();renderer.animator.draw(c,p,g.time,PLAYER_RENDER_SIZE);}}));
 if(s)actors.push({depth:s.boss.y,paint:()=>drawBoss(renderer,c,s,g.time||0)});
 actors.sort((a,b)=>a.depth-b.depth);for(const entry of actors)entry.paint();
 renderer.drawCombatProjectiles?.(g,w,h);renderer.drawCombatEffects?.(g);
 c.restore();drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
 c.save();c.fillStyle='#141320dc';c.fillRect(10,8,Math.min(300,w-20),s&&s.mode!=='idle'?43:25);c.font='bold 11px system-ui';c.fillStyle='#e9ddc7';c.textAlign='left';
 c.fillText(s&&s.mode!=='idle'?s.config.name+' · Stance '+s.phase:ASHEN_NAME+' · Challenge by choice',16,24);
 if(s&&s.mode!=='idle'){const bw=Math.min(286,w-34);c.fillStyle='#332b3b';c.fillRect(16,31,bw,8);c.fillStyle=s.phase===1?'#d07662':'#ab87d2';c.fillRect(16,31,bw*s.boss.hp/s.boss.maxHp,8);c.fillStyle=s.mode==='recovery'?'#d8e6ae':'#d4c4cf';const labels={lunge:'LUNGE',combo:'BLADE COMBO',slam:'LEAP / SLAM',smoke:'SHADOW POOL',rain:'SPECTRAL SWORDS',retreat:'REPOSITION'};c.fillText(s.mode==='recovery'?'COUNTER WINDOW':s.mode==='transition'?'SECOND STANCE':s.mode==='windup'?labels[s.move?.name]||'PREPARE':s.mode==='salute'?'DUEL ENDED':s.mode==='strike'?labels[s.move?.name]||'STRIKE':'',16,48);}
 c.restore();drawInteractionPrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,player)})));
}
