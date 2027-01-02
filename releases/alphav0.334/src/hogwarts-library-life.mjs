import {TUNNEL_LIBRARY_SHELVES,tunnelShelfApproach} from './tunnel-library-layout.mjs';
import {HOGWARTS_GROUND_FLOOR as CASTLE,HOGWARTS_TUNNEL_ROOM as TUNNEL,hogwartsLocalPoint,hogwartsWorldPoint} from './hogwarts-coordinates.mjs';
import {hogwartsCastleBlocked,hogwartsCastleRoomAt} from './hogwarts-castle.mjs';
import {hogwartsTunnelWalkable,HOGWARTS_TUNNEL} from './hogwarts-tunnel.mjs';
import {hearthBlocks} from './floo-footprint.mjs';
import {drawHogwartsLibraryFixture} from './hogwarts-library-fixtures.mjs';
import {drawCastleStack} from './wild-castle-stack.mjs';
import {createResidentNavigation} from './resident-navigation.mjs';
import {expeditionRoom} from './expedition-player-layers.mjs';
import {PORTABLE_LIBRARY_BOOKS,portableLibraryBook} from './portable-library-catalog.mjs';
import {drawItem} from './item-art.mjs';
import {TRAIN_SEATED_PELVIS_HEIGHT} from './train-clips.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {isCharmed} from './succubus-charm.mjs';

const siteFor=room=>room===TUNNEL?'tunnel':room===CASTLE?'castle':null;
const roomFor=site=>site==='tunnel'?TUNNEL:CASTLE;
const point=(room,x,y)=>room===TUNNEL?{x:(x-144)*1.5,y:y*1.5}:{x:x*2,y:y*2};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const makeChair=(room,i,x,y,angle=0)=>{
 const at=point(room,x,y);
 return Object.freeze({kind:'chair',id:siteFor(room)+'-reading-seat-'+i,site:siteFor(room),room,...at,rx:10,ry:9,
  angle,faceX:-Math.sin(angle),faceY:Math.cos(angle),cushionHeight:10,body:{left:at.x-12,top:at.y-24,right:at.x+12,bottom:at.y+10},
  anchor:{x:at.x-Math.sin(angle)*22,y:at.y+Math.cos(angle)*22},label:'Sit and read'});
};
const makeTable=(room,x,y)=>{
 const at=point(room,x,y);
 return Object.freeze({kind:'featured',id:siteFor(room)+'-featured-table',site:siteFor(room),room,...at,rx:18,ry:11,
  body:{left:at.x-20,top:at.y-28,right:at.x+20,bottom:at.y+14},anchor:{x:at.x,y:at.y+25},label:'Inspect featured book'});
};
const furniture=Object.freeze({
 [TUNNEL]:Object.freeze([makeChair(TUNNEL,1,1487,254,-.32),makeChair(TUNNEL,2,1521,269,.24),makeChair(TUNNEL,3,1605,239,0),makeTable(TUNNEL,1594,275)]),
 [CASTLE]:Object.freeze([makeChair(CASTLE,1,711,212,-.34),makeChair(CASTLE,2,744,206,0),makeChair(CASTLE,3,779,212,.34),makeTable(CASTLE,746,177)])
});
export const libraryFurniture=room=>furniture[room]||[];
const sessions=new WeakMap();
function session(g){
 let s=sessions.get(g.trainTest);
 if(!s){s={sites:{},seats:new WeakMap()};sessions.set(g.trainTest,s);}
 return s;
}
const choice=(g,items)=>items[Math.floor((g.random?.()??.47)*items.length)%items.length];
function stateFor(g,site){
 const s=session(g);
 return s.sites[site]??={phase:'idle',timer:2.8,visits:0,bookId:null,actor:null,target:null,featured:choice(g,PORTABLE_LIBRARY_BOOKS)?.id};
}
export function libraryFeaturedBook(g,site){return portableLibraryBook(stateFor(g,site).featured);}
export function libraryLibrarianReading(g,pOrSite){
 const site=typeof pOrSite==='string'?pOrSite:pOrSite?.ui?.librarySite||siteFor(expeditionRoom(g,pOrSite));
 return site&&g.trainTest?portableLibraryBook(stateFor(g,site).bookId)||null:null;
}
export function libraryFurnitureBlocked(room,x,y,radius=0){
 return libraryFurniture(room).some(f=>Math.pow(Math.max(0,Math.abs(x-f.x)-f.rx),2)+Math.pow(Math.max(0,Math.abs(y-f.y)-f.ry),2)<Math.max(.01,radius*radius));
}
function baseBlocked(room,x,y,radius,design){
 return room===TUNNEL?(!hogwartsTunnelWalkable(x,y,radius)||HOGWARTS_TUNNEL.hearths.some(h=>hearthBlocks(h,x,y,radius))):hogwartsCastleBlocked(room,x,y,radius,design);
}
function inReadingRoom(room,x,y){
 if(room===CASTLE)return hogwartsCastleRoomAt(room,x,y)==='Library';
 const tx=x/1.5+144,ty=y/1.5;
 return ((tx-1546)/131)**2+((ty-193)/122)**2<.96;
}
function blocked(g,room,x,y,radius=7){
 return !inReadingRoom(room,x,y)||baseBlocked(room,x,y,radius,g.trainTest?.design)||libraryFurnitureBlocked(room,x,y,radius);
}
const onFoot=p=>p?.hp>0&&!p.fate&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.swimming&&!p.broomMount&&!p.wingHover&&
 !(p.jumpHeight>0)&&!(p.jumpVelocity>0)&&!(p.dashTime>0)&&!(p.stun>0)&&!(p.frozen>0)&&!(p.sleeping>0)&&!isCharmed(p)&&!p.controlledFollowerId;
function clearLine(g,room,a,b){
 const count=Math.ceil(dist(a,b)/3);
 for(let i=0;i<count;i++){const t=i/count,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;if(blocked(g,room,x,y,0))return false;}
 return true;
}
export function activeLibrarySeat(g,p){
 const rec=sessions.get(g.trainTest)?.seats.get(p);
 if(!rec)return null;
 if(onFoot(p)&&expeditionRoom(g,p)===rec.seat.room&&dist(p,rec.park)<2)return rec.seat;
 sessions.get(g.trainTest).seats.delete(p);return null;
}
function occupied(g,seat,except){
 const s=sessions.get(g.trainTest)?.sites[seat.site];
 if(s?.actor&&s.actor!==except&&s.actor.librarySeatId===seat.id)return true;
 return g.players?.some(p=>p!==except&&activeLibrarySeat(g,p)?.id===seat.id);
}
function stand(g,p){
 sessions.get(g.trainTest)?.seats.delete(p);p.consumeInput=true;
}
export function tickLibrarySeat(g,p,input,use,jump){
 if(!activeLibrarySeat(g,p))return false;
 if(use||jump){stand(g,p);return true;}
 if(Math.hypot(input.x||0,input.y||0)>.2){stand(g,p);return false;}
 p.moving=p.walking=false;return true;
}
export function interactLibrarySeat(g,p,target){
 if(target.kind==='stand'){stand(g,p);return true;}
 if(target.kind!=='chair'||!onFoot(p)||p.ui||expeditionRoom(g,p)!==target.room)return false;
 if(occupied(g,target,p)){
  g.trainTest.notice='Someone is using this reading chair.';g.trainTest.noticeUntil=g.trainTest.time+3;p.consumeInput=true;return true;
 }
 session(g).seats.set(p,{seat:target,park:{x:p.x,y:p.y}});
 Object.assign(p,{moving:false,walking:false,moveSpeed:0,movementGait:'idle',locomotionTransition:null,charge:0,bowAiming:false,bowAimBlend:undefined,blocking:false});
 delete p.playerFrame;delete p.poseTime;p.consumeInput=true;return true;
}
function reachableFurniture(g,p){
 if(!onFoot(p)||p.ui)return [];
 const room=expeditionRoom(g,p),site=siteFor(room);
 if(!site)return [];
 const here=hogwartsLocalPoint(p),seated=activeLibrarySeat(g,p);
 if(seated)return [{kind:'stand',site,room,label:'Stand up',id:seated.id,x:seated.x,y:seated.y,distance:-1,body:seated.body}];
 if(!inReadingRoom(room,here.x,here.y))return [];
 return libraryFurniture(room).flatMap(f=>{
  const gap=dist(here,f);
  if(gap>41)return [];
  const candidates=[f.anchor,{x:f.x-f.rx-12,y:f.y},{x:f.x+f.rx+12,y:f.y},{x:f.x,y:f.y-f.ry-12}];
  if(!candidates.some(q=>!blocked(g,room,q.x,q.y,6)&&dist(here,q)<=35&&clearLine(g,room,here,q)))return [];
  const busy=f.kind==='chair'&&occupied(g,f,p),book=f.kind==='featured'&&libraryFeaturedBook(g,site);
  return [{...f,distance:gap,busy,bookId:book?.id,key:book?.shelf,label:busy?'Seat occupied':book?'Inspect '+book.title:f.label}];
 });
}
export function nearbyLibraryFurniture(g,p){return reachableFurniture(g,p).sort((a,b)=>a.distance-b.distance)[0]||null;}
export function libraryFurnitureAtWorld(g,p,worldX,worldY){
 const at=hogwartsLocalPoint({x:worldX,y:worldY});
 return reachableFurniture(g,p).find(f=>at.x>=f.body.left&&at.x<=f.body.right&&at.y>=f.body.top&&at.y<=f.body.bottom)||null;
}
export function validateLibraryFurniture(g,p,target){return reachableFurniture(g,p).find(f=>f.id===target.id&&f.kind===target.kind)||null;}
// A terrain worker may import the tunnel artwork/navigation graph in a different
// order from the game. Wait until actual librarian movement, after module evaluation,
// to read the tunnel binding. The same singleton and path settings are retained.
let nav;
const libraryNavigation=()=>nav??=createResidentNavigation({width:HOGWARTS_TUNNEL.width,height:2400,hasStory:r=>r===TUNNEL||r===CASTLE,transferGoals:()=>[],spacing:8,alternativeReach:0});
const shelfStops={
 tunnel:TUNNEL_LIBRARY_SHELVES.filter(s=>s.key).map(s=>{const a=tunnelShelfApproach(s,.5,16);return {...point(TUNNEL,a.x,a.y),key:s.key};}),
 castle:[
  {...point(CASTLE,704,235),key:'gothic'}, {...point(CASTLE,792,274),key:'wonder'},
  {...point(CASTLE,706,348),key:'letters'}, {...point(CASTLE,793,349),key:'poetry'},
  {...point(CASTLE,704,254),key:'gothic'},
 ]
};
const pauseActor=actor=>Object.assign(actor,{moving:false,walking:false,moveSpeed:0,movementGait:'idle',animationAction:undefined,poseTime:undefined,interactionArt:undefined,carryingItem:undefined});
const face=(actor,p)=>{const gap=dist(actor,p);if(gap>1){actor.faceX=(p.x-actor.x)/gap;actor.faceY=(p.y-actor.y)/gap;}};
function titleFrom(g,key){return choice(g,PORTABLE_LIBRARY_BOOKS.filter(b=>b.shelf===key))||choice(g,PORTABLE_LIBRARY_BOOKS);}
function nextShelf(g,site,s,actor){
 const room=roomFor(site),points=shelfStops[site];
 for(let i=0;i<points.length;i++){
  const p=points[(s.visits++)%points.length];
  if(dist(actor,p)>16&&!blocked(g,room,p.x,p.y,7))return {...p,story:room};
 }
 return null;
}
function clearChair(g,site,actor){
 const room=roomFor(site);
 return libraryFurniture(room).filter(f=>f.kind==='chair'&&!occupied(g,f,actor)&&!blocked(g,room,f.anchor.x,f.anchor.y,7)).sort((a,b)=>dist(actor,a)-dist(actor,b))[0]||null;
}
function setMotion(s,phase,target){s.phase=phase;s.target=target;s.timer=0;s.stalled=0;}
function move(g,actor,s,dt){
 if(!s.target)return true;
 const collision=(room,x,y,r)=>blocked(g,room,x,y,r);
 // Native navigator is cached per actor/destination and only computes a path on
 // destination change. It avoids the furniture, stone and existing library fixtures.
 const peers=(g.players||[]).filter(p=>expeditionRoom(g,p)===actor.story&&p.hp>0&&!p.room).map(p=>({...hogwartsLocalPoint(p),story:actor.story,radius:7}));
 const arrived=libraryNavigation().walk(actor,s.target,dt,collision,peers);
 s.stalled=actor.moving?0:(s.stalled||0)+dt;
 return arrived||s.stalled>3.5;
}
export function tickLibraryLibrarian(g,site,actor,dt){
 if(!g.trainTest||!actor||g.trainTest.design.activeRoom!==roomFor(site))return;
 const s=stateFor(g,site),room=roomFor(site);s.actor=actor;
 actor.story=room;actor.speed=38;actor.radius=7;
 const talker=g.players?.find(p=>expeditionRoom(g,p)===room&&p.ui?.librarySite===site&&p.ui?.npcId===actor.id&&!p.ui?.libraryShelfOnly&&dist(actor,hogwartsLocalPoint(p))<100);
 pauseActor(actor);
 if(talker){face(actor,hogwartsLocalPoint(talker));actor.libraryReadingId=s.bookId;if(s.bookId&&!actor.librarySeatId){actor.carryingItem=portableLibraryBook(s.bookId)?.itemId;actor.animationAction='carry';actor.poseTime=.36;}return;}
 s.timer-=dt;
 if(s.phase==='idle'&&s.timer<=0){
  const stop=nextShelf(g,site,s,actor);if(stop)setMotion(s,'walk-to-shelf',stop);else s.timer=2;
 }
 if(s.phase==='walk-to-shelf'&&move(g,actor,s,dt)){
  s.phase='browse';s.timer=2.4;face(actor,{x:s.target.x+(site==='castle'?(s.target.key==='gothic'||s.target.key==='letters'?-18:18):0),y:s.target.y-20});
 }
 if(s.phase==='browse'){
  actor.animationAction='interact';actor.poseTime=Math.min(1,Math.max(0,(2.4-s.timer)/1.4));
  if(s.timer<=0){
   s.bookId=titleFrom(g,s.target?.key)?.id;const stop=nextShelf(g,site,s,actor);
   setMotion(s,'carry-between-shelves',stop);
  }
 }
 if(s.phase==='carry-between-shelves'&&move(g,actor,s,dt)){
  s.phase='holding';s.timer=3;
 }
 if(s.phase==='holding'&&s.timer<=0){
  const seat=clearChair(g,site,actor);
  if(seat)setMotion(s,'walk-to-chair',{...seat.anchor,story:room,seat});
  else {s.phase='returning';s.target=nextShelf(g,site,s,actor);}
 }
 if(s.phase==='walk-to-chair'&&move(g,actor,s,dt)){
  const seat=s.target?.seat;
  if(seat&&dist(actor,seat.anchor)<2&&!occupied(g,seat,actor)){
   actor.librarySeatId=seat.id;s.phase='reading';s.timer=14+Math.min(9,s.visits%9);
  }else {s.phase='holding';s.timer=1.8;}
 }
 if(s.phase==='reading'){
  if(s.timer<=0){
   delete actor.librarySeatId;setMotion(s,'returning',nextShelf(g,site,s,actor));
  }
 }
 if(s.phase==='returning'&&move(g,actor,s,dt)){
  s.phase='shelving';s.timer=2;
 }
 if(s.phase==='shelving'){
  actor.animationAction='interact';actor.poseTime=Math.min(1,Math.max(0,(2-s.timer)/1.2));
  if(s.timer<=0){s.bookId=null;s.phase='idle';s.timer=4;}
 }
 actor.libraryReadingId=s.bookId;
 if(s.bookId&&!actor.librarySeatId){
  actor.interactionArt=s.phase==='holding'?'openBook':undefined;actor.carryingItem=portableLibraryBook(s.bookId)?.itemId;
  if(!actor.moving&&s.phase!=='shelving'){actor.animationAction='carry';actor.poseTime=.36;}
 }
}
export function libraryTunnelActor(g,base){
 const state=stateFor(g,'tunnel');
 return state.actor??={...base,story:TUNNEL,speed:38,radius:7};
}
export function librarySeatedSubject(g,actor){
 const room=actor.isPlayer?expeditionRoom(g,actor):actor.story||g.trainTest?.design.activeRoom;
 const seat=actor.librarySeatId?libraryFurniture(room).find(f=>f.id===actor.librarySeatId):activeLibrarySeat(g,actor);
 if(!seat)return null;
 const at=hogwartsWorldPoint(seat),lift=TRAIN_SEATED_PELVIS_HEIGHT*(actor.size||PLAYER_RENDER_SIZE)/48;
 const reading=actor.libraryReadingId||actor.ui?.shop==='library-read';
 const posed={...actor,x:at.x,y:at.y-seat.cushionHeight+lift,faceX:seat.faceX,faceY:seat.faceY,animationAction:'train_sit',
  moving:false,walking:false,step:0,...(reading?{interactionArt:'openBook'}:{})};
 return {actor:posed,seated:true,depth:seat.y+seat.ry+.1};
}
const oak=['#332522','#62402d','#805738','#b58a57'];
const tableSlices=(()=>{
 const layers=Array.from({length:18},()=>[]);
 for(let z=0;z<12;z++)for(const x of [-16,12])for(const y of [-9,5]){
  layers[z].push([x,y,4,4,oak[0]],[x+1,y,2,3,oak[1]]);
 }
 for(let z=11;z<16;z++)layers[z].push([-18,-11,36,22,oak[z===15?2:0]],[-17,-10,34,20,oak[z===15?3:1]]);
 layers[16].push([-14,-8,28,16,'#5b645b'],[-12,-6,24,12,'#7c9a83'],[-12,-6,24,1,'#b7bb91']);
 return layers;
})();
export function libraryFurnitureSubjects(g,room,bounds){
 return libraryFurniture(room).filter(f=>!bounds||f.body.right>=bounds.left&&f.body.left<=bounds.right&&f.body.bottom>=bounds.top&&f.body.top<=bounds.bottom)
 .map(f=>({depth:f.y+f.ry,paint(c){
  c.save();c.imageSmoothingEnabled=false;
  if(f.kind==='chair'){
   drawHogwartsLibraryFixture(c,{kind:'readingChair',x:f.x-f.rx,y:f.y-f.ry,w:f.rx*2,h:f.ry*2,angle:f.angle,variant:f.site==='tunnel'?1:0});
  }else{
   drawCastleStack(c,f.x,f.y,tableSlices,{squash:1,lift:1});
   const book=libraryFeaturedBook(g,f.site);
   if(book){drawItem(c,book.itemId,f.x,f.y-13,16);}
   c.fillStyle='#3a2a20';c.fillRect(Math.round(f.x-14),Math.round(f.y+1),28,8);
   c.fillStyle='#d2b77b';c.fillRect(Math.round(f.x-13),Math.round(f.y+2),26,6);
   c.fillStyle='#473429';c.font='bold 5px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText('FEATURED',Math.round(f.x),Math.round(f.y+5));
  }
  c.restore();
 }}));
}
