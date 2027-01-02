import {lagoonShelfRider} from './lagoon-traversal.mjs';
const cast=[
 {id:'vespera',name:'Vespera',title:'Mermaid Lagoon',x:17345,y:5368,depth:5389,talkY:5398,
  mermaidPose:'brush',mermaidStyle:0,faceX:-.7,faceY:1,size:35,mermaidPhase:.3,
  greeting:'Oh, a visitor. I was going to drown you, but I only just got the tangles out.',
  question:'Do you say that to everyone?',answer:'Only the ones who interrupt. The quiet ones can stay until I finish.'},
 {id:'luma',name:'Luma',title:'Mermaid Lagoon',x:17410,y:5368,depth:5389,talkY:5398,
  mermaidPose:'harp',mermaidStyle:1,faceX:.8,faceY:1,size:34,mermaidPhase:1.1,
  greeting:'I might drown you after this song. I keep playing it slowly. You’re welcome, I suppose.',
  question:'What are you playing?',answer:'A song for shipwrecks. It sounds better beneath the water.'},
 {id:'coralie',name:'Coralie',title:'Mermaid Lagoon',x:17546,y:5407,depth:5426,talkY:5434,
  mermaidPose:'rest',mermaidStyle:2,faceX:-.8,faceY:1,size:36,mermaidPhase:2.1,
  greeting:'I’d drown you for this rock, if you tried to take it. The sun’s too good to move otherwise.',
  question:'Is there room for another?',answer:'On the little stone by the waterfall, perhaps. It goes cold well before mine.'},
 {id:'neri',name:'Neri',title:'Mermaid Lagoon',x:17473,y:5431,
  mermaidPose:'swim',mermaidStyle:3,size:33,mermaidPhase:.8,
  greeting:'I feel like drowning you. A splash might make Coralie look over. Or she might just go back to sleep.',
  question:'Are you waiting for Coralie?',answer:'She said she’d come swimming when the rock cooled. She said that yesterday, too.'},
].map(Object.freeze);
const [brush,harp,lounger,swimmer]=cast;
export {cast as LAGOON_MERMAID_PROFILES};
const leave={label:'Leave her to it.',action:'close'};

// Each sister has three topics and a further reply on each topic. Keep the
// choices short for the compact conversation panel, with a clear way back.
const ask=(label,action)=>({label,action});
const back=ask('Ask something else.','greeting');
const branch=(text,choices=[])=>({text,choices});
const stories={
 vespera:{
  topics:[ask('Do you say that to everyone?','answer'),ask('Tell me about that comb.','comb'),ask('What do mermaids think of pirates?','pirates')],
  answer:branch("Only the ones who interrupt. The quiet ones can stay until I finish. You seem a little less tiresome than most visitors.",[ask('What makes a welcome guest?','welcome')]),
  welcome:branch("Someone who listens, doesn't splash my hair, and knows when to leave. Mind you, I haven't found anyone who does all three."),
  comb:branch("It's a bit of shell I found after a storm. It was much larger then. I rubbed it smooth against the stones myself. No, you may not borrow it.",[ask('Do all four of you collect shells?','shells')]),
  shells:branch("Luma wants shells that ring, Coralie wants ones she can nap against, and Neri pockets every pretty thing she can carry. I have taste."),
  pirates:branch("They make a dreadful noise about treasure, then sail right over the prettiest things. Give me a pearl over a chest of their gold any day.",[ask('Have you ever kept a pirate treasure?','pearl')]),
  pearl:branch("A cracked mirror once. I saw the sky reflected in it and decided the sea was a far better mirror. The sea never cracks."),
 },
 luma:{
  topics:[ask('What are you playing?','answer'),ask('How do you hear under water?','sound'),ask('Do the others ever sing with you?','sisters')],
  answer:branch("A song for shipwrecks. It sounds better beneath the water. I play it slowly because the sea remembers things slowly.",[ask('Is it a sad song?','memory')]),
  memory:branch("A little. Not every ship that disappears is lost. Some come to rest where fish and little crabs can live inside them. That's the ending I like."),
  sound:branch("The water carries every little sound. When rain strikes the lagoon, it sounds like a thousand tiny drums. When a boat passes, I can feel it in my teeth.",[ask('What is your favourite sound?','favorite')]),
  favorite:branch("That moment just after the wind falls quiet. Nothing but bubbles, the waterfall, and a note still trembling on a string."),
  sisters:branch("Neri tries. She joins in far too early! Coralie hums when she's almost asleep. Vespera says she doesn't sing, but I know she does when she brushes her hair.",[ask('Would you teach someone?','teach')]),
  teach:branch("Perhaps. First lesson: leave room for someone else to answer your music. That's harder than playing quickly. You can start by sitting quietly with us."),
 },
 coralie:{
  topics:[ask('Is there room for another?','answer'),ask('Why never leave your rock?','sun'),ask('What is Neri waiting for?','neri')],
  answer:branch("On the little stone by the waterfall, perhaps. It goes cold well before mine. There is an art to finding exactly the right sun-warmed rock.",[ask('What makes a perfect rock?','perfect')]),
  perfect:branch("Smooth enough for scales, high enough for the foam to miss, and low enough to slide back into the sea. Oh, and absolutely no barnacles."),
  sun:branch("You landfolk can wrap yourselves in things when the wind grows cold. I have sunlight and a very fine stone. When its warmth sinks into my tail, all my troubles disappear.",[ask('Do you ever swim at night?','night')]),
  night:branch("Sometimes, when the lagoon is silver and the others are quiet. I take one long swim, then return before anyone can steal my spot."),
  neri:branch("For me. She wants to race to the waterfall. I told her I'd go when my rock cooled, but there's another lovely patch of sunshine.",[ask('You really should swim with her.','promise')]),
  promise:branch("You're starting to sound like Neri. Very well, after this nap. And if she wins, she can tell everyone it was because I was sleepy."),
 },
 neri:{
  topics:[ask('Are you waiting for Coralie?','answer'),ask('What is there to see in the lagoon?','explore'),ask('Are you afraid of anything?','brave')],
  answer:branch("She said she'd come swimming when the rock cooled. She said that yesterday, too. I can swim three laps before she even opens her eyes!",[ask('What game would you play together?','race')]),
  race:branch("One of us picks a rock and the other races there without touching the bottom. Then we swap. I nearly always win, which is why I pick the rocks."),
  explore:branch("Look at the little fish near the rocks and the changing colours under the waterfall. I like following a drifting log until the current turns it around.",[ask('What have you found underwater?','finds')]),
  finds:branch("Shells, pebbles as round as moons, and bits of wood polished smooth by the water. The best things aren't always the biggest ones."),
  brave:branch("The dark water beyond the rocks, sometimes. I pretend I don't mind. But Luma says being brave doesn't mean swimming into every shadow you see.",[ask('What do you do when you are scared?','courage')]),
  courage:branch("I go where I can see my sisters. Or I start talking until the silence doesn't feel so big. See? You're helping already."),
 },
};

export function lagoonMermaids(t,players=[]){
 if(!t?.design?.wildLands||t.design.activeRoom||t.wildLandsOverview)return [];
 const drift=(t.time||0)*.55+swimmer.mermaidPhase;
 const x=swimmer.x+9*Math.sin(drift),y=swimmer.y+5*Math.cos(drift);
 const dx=lounger.x-x,dy=lounger.y-y,distance=Math.hypot(dx,dy);
 const npcs=[brush,harp,lounger,{...swimmer,x,y,depth:y,faceX:dx/distance,faceY:dy/distance}];
 // A player landing on one of the authored shelves draws the cast's attention.
 // Never target a rider still over the log/water or someone in another room.
 const visitors=players.filter(p=>p.hp>0&&(p.jumpHeight||0)<=.5&&lagoonShelfRider(t,p));
 if(!visitors.length)return npcs;
 return npcs.map(npc=>{
  let target=null,range=220;
  for(const player of visitors){
   const distance=Math.hypot(player.x-npc.x,player.y-npc.y);
   if(distance<range){target=player;range=distance;}
  }
  if(!target||range<1)return npc;
  return {...npc,headFaceX:(target.x-npc.x)/range,headFaceY:(target.y-npc.y)/range};
 });
}

function talkDistance(actor,p){
 return Math.hypot(actor.x-p.x,(actor.talkY??actor.y)-p.y);
}

function nearby(g,p){
 if(!(p.hp>0)||p.trainRide||p.pirateRide||p.vehicleId||
    p.x<17260||p.x>17640||p.y<5300||p.y>5530)return null;
 let nearest=null,range=67;
 for(const actor of lagoonMermaids(g.trainTest)){
  const distance=talkDistance(actor,p);
  if(distance<range){nearest=actor;range=distance;}
 }
 return nearest;
}

export function lagoonMermaidPrompt(g,p){
 const actor=nearby(g,p);
 return actor?'TALK TO '+actor.name.toUpperCase():'';
}

export function interactLagoonMermaid(g,p){
 const actor=nearby(g,p);
 if(!actor)return false;
 p.ui={shop:'npc-dialogue',lagoonMermaid:actor.id,ownerDevice:p.device,node:'greeting',index:0};
 Object.assign(p,{consumeInput:true,interactUsed:true,moving:false,charge:0,menuRepeat:0});
 g.onSound?.('ui',p);
 return true;
}

export function lagoonMermaidDialogue(g,p){
 const ui=p.ui;
 const actor=lagoonMermaids(g.trainTest).find(npc=>npc.id===ui?.lagoonMermaid);
 if(!actor||ui?.ownerDevice!==p.device||!(p.hp>0)||talkDistance(actor,p)>88){
  return {text:'Only the water answers.',choices:[leave]};
 }
 const story=stories[actor.id],node=story[ui.node];
 if(!node||ui.node==='greeting')return {npc:actor,title:actor.title,text:actor.greeting,choices:[...story.topics,leave]};
 return {npc:actor,title:actor.title,text:node.text,choices:[...node.choices,back,leave]};
}

export function lagoonMermaidDialogueAction(g,p,action){
 const ui=p.ui,{npc,choices}=lagoonMermaidDialogue(g,p);
 if(action==='use')action=choices[ui.index]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(!npc||action==='close')Object.assign(p,{ui:null,consumeInput:true});
 else if(['up','prev','down','next'].includes(action)){
  const step=action==='down'||action==='next'?1:-1;
  ui.index=(ui.index+choices.length+step)%choices.length;
 }else if(choices.some(choice=>choice.action===action&&!choice.disabled)){
  ui.node=action;ui.index=0;
 }
 return true;
}
