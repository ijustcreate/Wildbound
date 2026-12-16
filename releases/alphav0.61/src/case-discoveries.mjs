// A clue is the permanent trigger. Only the short entrance is transient.
const arrivals=new WeakMap();
const scenes={
 plate:{
  name:'Iris · conservator',title:'The second Tuesday',dx:-39,dy:16,
  call:'That date was under the brass!',
  opening:'I keep every label I replace. This one says Tuesday. The museum closes on Tuesdays. How do we read the initials without tearing the paper?',
  options:['Rub charcoal across the back','Soak the paper'],
  answer:0,miss:'The ink runs. Wait, I have blotting paper. Let’s try the raised lettering.',
  result:'Two sets of initials, both the curator’s. Look at the bottom edge. He ordered a glass case wide enough to cover the whole track.',
  look:['bob','#653d30','#cd9979','arena_red_jacket'],
 },
 grease:{
  name:'Pip · night porter',title:'The answering wall',dx:-42,dy:10,
  call:'Two knocks. Then one. Listen!',
  opening:'Something in the wall goes tap-tap … tap. If it’s an echo, it ought to copy whatever I do. Give me a pattern.',
  options:['Repeat the same three knocks','Knock just once'],
  answer:1,miss:'Tap-tap … tap. That could still be an echo. Change the pattern.',
  result:'One knock goes in. Four come back, then a very cross “OPEN THE DOOR.” Our missing historian is alive!',
  look:['crop','#bdbbb4','#a77751','linen_shirt','linen_cap'],
 },
 thread:{
  name:'Linn · tailor',title:'A very expensive seam',dx:39,dy:15,
  call:'Careful! That sleeve jingles.',
  opening:'There’s a key sewn into the cuff. One thread holds the pocket shut. The other unravels the whole suit. Which would you pull?',
  options:['The short red tack','The long hem thread'],
  answer:0,miss:'The trousers just dropped six inches. Let’s leave the hem alone.',
  result:'Out drops the records key and a folded cargo tag. Destination Fog Harbor. The curator has a buyer.',
  look:['waves','#3e292a','#e4bc92','hunter_coat'],
 },
 manifest:{
  name:'Bea · tally clerk',title:'One crate, two buyers',dx:-37,dy:12,
  call:'I just sold that crate. Twice.',
  opening:'The noon receipt is soaked. The midnight one has a fake name. What would stay the same if the same crate went out twice?',
  options:['The buyer’s signature','The number burned into the wood'],
  answer:1,miss:'Two different signatures. Somebody expected us to check the names.',
  result:'Both say 47. That’s the museum crate! I’ll chalk its route across the quay so the patrol can track it.',
  look:['long','#934830','#efbc9b','arena_clerk_tie'],
 },
 hose:{
  name:'Rook · net mender',title:'Something on the line',dx:-39,dy:23,
  call:'The hose just tugged back!',
  opening:'The cut end is bone dry. Tug it once and something moves under the boards. How do we follow it without giving ourselves away?',
  options:['Let out slack and watch the ripples','Yank it as hard as possible'],
  answer:0,miss:'An entire boot just surfaced. It’s mine. I’d quite like the other one back, too.',
  result:'The ripples stop at the winch. I can loop the line through a net. One more pull and whatever’s wearing the hose comes up with it.',
  look:['crop','#454451','#b07550','arena_corner_tracksuit','marlow_hat'],
 },
 brass:{
  name:'Sol · lamp keeper',title:'Borrowed flame',dx:-34,dy:22,
  call:'Watch the last lamp!',
  opening:'My lamp goes out and the helmet shines. We can prove they share a feed. What should I do with the valve?',
  options:['Open it all the way','Close it for one heartbeat'],
  answer:1,miss:'Both lights flare. Was that a sneeze inside the helmet? Let’s try cutting the supply.',
  result:'Both go dark. Someone inside the suit mutters the superintendent’s favorite word. “Overtime.”',
  look:['waves','#d2c5ad','#b98b70','arena_house_waistcoat'],
 },
 wire:{
  name:'Tess · stagehand',title:'A wall with a hem',dx:-26,dy:37,
  call:'The castle wall is breathing.',
  opening:'A draft just lifted the bottom row of stones. If I pull this wire, what should we watch?',
  options:['The gap at floor level','The top of the tower'],
  answer:0,miss:'The tower stays put. Down here, though, I can feel a breeze on my ankles.',
  result:'Two polished shoes and a pot of ink! Someone is writing behind the curtain. That wire is our last cue.',
  look:['bob','#332538','#b88267','arena_lace_mourning'],
 },
 lens:{
  name:'Orrin · projectionist',title:'The second shadow',dx:39,dy:18,
  call:'One lamp. Two shadows.',
  opening:'Both phantoms bow at once. If one is made of light, how do we make just that one disappear?',
  options:['Turn off every light','Cover half the lens'],
  answer:1,miss:'Now I can’t see either of them. Or my feet. One half at a time, please.',
  result:'The second figure vanishes. The first keeps bowing to an empty house. Start the show with the lens.',
  look:['crop','#969388','#ce9972','arena_clerk_tie','alley_inkcap'],
 },
 mask:{
  name:'June · usher',title:'The price of admission',dx:-38,dy:26,
  call:'That chalk is from my ticket desk.',
  opening:'The new deed gives the theater to the illusionist. But those signatures are on fresh chalk. How can we see the older writing?',
  options:['Tilt the sheet into the footlights','Trace the signature in new ink'],
  answer:0,miss:'That would make us forgers too. The marks underneath are pressed into the page.',
  result:'“Held in trust for the people of Gullwatch.” He was stealing the whole theater. Put the mask between light and curtain and we’ll catch him signing.',
  look:['long','#784333','#dfa984','arena_red_jacket'],
 },
};

export function triggerDiscovery(state,id,time){
 if(!scenes[id]||state.clues.includes(id))return false;
 state.clues.push(id);
 arrivals.set(state,{id,time});
 return true;
}
export function discoveryMoment(state,time){
 const beat=arrivals.get(state);
 if(!beat||state.stage!=='search')return null;
 const age=time-beat.time;
 return age>=0&&age<4.5?{id:beat.id,age,call:scenes[beat.id].call}:null;
}
export function witnesses(room,state,time){
 if(!state||!['search','theory','ready','solved'].includes(state.stage))return [];
 const beat=discoveryMoment(state,time);
 return room.clues.filter(c=>state.clues.includes(c.id)).map(c=>{
  const d=scenes[c.id], [hair,hairColor,skin,chest,head]=d.look;
  const travel=beat?.id===c.id?Math.max(0,1-beat.age/.8):0;
  const x=c.x+d.dx,y=c.y+d.dy;
  return {id:'witness-'+c.id,clue:c.id,name:d.name,x,y:y+Math.round(travel*14),
   sprite:'player',kind:'player',hp:1,maxHp:1,faceX:travel?0:-Math.sign(d.dx),faceY:travel?-1:1,
   moving:travel>0,step:(1-travel)*4,idleSeconds:time,
   equipment:{chest,...(head?{head}:{}),feet:'boots'},appearance:{hair,hairColor,skin,shirt:'#765756',pants:'#3e3948',shoes:'#473642'}};
 });
}
export const confirmed=(state,id)=>state?.confirmed?.includes(id);
export const fullProof=state=>state?.confirmed?.length===3;
export const rewardText={
 museum:'The crew widened the glass trap. Lure the knight near the sign.',
 harbor:'The net is rigged. Close the valve to reel the diver straight in.',
 keep:'The stagehands will lift the curtain for you after the mask cue.',
};
export function witnessView(npc,state,ui,close){
 const d=scenes[npc.clue],solved=confirmed(state,npc.clue);
 const choices=solved?[]:d.options.map((label,i)=>({label,action:'try:'+i}));
 return {npc,title:d.title,text:solved?d.result:ui.feedback||d.opening,choices:[...choices,close]};
}
export function testDiscovery(room,state,ui,index){
 const id=ui.scoobyMystery.slice('witness-'.length),d=scenes[id];
 if(!d||!state.clues.includes(id)||confirmed(state,id))return;
 ui.index=0;
 if(index!==d.answer){ui.feedback=d.miss;return;}
 (state.confirmed??=[]).push(id);
 ui.notice=fullProof(state)?rewardText[room.theme]:'Corroborated '+state.confirmed.length+' of 3. Confirm all three for help with the trap.';
}
