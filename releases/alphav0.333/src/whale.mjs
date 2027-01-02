import {dispatchDialogueInput} from './dialogue-input.mjs';
import {steerOceanWhale,initialWhalePursuit,WHALE_PURSUIT} from './ocean-whale-pursuit.mjs';
import {requestPartyTravel,togetherParty} from './party-travel.mjs';
import {whaleDeepWater,whaleWaterRegion,WHALE_WATERS,randomWhaleShore,isWhaleShore,randomWhaleShoreHint,prefetchWhaleShore} from './whale-waters.mjs';
import {whaleBoatBlocked,whaleWaterWalkable,whaleDeckWalkable,whaleCabinWalkable,WHALE_LADDER,WHALE_DOOR,WHALE_FISHING,WHALE_BARREL} from './whale-layout.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {startFlooTravel} from './floo-travel.mjs';
import {hearthBlocks} from './floo-footprint.mjs';
import {ALLEY_SHOP_HEARTH,completeHearthTravel} from './diagon-alley.mjs';
import {planWildGroundArrivals} from './wrong-turn-travel.mjs';
import {enableExpeditionLayers,expeditionPlayers,withExpeditionTravellers} from './expedition-player-layers.mjs';
import {wildLandsOpenOcean,wildLandsCoastDistance} from './wild-lands-geography.mjs';
import {give,take} from './items.mjs';
import {railwaySurface} from './railway-water.mjs';
import {discoverFloo} from './floo-knowledge.mjs';
import {whaleTide,whaleCurrent,moveWhaleSwimmer} from './whale-fluid.mjs';
import {castFishing,tickFishing,fishingPole} from './water-fishing.mjs';
export {whaleTide,whaleCurrent} from './whale-fluid.mjs';

export const WHALE_ROOM='whale-stomach';
export const WHALE_HEARTH={id:'whale-boat',name:'The Wayfarer Â· Whale Belly',room:WHALE_ROOM,x:440,y:245};
export const WHALE_LAYOUT=Object.freeze({width:960,height:600,drop:866,boat:{x:330,y:145,w:250,h:260},ladder:WHALE_LADDER,cabin:{x:350,y:170,w:205,h:130},resident:{x:490,y:260}});
const near=(p,x,y,r=36)=>Math.hypot(p.roomX-x,p.roomY-y)<r;
function driftWhileOccupied(g,p,dt){
 if(p.whaleDeck||p.whaleCabin)return;
 const flow=whaleCurrent(p.roomX,p.roomY,whaleTime(g));
 const pos=moveWhaleSwimmer(p.roomX,p.roomY,flow.x*dt,flow.y*dt,whaleTime(g));
 p.roomX=pos.x;p.roomY=pos.y;
 if(pos.x>WHALE_LAYOUT.drop){if(togetherParty(g))p.roomX=WHALE_LAYOUT.drop-2;else{p.whaleFall={age:0};p.ui=null;g.onSound?.('splash',p);}}
}
export const inWhale=p=>p.room===WHALE_ROOM;
const clock=g=>g.trainTest?.time??g.time??0;
export const whaleTime=g=>clock(g)-(g.trainTest?.whaleStartedAt??g.whaleStartedAt??0);
export function whaleResidentActor(g,p){
 const dx=(p?.roomX??490)-490,dy=(p?.roomY??280)-260,n=Math.hypot(dx,dy)||1;
 return {id:'whale-resident',name:'Marlow Wick',title:'Keeper of the Wayfarer',sprite:'player',kind:'player',x:490,y:260,hp:1,faceX:dx/n,faceY:dy/n,moving:false,equipment:{},appearance:{...DEFAULT_APPEARANCE,face:'old',facialHair:'fullbeard',shirt:'#507c77',pants:'#67483b',shoes:'#39352e',hair:'marsh_sweep',hairColor:'#b4b7a2',skin:'#b88c6e'}};
}
export function oceanWhaleEligible(g,p){
 const d=g.trainTest?.design;
 return oceanWhaleScene(g,p)&&p.swimming&&!(p.jumpHeight>0)&&!p.wingHover&&!p.trainRide&&!p.pirateRide&&!p.broomMount&&!p.vehicleId&&
 whaleDeepWater(d,p.x,p.y);
}
function ensureRoom(g){
 g.portals??=[];
 if(!g.portals.some(d=>d.id===WHALE_ROOM))g.portals.push({id:WHALE_ROOM,whale:true,x:0,y:0,closing:null});
}
export function enterWhale(g,p,{visit=false,index=0}={}){
 ensureRoom(g);
 if(!visit)prefetchWhaleShore(g,p.whaleShore);
 const state=g.trainTest||g;state.whaleStartedAt??=clock(g);
 p.whaleReturn??={x:p.x,y:p.y};
 Object.assign(p,{room:WHALE_ROOM,roomX:visit?420+index%4*24:180,roomY:visit?280+Math.floor(index/4)*11:350,whaleDeck:visit,whaleCabin:visit,ui:null,swimming:!visit,diveDepth:0,jumpHeight:0,groundHeight:0,charge:0,moving:false});
 p.whaleArtVersion=3;p.whaleFade=1;delete p.whaleHunt;g.persist?.();
}
export function washAshore(g,p,dead=false,{source='whale',safeOverride=null,persist=true}={}){
 // Death/outflow chooses a fresh random shore in the marked northern areas.
 // Living escape may reuse its shore, after collision and party checks.
 const cached=p.whaleShore;
 let safe=safeOverride||cached;
 if(!safeOverride&&g.trainTest){
  safe=dead?randomWhaleShore(g,p):cached&&Number.isFinite(cached.x)&&Number.isFinite(cached.y)
   ?planWildGroundArrivals(g,null,cached,[p],160,{reuseSurface:true})?.[0]:null;
  if(!safe)safe=randomWhaleShore(g,p);
 }else safe??=p.whaleReturn;
 if(!safe)return false;
 const arrivals=[safe];
 if(g.trainTest)p.whaleShore={x:safe.x,y:safe.y};
 Object.assign(p,{room:null,ui:null,x:safe.x,y:safe.y,hp:Math.max(1,p.maxHp||100),swimming:false,diveDepth:0,breath:20,jumpHeight:0,groundHeight:0,trainGround:0,trainVisualLift:0,moving:false});
 p.whaleCooldown=clock(g)+60;p.whaleFade=1;
 if(dead){const key=source==='aquarium'?'aquariumWashouts':'whaleWashouts';(p.field??={})[key]=(p.field[key]||0)+1;}
 if(g.trainTest){
  if(g.trainTest.design.activeRoom&&expeditionPlayers(g).length>1)enableExpeditionLayers(g);
  withExpeditionTravellers(g,[p],()=>completeHearthTravel(g,{id:'whale-shore',name:'Washed ashore',room:null,...safe},p,[p],arrivals,{persist:false,powder:false}));
 }
 delete p.whaleFall;delete p.whaleEscapeSequence;delete p.whaleClimb;delete p.whaleFishing;delete p.waterFishing;delete p.whaleDeck;delete p.whaleCabin;delete p.whaleReturn;delete p.whaleHunt;
 g.message?.(source==='aquarium'?'You run out of breath and awaken washed up on shore.':dead?'The current takes you over the drop. You awaken washed up on shore.':'A tremendous sneeze! You tumble into the surf and reach shore alive.');if(persist)g.persist?.();return true;
}
// Encounters are triggered by the marked waters, never by a roaming whale.
// Live identity is ephemeral: a saved/reloaded hunt cannot silently resume
// halfway through the lethal animation.
const liveWhaleHunts=new WeakSet();
function oceanWhaleScene(g,p){
 const d=g.trainTest?.design;
 return !!d?.wildLands&&!d.activeRoom&&!p.twilightReality&&!p.room&&p.hp>0;
}
const clamp01=v=>Math.max(0,Math.min(1,v));
export const whaleOceanCommitted=p=>p.whaleHunt?.phase==='breach'&&liveWhaleHunts.has(p.whaleHunt);
export function whaleShadowPose(hunt){
 const depth=clamp01(Number(hunt?.depth)||0),age=Math.max(0,Number(hunt?.age)||0);
 const breachAge=hunt?.phase==='breach'?Math.max(0,Number(hunt.breachAge)||0):0;
 const visibleAge=age-Math.max(0,age-2)*depth;
 return {age:visibleAge,depth,opacity:1-depth,scale:(.76+.30*clamp01(age/5))*(1-depth*.30),breachAge};
}
function retreatWhale(g,p,hunt,step,water,reason){
 if(hunt.phase!=='retreat'){
  hunt.phase='retreat';hunt.retreating=true;hunt.depth=clamp01(hunt.depth||0);hunt.breachAge=0;
  if(reason)g.message?.(reason);
 }
 hunt.depth=clamp01(hunt.depth+step*.66);
 if(water(hunt.x,hunt.y))steerOceanWhale(hunt,p,step,{retreat:true,water});
 if(hunt.depth>=1){delete p.whaleHunt;p.whaleCooldown=clock(g)+16;}
}
export function tickWhaleOcean(g,p,dt,{evade=false}={}){
 const step=Math.max(0,Math.min(Number(dt)||0,.1));
 if(p.whaleFade>0)p.whaleFade=Math.max(0,p.whaleFade-step*.7);
 const d=g.trainTest?.design,now=clock(g),cooldown=Number(p.whaleCooldown||0);
 if(!Number.isFinite(cooldown)||cooldown-now>60.1)delete p.whaleCooldown;
 if(!oceanWhaleScene(g,p)||now<(p.whaleCooldown||0)){delete p.whaleHunt;return;}
 if(!p.swimming&&!p.trainRide&&!p.pirateRide&&!p.broomMount&&!wildLandsOpenOcean(p.x,p.y)&&wildLandsCoastDistance(p.x,p.y)<220&&railwaySurface(d,p.x,p.y)==='grass')
  p.whaleShore={x:p.x,y:p.y};
 const region=whaleWaterRegion(p.x,p.y),water=(x,y)=>whaleDeepWater(d,x,y);
 const eligible=oceanWhaleEligible(g,p);
 let hunt=p.whaleHunt;
 if(hunt&&!liveWhaleHunts.has(hunt)){
  // Preserve an in-progress valid V2 approach/dive, but a restored breach
  // returns to a clearly visible approach before it can catch.
  if(hunt.version===2&&region?.id===hunt.region&&water(hunt.x,hunt.y)&&Math.hypot(p.x-hunt.x,p.y-hunt.y)<WHALE_PURSUIT.escapeDistance){
   if(hunt.phase==='breach'){hunt.phase='approach';hunt.breachAge=0;hunt.age=0;hunt.depth=Math.max(.1,hunt.depth||0);}
   hunt.speed=Math.max(0,Math.min(WHALE_PURSUIT.speed,Number(hunt.speed)||0));liveWhaleHunts.add(hunt);
  }else{delete p.whaleHunt;hunt=null;}
 }
 if(hunt){
  if(!region||region.id!==hunt.region||!water(hunt.x,hunt.y)||!water(p.x,p.y)||p.vehicleId||p.trainRide||p.pirateRide||p.broomMount||p.wingHover){
   retreatWhale(g,p,hunt,step,water);return;
  }
  if(hunt.phase==='retreat'){retreatWhale(g,p,hunt,step,water);return;}
  if(hunt.phase==='breach'){
   // Once its face breaks the water the swimmer is caught. The engine
   // suspends their own movement for this short animation; scene exits
   // or external position changes still cancel safely.
   if(!eligible||Math.hypot(p.x-hunt.targetX,p.y-hunt.targetY)>24){retreatWhale(g,p,hunt,step,water);return;}
   hunt.breachAge+=step;steerOceanWhale(hunt,p,step,{water});
   const distance=Math.hypot(p.x-hunt.x,p.y-hunt.y);
   if(hunt.breachAge>=WHALE_PURSUIT.swallowAt&&distance<=38){
    if(togetherParty(g)){delete p.whaleHunt;p.whaleCooldown=clock(g)+20;g.message?.('The whale slips into deep water. The party stays together.');}
    else{g.onSound?.('splash',p);enterWhale(g,p);}
   }else if(hunt.breachAge>=WHALE_PURSUIT.breachTimeout)retreatWhale(g,p,hunt,step,water,'The whale misses and sinks away.');
   return;
  }
  if(!eligible||evade){
   // A brief jump retains the same shadow and steering momentum, but
   // cannot trigger a swallow. A sustained break fades it safely.
   hunt.depth=clamp01((hunt.depth||0)+step*.32);hunt.retreating=true;
   steerOceanWhale(hunt,p,step,{retreat:true,water});
   if(hunt.depth>=1){delete p.whaleHunt;p.whaleCooldown=clock(g)+16;}
   return;
  }
 }else{
  if(!eligible||evade)return;
  const start=initialWhalePursuit(p,water);if(!start)return;
  if(!p.whaleShore||!isWhaleShore(d,p.whaleShore)){p.whaleShore=randomWhaleShoreHint(g,p);if(!p.whaleShore)return;}
  hunt=p.whaleHunt={version:2,phase:'approach',age:0,...start,region:region.id,depth:0,breachAge:0};
  liveWhaleHunts.add(hunt);
  g.message?.('A tremendous shadow approaches beneath the water. Keep swimming toward the shallows!');
 }
 const reemerging=(hunt.depth||0)>0;
 hunt.depth=clamp01((hunt.depth||0)-step*.65);hunt.retreating=false;
 if(!reemerging)hunt.age+=step;
 steerOceanWhale(hunt,p,step,{water});
 if(reemerging)return;
 const distance=Math.hypot(p.x-hunt.x,p.y-hunt.y);
 if(hunt.age>WHALE_PURSUIT.timeout||(hunt.age>3&&distance>WHALE_PURSUIT.escapeDistance)){
  retreatWhale(g,p,hunt,step,water,'You outswim the whale. It sinks into the depths.');return;
 }
 if(hunt.age>=WHALE_PURSUIT.settleAge&&distance<=WHALE_PURSUIT.commitDistance){
  hunt.phase='breach';hunt.breachAge=0;hunt.targetX=p.x;hunt.targetY=p.y;
  g.onSound?.('splash',p);g.message?.('The whale breaks the surface!');
 }
}
export function whalePrompt(p){
 if(p.whaleCabin){
  if(near(p,440,245,28))return 'TEND FIREPLACE';
  if(near(p,490,260))return 'TALK TO MARLOW';
  if(near(p,455,300))return 'LEAVE CABIN';
 }else if(p.whaleDeck){
  if(near(p,WHALE_DOOR.x,WHALE_DOOR.y,28))return 'ENTER CABIN';
  if(near(p,WHALE_FISHING.x,WHALE_FISHING.y,24))return 'FISH FROM STERN';
  if(near(p,WHALE_BARREL.x,WHALE_BARREL.y,29))return 'SEARCH BARREL';
  if(near(p,WHALE_LADDER.deckX,WHALE_LADDER.deckY,28))return 'CLIMB DOWN';
 }else if(near(p,WHALE_LADDER.x,WHALE_LADDER.y,44))return 'CLIMB LADDER';
 return '';
}
export function whaleRoomStep(g,p,input,old,dt){
 if(!inWhale(p))return false;
 ensureRoom(g);
 if(p.whaleArtVersion!==3){
  // Valid legacy deck/cabin positions remain exact; only unsafe older
  // geometry or a previous art-version climb snaps to a known safe landing.
  if(p.whaleDeck&&!p.whaleCabin&&(p.whaleArtVersion!==2||!whaleDeckWalkable(p.roomX,p.roomY))){p.roomX=WHALE_LADDER.deckX;p.roomY=WHALE_LADDER.deckY;}
  else if(p.whaleCabin&&!whaleCabinWalkable(p.roomX,p.roomY)){p.roomX=455;p.roomY=282;}
  else if(!p.whaleDeck&&whaleBoatBlocked(p.roomX,p.roomY)){p.roomX=180;p.roomY=350;}
  delete p.whaleClimb;delete p.whaleFishing;p.whaleArtVersion=3;
 }
 p.whaleFade=Math.max(0,(p.whaleFade||0)-dt*.7);
 if(p.whaleFall){p.whaleFall.age+=dt;p.roomX+=dt*24;p.moving=false;if(p.whaleFall.age>=1.25)washAshore(g,p,true);return true;}
 if(p.hp<=0){p.whaleFall={age:0};p.ui=null;return true;}
 if(p.whaleEscapeSequence){p.whaleEscapeSequence.age+=dt;p.moving=false;if(p.whaleEscapeSequence.age>=3){
  g.onSound?.('splash',p);const transfer=p.whaleEscapeSequence;
  if(transfer.party){
   const group=expeditionPlayers(g).filter(q=>q.whaleEscapeSequence?.party===transfer.party&&inWhale(q));
   for(const q of group)delete q.whaleEscapeSequence;
   for(const [i,q] of group.entries())washAshore(g,q,false,{safeOverride:transfer.arrivals?.[q.id],persist:false});
   g.persist?.();
  }else washAshore(g,p);
 }return true;}
 if(p.whaleClimb){
  const climb=p.whaleClimb;climb.age+=dt;const k=Math.min(1,climb.age/.85),f=k*k*(3-2*k);
  p.roomX=climb.x+(climb.up?WHALE_LADDER.deckX-climb.x:WHALE_LADDER.x-climb.x)*f;p.roomY=climb.y+((climb.up?WHALE_LADDER.deckY:WHALE_LADDER.y)-climb.y)*f-Math.sin(k*Math.PI)*8;p.moving=true;p.swimming=false;
  if(k===1){p.whaleDeck=climb.up;p.swimming=!climb.up;delete p.whaleClimb;g.persist?.();}return true;
 }
 if(tickFishing(g,p,input,old,dt,{whale:true})){driftWhileOccupied(g,p,dt);return true;}
 if(p.ui){
  if(!dispatchDialogueInput(g,p,input,old,true)){for(const k of ['close','next','prev','down','up','use'])if(input[k]&&!old[k])g.inventoryAction?.(p,k);
  if(input.interact&&!old.interact)g.inventoryAction?.(p,'use');}
  input={};
 }
 if(input.inventory&&!old.inventory){g.openInventory?.(p);driftWhileOccupied(g,p,dt);return true;}
 if(input.interact&&!old.interact){
  const prompt=whalePrompt(p);
  if(['CLIMB LADDER','CLIMB DOWN','ENTER CABIN','LEAVE CABIN'].includes(prompt)){
   const climb=prompt==='CLIMB LADDER'||prompt==='CLIMB DOWN',up=prompt==='CLIMB LADDER',cabin=prompt==='ENTER CABIN';
   const commit=party=>{for(const [i,q] of party.entries()){
    if(climb){q.whaleClimb={up,age:0,x:q.roomX,y:q.roomY};if(up)q.swimming=false;}
    else{q.whaleCabin=cabin;q.roomX=(cabin?455:WHALE_DOOR.x)+i*8;q.roomY=cabin?282:WHALE_DOOR.y+i*2;if(cabin)discoverFloo(g,q,WHALE_HEARTH.id);}
   }};
   if(requestPartyTravel(g,p,'whale:'+prompt,prompt.toLowerCase(),commit,{canJoin:q=>inWhale(q)&&!!q.whaleDeck===!!p.whaleDeck&&!!q.whaleCabin===!!p.whaleCabin&&!q.whaleClimb&&!q.whaleFall&&!q.whaleEscapeSequence}))return true;
   commit([p]);if(climb)return true;
  }
  else if(prompt==='SEARCH BARREL'){
   const state=g.trainTest||g;
   if(state.whaleBarrelSearched)g.message?.('Only old seawater and a coil of rope remain.');
   else if(give(p.inventory,'silverfin',3)){state.whaleBarrelSearched=true;g.message?.('Three silverfin bait fish, neatly packed in a tin.');g.onSound?.('loot',p);g.persist?.();}
   else g.message?.('Your backpack is full. The bait fish can wait here.');
   return true;
  }
  else if(prompt==='FISH FROM STERN'){
   const rod=fishingPole(p);
   if(!rod)g.message?.('Equip a fishing pole in either hand.');
   else if(clock(g)<(p.whaleFishAt||0))g.message?.('Give the fish a moment to return.');
   else{p.faceX=1;p.faceY=.3;if(castFishing(g,p,{whale:true})){g.message?.('Watch the float. Hook when it dips, then reel when the marker reaches green!');return true;}}
  }
  else if(prompt){p.ui={shop:'npc-dialogue',npcId:'whale-resident',whale:true,hearth:prompt==='TEND FIREPLACE',index:0,ownerDevice:p.device};discoverFloo(g,p,WHALE_HEARTH.id);}
 }
 const tide=whaleTide(whaleTime(g)),nx=input.x||0,ny=input.y||0,n=Math.max(1,Math.hypot(nx,ny));
 const speed=p.whaleCabin?76:p.whaleDeck?95:83;
 let x=p.roomX+nx/n*speed*dt,y=p.roomY+ny/n*speed*dt;
 if(!p.whaleDeck){const current=whaleCurrent(p.roomX,p.roomY,whaleTime(g));x+=current.x*dt;y+=current.y*dt;}
 if(p.whaleCabin){
  const clear=(u,v)=>whaleCabinWalkable(u,v)&&!hearthBlocks(WHALE_HEARTH,u,v,8,{x:p.roomX,y:p.roomY});
  if(!clear(x,y)){if(clear(x,p.roomY))y=p.roomY;else if(clear(p.roomX,y))x=p.roomX;else{x=p.roomX;y=p.roomY;}}
 }
 else if(p.whaleDeck){if(!whaleDeckWalkable(x,y)){if(whaleDeckWalkable(p.roomX,y))x=p.roomX;else if(whaleDeckWalkable(x,p.roomY))y=p.roomY;else{x=p.roomX;y=p.roomY;}}}
 else{({x,y}=moveWhaleSwimmer(p.roomX,p.roomY,x-p.roomX,y-p.roomY,whaleTime(g)));}
 Object.assign(p,{roomX:x,roomY:y,moving:!!(nx||ny),walking:!!(nx||ny),swimming:!p.whaleDeck});
 if(nx||ny){p.faceX=nx/n;p.faceY=ny/n;p.step=(p.step||0)+dt*6;}
 if(x>WHALE_LAYOUT.drop){if(togetherParty(g)){p.roomX=WHALE_LAYOUT.drop-2;p.moving=false;}else{p.whaleFall={age:0};p.ui=null;p.moving=false;g.onSound?.('splash',p);}}
 return true;
}
export function whaleDialogueView(g,p){
 const hearth=p.ui?.hearth,lit=p.field?.whaleFire;
 const choices=hearth?[
  {label:lit?'Poke the fire':'Light fire Â· stick + torch',action:'light'},
  ...(p.field?.whaleEscape?[{label:'Add Marlowâ€™s pepper Â· escape alive',action:'pepper'}]:[]),
  {label:'Travel through the Floo network',action:'floo',disabled:!p.inventory?.some(i=>i?.type==='floo_powder'&&i.qty>0)},
 ]:[{label:'How do I get out alive?',action:'escape'},{label:'Buy fishing pole Â· 15 coins',action:'rod'},{label:'How do you live here?',action:'home'},...(!p.field?.whaleKit?[{label:'Could I borrow fire-lighting supplies?',action:'supplies'}]:[])];
 return {npc:whaleResidentActor(g,p),
 text:p.ui?.notice||(hearth?'A salvaged stove, fitted with a small Floo rune.':"Welcome aboard! Stay on the boat when the whale drinks. The rushing tide carries everything toward that black drop."),choices:[...choices,{label:'Goodbye',action:'close'}]};
}
export function whaleDialogueAction(g,p,action){
 const u=p.ui,view=whaleDialogueView(g,p),choices=view.choices;
 if(['next','down','prev','up'].includes(action)){u.index=(u.index+choices.length+(['next','down'].includes(action)?1:-1))%choices.length;return true;}
 if(action==='use')action=choices[u.index]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(action==='close'){p.ui=null;return true;}
 if(!choices.some(c=>c.action===action&&!c.disabled))return true;
 if(action==='escape'){(p.field??={}).whaleEscape=true;u.notice='Take pepper from my stove shelf. Light the fire with a stick and your torch, then add pepper. The smoke makes our host sneeze! My fireplace is now in your Floo journal, too.';discoverFloo(g,p,WHALE_HEARTH.id);}
 if(action==='supplies'){
  const pack=structuredClone(p.inventory),torch=pack.some(i=>i?.type==='torch')||Object.values(p.equipment||{}).includes('torch');
  if((torch||give(pack,'torch'))&&give(pack,'stick',2)){p.inventory=pack;(p.field??={}).whaleKit=true;u.notice='A torch and dry kindling. Now ask me about getting out, then tend the fireplace. Keep clear of the rear drop!';}
  else u.notice='Make room for a torch and two sticks first.';
 }
 if(action==='home')u.notice='Those fluorescent lamps keep my vegetables growing. I fish off the stern, and the cabin stays dry even at high tide. The ladder is on the right side.';
 if(action==='rod'){
  if((p.coins||0)<15)u.notice='A fishing pole costs 15 coins.';
  else if(give(p.inventory,'whale_fishing_pole')){p.coins-=15;u.notice='Yours! Use it at the stern to catch dinner.';}
  else u.notice='Make room in your backpack first.';
 }
 if(action==='light'){
  const torch=p.inventory?.some(i=>i?.type==='torch'&&i.qty>0)||Object.values(p.equipment||{}).includes('torch');
  if(p.field?.whaleFire){p.whalePoke=whaleTime(g);u.notice='You turn the coals. The flames leap up.';}
  else if(torch&&take(p.inventory,'stick',1)){(p.field??={}).whaleFire=true;p.whalePoke=whaleTime(g);u.notice='The kindling catches.';}
  else u.notice='You need one stick and a torch in your inventory or equipped.';
 }
 if(action==='pepper'){if(p.field?.whaleFire){
  if(togetherParty(g)){
   // Plan all distinct dry landing positions before requesting agreement. No
   // player leaves the whale if the party cannot be placed together safely.
   const group=expeditionPlayers(g),safe=p.whaleShore||randomWhaleShore(g,p)||p.whaleReturn;
   const points=safe&&(g.trainTest?planWildGroundArrivals(g,null,safe,group,160,{reuseSurface:true}):group.map((q,i)=>({x:safe.x+i*20,y:safe.y})));
   if(!points){u.notice='The current is too rough for everyone to reach shore safely.';return true;}
   const arrivals=Object.fromEntries(group.map((q,i)=>[q.id,points[i]])),key='whale-escape:'+p.id+':'+clock(g);p.ui=null;
   return requestPartyTravel(g,p,'whale-escape','escape the whale',players=>{for(const q of players){q.whaleEscapeSequence={age:0,party:key,arrivals};q.moving=false;}},{canJoin:q=>inWhale(q)&&q.whaleCabin&&!q.whaleFall&&!q.whaleClimb,onCancel:()=>{p.ui=u;}});
  }
  p.whaleEscapeSequence={age:0};p.ui=null;p.moving=false;
 }else u.notice='Light the stove first, then add the pepper from the shelf.';}
 if(action==='floo'){p.ui=null;startFlooTravel(g,p,ALLEY_SHOP_HEARTH);}
 g.persist?.();return true;
}
