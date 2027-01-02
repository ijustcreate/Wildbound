import {drawCampfire} from './campfire-art.mjs';
import {ITEMS,itemKind} from './items.mjs';
import {actionInputLabel} from './action-prompts.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import {TRAIN_SEATED_PELVIS_HEIGHT} from './train-clips.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';

// Lower the east tent eight pixels so its player-width route to the rear tent matches the west passage.
const tents=[[-54,-44,.92],[0,-76,1],[53,-44,.95]];
const logs=[[-43,21,28,17],[15,40,38,-9]];
const firePokes=new WeakMap();
// This surveyed native clearing just east of the Homestead had its northern
// tent over the southern wheat bed. Keep the original campsite identity and
// all attached state; only shift its exact authored/generated default.
export const HOMESTEAD_WHEAT_CAMP=Object.freeze({
 id:'wild-native:surface:house:forest:5:4:wildbound:little-camp',
 sourceId:'wildbound:little-camp',cx:5,cy:4,x:9134.739459504548,y:7215.505745406364,south:64
});
export function moveHomesteadWheatCamp(props,{surface,biome,env,cx,cy}={}){
 const c=HOMESTEAD_WHEAT_CAMP;
 if(!surface||biome!=='house'||env!=='forest'||cx!==c.cx||cy!==c.cy)return false;
 const camp=props.find(p=>p.kind==='wild_campsite'&&p.id===c.sourceId&&
  Math.abs(p.x+cx*1600-c.x)<.001&&Math.abs(p.y+cy*1600-c.y)<.001);
 if(!camp)return false;
 camp.y+=c.south;if(Number.isFinite(camp.rootY))camp.rootY+=c.south;
 return true;
}
// The top-right island has three generated forest clearings whose tents
// crossed the Northwind approach and return rails even when the fire center
// itself was outside the generic prop buffer. Surveyed dry, obstacle-free
// replacements retain exact source IDs and all custom-edited placements.
export const NORTHWIND_CAMPS=Object.freeze([
 {cx:7,cy:-4,x:12196.691789006698,y:-5745.000316410791,at:[12165,-5800]},
 {cx:8,cy:-4,x:13030.475829307572,y:-5783.226728273556,at:[13030,-5623]},
 {cx:9,cy:-4,x:14787.340617484297,y:-5592.381922865519,at:[14851,-5584]},
].map(c=>Object.freeze(c)));
export function moveNorthwindRailCamp(props,{surface,biome,env,cx,cy}={}){
 if(!surface||biome!=='forest'||env!=='forest')return false;
 const c=NORTHWIND_CAMPS.find(site=>site.cx===cx&&site.cy===cy);if(!c)return false;
 const camp=props.find(p=>p.kind==='wild_campsite'&&p.id==='wildbound:little-camp'&&Math.abs(p.x+cx*1600-c.x)<.001&&Math.abs(p.y+cy*1600-c.y)<.001);
 if(!camp)return false;
 const dx=c.at[0]-c.x,dy=c.at[1]-c.y;
 camp.x+=dx;camp.y+=dy;if(Number.isFinite(camp.rootY))camp.rootY+=dy;
 return true;
}
const logSeats=new WeakMap();
function canSit(p){return p.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.broomMount&&!p.swimming&&!p.wingHover&&!p.controlledFollowerId&&!(p.jumpHeight>0)&&!(p.dashTime>0)&&!(p.stun>0)&&!(p.frozen>0)&&!(p.sleeping>0);}
export function activeCampLog(g,p){
 const seat=logSeats.get(p);
 if(seat&&seat.game===g&&seat.reality===!!p.twilightReality&&canSit(p)&&!g.trainTest?.design.activeRoom&&Math.hypot(p.x-seat.x,p.y-seat.y)<2)return seat;
 logSeats.delete(p);return null;
}
function nearbyLog(g,p,site){
 if(p.ui||!canSit(p)||g.trainTest?.design.activeRoom)return null;
 let best=null,gap=18;
 logs.forEach(([x,y,dx,dy],index)=>{
  const point={x:site.x+x+dx/2,y:site.y+y+dy/2},distance=Math.hypot(p.x-point.x,p.y-point.y);
  if(distance<gap&&!(g.players||[]).some(q=>q!==p&&activeCampLog(g,q)?.site===site&&activeCampLog(g,q)?.index===index)){
   best={game:g,site,index,...point};gap=distance;
  }
 });return best;
}
export function campLogPrompt(g,p){
 if(p.ui)return '';
 if(activeCampLog(g,p))return 'STAND';
 return findLog(g,p)?'SIT ON LOG':'';
}
function findLog(g,p){
 let choice;
 findPlayerCamp(g,p,site=>!!(choice=nearbyLog(g,p,site)));
 if(!choice&&g.trainTest?.fossilCamp&&!p.twilightReality)choice=nearbyLog(g,p,g.trainTest.fossilCamp);
 return choice;
}
export function interactCampLog(g,p){
 if(activeCampLog(g,p)){logSeats.delete(p);return true;}
 const seat=findLog(g,p);if(!seat)return false;
 logSeats.set(p,{...seat,reality:!!p.twilightReality,x:p.x,y:p.y,seatX:seat.x,seatY:seat.y});
 const dx=seat.site.x-seat.x,dy=seat.site.y-seat.y,n=Math.hypot(dx,dy)||1;
 Object.assign(p,{faceX:dx/n,faceY:dy/n,moving:false,walking:false,charge:0,attack:0,blocking:false,bowAiming:false,moveSpeed:0});
 delete p.playerFrame;delete p.poseTime;
 return true;
}
export function tickCampLog(g,p,input,use,jump){
 const seat=activeCampLog(g,p);if(!seat)return false;
 if(use||jump){logSeats.delete(p);if(jump)p.jumpHeld=true;return true;}
 if(Math.hypot(input.x||0,input.y||0)>.2||input.dodge){logSeats.delete(p);return false;}
 // The blue interact prompt remains Stand. Attack is the separate advertised
 // action on the fire, edge-triggered so a held button cannot spam sparks.
 if(input.attack&&!seat.pokeHeld)stokeCampfire(g,p,seat.site,seat.site===g.trainTest?.fossilCamp?g.trainTest.time:g.time);
 seat.pokeHeld=!!input.attack;
 return true;
}
export function campLogActor(g,p){
 const seat=activeCampLog(g,p);if(!seat)return p;
 return {...p,x:seat.seatX,y:seat.seatY-3+TRAIN_SEATED_PELVIS_HEIGHT*PLAYER_RENDER_SIZE/48,animationAction:'train_sit',moving:false,step:0};
}
export function campLogDepth(g,p){const seat=activeCampLog(g,p);return seat?seat.seatY+5:null;}
export function campsiteSubjects(site){
 return [...tents.map(([x,y,k],index)=>({campsite:site,campPart:'tent',index,depth:site.y+y+14*k})),
  ...logs.map(([x,y,dx,dy],index)=>({campsite:site,campPart:'log',index,depth:site.y+y+dy/2+4})),
  {campsite:site,campPart:'fire',depth:site.y+7}];
}
export function campsiteFlare(site,time){
 const age=time-(firePokes.get(site)??-Infinity);
 return age>=0&&age<1.4?{age,strength:(1-age/1.4)*(.8+.2*Math.sin(age*35))}:{age:0,strength:0};
}
const campLists=new WeakMap();
export function sceneryCamps(scenery){
 if(!scenery)return [];
 let sites=campLists.get(scenery);
 if(!sites||sites.length!==scenery.length){
  sites={length:scenery.length,items:scenery.filter(p=>p.kind==='wild_campsite')};
  campLists.set(scenery,sites);
 }
 return sites.items;
}
export function tentBlocked(site,x,y,r=0,from=null){
 if(Math.abs(x-site.x)>100+r||Math.abs(y-site.y+58)>52+r)return false;
 return tents.some(([dx,dy,k])=>{
  const distance=(px,py)=>Math.hypot((px-site.x-dx-2*k)/(25*k+r),(py-site.y-dy-4*k)/(12*k+r));
  const next=distance(x,y);
  return next<1&&(!from||next<distance(from.x,from.y)+1e-7);
 });
}
export function nearTent(site,p){
 return tents.some(([dx,dy,k])=>Math.hypot(p.x-site.x-dx+7*k,p.y-site.y-dy-14*k)<25);
}
export function campsiteProps(seed,terrain,plan){
 const hash=(x,y)=>{const v=Math.sin(x*127.1+y*311.7+seed*74.7)*43758.5453;return v-Math.floor(v);};
 const candidates=[];
 for(let y=200;y<1400;y+=32)for(let x=200;x<1400;x+=32){
  const i=Math.floor(y/32)*50+Math.floor(x/32);
  if(terrain[i]!=='grass'||plan.routeField?.[Math.floor(y/16)*100+Math.floor(x/16)]<30)continue;
  if(plan.landmarks?.some(p=>Math.hypot(x-p.x,y-p.y)<140))continue;
  const site={x:x+(hash(x,y)-.5)*16,y:y+(hash(y,x)-.5)*16,score:hash(x+17,y+29)};
  // The north tent extends well past the fire. Reserve the board and
  // all six starting positions against the jittered campsite footprint.
  if(Math.abs(site.x-800)<160&&site.y>690&&site.y<960)continue;
  candidates.push(site);
 }
 candidates.sort((a,b)=>a.score-b.score);
 const p=candidates[0];if(!p)return[];
 return [{id:'wildbound:little-camp',kind:'wild_campsite',x:p.x,y:p.y,size:94,seed:seed*19+31,fireUntil:0}];
}

function canPoke(player){
 return ['hand1','hand2'].some(slot=>{
  const type=player.equipment?.[slot];
  return type&&(['sword','dagger','axe','scythe','staff','torch','spear','glaive','hammer','mace'].includes(itemKind(type))||
   ITEMS[type]?.damage>0&&!['bow','gun','crossbow','rifle'].includes(itemKind(type)));
 });
}
export function campsitePrompt(game,player,site,time){
 if(!site||player.ui||nearTent(site,player)||player.hp<=0||player.room||player.trainRide)return '';
 const seat=activeCampLog(game,player);
 if(seat)return seat.site===site?actionInputLabel(game,player,'attack')+' \u00b7 '+(site.fireUntil>time?'POKE':'LIGHT FIRE'):'';
 if(nearbyLog(game,player,site))return actionInputLabel(game,player,'interact')+' \u00b7 SIT ON LOG';
 if(Math.hypot(site.x-player.x,site.y-player.y)>48)return '';
 const burning=site.fireUntil>time;
 if(burning&&!canPoke(player))return '';
 return actionInputLabel(game,player,'interact')+' · '+(burning?'POKE FIRE':'LIGHT FIRE');
}
export function nearbyCampsite(game,player){
 return findPlayerCamp(game,player,site=>campsitePrompt(game,player,site,game.time));
}
export function findPlayerCamp(game,player,accept){
 const t=game.trainTest;
 if(t?.nativeCollision&&t.nativeCollisionRoom===(t.design.activeRoom||'surface')){
  // The same camp may appear in adjacent native collision buckets and the
  // authored scenery list. Evaluate its eligibility only once per query.
  let seen=null;
  const test=p=>{if(seen?.has(p))return false;(seen??=new Set()).add(p);return accept(p);};
  for(let cy=Math.floor((player.y-110)/256);cy<=Math.floor((player.y+110)/256);cy++){
   for(let cx=Math.floor((player.x-100)/256);cx<=Math.floor((player.x+100)/256);cx++){
    const site=t.nativeCollision.get(cx+':'+cy)?.find(p=>p.kind==='wild_campsite'&&test(p));
    if(site)return site;
   }
  }
  return sceneryCamps(game.scenery).find(test);
 }
 return sceneryCamps(game.scenery).find(accept);
}
export function interactCampsite(game,player,site=null,time=game.time){
 if(interactCampLog(game,player))return true;
 site??=nearbyCampsite(game,player);
 if(!campsitePrompt(game,player,site,time))return false;
 return stokeCampfire(game,player,site,time);
}
function stokeCampfire(game,player,site,time){
 const lit=site.fireUntil>time;
 site.fireUntil=time+120;
 firePokes.set(site,time);
 const dx=site.x-player.x,dy=site.y-player.y,n=Math.hypot(dx,dy)||1;
 Object.assign(player,{faceX:dx/n,faceY:dy/n,interactAnimation:.35});
 game.message?.(lit?'You turn the coals. The flame climbs again.':'The kindling catches.');
 game.persist?.();return true;
}
const poly=(c,color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const line=(c,color,x,y,u,v,w=1)=>pixelLine(c,{x,y},{x:u,y:v},color,w);
function tent(c,x,y,scale){
 c.save();c.translate(x,y);c.scale(scale,scale);
 poly(c,'#26393066',[[-26,11],[-4,19],[34,9],[24,0]]);
 poly(c,'#574b43',[[-25,11],[-9,-22],[15,-27],[30,5],[5,17]]);
 poly(c,'#b49c77',[[-24,10],[-9,-21],[5,14]]);
 poly(c,'#493b37',[[-17,11],[-9,-11],[-1,14]]);
 poly(c,'#ead7aa',[[-9,-21],[14,-25],[28,4],[6,13]]);
 poly(c,'#c5ab85',[[4,-23],[8,-24],[19,7],[15,9]]);
 line(c,'#f7e6bc',-9,-22,15,-27);line(c,'#887353',15,-26,34,8);line(c,'#55493a',34,7,34,11,2);
 line(c,'#806d51',-10,-20,-29,13);line(c,'#55493a',-29,11,-29,15,2);c.restore();
}
export function drawCampsite(c,p,time,game={},showPrompt=true,part=null,index=0){
 c.save();c.translate(p.x,p.y);
 for(const [x,y,k] of part?(part==='tent'?[tents[index]]:[]):tents)tent(c,x,y,k);
 for(const [x,y,dx,dy] of part?(part==='log'?[logs[index]]:[]):logs){
  line(c,'#3e3734',x,y+2,x+dx,y+dy+2,7);line(c,'#755743',x,y,x+dx,y+dy,6);
  line(c,'#af8b61',x,y-2,x+dx,y+dy-2,2);c.fillStyle='#b6996e';c.fillRect(x-2,y-2,4,5);
 }
 const left=Math.max(0,(p.fireUntil||0)-time);
 const scale=left===0?0:left>=30?1:(.16+.84*left/30)*(left<10?.77+.23*Math.sin(time*25+p.seed):1);
 if(!part||part==='fire'){
 const flare=campsiteFlare(p,time);
 drawCampfire(c,0,0,time,p.seed,scale*(1+.35*flare.strength));
 if(flare.strength>0){
  c.save();c.globalAlpha*=Math.min(1,(1.4-flare.age)*2);
  for(let i=0;i<7;i++){
   c.fillStyle=i%2?'#ffc65b':'#fff0a3';
   c.fillRect(Math.round((i-3)*(2+flare.age*4)+Math.sin(flare.age*8+i)*2),Math.round(-8-flare.age*(24+i*4)),i%3?1:2,2);
  }
  c.restore();
 }
 }
 // Resolve once, rather than repeat nearTent/campsitePrompt and action
 // input label work for the selected player on every draw.
 let prompt='';
 if((!part||part==='fire')&&showPrompt)for(const a of game.players||[]){
  if(a.room||a.trainRide||a.hp<=0)continue;
  prompt=nearTent(p,a)?actionInputLabel(game,a,'interact')+' · SLEEP':campsitePrompt(game,a,p,time);
  if(prompt)break;
 }
 if(prompt){c.font='bold 9px monospace';c.textAlign='center';c.fillStyle='#192a25';c.fillRect(-47,-33,94,13);c.fillStyle='#f0d79b';c.fillText(prompt,0,-23);}
 c.restore();
}
