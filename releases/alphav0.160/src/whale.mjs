import {whaleBoatBlocked,whaleWaterWalkable,whaleDeckWalkable,WHALE_LADDER,WHALE_DOOR,WHALE_FISHING} from './whale-layout.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {startFlooTravel} from './floo-travel.mjs';
import {ALLEY_SHOP_HEARTH,completeHearthTravel} from './diagon-alley.mjs';
import {planWildGroundArrivals} from './wrong-turn-travel.mjs';
import {enableExpeditionLayers,expeditionPlayers,withExpeditionTravellers} from './expedition-player-layers.mjs';
import {wildLandsOpenOcean,wildLandsCoastDistance} from './wild-lands-geography.mjs';
import {give,take} from './items.mjs';
import {railwaySurface} from './railway-water.mjs';
import {discoverFloo} from './floo-knowledge.mjs';

export const WHALE_ROOM='whale-stomach';
export const WHALE_HEARTH={id:'whale-boat',name:'The Wayfarer · Whale Belly',room:WHALE_ROOM,x:440,y:245};
export const WHALE_LAYOUT=Object.freeze({width:960,height:600,drop:866,boat:{x:330,y:145,w:250,h:260},ladder:WHALE_LADDER,cabin:{x:350,y:170,w:205,h:130},resident:{x:490,y:260}});
const near=(p,x,y,r=36)=>Math.hypot(p.roomX-x,p.roomY-y)<r;
export const inWhale=p=>p.room===WHALE_ROOM;
const clock=g=>g.trainTest?.time??g.time??0;
export const whaleTime=g=>clock(g)-(g.trainTest?.whaleStartedAt??g.whaleStartedAt??0);
export function whaleResidentActor(g,p){
 const dx=(p?.roomX??490)-490,dy=(p?.roomY??280)-260,n=Math.hypot(dx,dy)||1;
 return {id:'whale-resident',name:'Marlow Wick',title:'Keeper of the Wayfarer',sprite:'player',kind:'player',x:490,y:260,hp:1,faceX:dx/n,faceY:dy/n,moving:false,equipment:{},appearance:{...DEFAULT_APPEARANCE,face:'old',facialHair:'fullbeard',shirt:'#507c77',pants:'#67483b',shoes:'#39352e',hair:'marsh_sweep',hairColor:'#b4b7a2',skin:'#b88c6e'}};
}
export function whaleTide(time){
 const phase=((time%38)+38)%38;
 return {warning:phase>=22&&phase<27,surge:phase>=27&&phase<35,strength:phase>=27&&phase<35?Math.sin((phase-27)/8*Math.PI):0};
}
export function oceanWhaleEligible(g,p){
 const d=g.trainTest?.design;
 return !!d?.wildLands&&!d.activeRoom&&!p.twilightReality&&!p.room&&p.hp>0&&p.swimming&&!p.trainRide&&!p.pirateRide&&!p.broomMount&&!p.vehicleId&&
 wildLandsOpenOcean(p.x,p.y)&&wildLandsCoastDistance(p.x,p.y)>270&&railwaySurface(d,p.x,p.y)==='water';
}
function ensureRoom(g){
 g.portals??=[];
 if(!g.portals.some(d=>d.id===WHALE_ROOM))g.portals.push({id:WHALE_ROOM,whale:true,x:0,y:0,closing:null});
}
export function enterWhale(g,p,{visit=false,index=0}={}){
 ensureRoom(g);
 const state=g.trainTest||g;state.whaleStartedAt??=clock(g);
 p.whaleReturn??={x:p.x,y:p.y};
 Object.assign(p,{room:WHALE_ROOM,roomX:visit?420+index%4*28:180,roomY:visit?275+Math.floor(index/4)*13:350,whaleDeck:visit,whaleCabin:visit,ui:null,swimming:!visit,diveDepth:0,jumpHeight:0,groundHeight:0,charge:0,moving:false});
 p.whaleArtVersion=2;p.whaleFade=1;delete p.whaleHunt;g.persist?.();
}
export function washAshore(g,p,dead=false){
 // A remembered beach can become obstructed between entry and escape.
 // Validate it again before changing rooms. The wider search already checks
 // ground and reserves a free landing for this player.
 const cached=p.whaleShore;
 let safe=cached;
 if(g.trainTest){
  safe=cached&&Number.isFinite(cached.x)&&Number.isFinite(cached.y)
   ?planWildGroundArrivals(g,null,cached,[p],160)?.[0]:null;
  if(!safe)safe=findWhaleShore(g,p,500,-2000);
 }else safe??=p.whaleReturn;
 if(!safe)return false;
 const arrivals=[safe];
 if(g.trainTest)p.whaleShore={x:safe.x,y:safe.y};
 Object.assign(p,{room:null,ui:null,x:safe.x,y:safe.y,hp:Math.max(1,p.maxHp||100),swimming:false,diveDepth:0,breath:20,jumpHeight:0,groundHeight:0,trainGround:0,trainVisualLift:0,moving:false});
 p.whaleCooldown=clock(g)+60;p.whaleFade=1;
 if(dead)(p.field??={}).whaleWashouts=(p.field.whaleWashouts||0)+1;
 if(g.trainTest){
  if(g.trainTest.design.activeRoom&&expeditionPlayers(g).length>1)enableExpeditionLayers(g);
  withExpeditionTravellers(g,[p],()=>completeHearthTravel(g,{id:'whale-shore',name:'Washed ashore',room:null,...safe},p,[p],arrivals,{persist:false,powder:false}));
 }
 delete p.whaleFall;delete p.whaleEscapeSequence;delete p.whaleClimb;delete p.whaleFishing;delete p.whaleDeck;delete p.whaleCabin;delete p.whaleReturn;delete p.whaleHunt;
 g.message?.(dead?'The current takes you over the drop. You awaken washed up on shore.':'A tremendous sneeze! You tumble into the surf and reach shore alive.');g.persist?.();return true;
}
export function tickWhaleOcean(g,p,dt){
 if(p.whaleFade>0)p.whaleFade=Math.max(0,p.whaleFade-dt*.7);
 if(inWhale(p))return;
 const d=g.trainTest?.design;
 if(d?.wildLands&&!d.activeRoom&&!p.room&&!p.swimming&&!p.trainRide&&!p.pirateRide&&!p.broomMount&&p.hp>0&&!wildLandsOpenOcean(p.x,p.y)&&wildLandsCoastDistance(p.x,p.y)<220&&railwaySurface(d,p.x,p.y)==='grass')
  p.whaleShore={x:p.x,y:p.y};
 if(!oceanWhaleEligible(g,p)||clock(g)<(p.whaleCooldown||0)){delete p.whaleHunt;return;}
 // A shore return is captured before committing a swallow; no teleport into unknown terrain.
 if(!p.whaleShore){p.whaleShore=findWhaleShore(g,p,p.x,p.y);if(!p.whaleShore)return;}
 const hunt=p.whaleHunt??={age:0,x:p.x+150,y:p.y,angle:0};hunt.age+=Math.min(dt,.1);
 const rise=Math.max(0,Math.min(1,(hunt.age-13.5)/4)),a=hunt.age*.57,radius=150*(1-rise);
 const follow=1-Math.exp(-dt*(rise?4:1.8));
 hunt.x+=(p.x+Math.cos(a)*radius-hunt.x)*follow;hunt.y+=(p.y+Math.sin(a)*radius*.55-hunt.y)*follow;
 const target=rise?-.15:a+Math.PI/2;hunt.angle+=Math.atan2(Math.sin(target-hunt.angle),Math.cos(target-hunt.angle))*Math.min(1,dt*2.8);
 if(hunt.age>=5&&!hunt.warned){hunt.warned=true;g.message?.('Something enormous is circling below. Swim for the shallows!');}
 if(hunt.age>=13.5&&!hunt.breached){hunt.breached=true;g.onSound?.('splash',p);g.message?.('The shadow rises. Its jaws open beneath you!');}
 if(hunt.age>=18){g.onSound?.('splash',p);enterWhale(g,p);}
}
export function whalePrompt(p){
 if(p.whaleCabin){
  if(near(p,440,245,28))return 'TEND FIREPLACE';
  if(near(p,490,260))return 'TALK TO MARLOW';
  if(near(p,455,300))return 'LEAVE CABIN';
 }else if(p.whaleDeck){
  if(near(p,WHALE_DOOR.x,WHALE_DOOR.y,28))return 'ENTER CABIN';
  if(near(p,WHALE_FISHING.x,WHALE_FISHING.y,24))return 'FISH FROM STERN';
  if(near(p,WHALE_LADDER.deckX,WHALE_LADDER.deckY,28))return 'CLIMB DOWN';
 }else if(near(p,WHALE_LADDER.x,WHALE_LADDER.y,44))return 'CLIMB LADDER';
 return '';
}
export function whaleRoomStep(g,p,input,old,dt){
 if(!inWhale(p))return false;
 ensureRoom(g);
 if(p.whaleArtVersion!==2){
  if(p.whaleDeck&&!p.whaleCabin){p.roomX=WHALE_LADDER.deckX;p.roomY=WHALE_LADDER.deckY;}
  else if(!p.whaleDeck&&whaleBoatBlocked(p.roomX,p.roomY)){p.roomX=180;p.roomY=350;}
  delete p.whaleClimb;delete p.whaleFishing;p.whaleArtVersion=2;
 }
 p.whaleFade=Math.max(0,(p.whaleFade||0)-dt*.7);
 if(p.whaleFall){p.whaleFall.age+=dt;p.roomX+=dt*24;p.moving=false;if(p.whaleFall.age>=1.25)washAshore(g,p,true);return true;}
 if(p.hp<=0){p.whaleFall={age:0};p.ui=null;return true;}
 if(p.whaleEscapeSequence){p.whaleEscapeSequence.age+=dt;p.moving=false;if(p.whaleEscapeSequence.age>=3){g.onSound?.('splash',p);washAshore(g,p);}return true;}
 if(p.whaleClimb){
  const climb=p.whaleClimb;climb.age+=dt;const k=Math.min(1,climb.age/.85),f=k*k*(3-2*k);
  p.roomX=climb.x+(climb.up?WHALE_LADDER.deckX-climb.x:WHALE_LADDER.x-climb.x)*f;p.roomY=climb.y+((climb.up?WHALE_LADDER.deckY:WHALE_LADDER.y)-climb.y)*f-Math.sin(k*Math.PI)*8;p.moving=true;p.swimming=false;
  if(k===1){p.whaleDeck=climb.up;p.swimming=!climb.up;delete p.whaleClimb;g.persist?.();}return true;
 }
 if(p.whaleFishing){
  const age=whaleTime(g)-p.whaleFishing.at;
  if(input.interact&&!old.interact){
   if(age>=2.4&&age<=6){if(give(p.inventory,'caught_fish')){p.whaleFishAt=clock(g)+5;g.message?.('A silver fish! Marlow was right about this spot.');g.persist?.();}else g.message?.('Your pack is full. The fish slips back into the water.');}
   else g.message?.('Too soon. Wait for the float to dip before reeling.');
   delete p.whaleFishing;
  }else if(age>6||Math.hypot(input.x||0,input.y||0)>.1||input.inventory||input.close){delete p.whaleFishing;if(age>6)g.message?.('The fish got away. Cast again.');}
  p.moving=false;return true;
 }
 if(p.ui){
  for(const k of ['close','next','prev','down','up','use'])if(input[k]&&!old[k])g.inventoryAction?.(p,k);
  if(input.interact&&!old.interact)g.inventoryAction?.(p,'use');
  input={};
 }
 if(input.inventory&&!old.inventory){g.openInventory?.(p);return true;}
 if(input.interact&&!old.interact){
  const prompt=whalePrompt(p);
  if(prompt==='CLIMB LADDER'){p.whaleClimb={up:true,age:0,x:p.roomX,y:p.roomY};p.swimming=false;return true;}
  else if(prompt==='CLIMB DOWN'){p.whaleClimb={up:false,age:0,x:p.roomX,y:p.roomY};return true;}
  else if(prompt==='ENTER CABIN'){p.whaleCabin=true;p.roomX=455;p.roomY=282;discoverFloo(g,p,WHALE_HEARTH.id);}
  else if(prompt==='LEAVE CABIN'){p.whaleCabin=false;p.roomX=WHALE_DOOR.x;p.roomY=WHALE_DOOR.y;}
  else if(prompt==='FISH FROM STERN'){
   const rod=p.inventory?.some(i=>i?.type==='whale_fishing_pole')||Object.values(p.equipment||{}).includes('whale_fishing_pole');
   if(!rod)g.message?.('Marlow sells a fishing pole inside the cabin.');
   else if(clock(g)<(p.whaleFishAt||0))g.message?.('Give the fish a moment to return.');
   else{p.whaleFishing={at:whaleTime(g)};p.moving=false;g.message?.('Watch the float. Reel in when it dips!');return true;}
  }
  else if(prompt){p.ui={shop:'npc-dialogue',npcId:'whale-resident',whale:true,hearth:prompt==='TEND FIREPLACE',index:0,ownerDevice:p.device};discoverFloo(g,p,WHALE_HEARTH.id);}
 }
 const tide=whaleTide(whaleTime(g)),nx=input.x||0,ny=input.y||0,n=Math.max(1,Math.hypot(nx,ny));
 const speed=p.whaleDeck?95:83;
 let x=p.roomX+nx/n*speed*dt,y=p.roomY+ny/n*speed*dt;
 if(!p.whaleDeck){const current=whaleCurrent(p.roomX,p.roomY,whaleTime(g));x+=current.x*dt;y+=current.y*dt;}
 if(p.whaleCabin){x=Math.max(365,Math.min(540,x));y=Math.max(220,Math.min(290,y));
  if(x<412&&y>218||x>414&&x<465&&y<255||x>503&&y>232&&y<273){x=p.roomX;y=p.roomY;}
 }
 else if(p.whaleDeck){if(!whaleDeckWalkable(x,y)){if(whaleDeckWalkable(p.roomX,y))x=p.roomX;else if(whaleDeckWalkable(x,p.roomY))y=p.roomY;else{x=p.roomX;y=p.roomY;}}}
 else{
  const clear=(u,v)=>whaleWaterWalkable(u,v)&&!whaleBoatBlocked(u,v);
  if(!clear(x,y)){
   if(clear(p.roomX,y))x=p.roomX;
   else if(clear(x,p.roomY))y=p.roomY;
   else{x=p.roomX;y=p.roomY;}
  }
 }
 Object.assign(p,{roomX:x,roomY:y,moving:!!(nx||ny),walking:!!(nx||ny),swimming:!p.whaleDeck});
 if(nx||ny){p.faceX=nx/n;p.faceY=ny/n;p.step=(p.step||0)+dt*6;}
 if(x>WHALE_LAYOUT.drop){p.whaleFall={age:0};p.ui=null;p.moving=false;g.onSound?.('splash',p);}
 return true;
}
export function whaleDialogueView(g,p){
 const hearth=p.ui?.hearth,lit=p.field?.whaleFire;
 const choices=hearth?[
  {label:lit?'Poke the fire':'Light fire · stick + torch',action:'light'},
  ...(p.field?.whaleEscape?[{label:'Add Marlow’s pepper · escape alive',action:'pepper'}]:[]),
  {label:'Travel through the Floo network',action:'floo',disabled:!p.inventory?.some(i=>i?.type==='floo_powder'&&i.qty>0)},
 ]:[{label:'How do I get out alive?',action:'escape'},{label:'Buy fishing pole · 15 coins',action:'rod'},{label:'How do you live here?',action:'home'},...(!p.field?.whaleKit?[{label:'Could I borrow fire-lighting supplies?',action:'supplies'}]:[])];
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
 if(action==='pepper'){if(p.field?.whaleFire){p.whaleEscapeSequence={age:0};p.ui=null;p.moving=false;}else u.notice='Light the stove first, then add the pepper from the shelf.';}
 if(action==='floo'){p.ui=null;startFlooTravel(g,p,ALLEY_SHOP_HEARTH);}
 g.persist?.();return true;
}

function findWhaleShore(g,p,originX,originY){
 const d=g.trainTest?.design;if(!d)return p.whaleReturn;
 const surface={...d,activeRoom:null};
 for(let r=160;r<=4800;r+=160)for(let a=0;a<32;a++){
  const x=originX+Math.cos(a*Math.PI/16)*r,y=originY+Math.sin(a*Math.PI/16)*r;
  if(!wildLandsOpenOcean(x,y)&&wildLandsCoastDistance(x,y)<180&&railwaySurface(surface,x,y)==='grass'){
   const landing=planWildGroundArrivals(g,null,{x,y},[p],80);
   if(landing)return landing[0];
  }
 }
 return null;
}

export function whaleCurrent(x,y,time){
 const tide=whaleTide(time),slosh=Math.sin(time*.8)*12;
 const aroundBow=x>220&&x<310&&y>190&&y<360?Math.min(1,(310-x)/65):0;
 return {x:12+132*tide.strength,y:slosh+aroundBow*(y>280?1:-1)*(15+32*tide.strength)};
}
