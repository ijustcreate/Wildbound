import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {WIZARD_CARDS} from './wizard-cards.mjs';
import {HOGWARTS_CAST} from './hogwarts-cast-schedule.mjs';
import {hogwartsCastActors,hogwartsShiftIndex} from './hogwarts-cast.mjs';
import {HOGWARTS_GROUND_FLOOR,HOGWARTS_TUNNEL_ROOM,hogwartsLocalPoint,hogwartsWorldPoint} from './hogwarts-coordinates.mjs';
import {hogwartsCastleBlocked,hogwartsCastleRoomAt} from './hogwarts-castle.mjs';
import {hogwartsTunnelWalkable,HOGWARTS_TUNNEL} from './hogwarts-tunnel.mjs';
import {hearthBlocks} from './floo-footprint.mjs';
import {libraryFurnitureBlocked} from './hogwarts-library-life.mjs';
import {libraryShelves,libraryRoomName} from './hogwarts-library.mjs';
import {expeditionRoom} from './expedition-player-layers.mjs';
import {PORTABLE_LIBRARY_BOOKS,portableLibraryBook} from './portable-library-catalog.mjs';
import {libraryReadProgress} from './library-loans.mjs';

const tunnel=HOGWARTS_TUNNEL_ROOM,castle=HOGWARTS_GROUND_FLOOR;
const rooms=new Set([tunnel,castle]);
const runtimes=new WeakMap();
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const inside=(room,at)=>room===tunnel?Boolean(libraryRoomName(room,at)):hogwartsCastleRoomAt(room,at.x,at.y)==='Library';
const visitable=p=>p&&p.hp>0&&!p.fate&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.broomMount&&!p.wingHover&&!p.vehicleId&&!(p.jumpHeight>3);
const eligible=(g,p,room)=>visitable(p)&&expeditionRoom(g,p)===room&&inside(room,hogwartsLocalPoint(p));
const cards=new Map(WIZARD_CARDS.map(c=>[c.id,c]));
const profiles=new Map(HOGWARTS_CAST.map(c=>[c.id,c]));
const readers=[
 ['hermione_granger',['frankenstein','common-sense','divine-comedy'],'I was looking for something to read between lessons. A little fiction is every bit as useful as a stack of reference books.'],
 ['luna_lovegood',['peter-pan','time-machine','inferno-dore'],'I like the quiet here. You can hear the pages whisper when no one is talking.'],
 ['neville_longbottom',['secret-garden','frankenstein','peter-pan'],'I came for a story that has nothing to do with memorising the names of plants. Well, perhaps a few plants.'],
 ['ron_weasley',['time-machine','peter-pan','dracula'],'I promised I would find a book. A proper adventure would be much more interesting than my revision notes.'],
 ['ginny_weasley',['peter-pan','time-machine','romeo-juliet'],'I have a little time before practice. There must be something exciting on these shelves.'],
 ['remus_lupin',['frankenstein','dracula','dorian-gray'],'I often pick up a story on the way back from a lesson. A good novel can leave us with a difficult question worth keeping.'],
 ['pomona_sprout',['secret-garden','common-sense','frankenstein'],'A good book is rather like a seed. Give it a little attention and see what grows.'],
 ['minerva_mcgonagall',['romeo-juliet','common-sense','divine-comedy'],'I have managed to find a quiet moment among my appointments. Have you found anything worthwhile to read?'],
 ['albus_dumbledore',['divine-comedy','dorian-gray','time-machine'],'I have come in search of a little perspective. Books have a delightful habit of lending it to us.'],
 ['harry_potter',['dracula','peter-pan','time-machine'],'I thought I would find something for a quiet evening. It is nice to have an adventure that stays between two covers for once.'],
];
const reasons={
 'dracula':'It begins with a journey to a rather unsettling castle. Best read with a lamp nearby.',
 'frankenstein':'It asks what we owe the things we bring into the world. I think that is a question worth pondering.',
 'dorian-gray':'It is about appearances and the choices we make. A wonderfully curious portrait is at the heart of it.',
 'peter-pan':'A little flight of imagination, with adventure and a world beyond the nursery window.',
 'divine-comedy':'A vast journey in verse through unfamiliar realms. Take it slowly and enjoy the unusual company.',
 'time-machine':'A splendid little journey into the distant future. It is full of questions about how the world could change.',
 'common-sense':'A short argument written centuries ago. It is interesting to see how a writer tries to change minds with sentences.',
 'secret-garden':'A story about a neglected garden, curiosity and the kindness of tending to living things.',
 'romeo-juliet':'A play made for reading aloud. Its language is particularly lovely when you let the words find their rhythm.',
 'inferno-dore':'The illustrations are remarkable. Even a single opening can keep you looking for quite a while.',
};
const profileOf=id=>readers.find(r=>r[0]===id);
function safe(g,room,at,r=7){
 return inside(room,at)&&!libraryFurnitureBlocked(room,at.x,at.y,r)&&
 (room===tunnel?hogwartsTunnelWalkable(at.x,at.y,r)&&!HOGWARTS_TUNNEL.hearths.some(h=>hearthBlocks(h,at.x,at.y,r)):!hogwartsCastleBlocked(room,at.x,at.y,r,g.trainTest?.design));
}
function line(g,room,a,b,r=7){
 const n=Math.max(1,Math.ceil(distance(a,b)/5));
 for(let i=0;i<=n;i++){const t=i/n;if(!safe(g,room,{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},r))return false;}
 return true;
}
function routes(g,room){
 const points=[],shelves=libraryShelves(room,g.trainTest?.design);
 const clear=at=>safe(g,room,at)&&shelves.every(s=>at.x<s.body.left-7||at.x>s.body.right+7||at.y<s.body.top-7||at.y>s.body.bottom+7);
 const clearAisle=(a,b)=>{const n=Math.ceil(distance(a,b)/5);for(let i=0;i<=n;i++){const t=i/n;if(!clear({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}))return false;}return true;};
 // The archive has decorative cases outside the marked shelf collision geometry.
 // Stay in the real lower clearing instead of the upper back-wall projections.
 if(room===tunnel){
  for(const y of [292,322,350,374])for(const x of [2040,2072,2104,2136,2168,2200]){
   const at={x,y},s=[...shelves].sort((a,b)=>distance(at,{x:a.x+a.width/2,y:a.y})-distance(at,{x:b.x+b.width/2,y:b.y}))[0];
   if(s&&clear(at))points.push({...at,shelf:s.key,look:{x:s.x+s.width/2,y:s.y-s.depth/2}});
  }
 }else for(const s of shelves){
  for(const dy of [18,28,38,48]){
   for(const dx of [s.width*.5,10,s.width-10,-13,s.width+13]){
    const at={x:s.x+dx,y:s.y+dy,shelf:s.key,look:{x:s.x+s.width*.5,y:s.y-s.depth*.5}};
    if(clear(at)&&points.every(p=>distance(p,at)>18))points.push(at);
   }
  }
 }
 // Find pairs within one clear aisle. Bounded once per new visit, no per-frame navigation search.
 const pairs=[];
 for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
  const a=points[i],b=points[j],gap=distance(a,b);
  if(gap>=34&&gap<=120&&a.shelf!==b.shelf&&clearAisle(a,b)){pairs.push([a,b]);if(pairs.length>=20)return pairs;}
 }
 return pairs.length?pairs:points.flatMap((a,i)=>points.slice(i+1).filter(b=>distance(a,b)>=28&&distance(a,b)<=105&&clearAisle(a,b)).map(b=>[a,b]));
}
function state(g,room){
 const t=g.trainTest;if(!t||!rooms.has(room))return null;
 let group=runtimes.get(t);if(!group)runtimes.set(t,group=new Map());
 let s=group.get(room);if(!s){s={next:(t.time||0)+(room===tunnel?18:24),count:0,actor:null};group.set(room,s);}
 return s;
}
function normalActors(g){return g.trainTest?.design.activeRoom===castle?new Set(hogwartsCastActors(g).map(a=>a.residentId)):new Set();}
function unavailable(g,id,room,normal){
 const profile=profiles.get(id),shift=profile?.shifts[hogwartsShiftIndex(g,profile)];
 const other=runtimes.get(g.trainTest)?.get(room===tunnel?castle:tunnel)?.actor;
 return normal.has(id)||other?.residentId===id||!shift||(g.players||[]).some(p=>expeditionRoom(g,p)===shift.floor&&shift.floor!==room);
}
function face(actor,target){
 const d=distance(actor,target);if(d>0.05){actor.faceX=(target.x-actor.x)/d;actor.faceY=(target.y-actor.y)/d;}
}
function makeActor(room,id,route,now){
 const [a,b]=route,profile=profiles.get(id),card=cards.get(id);
 return {...a,route,story:room,id:'library-visitor:'+room+':'+id,residentId:id,name:profile.name||card.name,
  title:'Visiting reader',kind:'player',sprite:'player',hp:1,maxHp:1,size:profile.size??43,
  appearance:{...DEFAULT_APPEARANCE,...card.appearance,...profile.look},
  equipment:{...card.equipment,...profile.gear,hand1:null,hand2:null},
  faceX:0,faceY:1,step:0,moving:false,goal:1,lookAt:now+4,expires:now+42,animationAction:'interact',poseTime:.35};
}
function reading(actor,time,point){
 face(actor,point.look);actor.moving=actor.walking=false;actor.interactionArt='openBook';
 actor.animationAction='carry';actor.poseTime=.36+Math.sin(time*2.6)*.05;
}
export function updateLibraryVisitors(g,dt){
 const room=g.trainTest?.design.activeRoom,s=state(g,room);
 if(!s)return;
 const now=g.trainTest.time||0,visitors=(g.players||[]).filter(p=>eligible(g,p,room));
 const a=s.actor;if(!a&&(!visitors.length||now<s.next))return;
 const normal=normalActors(g);
 if(a){
  const talker=visitors.find(p=>p.ui?.libraryVisitor===a.residentId&&p.ui?.npcId===a.id);
  if(talker){face(a,hogwartsLocalPoint(talker));a.moving=a.walking=false;a.interactionArt=false;a.animationAction=undefined;a.poseTime=undefined;a.expires=Math.max(a.expires,now+3);return;}
  if(unavailable(g,a.residentId,room,normal)||!visitors.length||now>a.expires){
   s.actor=null;s.next=now+96+(s.count%3)*27;return;
  }
  const point=a.route[a.goal];
  if(now<a.lookAt){reading(a,now,a.route[1-a.goal]);return;}
  if(!safe(g,room,point)){s.actor=null;s.next=now+128;return;}
  const gap=distance(a,point);face(a,point);a.interactionArt=false;a.animationAction=undefined;a.poseTime=undefined;
  if(gap<=1){a.x=point.x;a.y=point.y;a.goal=1-a.goal;a.lookAt=now+5+(s.count%3);reading(a,now,point);return;}
  const step=Math.min(gap,Math.max(0,Math.min(.12,dt))*34),next={x:a.x+a.faceX*step,y:a.y+a.faceY*step};
  if(safe(g,room,next)){a.x=next.x;a.y=next.y;a.step+=step*.15;a.moving=a.walking=step>0;}
  else {a.goal=1-a.goal;a.lookAt=now+1;a.moving=a.walking=false;}
  return;
 }
 if(!visitors.length||now<s.next)return;
 const options=readers.filter(([id])=>cards.has(id)&&profiles.has(id)&&!unavailable(g,id,room,normal));
 const paths=routes(g,room);
 if(!options.length||!paths.length){s.next=now+45;return;}
 const ix=(s.count+(room===tunnel?1:4)+Math.floor(now/180))%options.length;
 const [id]=options[ix];
 // Start in an aisle away from the player so they do not pop up on top of a hero.
 paths.sort((a,b)=>Math.min(...visitors.map(p=>distance(b[0],hogwartsLocalPoint(p))))-Math.min(...visitors.map(p=>distance(a[0],hogwartsLocalPoint(p)))));
 const route=paths[Math.min(s.count%4,paths.length-1)];
 s.actor=makeActor(room,id,route,now);s.count++;
 reading(s.actor,now,route[0]);
}
function current(g,room){return state(g,room)?.actor||null;}
export function libraryVisitorActors(g){
 const room=g.trainTest?.design.activeRoom,a=current(g,room);
 return a?[{...a,...hogwartsWorldPoint(a)}]:[];
}
function targetFor(g,p){
 const room=expeditionRoom(g,p),a=current(g,room);
 if(!a||p.ui||!eligible(g,p,room))return null;
 const at=hogwartsLocalPoint(p),gap=distance(at,a);
 if(gap>49||!line(g,room,at,a,0))return null;
 return {kind:'visitor',room,site:room===tunnel?'tunnel':'castle',id:a.id,label:'Talk to '+a.name,x:a.x,y:a.y,distance:gap,
  body:{left:a.x-18,right:a.x+18,top:a.y-46,bottom:a.y+5}};
}
export function nearbyLibraryVisitor(g,p){return targetFor(g,p);}
export function libraryVisitorAtWorld(g,p,x,y){
 const t=targetFor(g,p),at=hogwartsLocalPoint({x,y});
 return t&&at.x>=t.body.left&&at.x<=t.body.right&&at.y>=t.body.top&&at.y<=t.body.bottom?t:null;
}
export function openLibraryVisitor(g,p,target){
 const t=targetFor(g,p);if(!t||target?.id!==t.id)return false;
 const a=current(g,t.room);
 p.ui={shop:'npc-dialogue',ownerDevice:p.device,librarySite:t.site,libraryVisitor:a.residentId,node:'visitor',npcId:a.id,index:0};
 p.consumeInput=true;g.onSound?.('ui',p);return true;
}
export function libraryVisitorRecommendation(p,id){
 const preference=profileOf(id)?.[1]||[],rank=[...preference,...PORTABLE_LIBRARY_BOOKS.map(b=>b.id).filter(x=>!preference.includes(x))].map(portableLibraryBook).filter(Boolean);
 return rank.find(b=>!libraryReadProgress(p,b.id).started)||rank.find(b=>!libraryReadProgress(p,b.id).finished)||null;
}
export function libraryVisitorDialogueView(g,p){
 const u=p.ui,room=expeditionRoom(g,p),a=current(g,room),rec=profileOf(u?.libraryVisitor),good=a&&rec&&a.id===u.npcId;
 const close={label:'Enjoy your reading!',action:'close'};
 if(!good)return {npc:null,title:'Visiting reader',text:'They have gone back to their reading.',choices:[close]};
 const b=libraryVisitorRecommendation(p,a.residentId);
 const text=u.node==='visitor-recommendation'
   ?b?'Have you tried '+b.title+' by '+b.author+'? '+reasons[b.id]+' You can borrow a copy from the librarian.':'You seem to have read everything here! We ought to ask the librarian to find us a few more stories.'
   :rec[2];
 return {npc:{...a,...hogwartsWorldPoint(a)},title:a.title,text,choices:u.node==='visitor-recommendation'?[{label:'Back',action:'library-visitor:back'},close]:[{label:'Can you recommend a book?',action:'library-visitor:recommend'},close]};
}
export function libraryVisitorDialogueAction(g,p,action){
 const u=p.ui;if(!u?.libraryVisitor)return false;
 const v=libraryVisitorDialogueView(g,p);
 if(['next','down','prev','up'].includes(action)){u.index=((u.index||0)+(['next','down'].includes(action)?1:-1)+v.choices.length)%v.choices.length;return true;}
 if(action==='use')action=v.choices[u.index||0]?.action;
 if(action==='close'){p.ui=null;return true;}
 if(v.choices.some(c=>c.action===action)){
  if(action==='library-visitor:recommend')u.node='visitor-recommendation';
  else if(action==='library-visitor:back')u.node='visitor';
  u.index=0;
 }
 return true;
}
