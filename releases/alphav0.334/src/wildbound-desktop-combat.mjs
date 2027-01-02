import {tickWingFlight} from './wing-flight.mjs';
import {ITEMS,itemKind,stat} from './items.mjs';
import {loadoutKind,nextCombo} from './combat-combos.mjs';
import {meleeProfile} from './melee-geometry.mjs';
import {updateAimFacing,lockMeleeFacing} from './ranged-aim.mjs';
import {magicBoltColor} from './magic-bolt-render.mjs';
import {consumeQuiver} from './quiver.mjs';
import {jumpMotion,releaseJump,startJump,tickJump} from './jumping.mjs';
import {desktopContainsPoint,moveOnNothingDesktop,nearestDesktopPoint} from './wildbound-desktop-traversal.mjs';
import {DESKTOP_WINDOW_STEP,desktopFrameBoundary,desktopPlatformAt,desktopPlatformNearEdge,desktopRectContains,
 advanceDesktopEntryFall,desktopWindowBlocks,desktopWindowPlatforms,followDesktopPlatform,standOnDesktopPlatform,
 stepOffDesktopPlatform} from './wildbound-desktop-platforms.mjs';
import {desktopGhostAt,desktopGhostBlocks,hitDesktopGhost,tickDesktopGhosts} from './wildbound-desktop-ghosts.mjs';

const iconHeight=14;
const sameJumpSupport=(a,b)=>!!b&&(a.id&&b.id?a.id===b.id:a.x===b.x&&a.y===b.y&&a.width===b.width&&a.height===b.height);
const occupied=(icons,x,y,radius=0)=>icons.find(b=>x>=b.x-radius&&x<b.x+b.width+radius&&y>=b.y-radius&&y<b.y+b.height+radius);
const shotColors={arrow:'#ead4a0',throw:'#cfa66a',shot:'#f9dc94',melee:'#f5d781'};

export function traceDesktopStrike(displays,icons,from,to,radius=0,collision){
 const count=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/2));
 let last=from;
 for(let index=1;index<=count;index++){
  const progress=index/count,x=from.x+(to.x-from.x)*progress,y=from.y+(to.y-from.y)*progress;
  if(!desktopContainsPoint(displays,x,y))return {...last,hit:'edge'};
  const contact=collision?.(last,x,y);
  if(contact)return contact;
  if(occupied(icons,x,y,radius))return {x,y,hit:'icon'};
  last={x,y};
 }
 return last;
}

function desktopTrace(geometry, state, from, to, radius, height = state.jumpHeight||state.groundHeight||0,
 platformId=state.platformId||state.launchPlatformId){
 const platform=geometry.platforms.find(window=>window.id===platformId);
 return traceDesktopStrike(geometry.displays,geometry.icons||[],from,to,radius,(previous,x,y)=>{
  if(height>=DESKTOP_WINDOW_STEP&&platform){
   const edge=desktopFrameBoundary(geometry.frame,previous,{x,y});
   if(edge&&desktopPlatformNearEdge(platform,geometry.frame,edge))return {...edge,hit:'frame'};
  }
  if(desktopWindowBlocks(geometry.platforms,from,x,y,height,radius))return {x,y,hit:'window'};
  const ghost=desktopGhostAt(state,x,y,radius);
  return ghost?{x,y,hit:'ghost',ghost}:null;
 });
}

function impact(state,point,angle,color){
 state.impacts.push({x:point.x,y:point.y,angle,color,life:.26,hit:point.hit});
 if(state.impacts.length>24)state.impacts.shift();
}

function strikeImpact(game,player,state,geometry,point,angle,color,damage){
 if(point.hit==='ghost')hitDesktopGhost(game,player,state,point.ghost,damage);
 else if(point.hit==='frame')geometry.strikeFrame?.(point);
 impact(state,point,angle,color);
}

function launch(game,player,state,geometry,kind,color,charge,damage,spread=0){
 const angle=Math.atan2(state.faceY||0,state.faceX||0)+spread,fx=Math.cos(angle),fy=Math.sin(angle);
 const speed=kind==='arrow'?470+charge*170:kind==='shot'?760:kind==='throw'?415:385+charge*110;
 const origin=nearestDesktopPoint(geometry.displays,state.x,state.y-13-(state.jumpHeight||state.groundHeight||0));
 if(!origin)return;
 const height=state.jumpHeight||state.groundHeight||0,platformId=state.platformId||state.launchPlatformId;
 const start=desktopTrace(geometry,state,origin,{x:origin.x+fx*12,y:origin.y+fy*12},2,height,platformId);
 if(start.hit){strikeImpact(game,player,state,geometry,start,angle,color,damage);return;}
 state.shots.push({...start,kind,color,angle,speed,damage,height,platformId,age:0});
 if(state.shots.length>28)state.shots.shift();
}

function desktopAttack(game,p,state,charge,geometry){
 if(state.attack>0||p.frozen||p.stun||p.hp<=0)return;
 const hands=['hand1','hand2'].map(slot=>({id:p.equipment?.[slot],def:ITEMS[p.equipment?.[slot]]}));
 const combo=nextCombo(state,loadoutKind(p),game.time);
 Object.assign(state,{attack:combo.duration,attackDuration:combo.duration,attackClip:combo.clip,attackArc:combo.arc,attackReach:combo.reach});
 const magic=hands.filter(({def})=>def?.magic);
 if(magic.length){
  state.attackClip='cast';
  for(const {def} of magic){
   const cost=(def.manaCost||0)*(1-Math.min(.75,stat(p,'manaDiscount')));
   if((p.mana??100)<cost){game.onSound?.('menuError',p);continue;}
   p.mana=(p.mana??100)-cost;
   launch(game,p,state,geometry,'magic',magicBoltColor(def),charge,def.damage||9);
   game.onSound?.('magic',p);
  }
  return;
 }
 const weapon=hands.find(({id,def})=>itemKind(id)==='bow'||def?.ranged||def?.boomerang);
 if(weapon){
  const bow=itemKind(weapon.id)==='bow',kind=bow?'arrow':weapon.def?.boomerang?'throw':'shot';
  if(bow&&!consumeQuiver(p)){game.onSound?.('menuError',p);return;}
  state.attackClip=bow?'bow':'cast';
  const damage=weapon.def?.damage||9;
  launch(game,p,state,geometry,kind,shotColors[kind],charge,damage);
  if(bow&&stat(p,'arrowVolley')>=2){
   launch(game,p,state,geometry,kind,shotColors[kind],charge,damage,-.16);
   launch(game,p,state,geometry,kind,shotColors[kind],charge,damage,.16);
  }
  game.onSound?.(bow?'bow':'attack',p);
  if(bow)game.persist?.();
  return;
 }
 lockMeleeFacing(state);
 const {range,arc,weaponId}=meleeProfile({...state,equipment:p.equipment});
 const angle=Math.atan2(state.faceY||0,state.faceX||0),lift=state.jumpHeight||state.groundHeight||0;
 const origin={x:state.x,y:state.y-8-lift};
 let contact=null;
 for(const spread of [0,-.25,.25,-.5,.5]){
  const aim=angle+arc*Math.PI/180*spread,length=range*.67;
  const hit=desktopTrace(geometry,state,origin,{x:origin.x+Math.cos(aim)*length,y:origin.y+Math.sin(aim)*length},3);
  if(!hit.hit)continue;
  if(!contact||Math.hypot(hit.x-origin.x,hit.y-origin.y)<Math.hypot(contact.x-origin.x,contact.y-origin.y))contact={...hit,aim};
 }
 if(contact)strikeImpact(game,p,state,geometry,contact,contact.aim,shotColors.melee,Math.max(4,(ITEMS[weaponId]?.damage||7)*combo.damage));
 game.onSound?.(contact?'hit':'attack',p);
}

export function tickDesktopExcursion(game,p,state,input,previous,dt,geometry,gate={}){
 state.shots??=[];state.impacts??=[];
 state.hp=p.hp;state.jumpImpulse=p.jumpImpulse;state.jumpGravity=p.jumpGravity;state.field=p.field;
 const platforms=desktopWindowPlatforms(geometry);
 const field={...geometry,platforms,strikeFrame:gate.strike};
 followDesktopPlatform(state,geometry,platforms);
 const icons=geometry.icons||[],lift=state.jumpHeight||state.groundHeight||0,icon=occupied(icons,state.x,state.y);
 if(state.groundHeight&&!state.platformId&&!icon)stepOffDesktopPlatform(state);
 if(input.jump&&!previous.jump&&startJump(state)){
  state.desktopJumpIntent=true;state.desktopJumpSupport=icon&&lift>=iconHeight?{...icon}:null;state.launchPlatformId=state.platformId;
  state.platformId=null;
  game.onSound?.('jump',p);
 }
 if(!input.jump)releaseJump(state);
 state.jumpHeld=!!input.jump;
 // Desktop coordinates have no railway or terrain support. Release Jump to
 // descend onto the foremost window underfoot using the normal landing pass.
 state.equipment=p.equipment;
 if(tickWingFlight(game,state,input,dt,0,0)){
  if(state.platformId)state.launchPlatformId=state.platformId;
  state.platformId=null;
 }else if(!state.groundHeight||state.jumpHeight)tickJump(state,dt);
 const x=input.x||0,y=input.y||0,magnitude=Math.hypot(x,y),normal=Math.max(1,magnitude);
 const stalled=input.block&&!state.jumpHeight;
 const mx=stalled?0:x/normal,my=stalled?0:y/normal;
 const stride=jumpMotion(state,mx,my,162,dt);
 const fallDrop=advanceDesktopEntryFall(state,dt);
 const startIcon=occupied(icons,state.x,state.y,5);
 const platform=platforms.find(window=>window.id===(state.platformId||state.launchPlatformId));
 const height=state.jumpHeight||state.groundHeight||0;
 let crossing=null,jumpCutAttempted=false;
 const moved=moveOnNothingDesktop(geometry.displays,state,stride?.dx??mx*162*dt,(stride?.dy??my*162*dt)+fallDrop,(px,py)=>{
  if(height>=DESKTOP_WINDOW_STEP-3){
   const edge=desktopFrameBoundary(geometry.frame,state,{x:px,y:py});
   if(edge){
    const deliberate=state.desktopJumpIntent&&state.jumpHeight>0;
    // A deliberate jump may come from or land beside either a window or
    // icon; ordinary empty desktop jumps never create a cut in the world.
    const support=platform||(deliberate?[...platforms,...icons].find(rect=>
      desktopPlatformNearEdge(rect,geometry.frame,edge)&&(desktopRectContains(rect,state.x,state.y)||desktopRectContains(rect,px,py)||sameJumpSupport(rect,state.desktopJumpSupport))):null);
    if(support&&desktopPlatformNearEdge(support,geometry.frame,edge)){
     const sideWall=edge.side==='left'||edge.side==='right',contact=sideWall?{...edge,y:edge.y-8-height}:edge;
     crossing??=gate.openAt?.(contact);
     if(!crossing&&deliberate&&!jumpCutAttempted){jumpCutAttempted=true;crossing=gate.jumpAt?.(contact)||null;}
     return true;
    }
    if(platform)return true;
   }
  }
  if(desktopWindowBlocks(platforms,state,px,py,height,3))return true;
  if(height>=iconHeight)return false;
  if(height<8&&desktopGhostBlocks(state,px,py))return true;
  const block=occupied(icons,px,py,5);
  return !!block&&block!==startIcon;
 });
 if(crossing&&gate.enter?.(crossing))return;
 const step=Math.hypot(state.x-moved.x,state.y-moved.y);
 Object.assign(state,moved,{step:(state.step||0)+step*.13,moving:step>.035});
 if(state.desktopJumpIntent&&height>=iconHeight){const touched=desktopPlatformAt(platforms,state.x,state.y,height)||occupied(icons,state.x,state.y);if(touched)state.desktopJumpSupport={...touched};}
 if(state.platformId){
  const support=desktopPlatformAt(platforms,state.x,state.y,state.groundHeight);
  if(support?.heightZ===state.groundHeight)standOnDesktopPlatform(state,support);
  else stepOffDesktopPlatform(state);
 }else if(state.jumpVelocity<=0){
  const support=desktopPlatformAt(platforms,state.x,state.y,Math.max(lift,height));
  if(support&&height<=support.heightZ){standOnDesktopPlatform(state,support);state.launchPlatformId=null;}
  else if(occupied(icons,state.x,state.y)&&lift>=iconHeight&&state.jumpHeight<iconHeight){
   Object.assign(state,{jumpHeight:0,jumpVelocity:0,groundHeight:iconHeight});
  }
  if(!state.jumpHeight){state.launchPlatformId=null;state.desktopJumpIntent=false;state.desktopJumpSupport=null;}
 }
 state.attack=Math.max(0,(state.attack||0)-dt);
 if(!state.attack)delete state.meleeFacing;
 updateAimFacing(state,input,['hand1','hand2'].some(slot=>{const id=p.equipment?.[slot],def=ITEMS[id];return itemKind(id)==='bow'||def?.magic||def?.ranged||def?.boomerang;}));
 if(input.attack)state.charge=Math.min(1.2,(state.charge||0)+dt);
 if(!input.attack&&(previous.attack||state.charge>0)){
  desktopAttack(game,p,state,(state.charge||0)/1.2,field);
  state.charge=0;
 }
 state.impacts=state.impacts.filter(pop=>(pop.life-=dt)>0);
 state.shots=state.shots.filter(shot=>{
  shot.age+=dt;
  if(shot.kind==='throw'&&shot.age>.42){
   const dx=state.x-shot.x,dy=state.y-(state.jumpHeight||0)-13-shot.y;
   if(Math.hypot(dx,dy)<13)return false;
   shot.angle=Math.atan2(dy,dx);
  }
  const point=desktopTrace(field,state,shot,{x:shot.x+Math.cos(shot.angle)*shot.speed*dt,y:shot.y+Math.sin(shot.angle)*shot.speed*dt},2,shot.height,shot.platformId);
  if(point.hit){strikeImpact(game,p,state,field,point,shot.angle,shot.color,shot.damage);return false;}
  Object.assign(shot,point);
  return shot.age<12;
 });
 tickDesktopGhosts(game,p,state,geometry,dt);
}
