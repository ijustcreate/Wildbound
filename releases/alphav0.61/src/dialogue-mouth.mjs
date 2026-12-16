// Keep speech on the presentation clock. The game clock can stop while a
// dialogue panel is open, and several players can read at different speeds.
const conversations=new WeakMap();
const now=()=>performance.now()/1000;
const beat=.085;

export function speechMouth(text,elapsed){
  if(!text||elapsed<0||elapsed>=Math.min(8,Math.max(.65,text.length*.055)))return 0;
  const tick=Math.floor(elapsed/beat);
  const letter=text[Math.floor(elapsed/.055)]||'';
  if(/[.,!?;:…]/.test(letter)||tick%7===6)return 0;
  if(!letter.trim())return 0;
  if(/[bmp]/i.test(letter))return 1;
  if(/[ou]/i.test(letter))return 2;
  return tick%3===1||/[aei]/i.test(letter)?3:2;
}

export function dialogueTurn(p,view,time=now()){
  const ui=p.ui;
  if(!view?.npc||!view.text||ui?.shop!=='npc-dialogue'||ui.flooInvite||ui.flooHearth||ui.hogwartsCrystal){
    conversations.delete(p);
    return null;
  }
  let turn=conversations.get(p);
  if(turn?.ui!==ui||turn.text!==view.text||turn.node!==ui.node||turn.name!==view.npc.name){
    const reply=turn?.ui===ui?turn.pending:null;
    const duration=reply?Math.min(1.25,Math.max(.45,reply.length*.045)):0;
    turn={ui,text:view.text,name:view.npc.name,node:ui.node,reply,start:time,answer:time+duration};
    conversations.set(p,turn);
  }
  turn.view=view;
  turn.pending=null;
  return sampleTurn(turn,time);
}

// Only a confirmed choice that leads to another line starts a reply.
export function dialogueChoice(p,action){
  const turn=conversations.get(p);
  if(!turn||turn.ui!==p.ui)return;
  const choices=turn.view.choices||[];
  const choice=action==='use'?choices[p.ui.index||0]:action?.startsWith('choice:')?
    choices[Number(action.slice(7))]:choices.find(c=>c.action===action);
  if(choice&&!choice.disabled&&choice.action!=='close')turn.pending=choice.label;
}

function sampleTurn(turn,time){
  const player=time<turn.answer&&!!turn.reply;
  const text=player?turn.reply:turn.text;
  return {player,text,mouth:speechMouth(text,time-(player?turn.start:turn.answer))};
}

export function worldMouth(players,actor,time){
  if(!players)return 0;
  for(const p of players){
    if(p.ui?.shop!=='npc-dialogue')continue;
    const turn=conversations.get(p);
    if(!turn||turn.ui!==p.ui)continue;
    const npc=turn.view.npc;
    const speaker=actor===p||actor.id!=null&&actor.id===p.id;
    if(!speaker&&actor!==npc&&!(npc.id!=null&&npc.id===actor.id)&&
       !(npc.npcId!=null&&npc.npcId===actor.npcId))continue;
    const frame=sampleTurn(turn,time??now());
    if(frame.player===speaker)return frame.mouth;
  }
  return 0;
}

// Open, rounded and pressed lips share the mouth anchor on each head grid.
export function paintSpeechMouth(stamp,x,y,profile,shape){
  const w=profile?1:shape===2?1.5:2;
  const left=x-w/2;
  if(shape===1){stamp(left,y,w,.5,'#642f27');return;}
  stamp(left,y-.5,w,1,'#401d23');
  if(shape===3){
    stamp(left+.25,y+.5,w-.5,.5,'#a74b46');
    if(!profile)stamp(left+.5,y-.5,w-1,.5,'#ffe9ca');
  }
}
