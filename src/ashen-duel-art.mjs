import {drawGuildReturnMarker} from './guild-challenge-art.mjs';
import {drawAshenWardenPixel} from './ashen-warden-pixel-art.mjs';
import {drawAshenWarningLayer,drawAshenRetreatCue,drawAshenImpactLayer,drawAshenActiveSmoke,warmAshenEffectArt} from './ashen-warning-art.mjs';
import {ASHEN_NAME,ASHEN_BOUNDS,ASHEN_HEARTH,ASHEN_ATTACK_SHAPES as shape,ashenDuelState,ASHEN_DUEL_FORM_LABELS} from './ashen-duel.mjs';
import {bossChallengeLabel} from './boss-challenge-calibration.mjs';
import {drawInteractionPrompts} from './interaction-prompts.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {drawCastleFlagstones,castleWall,castleFurniture,drawCastleCandle} from './wild-castle-interior-art.mjs';
import {drawFlooHearth,drawFlooFlame} from './floo-art.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
const TAU=Math.PI*2;
const STANCE_COLORS=['#d07662','#ab87d2','#e8aa68','#8acbdd'];
const ATTACK_NAMES={lunge:'DREAD LUNGE · SIDE STEP',combo:'OATHBLADE · FLANK',slam:'METEOR SLAM · LEAVE / JUMP',smoke:'CINDER POOL · MOVE AWAY',rain:'SWORD RAIN · FIND GAPS',retreat:'REPOSITION',sweep:'TEMPEST SWEEP · BACK AWAY',ring:'RING OF CINDERS · IN / OUT / JUMP',cross:'SPECTRAL CROSS · DIAGONALS'};
const phaseColor=s=>STANCE_COLORS[(s.phase-1)%STANCE_COLORS.length];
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
function drawStanceSeal(c,s){
 if(!s||s.mode==='idle')return;const phase=s.phase,r=148,col=phaseColor(s),transition=s.mode==='transition',p=transition?clamp01(1-s.timer/Math.max(.001,s.phaseDuration)):1;
 c.save();c.globalAlpha=transition?.42+.55*Math.sin(p*Math.PI):.48;
 for(let i=0;i<16;i++){if(i%4>=phase)continue;const a=i*TAU/16,x=Math.round(270+Math.cos(a)*r),y=Math.round(227+Math.sin(a)*r*.82);c.save();c.translate(x,y);c.rotate(a);polygon(c,[[-7,-2],[-2,-5],[5,-2],[7,0],[5,2],[-2,5]],col+'aa');c.fillStyle='#ebcc99';c.fillRect(-2,-1,3,2);c.restore();}
 if(transition){for(let i=0;i<3;i++)segmentedArc(c,270,227,36+(phase-1)*10+p*(100+i*14),0,TAU,col,.36*(1-p),2);motes(c,270,227,p,130,col,20);}
 c.restore();
}
function blade(c,x,y,angle,length=43){
 c.save();c.translate(Math.round(x),Math.round(y));c.rotate(angle);
 // Floating spectral swords are the Warden's own material and blade class,
 // not generic vector pointers. Heavy bevel and colored center in native px.
 polygon(c,[[-7,-3],[-8,-length+10],[0,-length],[8,-length+10],[7,-3]],'#282632','#171722');
 polygon(c,[[-6,-5],[-6,-length+12],[0,-length],[0,-5]],'#9aa6b0');
 polygon(c,[[0,-length],[6,-length+11],[6,-5],[0,-5]],'#736280');
 c.fillStyle='#e3c2ed';c.fillRect(-1,-length+11,2,length-16);
 for(let i=0;i<3;i++){c.fillStyle='#f2def1';c.fillRect(1,-length+14+i*8,1,2);}
 polygon(c,[[-10,-7],[-6,-8],[0,-5],[6,-8],[10,-7],[7,1],[-7,1]],'#c3ac8a','#342932');
 c.fillStyle='#5c465e';c.fillRect(-3,1,6,8);c.fillStyle='#b89bba';c.fillRect(-2,2,4,1);c.fillRect(-2,5,4,1);
 polygon(c,[[-3,9],[3,9],[4,12],[0,14],[-4,12]],'#b99db9','#3e304f');c.restore();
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
  action=name==='combo'?(m?.swing%2?'swipe_two':'swipe_one'):name==='lunge'||name==='sweep'?'slash':name==='slam'?'jump_takeoff':name==='retreat'?'dash':'cast';
  poseTime=(name==='slam'||name==='retreat')?progress*.48:progress*.40;
 }else if(s.mode==='strike'){
  action=name==='combo'?(m?.swing%2?'swipe_two':'swipe_one'):name==='lunge'||name==='sweep'?'slash':name==='slam'?(progress<.48?'jump_air':'jump_fall'):name==='retreat'?'dash':'cast';
  poseTime=name==='slam'?progress:Math.min(.89,.40+progress*.49);
 }else if(s.mode==='recovery'){
  action=name==='slam'?'land':name==='combo'?(s.lastSwing%2?'swipe_two':'swipe_one'):name==='lunge'||name==='sweep'?'slash':name==='retreat'?'dash':'cast';poseTime=name==='slam'?progress:.89+progress*.11;
 }else if(s.mode==='salute'&&!b.moving){action='interact';poseTime=clamp01(s.timer/.5);}
 return {...b,id:'ashen-warden-rig',sprite:'player',kind:'player',nativeSkeletalHead:true,field:{cosmetics:{dye:'#51445d'}},equipment:ASHEN_WARDEN_GEAR,appearance:{skin:'#282331',shirt:'#38303e',pants:'#353440',shoes:'#252632',hair:'crop',hairColor:'#292535',eyeColor:'#d8b7f4',heightLevel:'4',build:'broad'},animationAction:action,...(poseTime===undefined?{}:{poseTime}),walking:action==='walk',moving:action==='walk'||action==='run',flash:0,attack:0,hit:0};
}
// Deterministic native-pixel sparks; effects remain under the actors.
function motes(c,x,y,age,r,col,count=18){
 const f=clamp01(age),a=1-f;c.save();c.globalAlpha=a;
 for(let i=0;i<count;i++){const th=i*TAU/count+(i%3)*.18,d=r*(.15+.85*f)*(i%2?.75:1),px=Math.round(x+Math.cos(th)*d),py=Math.round(y+Math.sin(th)*d-(Math.sin(Math.PI*f)*12+(i%4)*2));c.fillStyle=i%3===0?'#fff1c6':col;c.fillRect(px,py,1+i%2,1+i%3);}
 c.restore();
}
function segmentedArc(c,x,y,r,a,b,color,alpha=1,width=2){
 c.save();c.strokeStyle=color;c.lineWidth=width;c.globalAlpha*=alpha;const steps=Math.max(3,Math.ceil((b-a)*r/4));c.beginPath();
 for(let i=0;i<=steps;i++){const t=a+(b-a)*i/steps,px=Math.round(x+Math.cos(t)*r),py=Math.round(y+Math.sin(t)*r);i?c.lineTo(px,py):c.moveTo(px,py);}
 c.stroke();c.restore();
}
function drawWardenMeter(c,s){const b=s.boss,x=b.x,y=Math.max(24,b.y-104-(b.jumpHeight||0)),w=62;const ratio=clamp01(b.hp/Math.max(1,b.maxHp));c.save();c.fillStyle='#13101cea';c.fillRect(Math.round(x-w/2-2),Math.round(y-2),w+4,8);c.fillStyle='#4b3942';c.fillRect(Math.round(x-w/2),Math.round(y),w,4);c.fillStyle=s.mode==='recovery'?'#c9e8a2':phaseColor(s);c.fillRect(Math.round(x-w/2),Math.round(y),Math.round(w*ratio),4);c.fillStyle='#fff0c5';if(ratio>0)c.fillRect(Math.round(x-w/2),Math.round(y),Math.round(w*ratio),1);c.restore();}
function drawBoss(renderer,c,s,time){
 const b=s.boss,size=s.config.size;
 ell(c,b.x,b.y+1,size*.26,size*.085,'#11111ab8');ell(c,b.x,b.y,size*.17,size*.045,'#11101ac4');
 if(s.phase>1&&s.mode!=='idle'){ell(c,b.x,b.y,size*.31,size*.10,null,phaseColor(s)+'a0',2);for(let i=0;i<4+s.phase;i++){const phase=(time*.9+i/(4+s.phase))%1,a=i*TAU/(4+s.phase)+time*.4,x=b.x+Math.cos(a)*size*.28,y=b.y-Math.round(phase*size*.65);c.fillStyle=phaseColor(s)+'b0';c.fillRect(Math.round(x),Math.round(y),2,3);}}
 if(s.mode==='recovery'){ell(c,b.x,b.y,size*.33,size*.12,null,'#bedf9ad0',2);for(let i=0;i<4;i++){let a=i*TAU/4+time*1.2;c.fillStyle='#d0eea6';c.fillRect(Math.round(b.x+Math.cos(a)*size*.32),Math.round(b.y+Math.sin(a)*size*.11),3,3);}}
 if(s.mode==='strike'&&s.move?.name==='lunge'){
  const d=s.move.dir;
  for(let i=3;i>0;i--)drawAshenWardenPixel(c,s,time,b.x-d.x*i*12,b.y-d.y*i*12,.15-i*.022);
 }
 drawAshenWardenPixel(c,s,time);
 if(s.guardHit){const gh=s.guardHit,f=gh.age/gh.life,a=1-f,x=b.x+gh.dir.x*17,y=b.y-38+gh.dir.y*8;c.save();c.globalAlpha=a;for(let i=0;i<8;i++){const t=i*TAU/8;let dx=Math.cos(t)*(4+f*16),dy=Math.sin(t)*(4+f*12);c.fillStyle=gh.open?'#e6ffd0':gh.rear?'#ffda9c':'#d3dbed';c.fillRect(Math.round(x+dx),Math.round(y+dy),2,2);}c.restore();}

}
function drawHazards(c,s,time){
 for(const h of s.hazards){
  const delay=h.delay-h.age;
  if(h.kind==='smoke')continue;
  else{if(delay<=0)circle(c,h.x,h.y,h.r,'#211d3588','#726186',2);const lift=delay>0?(delay>.2?42+Math.sin(h.age*3)*2:Math.max(0,delay*210)):0;blade(c,h.x,h.y-lift-(delay>0?43:38),Math.PI,delay>0?43:38);if(delay<=0&&h.age-h.delay<.36){const f=(h.age-h.delay)/.36;segmentedArc(c,h.x,h.y,h.r*(.4+.6*f),0,TAU,'#ffebcf',1-f,Math.max(1,5*(1-f)));motes(c,h.x,h.y,f,h.r,'#c5a0db',8);}}
 }
 drawAshenActiveSmoke(c,s,time);drawAshenImpactLayer(c,s);
 drawAshenWarningLayer(c,s,time);drawAshenRetreatCue(c,s,time);
}

// Native warning, impact and hazard rendering for the isolated controlled
// actor. Uses real combat presentation, without room HUD or geometry.
export function drawControlledAshenEffects(c,s,time=0){if(s?.controlled)drawHazards(c,s,time);}
// The challenge test needs its own frame, not the walking camera. Fit the
// complete authored arena below its status strip, then let the normal camera
// interpolator handle entry and exit. Idle exploration stays untouched.
export function ashenEncounterCamera(g,w,h,preferred=1,reserveHud=true){
 const s=ashenDuelState(g);if(!s||s.mode==='idle')return null;
 const hud=reserveHud?Math.min(w<500?99:61,h*.42):Math.min(8,h*.06),margin=5,zoom=Math.min(preferred,(w-margin*2)/ASHEN_BOUNDS.w,(h-hud-margin)/ASHEN_BOUNDS.h);
 if(!(zoom>0))return null;return {x:ASHEN_BOUNDS.x+ASHEN_BOUNDS.w/2,y:ASHEN_BOUNDS.y+ASHEN_BOUNDS.h/2-hud/(2*zoom),zoom};
}
export function drawAshenScene(renderer,g,w,h,bounds,party,promptFor){
 const c=renderer.ctx,s=ashenDuelState(g);warmAshenEffectArt();drawAshenGround(c,g.time||0);drawGuildReturnMarker(c,g);drawStanceSeal(c,s);
 c.save();c.translate(ASHEN_HEARTH.x,ASHEN_HEARTH.y);drawFlooHearth(c,g.time||0,true,true,true);c.restore();
 if(s)drawHazards(c,s,g.time||0);
 const actors=party.filter(p=>!p.room&&p.hp>0).map(p=>({depth:p.y,paint:()=>{c.save();c.fillStyle='#18162084';c.beginPath();c.ellipse(p.x,p.y+2,10,3,0,0,TAU);c.fill();c.restore();renderer.animator.draw(c,p,g.time,PLAYER_RENDER_SIZE);}}));
 if(s)actors.push({depth:s.boss.y,paint:()=>drawBoss(renderer,c,s,g.time||0)});
 actors.sort((a,b)=>a.depth-b.depth);for(const entry of actors)entry.paint();if(s&&s.mode!=='idle'&&!['salute','return'].includes(s.mode))drawWardenMeter(c,s);
 renderer.drawCombatProjectiles?.(g,w,h);renderer.drawCombatEffects?.(g);
 c.restore();drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
 if(!renderer.ashenSharedHud)drawAshenDuelHud(renderer,g,w,h,s);
 drawInteractionPrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,player)})));
}

export function drawAshenDuelHud(renderer,g,w,h,s=ashenDuelState(g)){const c=renderer.ctx; if(s&&s.mode!=='idle'){
  // Keep the encounter out of the default top-left player roster. Narrow
  // viewports use a lower central lane plus a meter on the boss itself.
  const cells=renderer.splitViews||[],horizontal=cells.length===2&&cells.every(i=>i.w>w*.75);const caveWidth=horizontal?Math.max(...cells.map(i=>(i.camera?.zoom||.1)*ASHEN_BOUNDS.w)):0;const sideWidth=Math.floor((w-caveWidth)/2-9),gutter=horizontal&&sideWidth>=90;const bw=gutter?Math.min(220,sideWidth):Math.max(92,Math.min(w-16,w<500?252:320)),x=gutter?5:Math.round((w-bw)/2);let y=gutter?Math.max(43,Math.round(h*.40)):w<500?43:5;
  const view=renderer.canvas?.getBoundingClientRect?.(),roster=renderer.canvas?.ownerDocument?.getElementById?.('roster');
  if(view?.height&&roster?.getBoundingClientRect&&(w<500||gutter)){const box=roster.getBoundingClientRect();if(box.height>0)y=Math.max(y,Math.ceil((box.bottom-view.top)*h/view.height)+3);}
  y=Math.min(y,Math.max(5,h-58));const bh=51,barX=x+8,barW=bw-16,barY=y+19,phases=s.config.phaseHp?.length||4,unit=barW/phases;
  c.save();c.fillStyle='#19121feb';c.fillRect(x,y,bw,bh);c.strokeStyle='#9b7960';c.lineWidth=1;c.strokeRect(x+.5,y+.5,bw-1,bh-1);c.fillStyle='#e9ce9e';c.fillRect(x+3,y+3,bw-6,1);c.fillStyle='#fff0cd';c.textAlign='center';c.font='bold 11px system-ui';
  c.fillText((s.boss.ashenForm&&s.boss.ashenForm!=='original'?ASHEN_DUEL_FORM_LABELS[s.boss.ashenForm]:s.config.name).toUpperCase(),x+bw/2,y+14,bw-12);
  for(let i=0;i<phases;i++){const sx=barX+i*unit,ww=Math.max(1,unit-2);c.fillStyle=i<s.phase-1?'#53434d':'#302637';c.fillRect(sx,barY,ww,9);if(i<s.phase-1){c.fillStyle='#372a34';c.fillRect(sx+2,barY+3,ww-4,3);}else if(i===s.phase-1){const filled=ww*clamp01((s.won&&['salute','return'].includes(s.mode)?0:s.boss.hp)/Math.max(1,s.boss.maxHp));c.fillStyle=phaseColor(s);c.fillRect(sx,barY,filled,9);c.fillStyle='#f0d6b2';c.fillRect(sx,barY,filled,1);}else{c.fillStyle='#806879';c.fillRect(sx,barY,ww,1);}}
  c.fillStyle='#f7e0c5';c.font='bold 9px system-ui';c.fillText(s.phase+'/'+phases+' '+(s.config.phaseNames?.[s.phase-1]||'STANCE')+' · '+Math.ceil(s.won&&['salute','return'].includes(s.mode)?0:s.boss.hp)+'/'+s.boss.maxHp+' HP',x+bw/2,y+37,bw-10);
  c.fillStyle=s.mode==='recovery'?'#d8ffb0':s.mode==='windup'||s.mode==='strike'?'#ffcc90':'#c7aecb';const status=s.mode==='recovery'?'GUARD OPEN · COUNTER NOW':s.mode==='transition'?(s.performance?.line||s.performance?.label||'NEW STANCE · STAND CLEAR'):s.mode==='windup'?ATTACK_NAMES[s.move?.name]||'PREPARE':s.mode==='strike'?s.move?.committed?'IMPACT · KEEP CLEAR':ATTACK_NAMES[s.move?.name]||'STRIKE':s.mode==='salute'||s.mode==='return'?'DUEL ENDED':s.mode==='ready'?(s.performance?.line||s.performance?.label||'PREPARE TO DUEL'):'GUARDED · FLANK OR WAIT';c.fillText(status,x+bw/2,y+47,bw-10);
  c.restore();
 }else{c.save();c.fillStyle='#141320dc';c.fillRect(8,4,Math.min(220,w-16),22);c.font='bold 10px system-ui';c.fillStyle='#e9ddc7';c.textAlign='left';c.fillText(ASHEN_NAME+' · Challenge by choice',14,18,Math.max(1,Math.min(206,w-28)));c.restore();}
}
