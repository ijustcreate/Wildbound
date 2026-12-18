import {balloon} from './wildbound-chess-balloon.mjs';
import {drawResurrectionLight} from './level-up.mjs';
import {drawSoldier} from './wildbound-chess-armies.mjs';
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

export function cheerBubble(c,x,y,{icon,t,boo}) {
  const text=(boo?groans:cheers)[icon];
  const edge=boo?'#4a284b':'#5a3422';
  c.save();
  c.globalAlpha=clamp(Math.min(t*9,(1-t)*7));

  c.font=!boo&&icon===2?'bold 9px system-ui':'bold 6px system-ui';
  c.textAlign='center';
  const r=Math.ceil(c.measureText(text).width/2)+2;
  const center=Math.max(r+2,Math.min(390-r,Math.round(x)));
  c.translate(center,Math.max(7,Math.round(y-2*Math.sin(t*Math.PI))));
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

// Spread early losses beside the stage, then fill the spaces between them.
// Coordinates are in board squares, including while the camera turns.
const railSlots=[7,3,11,1,9,5,13,0,8,4,12,2,10,6,14];
export function railPose(view,side,i,now,age){
  const sign=side==='w'?1:-1;
  const slot=railSlots[i];
  // Keep two staggered files outside the wood, even when their endpoints
  // turn toward the portrait strip or the top of the enlarged stage.
  const col=4-sign*(slot%2?5.08:5.73);
  const base=4+(slot-7)*.35;
  // A travelling wave leaves space for neighbours even as new pieces arrive.
  const clock=(now+slot*92+(sign<0?2220:0))%7600;
  const offset=clamp(clock/1900)-clamp((clock-3800)/1900);
  const range=.38+.36*Math.sin(slot*Math.PI/14);
  const row=base+range*(2*offset-1);
  const start=base+(base>4?-1:1)*(range+.35);
  const walk=clamp((age-370)/680);
  const at=start+(row-start)*walk;
  const [x,y]=view.point(col,at);
  const moving=age>=370 && (walk<1||clock%3800<1900);
  const delta=walk<1?Math.sign(row-start):clock<3800?1:-1;
  const [tx,ty]=view.point(moving?col:col+sign,moving?at+delta:at);
  const direction=facingIndex(tx-x,(ty-y)*21/13);
  const origin=view.point(col,start);
  return {x,y:y+7,direction,moving,start:[origin[0],origin[1]+7]};
}

export function spectatorsAt(state,now,winner) {
  const people=[];
  for(const side of ['w','b']){
    state.spectators[side].forEach((move,i)=>{
      const age=now-(state.arrivals.get(move)??-Infinity);
      if(age<0)return;
      const pose=railPose(state.drawnView,side,i,now,age);
      const arrival=state.crowd?.move===move;
      const cheer=age>=1050?crowdEmote(side,i,now,state.crowd,winner,arrival):null;
      const hop=cheer&&!cheer.boo?Math.round(3*Math.abs(Math.sin(cheer.t*Math.PI*(1+cheer.icon%3)))):0;
      const animation=pose.moving?{clip:'walk',phase:now/610+i}:{idle:Math.floor((now/2780+i*.37)%1*16)/16};
      people.push({...pose,...animation,age,side,i,piece:move.capture,cheer,hop,spectator:true});
    });
  }
  return people;
}

export function drawSpectator(c,state,{x,y,direction,idle,clip,phase,start,age,side,piece,hop}) {
  if(age<900)summon(c,...start,age,'back');
  if(age>=120){
    c.save();
    c.globalAlpha=clamp((age-120)/200);
    c.translate(Math.round(x),Math.round(y)-hop);
    drawSoldier(c,{piece,x:0,y:0,direction,idle,clip,phase},state.teams[side]);
    c.restore();
  }
  if(age<900)summon(c,...start,age,'front');
}
