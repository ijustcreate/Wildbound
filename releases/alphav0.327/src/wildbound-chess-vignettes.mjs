// Tiny, optional sideline scenes. Actors are captured pieces, not board positions.
// Keep captions short enough for the pixel-sized bubbles.
const row=(id,move,roles,beats,weight=1)=>Object.freeze({
  id,move,roles:Object.freeze(roles.split(' ')),weight,
  beats:Object.freeze(beats.map(([emote,text])=>Object.freeze({emote,text})))
});

export const CHESS_VIGNETTES=Object.freeze([
  row('queen-comfort','approach','p q',[['sad','Your Majesty…'],['heart','You did well.']],3),
  row('knight-idol','approach','p n',[['cheer','My hero!'],['salute','Keep training.']],3),
  row('bishop-meditation','gather','b * *',[['meditate','Breathe in.'],['meditate','Breathe out.'],['sparkle','Ahhh.']],3),
  row('pocket-cookie','approach','p p',[['heart','Half a cookie?'],['cheer','Best day.']]),
  row('sock-parade','none','p p',[['hop','Match my step!'],['hop','Left! Left!']]),
  row('secret-pawnshake','approach','p p',[['wave','The secret?'],['salute','Boop, clap!']]),
  row('pawn-daydream','none','p p',[['sparkle','I was a queen!'],['gasp','In a dream?']]),
  row('pony-lesson','approach','p n',[['hop','Like this?'],['nod','Knees up!']]),
  row('knight-errant','none','n p',[['bow','My squire!'],['gasp','That’s me?!']]),
  row('plume-polish','approach','p n',[['sparkle','Shiny plume!'],['bow','For the team.']]),
  row('teacup-lesson','approach','p b',[['gasp','Is this tea?'],['nod','It’s chamomile.']]),
  row('tiny-secret','approach','p b',[['sad','I tripped.'],['heart','So did I.']]),
  row('mini-castle','approach','p r',[['gasp','Are you a fort?'],['nod','On Tuesdays.']]),
  row('rook-shelter','none','r p',[['wave','Room for one.'],['heart','So cozy!']]),
  row('royal-salute','approach','p q',[['salute','I stood tall!'],['bow','I saw.']]),
  row('royal-crumb','approach','q p',[['gasp','A royal crumb?'],['laugh','That’s lunch!']]),
  row('queen-hem','approach','p q',[['sparkle','Your hem!'],['bow','Good eye.']]),
  row('queen-makes-room','none','q p',[['wave','Sit by me.'],['heart','Really?']]),
  row('hoof-rhythm','none','n n',[['hop','Clop-clop.'],['hop','Clippity!']]),
  row('knight-mirror','approach','n n',[['bow','After you.'],['bow','No, after you.']]),
  row('knight-nap','none','n n',[['meditate','Standing nap.'],['nod','I’ll keep watch.']]),
  row('knight-incense','approach','n b',[['gasp','Is that hay?'],['laugh','It’s incense.']]),
  row('bishop-confession','approach','n b',[['sad','I zigged.'],['nod','As knights do.']]),
  row('rook-joust','approach','n r',[['salute','A worthy wall!'],['nod','Nice bounce.']]),
  row('rook-hoofprint','none','r n',[['gasp','My new floor!'],['bow','Sorry. Again.']]),
  row('queen-guard','approach','n q',[['salute','At your side.'],['heart','Even out here.']]),
  row('knight-kneel','approach','n q',[['bow','My lady.'],['laugh','We’re off duty.']]),
  row('queen-dubbing','approach','q n',[['salute','Sir Hops-a-Lot!'],['hop','I accept!']]),
  row('bishop-hum','none','b b',[['meditate','Hmmm…'],['meditate','Hmmm, too.']]),
  row('bishop-bookmark','approach','b b',[['gasp','Lost my page.'],['sparkle','I saved it.']]),
  row('candle-circle','gather','b p n',[['sparkle','Mind the flame.'],['meditate','Quiet now.'],['nod','Even hooves.']]),
  row('bell-tower','approach','b r',[['gasp','Any bells?'],['nod','Ding, dong.']]),
  row('rook-blessing','approach','b r',[['sparkle','Bless this keep.'],['heart','Warm bricks.']]),
  row('queen-stillness','approach','q b',[['sad','So many moves.'],['meditate','None right now.']]),
  row('bishop-crown-dust','approach','b q',[['sparkle','Crown’s dusty.'],['laugh','Battle glitter.']]),
  row('rook-stack','none','r r',[['salute','Brick by brick.'],['nod','Side by side.']]),
  row('rook-window','approach','r r',[['gasp','Nice window.'],['wave','Good neighbor!']]),
  row('queen-balcony','approach','q r',[['gasp','A balcony?'],['bow','With a view.']]),
  row('royal-weather','none','r q',[['wave','Rain coming.'],['laugh','Not indoors!']]),
  row('royal-tower','approach','q r',[['salute','Still standing?'],['nod','Always.']]),
  row('queen-swap','none','q q',[['wave','Swap crowns?'],['laugh','Mine’s crooked.']]),
  row('queen-stargaze','approach','q q',[['sparkle','Look, a star!'],['heart','Make a wish.']]),
  row('royal-roundtable','gather','q n r',[['wave','Court of snacks.'],['hop','Hear, hear!'],['nod','I brought figs.']]),
  row('rook-bookclub','gather','r b p',[['wave','Chapter two.'],['meditate','The quiet part.'],['gasp','No spoilers!']]),
  row('pawn-cheer-squad','gather','p p p',[['cheer','One, two, three!'],['hop','Go, team!'],['heart','Other team too.']])
]);

const roleNames={pawn:'p',knight:'n',bishop:'b',rook:'r',queen:'q',king:'k'};
const knownRole=/^[pnbrqk]$/;
const normalize=type=>{
  const value=typeof type==='string'?type.toLowerCase():'';
  return roleNames[value]??(knownRole.test(value)?value:null);
};
const uniform=state=>{
  // Xorshift32 keeps timing and choices deterministic, independent of view redraws.
  let n=state.seed;
  n^=n<<13;n^=n>>>17;n^=n<<5;
  state.seed=n>>>0;
  return state.seed/0x100000000;
};

export function createChessVignetteState(seed=1,{chance=.18,initialDelay=6500}={}){
  const probability=Number.isFinite(chance)?Math.max(0,Math.min(1,chance)):.18;
  return {seed:(seed>>>0)||1,chance:probability,initialDelay,readyAt:null,recent:[],lastByActor:new Map()};
}

const actorCooldown=26000;
const recentLimit=6;

function findCast(roles,available,allowed=()=>true){
  const chosen=[];
  function take(index){
    if(index===roles.length)return allowed(chosen);
    for(const actor of available){
      if(chosen.some(a=>a.id===actor.id)||(roles[index]!=='*'&&roles[index]!==actor.type))continue;
      chosen.push(actor);
      if(take(index+1))return true;
      chosen.pop();
    }
    return false;
  }
  return take(0)?chosen:null;
}

// Call with stable ids and a monotonic millisecond clock. Only eligible, visible,
// seated (not just arriving or being undone) captured actors should be passed.
export function pickChessVignette(state,actors,now,{scale=1}={}){
  if(!Number.isFinite(now))return null;
  if(state.readyAt===null)state.readyAt=now+state.initialDelay;
  if(now<state.readyAt)return null;
  for(const [id,last] of state.lastByActor)if(now-last>=actorCooldown)state.lastByActor.delete(id);
  if(actors.length<2)return null;

  // Failed rolls are many seconds apart even if the renderer calls per frame.
  state.readyAt=now+4500+Math.floor(uniform(state)*3500);
  if(uniform(state)>=state.chance)return null;

  const groups=new Map();
  for(const actor of actors){
    const type=normalize(actor.type);
    if(actor.id==null||!type||actor.side==null||state.lastByActor.has(actor.id))continue;
    let group=groups.get(actor.side);
    if(!group)groups.set(actor.side,group=[]);
    if(!group.some(other=>other.id===actor.id))group.push({id:actor.id,type,x:actor.x,y:actor.y,shuffle:uniform(state)});
  }
  const candidates=[];
  for(const group of groups.values()){
    if(group.length<2)continue;
    group.sort((a,b)=>a.shuffle-b.shuffle);
    for(const vignette of CHESS_VIGNETTES){
      if(state.recent.includes(vignette.id))continue;
      const cast=findCast(vignette.roles,group,cast=>{
        const host=cast[vignette.move==='approach'?1:0],range=(vignette.move==='none'?55:100)*scale+7;
        return cast.every(a=>!Number.isFinite(a.x+a.y+host.x+host.y)||Math.hypot(a.x-host.x,a.y-host.y)<=range);
      });
      if(cast)candidates.push({vignette,cast});
    }
  }
  if(!candidates.length)return null;
  let roll=uniform(state)*candidates.reduce((total,entry)=>total+entry.vignette.weight,0);
  const choice=candidates.find(entry=>(roll-=entry.vignette.weight)<0)??candidates.at(-1);
  const {vignette,cast}=choice;
  state.recent.push(vignette.id);
  if(state.recent.length>recentLimit)state.recent.shift();
  const duration=vignette.move==='gather'?3400:vignette.move==='approach'?2850:2350;
  state.readyAt=now+duration+13000+Math.floor(uniform(state)*9500);
  for(const actor of cast)state.lastByActor.set(actor.id,now);
  return {id:vignette.id,move:vignette.move,duration,started:now,
    actors:cast.map(({id},index)=>({id,...vignette.beats[index]}))};
}
