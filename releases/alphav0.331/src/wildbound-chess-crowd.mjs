import {CAPTURED_SCALE,railCell,createRailLayout,railLayoutKey,planRailScene,railScenePose} from './wildbound-chess-rail-navigation.mjs';
import {pickChessVignette} from './wildbound-chess-vignettes.mjs';
import {balloon} from './wildbound-chess-balloon.mjs';
import {drawResurrectionLight} from './level-up.mjs';
import {drawSoldier,chessIdle} from './wildbound-chess-armies.mjs';
import {facingIndex} from './player-motion.mjs';
const teamOf=piece=>piece===piece.toUpperCase()?'w':'b';
const clamp=t=>Math.min(1,Math.max(0,t));

// Capture records are the source of truth, including promoted pieces and en passant.
// Only the current arrival and applause need transient timing.
export function chessSpectators(game) {
  const teams={w:[],b:[]};
  for(let i=0;i<game.cursor;i++){
    const move=game.moves[i];
    if(move.capture)teams[teamOf(move.capture)].push(move);
  }
  return teams;
}

export function crowdEvent(game,motion,random=Math.random) {
  const move=game.moves[game.cursor-1];
  if(!motion.wizard || !move || !(move.capture || /[+#]$/.test(move.notation)))return null;
  const at=motion.started+(move.capture?motion.hit:motion.duration);
  return {move,at,side:teamOf(move.piece),arrival:move.capture?motion.started+motion.occupy:Infinity,
    seed:Math.floor(random()*0x7fffffff)};
}

// The same roll drives all witnesses throughout a move. A quiet move still
// has an arrival time, so the summon animation is independent of the emote.
const quietThreshold=Math.floor(0x7fffffff*.6);
const cheers=['Yay!','Go!','♥','Bravo!','Nice!','Huzzah!','Again!','Woo!','Yes!'];
const groans=['Boo!','Oof!','Nooo!','Aw…','Ouch!','Gasp!','Yikes!'];
function mix(seed,index){
  let n=seed^Math.imul(index+1,0x9e3779b1);
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
}
export function witnessReactions(neighbors,seed){
  if(seed==null||seed>=quietThreshold)return [];
  const picks=[];
  for(let i=0;i<neighbors.length;i++){
    const roll=mix(seed,i+100);
    if(roll%100<43)picks.push({unit:neighbors[i],roll:roll>>>8});
  }
  return picks.sort((a,b)=>a.roll-b.roll).slice(0,2);
}
export function crowdEmote(side,index,now,event,winner,arrival=false) {
  if(winner){
    if(winner!==side)return null;
    const tick=now+index*691;
    const phase=(tick%2900)/2900;
    const roll=mix(Math.floor(tick/2900),index);
    return phase<.32&&roll%100<38 ? {icon:(roll>>>8)%cheers.length,t:phase/.32} : null;
  }
  if(!event||event.seed>=quietThreshold)return null;
  const boo=side!==event.side;
  if(boo&&!event.move.capture)return null;
  const roll=mix(event.seed,index+(boo?50:0));
  if(roll%100>=(arrival?40:24))return null;
  const t=(now-(arrival?event.arrival+1050:event.at)-65-(roll>>>16)%250)/950;
  return t>=0 && t<1 ? {icon:(roll>>>8)%(boo?groans:cheers).length,boo,t} : null;
}

export function cheerBubble(c,x,y,{icon,t,boo},bounds) {
  const text=(boo?groans:cheers)[icon];
  const edge=boo?'#4a284b':'#5a3422';
  c.save();
  c.globalAlpha=clamp(Math.min(t*9,(1-t)*7));

  c.font=!boo&&icon===2?'bold 9px system-ui':'bold 6px system-ui';
  c.textAlign='center';
  const r=Math.ceil(c.measureText(text).width/2)+2;
  const center=Math.max((bounds?.left??0)+r+2,Math.min((bounds?.right??392)-r-2,x));
  c.translate(Math.round(center),Math.round(Math.max((bounds?.top??0)+7,y-2*Math.sin(t*Math.PI))));
  balloon(c,-r,-5,r*2,10,0,true,boo?'#edd9ff':'#fff4bd',edge);
  c.fillStyle=!boo&&icon===2?'#d83552':edge;
  c.fillText(text,0,3);
  c.restore();
}

function summon(c,x,y,age,layer,scale=CAPTURED_SCALE){
  c.save();
  c.translate(x,y);
  c.scale(.34*scale,.34*scale);
  drawResurrectionLight(c,{resurrectionLightAt:0},age/500,0,0,layer);
  c.restore();
}


// Reserve a full army's homes in each enabled rail before placing the first
// capture. Camera rotation reprojects the rails instead of clamping figures
// back over the board. Layout changes invalidate an old screen-space route.
export const chessRailCell=railCell;
export function chessSpectatorLayout(state){
 const need={w:state.teams?.w?.regular?0:15,b:state.teams?.b?.regular?0:15};
 const view=state.drawnView,bounds=state.railBounds,meadow=state.boardType==='meadow';
 const key=railLayoutKey(view,bounds,meadow,need);
 if(state.railLayout?.key!==key){
  state.railLayout={...createRailLayout(view,bounds,meadow,need),key};
  if(state.vignette?.plan&&state.vignette.layoutKey!==key)state.vignette=null;
 }
 return state.railLayout;
}
export function chessSpectatorHome(state,side,i){
 const layout=chessSpectatorLayout(state);return layout.home[side][i]??null;
}
export function railPose(view,side,i,now,age,bounds,home=null,scale=CAPTURED_SCALE){
 const [col,row]=railCell(side,i);
 const pt=home??(()=>{const [x,y]=view.point(col,row);return {x,y:y+7};})();
 const [tx,ty]=view.point(side==='w'?.5:7.5,row);
 // The summon arrives at an already reserved free footing. No automatic
 // slide through an occupied row, nor a board-clamped duplicate anchor.
 return {x:pt.x,y:pt.y,direction:facingIndex(tx-pt.x,(ty-pt.y)*21/13),moving:false,start:[pt.x,pt.y],boardScale:scale};
}
export function spectatorsAt(state,now,winner) {
 const layout=chessSpectatorLayout(state),people=[];
 for(const side of ['w','b']){
  if(state.teams?.[side]?.regular)continue;
  state.spectators[side].forEach((move,i)=>{
   if(state.reviewMotion?.captures.has(move))return;
   const age=now-(state.arrivals.get(move)??-Infinity),home=layout.home[side][i];
   if(age<0||!home)return;
   const pose=railPose(state.drawnView,side,i,now,age,state.railBounds,home,layout.scale);
   const arrival=state.crowd?.move===move;
   const cheer=age>=1050?crowdEmote(side,i,now,state.crowd,winner,arrival):null;
   const hop=cheer&&!cheer.boo?Math.round(2*layout.scale*Math.abs(Math.sin(cheer.t*Math.PI*(1+cheer.icon%3)))):0;
   people.push({...pose,idle:chessIdle(now,64+i+(side==='w'?0:16)),age,side,i,id:move,piece:move.capture,cheer,hop,spectator:true});
  });
 }
 const byId=new Map(people.map(person=>[person.id,person]));
 if(state.vignette&&(!state.vignette.actors.every(actor=>byId.has(actor.id))||now>=state.vignette.started+state.vignette.duration))state.vignette=null;
 if(!state.vignette&&!winner&&!state.motion&&!state.rotation&&!state.reviewMotion&&!state.ceremony&&state.vignettes){
   const candidate=pickChessVignette(state.vignettes,people.filter(p=>p.age>=1400).map(p=>({id:p.id,type:p.piece,side:p.side,x:p.x,y:p.y})),now,{scale:layout.scale});
   if(candidate){
    const plan=planRailScene(candidate,people,layout);
    if(plan){
     state.vignette={...candidate,plan,duration:plan.duration,layoutKey:layout.key};
     state.vignettes.readyAt=Math.max(state.vignettes.readyAt,now+plan.duration+10000);
    }
   }
 }
 const scene=state.vignette;if(!scene?.plan)return people;
 const elapsed=now-scene.started,{plan}=scene;
 const voices=scene.actors.map((beat,i)=>beat.text?i:-1).filter(i=>i>=0);
 const span=Math.min(1120,plan.talk/Math.max(1,voices.length));
 for(const {id} of scene.actors){
  const actor=byId.get(id),pose=railScenePose(plan,id,elapsed);
  if(!pose)continue;
  actor.x=pose.x;actor.y=pose.y;actor.moving=pose.moving;
  if(actor.moving){actor.clip='walk';actor.phase=pose.phase;actor.direction=facingIndex(pose.dx,pose.dy*21/13);}
 }
 scene.actors.forEach(({id,emote,text},index)=>{
  const actor=byId.get(id),host=byId.get(scene.actors[scene.move==='approach'?1:0]?.id);
  const other=actor===host?byId.get(scene.actors[index===0?1:0]?.id):host;
  if(!actor.moving&&other)actor.direction=facingIndex(other.x-actor.x,(other.y-actor.y)*21/13);
  const talkAge=elapsed-plan.out,voice=voices.indexOf(index),cue=Math.max(0,voice)*span;
  const phase=clamp(talkAge/750),alpha=clamp(Math.min(talkAge/260,(plan.talk-talkAge)/240));
  actor.scene={emote,text:voice>=0&&talkAge>=cue&&talkAge<cue+span-80?text:'',phase,alpha,scale:layout.scale};
  actor.cheer=null;
  if(!actor.moving&&alpha>0&&['hop','laugh','cheer','gasp'].includes(emote))actor.hop=Math.round(3*layout.scale*Math.abs(Math.sin(Math.PI*phase*(emote==='laugh'?3:1))));
 });
 return people;
}

export function drawChessEmote(c,x,y,scene,bounds){
  const {emote,text,alpha,phase,scale=1}=scene;
  if(alpha<=0)return;
  c.save();
  c.globalAlpha=alpha;
  c.font='bold 7px system-ui';
  c.textAlign='center';
  const marks={sad:'...',cheer:'!',bow:'~',nod:'.',hop:'!',sparkle:'+',meditate:'~',wave:'~',laugh:'Ha!',salute:'!',heart:'\u2665',gasp:'!',kind:'\u2665'};
  const words=text||marks[emote]||'';
  if(words){
    const w=Math.ceil(c.measureText(words).width)+10;
    const l=bounds?.left??-70,r=bounds?.right??462;
    const cx=Math.round(Math.max(l+w/2,Math.min(r-w/2,x)));
    const cy=Math.round(Math.max((bounds?.top??-43)+8,y-34*scale-Math.sin(phase*Math.PI)*3*scale));
    balloon(c,cx-w/2,cy-7,w,12,cx,true,emote==='sad'?'#e4edff':'#fff1cf','#48333b');
    c.fillStyle=emote==='heart'||emote==='kind'?'#a33f59':'#48333b';
    c.fillText(words,cx,cy+1);
  }
  if(emote==='meditate'||emote==='sparkle'||emote==='heart'||emote==='kind'){
    c.fillStyle=emote==='meditate'?'#f5d795':'#ffdf8d';
    const rise=Math.round(phase*5);
    for(const d of [-1,1]){
      c.fillRect(Math.round(x)+d*Math.round((8+rise)*scale),Math.round(y)-Math.round((14+rise)*scale),2,2);
      c.fillRect(Math.round(x)+d*Math.round((12+rise)*scale),Math.round(y)-Math.round((9+rise)*scale),1,1);
    }
  }
  c.restore();
}

export function drawSpectator(c,state,{x,y,direction,idle,clip,phase,start,age,side,piece,hop,scene,boardScale=CAPTURED_SCALE}) {
  if(age<900)summon(c,...start,age,'back',boardScale);
  if(age>=120){
    c.save();
    c.globalAlpha=clamp((age-120)/200);
    c.translate(Math.round(x),Math.round(y)-(hop||0));
    if(scene?.alpha>0&&!clip){
      const lean=Math.sin(scene.phase*Math.PI);
      if(scene.emote==='sad'||scene.emote==='meditate')c.scale(1,.94);
      if(['bow','nod','salute'].includes(scene.emote))c.rotate(lean*.15*(direction<4?1:-1));
      if(scene.emote==='wave')c.rotate(Math.sin(scene.phase*Math.PI*4)*.12);
    }
    drawSoldier(c,{piece,x:0,y:0,direction,idle,clip,phase,boardScale},state.teams[side]);
    c.restore();
  }
  if(age<900)summon(c,...start,age,'front',boardScale);
}
