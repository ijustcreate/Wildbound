import {routeGoal,tryCue} from './case-circuits.mjs';
import {GALLERY,COURT,ARCHIVE,ROOF} from './museum-plan.mjs';
import {give} from './items.mjs';
import {finishScentOrder,activeScoobyPet,callScoobyToPoint,SCOOBY_SNACK,offerScoobySnack} from './scooby-pet.mjs';

const close={label:'Step away',action:'close'};
const staff={
 staff1:{color:'#587889',hair:'bob'},staff2:{color:'#754163',hair:'waves'},staff3:{color:'#266151',hair:'crop'},
 prompter:{color:'#c18247',hair:'long',text:'I heard the same applause twice, down to the cough in the back row. Take a good look at the glass next door.'},
 gardener:{color:'#578059',hair:'bob',text:'The historian ran through the west garden carrying a leather satchel. Then a suit of armor walked right past me. It smelled of floor wax. Try the roses southwest of the fountain.'},
 clerk:{color:'#855a46',hair:'crop',text:'A coat closet just asked me for the time. The other one sneezed. I only employ one historian. Try the costume store in the northwest wing.'},
 historian:{color:'#674576',hair:'waves',text:'I hid when the knight came through the mirror. Then the door locked. That clock is winding the carriage as we speak. Stop it upstairs before he moves the armor!'},
 keeper:{color:'#365578',hair:'long',text:'Two stops, one pair of hands. Have your companion hold the brass brake on the east terrace. Then cross the bridge and reverse the bell. I’ll keep the hatch clear.'},
};
const searches=new WeakMap(),plans=new WeakMap(),bellTimes=new WeakMap();
// Transient movement is local to the reveal. Restored cases show the stopped carriage.
export function carriageProgress(rescue,time){
 const start=bellTimes.get(rescue);
 return start===undefined?1:Math.max(0,Math.min(1,(time-start)/2.2));
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const staffKey=id=>id.slice(7);
export function museumSites(room,state){
 return (room.sites||[]).filter(s=>(!s.express||state?.rescue?.bell)&&(s.id!=='museum-historian'||state?.rescue?.closet)&&(s.id!=='museum-prompter'||state?.rescue?.chalkDone));
}
export function museumStaff(room,state){
 return museumSites(room,state).filter(s=>s.staff).map(site=>{
  const who=staffKey(site.id),data=staff[who];
  return {...site,name:site.label,sprite:'player',kind:'player',hp:1,maxHp:1,faceX:0,faceY:1,step:0,
   appearance:{hair:data.hair,hairColor:who==='historian'?'#c8b7a0':'#553b32',face:who==='clerk'?'glasses':undefined,
    shirt:data.color,pants:'#3b3643',skin:who==='keeper'?'#ac7657':'#d9ae86',shoes:'#433238'},
   equipment:{chest:who==='historian'?'arena_house_waistcoat':who==='keeper'||who==='staff2'?'hunter_coat':who==='staff3'?'arena_house_waistcoat':'linen_shirt',feet:'boots',...(who==='gardener'||who==='staff1'?{head:'marlow_hat'}:{})}};
 });
}

export function museumTalk(room,state,p,id){
 const npc=museumStaff(room,state).find(n=>n.id===id);
 if(!npc)return {choices:[close]};
 const key=staffKey(id),choices=[];
 const own=p.npcQuests?.scoobyTunnel?.cases?.[room.id];
 const offer=key!=='clerk'&&key!=='prompter'&&own&&!own.treats?.includes(id)&&!own.claimed;
 if(offer)choices.push({label:'Give a Scooby Snack now',action:'courage-feed'},{label:'Pack it for later',action:'courage-pack'});
 return {npc,title:room.title,text:(staff[key].text??room.beat[7])+(offer?' Take a Scooby Snack for courage?':''),choices:[...choices,close]};
}

export function courageGift(g,p,feed,room){
 const id=p.ui.scoobyMystery,entry=p.npcQuests.scoobyTunnel.cases[room.id];
 if(entry.treats?.includes(id)||entry.claimed)return;
 const bag=structuredClone(p.inventory);
 if(!give(bag,SCOOBY_SNACK,1)){p.ui.notice='Your bag is full. I’ll keep the snack here.';return;}
 p.inventory=bag;
 (entry.treats??=[]).push(id);
 p.ui.index=0;p.ui.notice='One Scooby Snack packed for later.';
 if(feed&&!offerScoobySnack(g,p))p.ui.notice='Snack saved in your bag. Call your companion when ready.';
 g.uiRevision=(g.uiRevision||0)+1;g.persist?.();
}
export function planOpen(p,room){
 const at=plans.get(p);
 if(!at)return false;
 if(!room.sites?.includes(at)||dist(p,at)>44){plans.delete(p);return false;}
 return true;
}
export function museumGoal(room,state){
 const r=state?.rescue||{};
 if(room.route)return routeGoal(room,state);
 if(!room.sites)return '';
 if(room.layer===GALLERY&&state?.stage!=='theory')return '';
 if(state?.stage==='solved'||state?.stage==='ready'||state?.stage==='briefing')return room.annex?'Return to the Level 1 gallery':'';
 if(!r.trail)return room.layer===COURT?'Search the satchel · Southwest lawn':room.layer===GALLERY?'Follow the trail · West door to courtyard':'Return to Level 1 · West door to courtyard';
 if(!r.closet)return room.layer===ROOF?'Return through the hatch to Level 2':room.layer===ARCHIVE?'Find the historian · Northwest closets':room.layer===COURT?'Return north · Take the east stairs':'Level 2 · Search the northwest closets';
 if(!r.bell)return room.layer===ROOF?(r.brake?'Reverse the bell · North tower':'Hold the brake · East terrace'):room.layer===ARCHIVE?'Roof stairs · Southwest landing':'Take the east stairs up to the roof';
 if(room.layer===ROOF)return 'Ride the carriage to Level 1';
 if(state.stage==='search')return 'Return to Level 1 to finish the evidence';
 return room.layer===GALLERY?'Plan the trap with Fred · West':'Return downstairs · Plan the trap';
}
export function cancelMuseumOrder(owner,state){
 searches.delete(owner);
 if(state?.rescue&&!state.rescue.bell)delete state.rescue.brake;
}
export function actMuseum(g,p,room,state,owner,target,{say,travel}){
 const key=staffKey(target.id),r=state.rescue??={};
 const tell=text=>say(g,p,text);
 if(key==='plan'){
  if(planOpen(p,room))plans.delete(p);
  else plans.set(p,room.sites.find(s=>s.id===target.id));
  return;
 }
 if(target.to){
  if(state.stage==='chase'||state.stage==='reveal'){tell('Finish the capture before leaving.');return;}
  if(travel(target)){cancelMuseumOrder(owner,state);g.persist?.();}
  return;
 }
 if(target.staff){
  p.ui={shop:'npc-dialogue',scoobyMystery:target.id,ownerDevice:p.device,index:0};p.consumeInput=true;p.moving=false;return;
 }
 if(state.stage==='solved'||state.stage==='ready'){
  tell(state.stage==='solved'?'Case closed. Return to the entrance to question the culprit.':'The trap is ready in the main hall.');return;
 }
 if(!['search','theory'].includes(state.stage)){tell(room.route?'Check in with Fred in the '+room.route.titles[0]+'.':'Begin the investigation in the Level 1 gallery.');return;}
 if(room.beat){
  const earlier=room.route.beats.slice(0,room.stop-1).find(([k])=>!r[k+'Done']);
  if(earlier){tell(routeGoal(room,state));return;}
  if(target.cue!=null){tryCue(g,room,r,target,tell);return;}
  if(r[key]){tell(room.beat[r[key+'Done']?9:8]);return;}
 }
 if(key==='false'){r.decoy=true;g.persist?.();tell('A crash! Twelve empty hangers, a spring and a wind-up mouse. Someone rigged this closet to rattle. Try the other door.');return;}
 if(key==='mirror'){tell('Your reflection keeps moving after you stop. Behind the silvering, a cable runs up to the clock.');return;}
 if(key==='bell'){
  if(r.bell){tell('The carriage is empty. Return to the gallery.');return;}
  if(!r.brake){tell('The winch spins backwards. Have your companion hold the east brake.');return;}
  bellTimes.set(r,g.trainTest.time);r.bell=true;delete r.brake;searches.delete(owner);
  tell('Thirteen strokes! A hollow knight rolls out. Ride its carriage back down. Inside is a label marked “FOG HARBOR · 47”.');
  g.persist?.();return;
 }
 if(!target.pet)return;
 if(r[key]||r.bell){tell(museumGoal(room,state));return;}
 if(key==='closet'&&!r.trail){tell('Someone whispers “Prove it’s you. What’s in my satchel?” Search the courtyard first.');return;}
 if(key==='brake'&&!r.closet){tell('The brake is locked. Find the missing historian on Level 2.');return;}
 const handler=g.players.find(q=>activeScoobyPet(q)?.hp>0&&dist(q,target)<155);
 const point={x:target.x+target.pet.dx,y:target.y+target.pet.dy};
 if(!handler||!callScoobyToPoint(g,handler,point)){tell('Call your companion over with the whistle and release direct control.');return;}
 searches.set(owner,{handler,target,point,layer:room.layer,key,until:g.time+12});
 tell(room.beat?room.beat[1]+'...':{trail:'Follow the satchel’s scent…',closet:'Listen for breathing between the coats…',brake:'Hold the brass pedal…'}[key]);
}
// Body separation can keep a companion behind the player. Let the player
// present the scent at arm's length after the dog has approached and paused.
export function scentReached(g,order,pet){
 const {handler,target,until}=order;
 return dist(pet,target)<=25||(g.time>=until-11.3&&dist(handler,target)<=42&&
  dist(pet,handler)<=46&&dist(pet,target)<=60);
}
export function tickMuseumSearch(g,owner,room,state,say){
 const order=searches.get(owner);
 if(!order)return;
 const {handler,point,layer,key,until}=order,pet=activeScoobyPet(handler);
 if(layer!==room.layer||!pet||pet.hp<=0||g.time>until){
  searches.delete(owner);
  if(layer===room.layer)say(g,handler,'The trail went cold. Try the search again.');
  return;
 }
 // A player standing over the scent blocks a straight approach. Either end
 // of the trail counts, provided the companion actually reaches the site.
 if(dist(pet,point)>25&&!scentReached(g,order,pet))return;
 finishScentOrder(handler,point);
 searches.delete(owner);
 state.rescue[key]=true;
 say(g,handler,room.beat?.[8]??{
  trail:'Under the hedge, a torn satchel holds a peppermint and a coat ticket. Level 2 · Costume store · No. 13.',
  closet:'One sniff. Two taps. “Peppermint!” The false back swings open. Dr Vale steps out with the rooftop brake key.',
  brake:'Click! The brake latches. Cross to the north bell and reverse it before leaving the roof.',
 }[key]);
 g.persist?.();
}
