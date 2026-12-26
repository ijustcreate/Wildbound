import {safeChessSpectatorAnchor} from './wildbound-chess-view.mjs';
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

function summon(c,x,y,age,layer){
  c.save();
  c.translate(x,y);
  c.scale(.34,.34);
  drawResurrectionLight(c,{resurrectionLightAt:0},age/500,0,0,layer);
  c.restore();
}


const railSlots=[7,3,11,1,9,5,13,0,8,4,12,2,10,6,14];
const smooth=t=>t*t*(3-2*t);
export function chessRailCell(side,i) {
  const slot=railSlots[i]??i;
  return [side==='w'?(slot%2?-.90:-1.72):(slot%2?8.90:9.72),4+(slot-7)*.42];
}
export function railPose(view,side,i,now,age,bounds){
  const [col,row]=chessRailCell(side,i);
  const walk=smooth(clamp((age-390)/580));
  const spawnRow=row+(row<4?-.39:.39);
  const offset=spawnRow+(row-spawnRow)*walk;
  const anchor=(x,y)=>safeChessSpectatorAnchor(x,y+7,bounds);
  const [x,y]=anchor(...view.point(col,offset));
  const [tx,ty]=view.point(walk<1?col:col+(side==='w'?1:-1),walk<1?row:offset);
  const [px,py]=view.point(col,offset);
  return {x,y,direction:facingIndex(tx-px,(ty-py)*21/13),moving:age>=390&&walk<1,
    start:anchor(...view.point(col,spawnRow))};
}

export function spectatorsAt(state,now,winner) {
  const people=[];
  for(const side of ['w','b']){
    if(state.teams?.[side]?.regular)continue;
    state.spectators[side].forEach((move,i)=>{
      if(state.reviewMotion?.captures.has(move))return;
      const age=now-(state.arrivals.get(move)??-Infinity);
      if(age<0)return;
      const pose=railPose(state.drawnView,side,i,now,age,state.railBounds);
      const arrival=state.crowd?.move===move;
      const cheer=age>=1050?crowdEmote(side,i,now,state.crowd,winner,arrival):null;
      const hop=cheer&&!cheer.boo?Math.round(3*Math.abs(Math.sin(cheer.t*Math.PI*(1+cheer.icon%3)))):0;
      const animation=pose.moving?{clip:'walk',phase:(age-390)/610}:{idle:chessIdle(now,64+i+(side==='w'?0:16))};
      people.push({...pose,...animation,age,side,i,id:move,piece:move.capture,cheer,hop,spectator:true});
    });
  }
  const byId=new Map(people.map(person=>[person.id,person]));
  if(state.vignette&&(!state.vignette.actors.every(actor=>byId.has(actor.id))||now>=state.vignette.started+state.vignette.duration))state.vignette=null;
  if(!state.vignette&&!winner&&!state.motion&&!state.reviewMotion&&!state.ceremony&&state.vignettes){
    state.vignette=pickChessVignette(state.vignettes,people.filter(p=>p.age>=1400).map(p=>({id:p.id,type:p.piece,side:p.side})),now);
  }
  const scene=state.vignette;
  if(!scene)return people;
  const elapsed=now-scene.started;
  const reach=smooth(clamp(elapsed/620))*smooth(clamp((scene.duration-elapsed)/640));
  const finish=scene.duration-640;
  const base=scene.actors.map(({id})=>({...byId.get(id)}));
  scene.actors.forEach(({id,emote,text},index)=>{
    const actor=byId.get(id);
    const own=base[index], host=base[scene.move==='approach'?1:0];
    const travels=scene.move==='gather'?index>0:scene.move==='approach'&&index===0;
    const other=base[index===0?1:0];
    if(travels&&host){
      const sign=own.x<host.x?-1:own.x>host.x?1:index%2?1:-1;
      const [ex,ey]=safeChessSpectatorAnchor(host.x+sign*(14+Math.max(0,index-1)*5),host.y+(index%2?6:-7),state.railBounds);
      actor.x=own.x+(ex-own.x)*reach;
      actor.y=own.y+(ey-own.y)*reach;
      actor.moving=elapsed<620||elapsed>finish;
      if(actor.moving){actor.clip='walk'; actor.phase=now/540+index*.25;}
      if(elapsed>finish)actor.direction=facingIndex(own.x-ex,(own.y-ey)*21/13);
      else actor.direction=facingIndex(host.x-actor.x,(host.y-actor.y)*21/13);
    }else if(other)actor.direction=facingIndex(other.x-own.x,(other.y-own.y)*21/13);
    const voices=scene.actors.map((beat,i)=>beat.text?i:-1).filter(i=>i>=0);
    const voice=voices.indexOf(index);
    const span=Math.min(1120,(scene.duration-1200)/Math.max(1,voices.length));
    const cue=600+Math.max(0,voice)*span;
    const u=clamp((elapsed-580)/750);
    actor.scene={emote,text:voice>=0&&elapsed>=cue&&elapsed<cue+span-80?text:'',phase:u,alpha:clamp(Math.min((elapsed-550)/260,(finish+80-elapsed)/240))};
    actor.cheer=null;
    if(!actor.moving&&['hop','laugh','cheer','gasp'].includes(emote))actor.hop=Math.round(4*Math.abs(Math.sin(Math.PI*u*(emote==='laugh'?3:1))));
  });
  return people;
}

export function drawChessEmote(c,x,y,scene,bounds){
  const {emote,text,alpha,phase}=scene;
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
    const cy=Math.round(Math.max((bounds?.top??-43)+8,y-34-Math.sin(phase*Math.PI)*3));
    balloon(c,cx-w/2,cy-7,w,12,cx,true,emote==='sad'?'#e4edff':'#fff1cf','#48333b');
    c.fillStyle=emote==='heart'||emote==='kind'?'#a33f59':'#48333b';
    c.fillText(words,cx,cy+1);
  }
  if(emote==='meditate'||emote==='sparkle'||emote==='heart'||emote==='kind'){
    c.fillStyle=emote==='meditate'?'#f5d795':'#ffdf8d';
    const rise=Math.round(phase*5);
    for(const d of [-1,1]){
      c.fillRect(Math.round(x)+d*(8+rise),Math.round(y)-14-rise,2,2);
      c.fillRect(Math.round(x)+d*(12+rise),Math.round(y)-9-rise,1,1);
    }
  }
  c.restore();
}

export function drawSpectator(c,state,{x,y,direction,idle,clip,phase,start,age,side,piece,hop,scene}) {
  if(age<900)summon(c,...start,age,'back');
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
    drawSoldier(c,{piece,x:0,y:0,direction,idle,clip,phase},state.teams[side]);
    c.restore();
  }
  if(age<900)summon(c,...start,age,'front');
}
